# Protokoll der Agentenläufe
Neueste zuerst. Einträge: Datum · Auftrag · PR · Ergebnis · im Auto prüfen

## 24.12.2026 · C1b Aussehen: Navi-Karte, Routenkarte, Ampelkarte, Legende, Tippflächen [DES]
- Je zwei Varianten gebaut, nach Marcos Dauerregel die empfohlene umgesetzt (Bilder: Projektordner `design/varianten-2412/`).
- Annäherung an die Abbiegung: blauer Balken am unteren Rand statt Fläche hinter dem Text (Alternative: Pfeil-Kachel füllt sich, zu klein).
- Routenkarte: höchstens ein Etikett, keins bei nur einer Route; größere, kontrastreiche Hinweise (Alternative: farbige Schilder, höher).
- Ampelkarte: gleiche Signalgruppen zusammengefasst, Schließen-Kreuz oben. Legende: vier Reiter statt drei Bildschirmlängen (Alternative Ampelkarte: Kennzahlen, passt nur bei gleichen Gruppen).
- Tippflächen in Einstellungen, Karte und Start mindestens 44 px, Knöpfe sehen gleich aus (Alternative: größere Knöpfe, auf SE muss man dann scrollen).
- Test `t_design2412b.cjs`; Aufnahmen auf SE, 15, Pro Max im nachgestellten Browser.
- Im Auto prüfen: ist der Balken vor der Abbiegung gut zu sehen?

## 24.12.2026 · B5 Sperrung/Stau-Fehlalarme per Test abgesichert (Bereichs-Agent Navigation)
- Neuer Test `t_stau_sperrung.cjs` für den Fall Zuckelhäuser Str. (08.12.): Ausweichroute durch dieselbe Sperrung erbt Zeit und Abschnitt; Gegenrichtung, Parallelstraße (40 m) und schon bekannte Sperrung erben nicht; Titel „Stau“/„Sperrung“/„danach Sperrung“.
- Gegenprobe: ein eingebauter Fehler (Abstandsprüfung entfernt) wird erkannt. App-Code unverändert, im Auto nichts zu prüfen.

## 24.12.2026 · B4 Navigation: Neuberechnung ohne Netz (Bereichs-Agent Navigation)
- Vorher: Schlug die Neuberechnung nach Abweichen fehl (kein Netz/Zeitüberschreitung), wiederholte die App alle ~12 s mit neuer Sprachansage, die Anzeige blieb bei „Abseits der Route“.
- Jetzt: Anzeige „Route wird neu berechnet …“, bei Fehlschlag „Keine neue Route gefunden · neuer Versuch“; Wartezeit wächst (12/20/28/36 s…, max. 60 s), Ansage nur einmal; Fehlschläge im Fahrtprotokoll (`reroute`/`fehlgeschlagen`).
- Test `t_reroute.cjs`. Version unverändert.
- Im Auto prüfen: Flugmodus an, absichtlich abbiegen: Anzeige und Ansage wie beschrieben, nach Netz zurück kommt die neue Route.

## 24.12.2026 · A6 Alter der Datendateien (Bereich Debugging/Optimierung)
- Neu: `tools/datenalter.mjs` prüft signals, cameras, parking, roadworks, closures, lsa_status gegen ihr erlaubtes Alter; Workflow „Datenalter“ läuft täglich 7:23 UTC auf `main` und wird rot, wenn ein Job still ausfällt (GitHub mailt das). Alle Dateien sind heute im Rahmen.
- Test `t_datenalter.cjs`. App selbst unverändert, im Auto nichts zu prüfen.
- Hinweis: Der Workflow läuft erst, wenn die Datei per Übernahme in `main` liegt.

## 24.12.2026 · C1a Klare Fehler aus der Bestandsaufnahme (einzeln von Marco freigegeben)
- Stau-Karte und „Noch da?“: Knöpfe unter dem Text, Karte liegt über dem Menü-Griff.
- Menü bei Navigation: Griff bleibt immer über dem Ampelfeld, das offene Menü liegt darüber. Auf schmalen iPhones rückt der Wetterknopf dafür nach rechts.
- Bahnzeile: Ziel wird umbrochen statt abgeschnitten, „Ampel in … m“ steht darunter (Feld bis zu zwei Zeilen höher).
- Rückfragen: Knöpfe rutschen unter die Frage, wenn es eng wird; dunkle Schrift auf Rot; sichtbarer Rand an neutralen Knöpfen.
- Suche: deutsche Ortsarten, unbekannte werden weggelassen. „Alle eigenen löschen“ fragt nach.
- Test `t_design2412.cjs`; Bilder vorher/nachher auf SE, 15, Pro Max, Tag und Nacht (nachgestellter Browser).
- Im Auto prüfen: Bahnzeile und Rückfrage gleichzeitig (Feld wird hoch, bleibt genug Karte sichtbar?), Stau-Karte.

## 24.12.2026 · C1 Design-Bestandsaufnahme (einzeln von Marco freigegeben)
- 26 Ansichten auf iPhone SE, 15 und 15 Pro Max, Tag und Nacht (156 Aufnahmen, Version 24.12.2026 · 2). Gemessen: Abschneiden, Kontrast, Tippflächen, Schriftgrößen.
- Zehn Schwächen gefunden, eingetragen als C1a (Fehler) und C1b (Aussehen).
- Grenzen: nachgestellter Browser statt echter Geräte, kein Straßenhintergrund, Querformat nicht geprüft.
- App unverändert, im Auto nichts zu prüfen.

## 24.12.2026 · A11–A13 Fehler der Fahrt vom 23.12. (einzeln von Marco freigegeben)
- A11 Flackern an 1208007: Die Grün-Wahrscheinlichkeit pendelte um 50 %. Solange sie seit Beginn des Anstiegs nie 80 % erreicht hat, bleibt „Grün in x–y s“ stehen. Nebenwirkung: „Grün noch“ erscheint dort erst, wenn die Stadt sich sicher ist.
- A12 „Rot · noch x–y s“ bleibt stehen, auch wenn der Halt länger dauert als die meisten eigenen (dann mit Erfahrung aus allen Ampeln gemischt).
- A13 Routen-Verlauf (`lsa_hist`) wird bei Serverfehler einmal nach 1,5 s wiederholt; ein Fehler bricht den Rest der Route nicht mehr ab.
- Test `t_fahrt2312.cjs`: am alten Stand 6 Fehler, am neuen keiner. Der Wahrscheinlichkeitsverlauf für A11 ist nachgestellt, das Fahrtprotokoll enthält ihn nicht.
- Im Auto prüfen: Hohentichelnstraße → Torgauer rechts (kein Wechsel zwischen „Grün in“ und „Grün noch“ im Stand), ein langer Halt ab etwa 30 s.

## 24.12.2026 · A1 Automatische Testprüfung (Probelauf)
- Neu: `node tests/alle.mjs` führt alle Tests aus, Workflow „Tests“ macht das bei jedem PR. Eine Testversion wird nur gebaut, wenn alle Tests bestehen.
- Neuer Test `t_testversion.cjs`: Trennung von Live-App und Testversion (Speicher, gesperrte Serverfunktionen, Zwischenspeicher).
- Gefunden und behoben: `t_ankunft.cjs` und `t_fahrtprotokoll.cjs` meldeten Fehler nur als Text, nicht als Fehlschlag.
- Gegenprobe: vier absichtlich eingebaute Fehler wurden alle erkannt.
- App selbst unverändert, im Auto nichts zu prüfen.
