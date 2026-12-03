-- Grünwelle · H (03.12.2026): Wie zuverlässig ist die Stadt-Prognose je Signalgruppe?
-- Jede Minute merkt sich lsa_put für jede scharfe Gruppe den ersten Grünbeginn, den die Prognose 90–240 s im Voraus ansagt (lsa_fc).
-- Wenn dieser Zeitpunkt in den nächsten Abruf (0–60 s nach Veröffentlichung) fällt, wird er mit dem Grünbeginn verglichen,
-- den die dann aktuelle Prognose für diese Gruppe nennt (±60 s). Ergebnis je Gruppe und Tag in lsa_q:
-- n = Vorhersagen, ok3 = höchstens 3 s daneben, ok10 = höchstens 10 s daneben (fehlt der Grünbeginn ganz, zählt es als daneben).
-- lsa_near liefert dazu je Gruppe qn / q3 / q10 (Summe der letzten 7 Tage). Die App nutzt das als Vorwissen: viele Vorhersagen,
-- aber weniger als die Hälfte ±3 s → „Stadt hier zuletzt ungenau“, Anzeige aus dem Gelernten (bis eigene Treffer das widerlegen).
-- Ausführen: im Supabase SQL-Editor komplett einfügen und „Run“. Abwärtskompatibel (alte App ignoriert die neuen Felder).

create table if not exists lsa_fc (grp text not null, pub timestamptz not null, t timestamptz not null);
create index if not exists lsa_fc_t on lsa_fc (t);
create table if not exists lsa_q (grp text not null, day date not null, n int not null default 0, ok3 int not null default 0, ok10 int not null default 0, primary key (grp, day));
alter table lsa_fc enable row level security;
alter table lsa_q enable row level security;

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
  if extract(minute from now()) = 0 then delete from lsa_green_h where h < now() - interval '15 days'; end if;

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

CREATE OR REPLACE FUNCTION public.lsa_near(p_lat double precision, p_lon double precision, p_r double precision DEFAULT 1500)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with q as (select least(greatest(coalesce(p_r, 1500), 50), 3000) as r),
  c as (
    select s.*, p.name, p.state, p.cycle, p.base, p.ends, p.v, p.pub, p.updated,
      6371000 * sqrt(power(radians(s.lon - p_lon) * cos(radians((s.lat + p_lat) / 2)), 2) + power(radians(s.lat - p_lat), 2)) as d
    from lsa_stop s join lsa_prog p on p.grp = s.grp, q
    where s.lat between p_lat - q.r / 111000.0 and p_lat + q.r / 111000.0
      and s.lon between p_lon - q.r / 69000.0 and p_lon + q.r / 69000.0
  ),
  qq as (select grp, sum(n)::int as qn, sum(ok3)::int as q3, sum(ok10)::int as q10 from lsa_q
         where day > current_date - 7 and grp in (select grp from c) group by grp)
  select jsonb_build_object(
    'now', (extract(epoch from now()) * 1000)::bigint,
    'pub', (select max(pub) from lsa_prog),
    'updated', (select (extract(epoch from max(updated)) * 1000)::bigint from lsa_prog),
    'source', 'Stadt Leipzig, Verkehrs- und Tiefbauamt; BMVI / MDM (Daten verändert), https://mobilithek.info',
    'signals', coalesce((select jsonb_agg(jsonb_build_object(
        'grp', c.grp, 'anl', anl, 'name', name, 'lat', lat, 'lon', lon, 'brg', brg, 'lanes', lanes, 'pos', pos, 'turns', turns, 'ex', ex,
        'd', round(d), 'state', state, 'cycle', cycle,
        'base', (extract(epoch from base) * 1000)::bigint, 'end', (extract(epoch from ends) * 1000)::bigint, 'v', v,
        'qn', qq.qn, 'q3', qq.q3, 'q10', qq.q10
      ) order by d) from c left join qq on qq.grp = c.grp, q where d <= q.r), '[]'::jsonb)
  );
$function$;

-- Auswertung später (lesend): schlechteste Gruppen der letzten 7 Tage
-- select grp, sum(n) n, round(100.0*sum(ok3)/sum(n)) "±3s %", round(100.0*sum(ok10)/sum(n)) "±10s %" from lsa_q where day > current_date-7 group by grp having sum(n) >= 30 order by 3 limit 30;
