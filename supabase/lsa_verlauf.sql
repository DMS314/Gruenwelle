-- Grünwelle Teil 3 (01.12.2026): Server sammelt die Grünbeginne der Stadt-Prognose für alle Signalgruppen.
-- Je Signalgruppe und Stunde eine Zeile mit den Sekunden der Grünbeginne (≈ 55–75 MB bei 15 Tagen).
create table if not exists public.lsa_green_h (grp text not null, h timestamptz not null, s smallint[] not null default '{}', primary key (grp, h));
alter table public.lsa_green_h enable row level security;

create or replace function public.lsa_put(p_prog jsonb, p_pub timestamptz, p_stops jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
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
    insert into lsa_stop(id, grp, anl, lat, lon, brg, lanes, pos, updated)
    select x.id, x.grp, x.anl, x.lat, x.lon, x.brg, x.lanes, x.pos, now()
    from jsonb_to_recordset(p_stops) as x(id text, grp text, anl text, lat float8, lon float8, brg int, lanes int, pos int)
    on conflict (id) do nothing;
    get diagnostics n_stop = row_count;
  end if;
  -- Grünbeginne (Wahrscheinlichkeit springt auf >= 0,5) der nächsten gut 60 s merken; doppelte innerhalb 4 s nicht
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
end $$;
revoke all on function public.lsa_put(jsonb, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.lsa_put(jsonb, timestamptz, jsonb) to service_role;

-- Für die App: zu Ampelpunkten einer Route (Schlüssel k, Lage, Fahrtrichtung) die passende Signalgruppe
-- (Haltelinie <= 60 m, Richtung <= 45°, meiste Fahrstreifen) und ihre Grünbeginne: gleiche Uhrzeit ±1 h der letzten 7 Tage und die letzten 3 Stunden.
create or replace function public.lsa_hist(p_pts jsonb)
returns jsonb language sql stable security definer set search_path = public as $$
  with pts as (
    select x.k, x.lat, x.lon, x.brg from jsonb_to_recordset(p_pts) as x(k text, lat float8, lon float8, brg float8) limit 80
  ), cand as (
    select p.k, s.grp, s.anl, count(*) as n,
      min(6371000 * sqrt(power(radians(s.lon - p.lon) * cos(radians(p.lat)), 2) + power(radians(s.lat - p.lat), 2))) as d
    from pts p join lsa_stop s on s.lat between p.lat - 0.0006 and p.lat + 0.0006 and s.lon between p.lon - 0.0009 and p.lon + 0.0009
    where abs(mod((s.brg - p.brg + 540)::numeric, 360) - 180) <= 45
    group by p.k, s.grp, s.anl
  ), best as (
    select distinct on (k) k, grp, anl from cand where d <= 60 order by k, n desc, d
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
$$;
revoke all on function public.lsa_hist(jsonb) from public;
grant execute on function public.lsa_hist(jsonb) to anon, authenticated, service_role;
