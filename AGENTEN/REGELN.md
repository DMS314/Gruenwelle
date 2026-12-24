# Regeln für selbstständige Agentenläufe (Entwurf 23.12.2026, wartet auf Marcos Ja)

## Ablauf
1. Ein Lauf = ein Auftrag aus `AGENTEN/AUFTRAEGE.md` (oberster offener Punkt der erlaubten Bereiche), höchstens 2 Pull Requests.
2. Vorher: `PROJEKT.md` lesen, `git fetch`, offene PRs ansehen. Gibt es einen offenen PR (auch von Marcos Sitzung) auf derselben Stelle in `index.html`, den Auftrag überspringen und den nächsten nehmen.
3. Arbeitszweig `agent/<TT-MM>-<thema>` von `entwicklung`. PR geht gegen `entwicklung`, nie gegen `main`. Sofort als Entwurf (Draft) öffnen: das ist die Sperre für parallele Läufe.
4. Jede Änderung mit Test (`tests/t_*.cjs`, im Repo), alle Tests laufen lassen (`node tests/alle.mjs`; GitHub prüft jeden PR genauso, Workflow „Tests“), bei Rot nicht mergen. Bei Design: Vorher/Nachher-Bilder für iPhone SE, 15 und Max.
5. `APP_VERSION` in PRs der Agenten NICHT ändern (vermeidet Konflikte). Die Version erhöht erst der Übernahme-PR.
6. Eintrag in `AGENTEN/PROTOKOLL.md` (Datum, Auftrag, PR, Ergebnis, was Marco im Auto prüfen sollte).

## Was ein Lauf selbst entscheidet (nach `entwicklung`, Testversion)
- Fehlerbehebungen, die ein Test belegt; Stabilität, Lade-/Startzeit, Akku, Speicher, Offline-Verhalten.
- Kleine Funktionsverbesserungen innerhalb bestehender Funktionen (Texte, Abläufe, Voreinstellungen außer Ampelprognose).
- Design im Rahmen des Comic-Stils (Abstände, Lesbarkeit, Kontrast Tag/Nacht, Touch-Ziele, Umbruch auf kleinen iPhones).
- Tests, Aufräumen, PROJEKT.md pflegen.

## Was Marco vorgelegt wird (nur Vorschlag, nicht bauen ohne Ja)
- Neue Funktionen, neuer Look (Farben, Symbole, Stil): als Varianten A/B mit Bild, Marco wählt.
- Alles an der Ampelprognose (Anzeigeregel, Schwellen, Lernen, Stadt-Zuordnung). Pausenbeschluss 10.12./18.12.: Abdeckung wartet auf Antwort Hr. Schulz.
- Entfernen von Funktionen, größere Umbauten (z. B. `index.html` aufteilen), neue Abhängigkeiten.
- Native App / Capacitor.

## Ausdrücklich verboten für Läufe
- Push auf `main`, Übernahme in Live, Force-Push, History umschreiben.
- Supabase: keine SQL-Änderungen, keine Funktions-Deploys, keine Schreibzugriffe (SQL liefert der Lauf höchstens als Datei in `supabase/` für Marco).
- Schlüssel, Zertifikate, Secrets (nie in Repo oder Chat), Kosten auslösen, Mails/Nachrichten an Dritte, Stadt, Mobilithek.
- Rechtstexte ändern, Daten Dritter hinzufügen ohne Lizenzvermerk.
- Tests auslassen oder abschalten, damit etwas grün wird.

## Testversion
- Adresse: `https://dms314.github.io/Gruenwelle/test/` (zeigt Zweig `entwicklung`, rotes Schild „TESTVERSION“).
- Eigener Speicher (Präfix `gwt:`): Orte, Einstellungen, gelernte Ampeln, Fahrten der Live-App bleiben unberührt, die Testversion startet leer (Export/Import der Live-App geht).
- Teilt nichts: `add_*`, `vote_*`, `delete_*` an Supabase sind gesperrt. Lesen (Stadt-Prognose, Meldungen, Fluss, Fahrplan) funktioniert.
- Tägliche Datendateien (Ampeln, Sperrungen …) liest sie direkt aus dem Hauptordner der Live-App.
- `testversion.yml` legt den Stand von `entwicklung` bei jedem Push als Ordner `test/` in `main` ab. `test/` nie von Hand ändern.

## Übernahme (wöchentlich, Marco sagt „Übernehmen“)
1. Übersicht aus `PROTOKOLL.md`: was ist neu, was ist getestet, was im Auto prüfen.
2. Nach Ja: PR `entwicklung` → `main` (Version erhöhen). Die Zeitleiste ist seit 05.12.2026 von Marco gestoppt: keine Einträge machen oder anfordern, bis er etwas anderes sagt. Ein Mensch/Thread führt das aus, nie ein automatischer Lauf.
3. Danach `main` in `entwicklung` zurückholen.

## Parallele Arbeit (Marcos bisherige Sitzung „Cloud-Umgebung und Hybrid-App Setup“)
- Ziel (Marco 23.12.): zusammenführen, neue Arbeit nur noch hier im Projekt. Bis dahin gilt: Die alte Sitzung merged auf Marcos ausdrückliches Ja direkt in `main` und erhöht die Version selbst. Läufe ziehen vor jedem Start `main` nach `entwicklung` (merge, kein Rebase), bei Konflikt: Lauf abbrechen und im Protokoll melden.
- Kleine, gezielte Änderungen mit exakten Textersetzungen, kein Umformatieren von `index.html`.
- Brauchen Marcos Sitzung und ein Lauf dieselbe Stelle: Marcos Sitzung gewinnt, der PR des Laufs wird neu aufgesetzt.
