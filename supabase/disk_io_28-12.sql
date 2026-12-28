-- Grünwelle · Disk-IO senken, 28.12.2026: lsa-refresh nur noch alle 2 Minuten (Option 2, Marcos Festlegung vom 19.12. für den Fall einer neuen Disk-IO-Meldung).
-- Im Supabase-SQL-Editor komplett ausführen. Ändert nur den Zeitplan, keine Daten und keine Funktion.
-- Wirkung: halb so viele Schreibläufe (lsa_put). Die Stadt-Prognose gilt ~4,5 Min voraus, ein Stand ist also auch nach 2 Min noch brauchbar,
-- nur im Schnitt 1 Min älter. Die App hält die Stadtdaten bis 180 s für aktuell (cityDown); in der Testversion steigt das auf 240 s, damit der Takt ohne Flackern passt.
-- Der Ersatz-Job (ruft lsa-refresh zusätzlich, wenn der Stand der Minute fehlt) läuft sonst weiter jede Minute und würde den Gewinn zunichte machen: gleicher Takt.

select cron.alter_job((select jobid from cron.job where jobname = 'lsa-refresh'),        schedule := '*/2 * * * *');
select cron.alter_job((select jobid from cron.job where jobname = 'lsa-refresh-ersatz'), schedule := '*/2 * * * *');

-- Prüfen (zeigt alle Jobs mit Takt; lsa-refresh und lsa-refresh-ersatz müssen */2 haben):
select jobname, schedule, active from cron.job order by jobname;

-- Zurück auf jede Minute:
-- select cron.alter_job((select jobid from cron.job where jobname = 'lsa-refresh'),        schedule := '* * * * *');
-- select cron.alter_job((select jobid from cron.job where jobname = 'lsa-refresh-ersatz'), schedule := '* * * * *');
