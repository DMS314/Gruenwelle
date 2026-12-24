# Regeln für selbstständige Agentenläufe (Stand 24.12.2026)

## Dauerregel (Marco, 24.12.2026)
„Ab jetzt setze immer die empfohlene Option selbstständig um.“ Das heißt:
- Gibt es mehrere Wege, wählt der Agent den, den er empfiehlt, baut ihn in die Testversion und berichtet danach kurz mit Bild: was gewählt wurde und welche Alternative es gab. Keine Karte dafür.
- Fragen nur noch, wenn etwas nicht rückgängig zu machen ist, Geld kostet, Daten oder Funktionen verschwinden, oder der Schritt unten verboten ist.
- Live-App weiterhin nur nach „Übernehmen“. Ausdrückliche Entscheidungen von Marco gelten weiter, auch gegen eine Empfehlung (Zeitleiste gestoppt, Anzeigeregeln der Prognose, „so lassen“-Entscheidungen).

## Bereiche (Marco, 24.12.2026)
Jeder Bereich hat einen eigenen Thread und bearbeitet nur Aufträge mit seinem Kürzel in `AUFTRAEGE.md`.

| Kürzel | Bereich | Gehört dazu |
| --- | --- | --- |
| [DES] | Design, Regeln, Auftragsliste | Aussehen, Lesbarkeit, Bildschirmgrößen; pflegt diese Datei und bündelt die Übernahme in die Live-App |
| [NAV] | Navigation | Route, Neuberechnung, Ansagen, Spuren, Stau und Sperrungen, Suche und Ziele |
| [AMP] | Ampelprognose und ÖPNV | Stadt-Prognose, Lernen, Anzeige der Zeiten, Bahn und Bus, Auswertung der Fahrtprotokolle |
| [OPT] | Debugging und Optimierung | Fehlersuche, Tests, Ladezeit, Akku, Speicher, Offline, Datenjobs |
| [NEU] | Neue Funktionen | sinnvolle neue Funktionen suchen und einbauen |

- Findet ein Bereich etwas für einen anderen, trägt er es mit dessen Kürzel in die Liste ein und baut es nicht selbst.
- Berührt ein Auftrag zwei Bereiche, baut der Bereich, dessen Verhalten sich ändert. Reine Optik gehört zu [DES].
- Vor dem Start: `git fetch`, neuesten Stand von `entwicklung` holen, offene PRs ansehen. Vor dem Zusammenführen noch einmal: `entwicklung` einmergen, fremde Änderungen erhalten, alle Tests erneut laufen lassen, erst bei Grün mergen.
- `AUFTRAEGE.md` und `PROTOKOLL.md`: nur eigene Zeilen ändern bzw. einen Eintrag ergänzen. Bei Konflikt beide Seiten behalten.

## Ablauf
1. Ein Lauf = ein Auftrag aus `AGENTEN/AUFTRAEGE.md` (oberster offener Punkt mit dem Kürzel des eigenen Bereichs), höchstens 2 Pull Requests.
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
- Ein ganz neuer Look (anderer Stil, neues Logo). Varianten innerhalb des Comic-Stils und neue Funktionen baut der Agent nach der Dauerregel in die Testversion; neue Funktionen, die Daten teilen, Kosten verursachen oder beim Fahren ablenken können, vorher fragen.
- Ampelprognose: Verbesserungen darf [AMP] nach der Dauerregel in der Testversion bauen, wenn Fahrtprotokolle oder gemessene Daten sie belegen (Zahl vorher/nachher im Protokoll). Vorher fragen, wenn eine von Marco festgelegte Anzeigeregel gelockert würde (10.12.: Stadt-Sekunden nur ab 80 % Treffern auf 10 s, Gelerntes nie als Sekunden; 18.12.: Spannen).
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
