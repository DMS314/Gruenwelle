-- 02.12.2026 (Testfahrt): unscharfe Stadt-Prognosen nicht in den Grünbeginn-Verlauf, strenge Gruppenwahl für Routen.
-- Im Supabase-SQL-Editor komplett ausführen. Ändert nur die Funktionen lsa_put und lsa_hist, keine Daten.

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
  return jsonb_build_object('prog', n_prog, 'stops', n_stop, 'green', n_green);
end $function$;


create or replace function public.lsa_hist(p_pts jsonb)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  with pts as (
    select x.k, x.lat, x.lon, x.brg, x.t from jsonb_to_recordset(p_pts) as x(k text, lat float8, lon float8, brg float8, t text) limit 80
  ), cand as (
    select p.k, s.grp, s.anl, count(*) as n,
      bool_or(p.t is not null and s.turns is not null and (position(p.t in s.turns) > 0 or (p.t = 'u' and position('l' in s.turns) > 0))) as hit,
      bool_or(s.turns is not null and s.turns <> '') as hasturns, bool_or(p.t is null) as not_t,
      max(length(coalesce(s.turns, 'xxxx'))) as nt,
      min(6371000 * sqrt(power(radians(s.lon - p.lon) * cos(radians(p.lat)), 2) + power(radians(s.lat - p.lat), 2))) as d
    from pts p join lsa_stop s on s.lat between p.lat - 0.0006 and p.lat + 0.0006 and s.lon between p.lon - 0.0009 and p.lon + 0.0009
    where abs(mod((s.brg - p.brg + 540)::numeric, 360) - 180) <= 45
    group by p.k, s.grp, s.anl
  ), best as (
    -- 02.12.: kennt die Stadt Richtungen, aber keine Gruppe passt, lieber keine Gruppe als eine falsche
    select distinct on (k) k, grp, anl from (
      select c.*, bool_or(hit) over (partition by k) as anyhit, bool_or(hasturns) over (partition by k) as anyturns from cand c where d <= 60) c2
    where hit or not_t or not anyturns
    order by k, hit desc, case when hit then nt else 0 end, n desc, d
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

