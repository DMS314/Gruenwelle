-- Grünwelle · Option B, Teil 2 (09.12.2026): Zugang und Zeitplan für die Edge Function lsa-eigen.
-- Im Supabase-SQL-Editor komplett ausführen. Legt ein zufälliges Token im Vault an (niemand muss es sehen),
-- eine Prüffunktion für die Edge Function und den Cron-Job alle 10 Minuten. Ändert nichts Bestehendes.

-- 1) Zufälliges Token im Vault (nur einmal)
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'gw_eigen_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'gw_eigen_token', 'Token für Edge Function lsa-eigen (Cron)');
  end if;
end $$;

-- 2) Prüffunktion: die Edge Function fragt, ob der mitgeschickte Token stimmt (nur Service-Rolle)
create or replace function public.lsa_eigen_auth(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p, '') <> '' and exists (select 1 from vault.decrypted_secrets where name = 'gw_eigen_token' and decrypted_secret = p);
$$;
revoke all on function public.lsa_eigen_auth(text) from public, anon, authenticated;
grant execute on function public.lsa_eigen_auth(text) to service_role;

-- 3) Cron-Job alle 10 Minuten (ersetzt einen gleichnamigen, falls vorhanden)
select cron.unschedule('lsa-eigen') where exists (select 1 from cron.job where jobname = 'lsa-eigen');
select cron.schedule('lsa-eigen', '*/10 * * * *', $cron$
  select net.http_post(
    url := 'https://mevgfarshklqbszhtabr.supabase.co/functions/v1/lsa-eigen',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-gw-token', (select decrypted_secret from vault.decrypted_secrets where name = 'gw_eigen_token')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$cron$);

-- Prüfen nach 10–20 Minuten:
-- select status, count(*) from lsa_own group by status;
-- select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'lsa-eigen') order by start_time desc limit 3;
