-- Grünwelle · Server 19.12.2026 (Marco: „beim Server 1, 2, 3 umsetzen“). Im Supabase-SQL-Editor komplett ausführen.
-- 1) lsa-eigen läuft nicht mehr zeitgleich mit lsa-refresh (:00 und :45), sondern versetzt: Minuten 3,13,23,… plus 20 s Pause.
-- 3) lsa_near liest die 7-Tage-Qualität aus einer kleinen Zwischentabelle lsa_q7 (alle 10 Min. neu gerechnet) statt jedes Mal 18.000 Zeilen zu summieren.
-- (2 = Wiederholung bei Fehler steckt in der App, PR #85.)

-- ===== 3) Zwischenspeicher lsa_q7 =====
create table if not exists public.lsa_q7 (
  grp text primary key, qn int, q3 int, q10 int, sn int, s3 int, s10 int, zn int, z3 int, z10 int
);
alter table public.lsa_q7 enable row level security;   -- nur über lsa_near (security definer) lesbar

create or replace function public.lsa_q7_refresh() returns void language sql security definer set search_path = public as $$
  with a as (
    select grp, sum(n)::int qn, sum(ok3)::int q3, sum(ok10)::int q10, sum(ns)::int sn, sum(s3)::int s3, sum(s10)::int s10,
           sum(nz)::int zn, sum(z3)::int z3, sum(z10)::int z10
    from lsa_q where day > current_date - 7 group by grp),
  u as (insert into lsa_q7 select * from a
        on conflict (grp) do update set qn=excluded.qn,q3=excluded.q3,q10=excluded.q10,sn=excluded.sn,s3=excluded.s3,
          s10=excluded.s10,zn=excluded.zn,z3=excluded.z3,z10=excluded.z10)
  delete from lsa_q7 where grp not in (select grp from a);
$$;
revoke all on function public.lsa_q7_refresh() from public, anon, authenticated;

select public.lsa_q7_refresh();   -- einmal füllen

select cron.unschedule('lsa-q7') where exists (select 1 from cron.job where jobname = 'lsa-q7');
select cron.schedule('lsa-q7', '7-59/10 * * * *', 'select public.lsa_q7_refresh()');

-- Neue lsa_near: gleiche Antwort wie bisher, nur qq aus lsa_q7 (alte Fassung zur Rückkehr unten als Kommentar)
create or replace function public.lsa_near(p_lat double precision, p_lon double precision, p_r double precision default 1500)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with q as (select least(greatest(coalesce(p_r, 1500), 50), 3000) as r),
  c as (
    select s.*, p.name, p.state, p.cycle, p.base, p.ends, p.v, p.pub, p.updated,
      6371000 * sqrt(power(radians(s.lon - p_lon) * cos(radians((s.lat + p_lat) / 2)), 2) + power(radians(s.lat - p_lat), 2)) as d
    from lsa_stop s join lsa_prog p on p.grp = s.grp, q
    where s.lat between p_lat - q.r / 111000.0 and p_lat + q.r / 111000.0
      and s.lon between p_lon - q.r / 69000.0 and p_lon + q.r / 69000.0
  ),
  qq as (select * from lsa_q7 where grp in (select grp from c))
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
$$;

-- ===== 1) lsa-eigen versetzen =====
select cron.unschedule('lsa-eigen') where exists (select 1 from cron.job where jobname = 'lsa-eigen');
select cron.schedule('lsa-eigen', '3-59/10 * * * *', $cron$
  select pg_sleep(20);
  select net.http_post(
    url := 'https://mevgfarshklqbszhtabr.supabase.co/functions/v1/lsa-eigen',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-gw-token', (select decrypted_secret from vault.decrypted_secrets where name = 'gw_eigen_token')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$cron$);

-- Prüfen: select jsonb_array_length(lsa_near(51.34,12.38,600)->'signals');  select count(*) from lsa_q7;
-- Zurück (falls nötig): lsa_near-Fassung mit "qq as (select grp, sum(n)... from lsa_q where day > current_date - 7 ...)" aus supabase/lsa_qualitaet.sql / Git-Verlauf.
