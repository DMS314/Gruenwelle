-- Grünwelle · Disk-IO senken, 19.12.2026 (Marco: „1 und 3“). Im Supabase-SQL-Editor komplett ausführen.
-- Befund: ~22 GB Schreibprotokoll durch lsa_put (lsa-refresh, 1×/Min). Größte Verursacher (protokollierte Tabellen):
--   lsa_green_h  8,6 Mio. Änderungen, meist ohne neuen Inhalt  → nur noch schreiben, wenn wirklich ein neuer Grünbeginn dabei ist
--   lsa_stop     1 Mio. Löschen + Neuanlegen (2.458 Haltelinien, ~430×) → nur noch ändern, was sich geändert hat
--   lsa_q        7,1 Mio. Zähler-Änderungen → mehr Platz je Seite (fillfactor), damit Änderungen billiger werden
-- (lsa_fc, lsa_fc2, lsa_own_fc und lsa_prog sind bereits „unlogged“; das war der Teil von Option 3 und ist schon erledigt.)
-- Die Funktion lsa_put wird aus ihrer jetzigen Fassung per Textersetzung geändert; wird eine Stelle nicht gefunden, bricht das Skript ab, ohne etwas zu ändern.

do $do$
declare d text; n text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'lsa_put' and p.pronamespace = 'public'::regnamespace;
  n := d;

  -- 1a) lsa_green_h: Zeile nur anfassen, wenn ein neuer Grünbeginn (≥ 5 s von den vorhandenen entfernt) dazukommt
  n := regexp_replace(n, '\) q\);(\s*)get diagnostics n_green',
    E') q)\n      where exists (select 1 from unnest(excluded.s) z where not exists (select 1 from unnest(lsa_green_h.s) y2 where abs(y2 - z) <= 4));\\1get diagnostics n_green');
  if n = d then raise exception 'lsa_green_h-Stelle nicht gefunden, nichts geändert'; end if;

  -- 1b) lsa_stop: nicht mehr alles löschen und neu anlegen, sondern nur Geändertes aktualisieren, Fehlendes löschen
  d := n;
  n := regexp_replace(n, 'delete from lsa_stop where true;',
    'delete from lsa_stop where id not in (select x.id from jsonb_to_recordset(p_stops) as x(id text));');
  if n = d then raise exception 'lsa_stop-Löschstelle nicht gefunden, nichts geändert'; end if;
  d := n;
  n := regexp_replace(n, 'on conflict \(id\) do nothing',
    E'on conflict (id) do update set grp = excluded.grp, anl = excluded.anl, lat = excluded.lat, lon = excluded.lon, brg = excluded.brg,\n      lanes = excluded.lanes, pos = excluded.pos, turns = excluded.turns, ex = excluded.ex, updated = excluded.updated\n      where (lsa_stop.grp, lsa_stop.anl, lsa_stop.lat, lsa_stop.lon, lsa_stop.brg, lsa_stop.lanes, lsa_stop.pos, lsa_stop.turns, lsa_stop.ex)\n        is distinct from (excluded.grp, excluded.anl, excluded.lat, excluded.lon, excluded.brg, excluded.lanes, excluded.pos, excluded.turns, excluded.ex)');
  if n = d then raise exception 'lsa_stop-Einfügestelle nicht gefunden, nichts geändert'; end if;

  execute n;
end
$do$;

-- 3) Weniger Aufwand je Änderung: Platz in den Seiten lassen (wirkt für neu beschriebene Seiten) und früher aufräumen
alter table public.lsa_q       set (fillfactor = 70, autovacuum_vacuum_scale_factor = 0.02);
alter table public.lsa_green_h set (fillfactor = 80, autovacuum_vacuum_scale_factor = 0.02);
alter table public.lsa_stop    set (fillfactor = 80);
alter table public.lsa_own     set (fillfactor = 70);

-- Prüfen: zwei Minuten warten, dann sollten die Zähler kaum noch steigen:
-- select relname, n_tup_upd, n_tup_ins, n_tup_del from pg_stat_user_tables where relname in ('lsa_green_h','lsa_stop','lsa_q');
-- (zweimal im Abstand von 10 Minuten abfragen und vergleichen; vorher lsa_green_h ~ +8.000 Änderungen pro Stunde).
-- Und: select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'lsa-refresh') order by start_time desc limit 3;  → Status „succeeded“.
-- Rückweg: Die frühere lsa_put-Fassung steht in supabase/functions bzw. Git-Verlauf (lsa_qualitaet.sql, lsa_kurz.sql, lsa_richtung.sql).
