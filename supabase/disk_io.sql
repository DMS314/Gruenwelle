-- 14.12.2026: Supabase meldete „Disk IO Budget“ fast aufgebraucht (Nano-Instanz, ~406 MB RAM, Swap ~420 MB, Grenze 5 MB/s).
-- Messung: lsa_put erzeugte 83 % des Schreibprotokolls (WAL), vor allem weil es jede Minute alle ~1100 Zeilen von lsa_prog neu schreibt.
-- Diese Tabellen werden jede Minute neu befüllt bzw. sind Zwischenstände der Trefferquoten-Messung: ohne WAL.
-- Folge: Nach einem Absturz der Datenbank sind sie leer; lsa_prog füllt der nächste Minutenlauf, der Messung fehlen ein paar Minuten.
set lock_timeout = '5s';
alter table public.lsa_prog set unlogged;
alter table public.lsa_fc set unlogged;
alter table public.lsa_fc2 set unlogged;
alter table public.lsa_own_fc set unlogged;

-- Cron-Protokolle älter als 7 Tage täglich löschen (cron.job_run_details wuchs um ~6000 Zeilen/Tag).
select cron.schedule('cron-log-aufraeumen', '40 2 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
