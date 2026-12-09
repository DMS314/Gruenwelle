-- Grünwelle · Prognose an mehr Ampeln (09.12.2026): Qualität der Stadt-Prognose auf kurze Sicht messen.
-- Bisher (lsa_qualitaet.sql) misst lsa_put nur Vorhersagen 90–240 s im Voraus und nur für „scharfe“ Gruppen. Die App bekommt die
-- Prognose aber meist 30–90 s vor dem Wechsel. Neu: lsa-refresh merkt sich jede Minute je Gruppe den ersten Grünbeginn 60–120 s im Voraus,
-- wenn er klar angesagt ist (Wahrscheinlichkeit steigt in höchstens 6 s von ≤ 0,2 auf ≥ 0,8) – auch bei sonst unscharfen Gruppen
-- (verkehrsabhängig, abends/nachts). Eine Minute später wird er mit dem Grünbeginn der dann aktuellen Prognose verglichen (±60 s).
-- Ergebnis je Gruppe und Tag in lsa_q: ns/s3/s10 = kurze Vorhersagen und davon höchstens 3 bzw. 10 s daneben; nz/z3/z10 = davon
-- die aus unscharfen Gruppen. lsa_near liefert sie (7 Tage) als sn/s3/s10/zn/z3/z10. Abwärtskompatibel: alte App ignoriert die Felder,
-- lsa_put bleibt unverändert, die neue Funktion lsa_kurz ruft lsa-refresh getrennt auf (Fehler dort stören den Abruf nicht).

create table if not exists public.lsa_fc2 (grp text not null, pub timestamptz not null, t timestamptz not null, fz boolean not null default false);
create index if not exists lsa_fc2_t on public.lsa_fc2 (t);
alter table public.lsa_fc2 enable row level security;
alter table public.lsa_q add column if not exists ns int not null default 0;
alter table public.lsa_q add column if not exists s3 int not null default 0;
alter table public.lsa_q add column if not exists s10 int not null default 0;
alter table public.lsa_q add column if not exists nz int not null default 0;
alter table public.lsa_q add column if not exists z3 int not null default 0;
alter table public.lsa_q add column if not exists z10 int not null default 0;

-- p = [{g: Gruppe, fs: Grünbeginn 60–120 s voraus (Unix-s) oder null, fz: 1 = Gruppe unscharf, gs: [alle Grünbeginne der aktuellen Prognose (Unix-s)]}]
create or replace function public.lsa_kurz(p jsonb, p_pub timestamptz)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare n_q int := 0; n_fc int := 0;
begin
  with x as (
    select * from jsonb_to_recordset(p) as x(g text, fs float8, fz int, gs jsonb)
  ), g as (
    select x.g as grp, to_timestamp(e::float8) as t from x, jsonb_array_elements_text(coalesce(x.gs, '[]'::jsonb)) as e
  ), ev as (   -- nur Gruppen, die die Stadt gerade liefert (fehlt eine Gruppe ganz, ist das eine Lücke, kein Prognosefehler)
    select f.grp, f.fz,
      (select min(abs(extract(epoch from g.t - f.t))) from g where g.grp = f.grp and g.t between f.t - interval '60 seconds' and f.t + interval '60 seconds') as err
    from lsa_fc2 f where f.t >= p_pub and f.t < p_pub + interval '60 seconds' and f.grp in (select x.g from x)
  ), agg as (
    select grp, count(*) as ns, count(*) filter (where err <= 3) as s3, count(*) filter (where err <= 10) as s10,
      count(*) filter (where fz) as nz, count(*) filter (where fz and err <= 3) as z3, count(*) filter (where fz and err <= 10) as z10
    from ev group by grp
  )
  insert into lsa_q(grp, day, ns, s3, s10, nz, z3, z10)
  select grp, (p_pub at time zone 'Europe/Berlin')::date, ns, s3, s10, nz, z3, z10 from agg
  on conflict (grp, day) do update set ns = lsa_q.ns + excluded.ns, s3 = lsa_q.s3 + excluded.s3, s10 = lsa_q.s10 + excluded.s10,
    nz = lsa_q.nz + excluded.nz, z3 = lsa_q.z3 + excluded.z3, z10 = lsa_q.z10 + excluded.z10;
  get diagnostics n_q = row_count;
  delete from lsa_fc2 where t < p_pub or pub = p_pub;
  insert into lsa_fc2(grp, pub, t, fz)
  select x.g, p_pub, to_timestamp(x.fs), coalesce(x.fz, 0) = 1 from jsonb_to_recordset(p) as x(g text, fs float8, fz int)
  where x.fs is not null and to_timestamp(x.fs) >= p_pub + interval '60 seconds' and to_timestamp(x.fs) < p_pub + interval '120 seconds';
  get diagnostics n_fc = row_count;
  return jsonb_build_object('q', n_q, 'fc', n_fc);
end $function$;
revoke all on function public.lsa_kurz(jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.lsa_kurz(jsonb, timestamptz) to service_role;

-- lsa_near wie bisher, zusätzlich die Kurzfrist-Qualität je Gruppe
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
  qq as (select grp, sum(n)::int as qn, sum(ok3)::int as q3, sum(ok10)::int as q10,
                sum(ns)::int as sn, sum(s3)::int as s3, sum(s10)::int as s10, sum(nz)::int as zn, sum(z3)::int as z3, sum(z10)::int as z10
         from lsa_q where day > current_date - 7 and grp in (select grp from c) group by grp)
  select jsonb_build_object(
    'now', (extract(epoch from now()) * 1000)::bigint,
    'pub', (select max(pub) from lsa_prog),
    'updated', (select (extract(epoch from max(updated)) * 1000)::bigint from lsa_prog),
    'source', 'Stadt Leipzig, Verkehrs- und Tiefbauamt; BMVI / MDM (Daten verändert), https://mobilithek.info',
    'signals', coalesce((select jsonb_agg(jsonb_build_object(
        'grp', c.grp, 'anl', anl, 'name', name, 'lat', lat, 'lon', lon, 'brg', brg, 'lanes', lanes, 'pos', pos, 'turns', turns, 'ex', ex,
        'd', round(d), 'state', state, 'cycle', cycle,
        'base', (extract(epoch from base) * 1000)::bigint, 'end', (extract(epoch from ends) * 1000)::bigint, 'v', v,
        'qn', qq.qn, 'q3', qq.q3, 'q10', qq.q10, 'sn', qq.sn, 's3', qq.s3, 's10', qq.s10, 'zn', qq.zn, 'z3', qq.z3, 'z10', qq.z10
      ) order by d) from c left join qq on qq.grp = c.grp, q where d <= q.r), '[]'::jsonb)
  );
$function$;

-- Auswertung (nach ein paar Stunden): kurze gegen lange Sicht, alle Gruppen der letzten 7 Tage
-- select count(*) filter (where n >= 30) as lang_n, count(*) filter (where n >= 30 and ok10::float / n < 0.5) as lang_schlecht,
--        count(*) filter (where ns >= 30) as kurz_n, count(*) filter (where ns >= 30 and s10::float / ns >= 0.75 and s3::float / ns >= 0.5) as kurz_gut,
--        count(*) filter (where n >= 30 and ok10::float / n < 0.5 and ns >= 30 and s10::float / ns >= 0.75 and s3::float / ns >= 0.5) as lang_schlecht_kurz_gut,
--        count(*) filter (where nz >= 20) as unscharf_n, count(*) filter (where nz >= 20 and z10::float / nz >= 0.75 and z3::float / nz >= 0.5) as unscharf_gut
-- from (select grp, sum(n) n, sum(ok10) ok10, sum(ns) ns, sum(s3) s3, sum(s10) s10, sum(nz) nz, sum(z3) z3, sum(z10) z10 from lsa_q where day > current_date - 7 group by grp) t;
