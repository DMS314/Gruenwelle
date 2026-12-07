-- Grünwelle · Option A (07.12.2026): Stadt-Grünbeginne über 15 Tage hinaus verdichtet speichern.
-- Rohdaten (lsa_green_h, eine Zeile je Signalgruppe und Stunde) bleiben 15 Tage wie bisher, damit lsa_hist unverändert läuft.
-- Neu: lsa_profil, eine Zeile je Signalgruppe, Tagestyp (0 = Mo–Fr, 1 = Sa/So) und Stunde (0–23, Berlin).
--   n_h   = Anzahl beobachteter Stunden
--   n_st  = Summe aller Grünbeginne in diesen Stunden
--   hist  = Grünbeginne je Minute der Stunde (60 Werte, über alle Tage summiert)
--   Takt  ≈ 3600 * n_h / n_st (Sekunden, nur aktive Stunden)
-- Täglich um 02:20 UTC (03:20 MEZ) verdichtet lsa_rollup alle Rohzeilen, die älter als 15 Tage sind, in lsa_profil und löscht sie.
-- Dafür schreibt lsa_put die Rohdaten nicht mehr selbst weg (die 15-Tage-Löschung dort entfällt).
-- Speicher: lsa_profil ist durch die Anzahl Gruppen × 48 begrenzt (rund 50.000 Zeilen, geschätzt 15–20 MB), wächst also nicht mit der Zeit.
-- Ausführen: im Supabase SQL-Editor komplett einfügen und „Run“. Abwärtskompatibel: lsa_put bleibt in Signatur und Rückgabe gleich.

create table if not exists public.lsa_profil (
  grp  text        not null,
  dt   smallint    not null,
  hod  smallint    not null,
  n_h  int         not null default 0,
  n_st int         not null default 0,
  hist int[]       not null default '{}',
  since timestamptz not null default now(),
  upd   timestamptz not null default now(),
  primary key (grp, dt, hod)
);
alter table public.lsa_profil enable row level security;

create or replace function public.lsa_addhist(a int[], b int[]) returns int[]
language sql immutable as $$
  select array(select coalesce(a[i], 0) + coalesce(b[i], 0) from generate_series(1, 60) as i)
$$;

-- Verdichtet Rohzeilen älter als 15 Tage in lsa_profil (additiv, daher beliebig oft gefahrene Teile ergeben dieselbe Summe).
create or replace function public.lsa_rollup() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_prof int := 0; n_del int := 0;
begin
  with old as (
    select grp, h, s,
           (extract(isodow from h at time zone 'Europe/Berlin') >= 6)::int as dt,
           extract(hour from h at time zone 'Europe/Berlin')::int as hod
    from lsa_green_h where h < now() - interval '15 days'
  ), ex as (
    select o.grp, o.dt, o.hod, x as sec from old o, unnest(o.s) as x
  ), bins as (
    select grp, dt, hod, (sec / 60) + 1 as bin, count(*) as c from ex group by 1, 2, 3, 4
  ), keys as (
    select grp, dt, hod, count(*) as n_h from old group by 1, 2, 3
  ), nst as (
    select grp, dt, hod, sum(c) as n_st from bins group by 1, 2, 3
  ), hv as (
    select k.grp, k.dt, k.hod, array_agg(coalesce(b.c, 0)::int order by i.i) as hist
    from keys k cross join generate_series(1, 60) as i(i)
      left join bins b on b.grp = k.grp and b.dt = k.dt and b.hod = k.hod and b.bin = i.i
    group by 1, 2, 3
  ), agg as (
    select k.grp, k.dt, k.hod, k.n_h, coalesce(n.n_st, 0) as n_st, v.hist
    from keys k join hv v using (grp, dt, hod) left join nst n using (grp, dt, hod)
  )
  insert into lsa_profil(grp, dt, hod, n_h, n_st, hist, since, upd)
  select grp, dt, hod, n_h, n_st, hist, now(), now() from agg
  on conflict (grp, dt, hod) do update set
    n_h = lsa_profil.n_h + excluded.n_h,
    n_st = lsa_profil.n_st + excluded.n_st,
    hist = lsa_addhist(lsa_profil.hist, excluded.hist),
    upd = now();
  get diagnostics n_prof = row_count;

  delete from lsa_green_h where h < now() - interval '15 days';
  get diagnostics n_del = row_count;
  return jsonb_build_object('profil', n_prof, 'geloescht', n_del);
end $$;
revoke all on function public.lsa_rollup() from public, anon, authenticated;

-- lsa_put wie bisher (Stand lsa_qualitaet.sql), nur ohne die 15-Tage-Löschung von lsa_green_h: die übernimmt lsa_rollup.
CREATE OR REPLACE FUNCTION public.lsa_put(p_prog jsonb, p_pub timestamp with time zone, p_stops jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n_prog int; n_stop int := null; n_green int; n_q int := 0; n_fc int := 0;
begin
  insert into lsa_prog(grp, anl, name, state, cycle, base, ends, v, pub, updated)
  select x.g, x.a, x.n, x.s, x.c, to_timestamp(x.b / 1000.0), to_timestamp(x.e / 1000.0), x.v, p_pub, now()
  from jsonb_to_recordset(p_prog) as x(g text, a text, n text, s text, c real, b float8, e float8, v jsonb)
  on conflict (grp) do update set anl = excluded.anl, name = excluded.name, state = excluded.state, cycle = excluded.cycle,
    base = excluded.base, ends = excluded.ends, v = excluded.v, pub = excluded.pub, updated = excluded.updated;
  get diagnostics n_prog = row_count;
  delete from lsa_prog where updated < now() - interval '15 minutes';
  if p_stops is not null and jsonb_array_length(p_stops) > 100 then
    delete from lsa_stop where true;
    insert into lsa_stop(id, grp, anl, lat, lon, brg, lanes, pos, turns, ex, updated)
    select x.id, x.grp, x.anl, x.lat, x.lon, x.brg, x.lanes, x.pos, x.turns, x.ex, now()
    from jsonb_to_recordset(p_stops) as x(id text, grp text, anl text, lat float8, lon float8, brg int, lanes int, pos int, turns text, ex text)
    on conflict (id) do nothing;
    get diagnostics n_stop = row_count;
  end if;
  with sharp as (   -- 02.12.: unscharfe Prognosen (Nachtbetrieb, verkehrsabhängig) nicht in den Verlauf
    select x.g from jsonb_to_recordset(p_prog) as x(g text, b float8, e float8, v jsonb),
    lateral (
      select sum(case when p > 0.1 and p < 0.9 then d else 0 end) / nullif(sum(d), 0) as fz,
             max(case when t + d > 5 then p end) as mx
      from (select (x.v->>(2*i))::float8 as t, (x.v->>(2*i+1))::float8 as p,
                   coalesce((x.v->>(2*i+2))::float8, (x.e - x.b) / 1000.0) - (x.v->>(2*i))::float8 as d
            from generate_series(0, greatest(jsonb_array_length(x.v) / 2 - 1, 0)) as i) q
    ) f
    where f.fz <= 0.3 and f.mx >= 0.9
  ), st as (
    select x.g as grp, to_timestamp(x.b / 1000.0 + (x.v->>(2*i))::float8) as t
    from jsonb_to_recordset(p_prog) as x(g text, b float8, v jsonb),
         generate_series(1, greatest(jsonb_array_length(x.v) / 2 - 1, 0)) as i
    where (x.v->>(2*i+1))::float8 >= 0.5 and (x.v->>(2*i-1))::float8 < 0.5
      and x.g in (select g from sharp)
  ), nw as (
    select grp, date_trunc('hour', t) as h, array_agg(distinct extract(epoch from t - date_trunc('hour', t))::smallint) as s
    from st where t >= p_pub - interval '30 seconds' and t < p_pub + interval '75 seconds'
    group by 1, 2
  )
  insert into lsa_green_h(grp, h, s) select grp, h, s from nw
  on conflict (grp, h) do update set s = (
    select array_agg(y order by y) from (
      select y from unnest(lsa_green_h.s) as y
      union all
      select z from unnest(excluded.s) as z where not exists (select 1 from unnest(lsa_green_h.s) as y2 where abs(y2 - z) <= 4)
    ) q);
  get diagnostics n_green = row_count;

  -- H (03.12.2026): frühere Vorhersagen, deren Grünbeginn jetzt dran ist, mit der aktuellen Prognose vergleichen
  begin
    with g as (   -- alle Grünbeginne der aktuellen Prognose (auch unscharfe Gruppen: zählt, was die Stadt jetzt sagt)
      select x.g as grp, to_timestamp(x.b / 1000.0 + (x.v->>(2*i))::float8) as t
      from jsonb_to_recordset(p_prog) as x(g text, b float8, v jsonb),
           generate_series(1, greatest(jsonb_array_length(x.v) / 2 - 1, 0)) as i
      where (x.v->>(2*i+1))::float8 >= 0.5 and (x.v->>(2*i-1))::float8 < 0.5
    ), ev as (
      select f.grp, min(abs(extract(epoch from g.t - f.t))) as err
      from lsa_fc f left join g on g.grp = f.grp and g.t between f.t - interval '60 seconds' and f.t + interval '60 seconds'
      where f.t >= p_pub and f.t < p_pub + interval '60 seconds'
      group by f.grp, f.pub, f.t
    ), agg as (
      select grp, count(*) as n, count(*) filter (where err <= 3) as ok3, count(*) filter (where err <= 10) as ok10 from ev group by grp
    )
    insert into lsa_q(grp, day, n, ok3, ok10)
    select grp, (p_pub at time zone 'Europe/Berlin')::date, n, ok3, ok10 from agg
    on conflict (grp, day) do update set n = lsa_q.n + excluded.n, ok3 = lsa_q.ok3 + excluded.ok3, ok10 = lsa_q.ok10 + excluded.ok10;
    get diagnostics n_q = row_count;
    delete from lsa_fc where t < p_pub;
    -- neue Vorhersagen: erster Grünbeginn 90–240 s im Voraus, nur scharfe Gruppen (unscharfe zeigt die App ohnehin nicht)
    with sharp as (
      select x.g from jsonb_to_recordset(p_prog) as x(g text, b float8, e float8, v jsonb),
      lateral (
        select sum(case when p > 0.1 and p < 0.9 then d else 0 end) / nullif(sum(d), 0) as fz,
               max(case when t + d > 5 then p end) as mx
        from (select (x.v->>(2*i))::float8 as t, (x.v->>(2*i+1))::float8 as p,
                     coalesce((x.v->>(2*i+2))::float8, (x.e - x.b) / 1000.0) - (x.v->>(2*i))::float8 as d
              from generate_series(0, greatest(jsonb_array_length(x.v) / 2 - 1, 0)) as i) q
      ) f
      where f.fz <= 0.3 and f.mx >= 0.9
    ), st as (
      select x.g as grp, to_timestamp(x.b / 1000.0 + (x.v->>(2*i))::float8) as t
      from jsonb_to_recordset(p_prog) as x(g text, b float8, v jsonb),
           generate_series(1, greatest(jsonb_array_length(x.v) / 2 - 1, 0)) as i
      where (x.v->>(2*i+1))::float8 >= 0.5 and (x.v->>(2*i-1))::float8 < 0.5
        and x.g in (select g from sharp)
    )
    insert into lsa_fc(grp, pub, t)
    select grp, p_pub, min(t) from st where t >= p_pub + interval '90 seconds' and t <= p_pub + interval '240 seconds' group by grp;
    get diagnostics n_fc = row_count;
    if extract(minute from now()) = 0 then delete from lsa_q where day < current_date - 30; end if;
  exception when others then
    n_q := -1;   -- Messung darf den Abruf nie stören
  end;
  return jsonb_build_object('prog', n_prog, 'stops', n_stop, 'green', n_green, 'q', n_q, 'fc', n_fc);
end $function$;

-- Täglich verdichten (pg_cron, UTC). Ein vorhandener Job gleichen Namens wird ersetzt.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'lsa-rollup') then
    perform cron.unschedule('lsa-rollup');
  end if;
end $$;
select cron.schedule('lsa-rollup', '20 2 * * *', $cron$select public.lsa_rollup()$cron$);
