-- Grünwelle · Option B, Teil 3 (09.12.2026): eigener Server-Takt als Rückfall in der App.
-- Fällt die Stadt-Prognose aus, fragt die App lsa_own_near: Haltelinien im Umkreis mit dem eigenen Modell (lsa_own),
-- nur sichere Gruppen, nur wenn der letzte Grünbeginn höchstens 15 Min alt ist. Lesend, für anon freigegeben (wie lsa_near).
create or replace function public.lsa_own_near(p_lat double precision, p_lon double precision, p_r double precision default 600)
returns jsonb language sql stable security definer set search_path = public as $$
  with q as (select least(greatest(coalesce(p_r, 600), 50), 3000) as r),
  c as (
    select s.grp, s.lat, s.lon, s.brg, s.lanes, s.turns, o.cyc, o.conf, extract(epoch from o.last_t)::float8 as last,
      6371000 * sqrt(power(radians(s.lon - p_lon) * cos(radians((s.lat + p_lat) / 2)), 2) + power(radians(s.lat - p_lat), 2)) as d
    from lsa_stop s join lsa_own o on o.grp = s.grp, q
    where o.sicher and o.cyc > 0 and o.last_t > now() - interval '15 minutes' and o.updated > now() - interval '25 minutes'
      and s.lat between p_lat - q.r / 111000.0 and p_lat + q.r / 111000.0
      and s.lon between p_lon - q.r / 69000.0 and p_lon + q.r / 69000.0
  )
  select jsonb_build_object(
    'now', (extract(epoch from now()) * 1000)::bigint,
    'signals', coalesce((select jsonb_agg(jsonb_build_object('grp', grp, 'lat', lat, 'lon', lon, 'brg', brg, 'lanes', lanes, 'turns', turns,
      'cyc', cyc, 'conf', conf, 'last', last, 'd', round(d)) order by d) from c, q where d <= q.r), '[]'::jsonb));
$$;
revoke all on function public.lsa_own_near(double precision, double precision, double precision) from public;
grant execute on function public.lsa_own_near(double precision, double precision, double precision) to anon, authenticated, service_role;
