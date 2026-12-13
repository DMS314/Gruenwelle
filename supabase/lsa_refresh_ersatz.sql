-- Grünwelle · Ersatz-Aufruf für lsa-refresh (13.12.2026). Im Supabase-SQL-Editor komplett ausführen.
-- Anlass: In etwa 5 % der Minuten meldet net._http_response für lsa-refresh einen Timeout nach 30 s, angeblich in der DNS-Auflösung.
-- Die Funktions-Logs zeigen aber: lsa-refresh lief in diesen Minuten durch und schrieb den frischen Stand, nur dauerte es 31–38 s
-- (pg_net bricht nach 30 s ab und trägt die Zeit fälschlich als „DNS time“ ein). Der Stand kam dann also spät, nicht gar nicht.
-- Ursache (gemessen mit lsa-refresh v9, PR #71): Die Mobilithek hält eine Anfrage fest, bis der Stand der neuen Minute fertig ist,
-- manchmal bis etwa 38 s nach der vollen Minute. Langsame Läufe bringen also den frischen Stand; das ist nicht zu beschleunigen.
-- Deshalb wartet pg_net beim Hauptjob 55 s statt 30 s (keine falschen Timeouts mehr, Abschnitt 3).
-- Ein zweiter Job wartet 45 s und ruft lsa-refresh nur dann auf, wenn in dieser Minute noch kein neuer Stand der Stadt in lsa_prog
-- steht. Er hilft, wenn lsa-refresh trotz Wiederholungen nur den alten Stand bekam (Mobilithek verspätet). Bei :45 ist auch ein
-- langsamer erster Aufruf fertig, doppelte Abrufe gibt es damit praktisch nicht mehr (bei :35 kam das vor; harmlos dank lsa_kurz s. u.).
-- Damit ein doppelt geschriebener Stand die Kurzfrist-Statistik (lsa_q) nicht doppelt zählt, wertet lsa_kurz jeden pub nur einmal aus.

-- 1) lsa_kurz: jeden Stand (pub) nur einmal auswerten
create table if not exists public.lsa_kurz_pub (pub timestamptz primary key, at timestamptz not null default now());
alter table public.lsa_kurz_pub enable row level security;

create or replace function public.lsa_kurz(p jsonb, p_pub timestamptz)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare n_q int := 0; n_fc int := 0;
begin
  -- Schon ausgewertet (zweiter Aufruf mit demselben Stand): nichts zählen, nichts löschen
  insert into lsa_kurz_pub(pub) values (p_pub) on conflict (pub) do nothing;
  if not found then return jsonb_build_object('q', 0, 'fc', 0, 'dup', true); end if;
  delete from lsa_kurz_pub where pub < now() - interval '1 day';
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

-- 2) Ersatz-Job: jede Minute, 45 s nach dem Hauptjob, nur wenn der Stand dieser Minute fehlt.
-- now() ist hier der Start des Jobs (volle Minute), max(pub) wird erst nach dem Warten gelesen.
select cron.unschedule('lsa-refresh-ersatz') where exists (select 1 from cron.job where jobname = 'lsa-refresh-ersatz');
select cron.schedule('lsa-refresh-ersatz', '* * * * *', $cron$
  select pg_sleep(45);
  select net.http_post(
    url := 'https://mevgfarshklqbszhtabr.supabase.co/functions/v1/lsa-refresh',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-gw-token', (select decrypted_secret from vault.decrypted_secrets where name = 'gw_token')),
    body := '{"ersatz":true}'::jsonb,
    timeout_milliseconds := 24000)
  where coalesce((select max(pub) from public.lsa_prog), 'epoch'::timestamptz) < date_trunc('minute', now());
$cron$);

-- 3) Hauptjob: pg_net wartet 55 s statt 30 s, damit ein spät gelieferter Stand nicht als Timeout gemeldet wird.
select cron.alter_job((select jobid from cron.job where jobname = 'lsa-refresh'), command := $cron$
  select net.http_post(
    url := 'https://mevgfarshklqbszhtabr.supabase.co/functions/v1/lsa-refresh',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-gw-token', (select decrypted_secret from vault.decrypted_secrets where name = 'gw_token')),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
$cron$);

-- Prüfen:
-- select start_time, status, return_message from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'lsa-refresh-ersatz') order by start_time desc limit 5;
-- select created, status_code, left(content, 80) from net._http_response where content like '%"retry"%' order by created desc limit 10;
