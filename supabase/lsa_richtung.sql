-- Grünwelle (01.12.2026): Fahrtrichtungen je Signalgruppe + Lernen je Abbiegerichtung
-- Einmal komplett im Supabase SQL-Editor ausführen. Ändert nur Spalten/Funktionen, löscht keine Daten.
-- 1) Haltelinien bekommen die Fahrtrichtungen ihrer Verkehrsströme (turns: l = links, s = geradeaus, r = rechts, u = wenden)
--    und die Ausfahrtrichtungen in Grad (ex, z. B. "51,141"). Kommt aus den OpenLR-Linien der Stadtdaten (lsa-refresh).
alter table public.lsa_stop add column if not exists turns text, add column if not exists ex text;

-- 2) Ampel-Beobachtungen: sec 0-7 = Anfahrtrichtung (geradeaus/unbekannt), 8-15 = dieselbe + links abbiegen, 16-23 = + rechts abbiegen
alter table public.obs drop constraint if exists obs_sec_check;
alter table public.obs add constraint obs_sec_check check (sec between 0 and 23);

-- 3) lsa_put speichert turns/ex mit
create or replace function public.lsa_put(p_prog jsonb, p_pub timestamp with time zone, p_stops jsonb default null::jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare n_prog int; n_stop int := null; n_green int;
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
  with st as (
    select x.g as grp, to_timestamp(x.b / 1000.0 + (x.v->>(2*i))::float8) as t
    from jsonb_to_recordset(p_prog) as x(g text, b float8, v jsonb),
         generate_series(1, greatest(jsonb_array_length(x.v) / 2 - 1, 0)) as i
    where (x.v->>(2*i+1))::float8 >= 0.5 and (x.v->>(2*i-1))::float8 < 0.5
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
  return jsonb_build_object('prog', n_prog, 'stops', n_stop, 'green', n_green);
end $function$;

-- 4) lsa_near liefert turns/ex an die App
create or replace function public.lsa_near(p_lat double precision, p_lon double precision, p_r double precision default 1500)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  with q as (select least(greatest(coalesce(p_r, 1500), 50), 3000) as r),
  c as (
    select s.*, p.name, p.state, p.cycle, p.base, p.ends, p.v, p.pub, p.updated,
      6371000 * sqrt(power(radians(s.lon - p_lon) * cos(radians((s.lat + p_lat) / 2)), 2) + power(radians(s.lat - p_lat), 2)) as d
    from lsa_stop s join lsa_prog p on p.grp = s.grp, q
    where s.lat between p_lat - q.r / 111000.0 and p_lat + q.r / 111000.0
      and s.lon between p_lon - q.r / 69000.0 and p_lon + q.r / 69000.0
  )
  select jsonb_build_object(
    'now', (extract(epoch from now()) * 1000)::bigint,
    'pub', (select max(pub) from lsa_prog),
    'updated', (select (extract(epoch from max(updated)) * 1000)::bigint from lsa_prog),
    'source', 'Stadt Leipzig, Verkehrs- und Tiefbauamt; BMVI / MDM (Daten verändert), https://mobilithek.info',
    'signals', coalesce((select jsonb_agg(jsonb_build_object(
        'grp', grp, 'anl', anl, 'name', name, 'lat', lat, 'lon', lon, 'brg', brg, 'lanes', lanes, 'pos', pos, 'turns', turns, 'ex', ex,
        'd', round(d), 'state', state, 'cycle', cycle,
        'base', (extract(epoch from base) * 1000)::bigint, 'end', (extract(epoch from ends) * 1000)::bigint, 'v', v
      ) order by d) from c, q where d <= q.r), '[]'::jsonb)
  );
$function$;

-- 5) lsa_hist: optional t = Abbiegerichtung der Route (l/s/r/u). Gruppen mit dieser Richtung zuerst, davon die spezifischste
--    (wenigste Richtungen), sonst wie bisher die mit den meisten Fahrstreifen.
create or replace function public.lsa_hist(p_pts jsonb)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  with pts as (
    select x.k, x.lat, x.lon, x.brg, x.t from jsonb_to_recordset(p_pts) as x(k text, lat float8, lon float8, brg float8, t text) limit 80
  ), cand as (
    select p.k, s.grp, s.anl, count(*) as n,
      bool_or(p.t is not null and s.turns is not null and position(p.t in s.turns) > 0) as hit,
      max(length(coalesce(s.turns, 'xxxx'))) as nt,
      min(6371000 * sqrt(power(radians(s.lon - p.lon) * cos(radians(p.lat)), 2) + power(radians(s.lat - p.lat), 2))) as d
    from pts p join lsa_stop s on s.lat between p.lat - 0.0006 and p.lat + 0.0006 and s.lon between p.lon - 0.0009 and p.lon + 0.0009
    where abs(mod((s.brg - p.brg + 540)::numeric, 360) - 180) <= 45
    group by p.k, s.grp, s.anl
  ), best as (
    select distinct on (k) k, grp, anl from cand where d <= 60 order by k, hit desc, case when hit then nt else 0 end, n desc, d
  ), hrs as (
    select h from generate_series(date_trunc('hour', now()) - interval '7 days', date_trunc('hour', now()), interval '1 hour') as h
    where abs(mod((extract(hour from h at time zone 'Europe/Berlin') - extract(hour from now() at time zone 'Europe/Berlin') + 36)::numeric, 24) - 12) <= 1
       or h >= now() - interval '3 hours'
  )
  select coalesce(jsonb_object_agg(b.k, jsonb_build_object('grp', b.grp, 'anl', b.anl, 't', coalesce((
    select jsonb_agg(t) from (
      select extract(epoch from g.h)::bigint + x as t from lsa_green_h g, unnest(g.s) as x
      where g.grp = b.grp and g.h in (select h from hrs) order by 1 desc limit 150) q), '[]'::jsonb))), '{}'::jsonb)
  from best b;
$function$;

-- 6) add_obs nimmt sec 0-23 an (sonst unverändert)
create or replace function public.add_obs(items jsonb)
 returns integer language plpgsql security definer set search_path to ''
as $function$
declare
  it jsonb; n int := 0; nowt double precision := extract(epoch from now());
  v_sig bigint; v_sec int; v_kind text; v_t double precision; v_t2 double precision;
begin
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 40 then
    raise exception 'ungueltige Daten';
  end if;
  for it in select * from jsonb_array_elements(items) loop
    begin
      v_sig := (it->>'sig')::bigint; v_sec := (it->>'sec')::int; v_kind := it->>'kind';
      v_t := (it->>'t')::double precision; v_t2 := nullif(it->>'t2','')::double precision;
    exception when others then continue;
    end;
    if v_sig is null or v_sig <= 0 or v_sec is null or v_sec not between 0 and 23 or v_kind not in ('g','p','r','q') then continue; end if;
    if v_t is null or v_t < nowt - 6*3600 or v_t > nowt + 120 then continue; end if;
    if v_kind = 'r' and (v_t2 is null or v_t2 <= v_t or v_t2 - v_t > 240) then continue; end if;
    if v_kind <> 'r' then v_t2 := null; end if;
    insert into public.obs(sig, sec, kind, t, t2) values (v_sig, v_sec, v_kind, round(v_t::numeric,1), round(v_t2::numeric,1));
    n := n + 1;
  end loop;
  if random() < 0.02 then
    delete from public.obs where created_at < now() - interval '120 days';
  end if;
  return n;
end $function$;

-- 7) Haltelinien beim nächsten Minutenlauf neu laden (damit turns/ex sofort gefüllt werden)
update public.lsa_stop set updated = now() - interval '2 hours';
