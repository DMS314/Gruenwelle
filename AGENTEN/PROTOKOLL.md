# Protokoll der Agentenläufe
Neueste zuerst. Einträge: Datum · Auftrag · PR · Ergebnis · im Auto prüfen

## 24.12.2026 · A1 Automatische Testprüfung (Probelauf)
- Neu: `node tests/alle.mjs` führt alle Tests aus, Workflow „Tests“ macht das bei jedem PR. Eine Testversion wird nur gebaut, wenn alle Tests bestehen.
- Neuer Test `t_testversion.cjs`: Trennung von Live-App und Testversion (Speicher, gesperrte Serverfunktionen, Zwischenspeicher).
- Gefunden und behoben: `t_ankunft.cjs` und `t_fahrtprotokoll.cjs` meldeten Fehler nur als Text, nicht als Fehlschlag.
- Gegenprobe: vier absichtlich eingebaute Fehler wurden alle erkannt.
- App selbst unverändert, im Auto nichts zu prüfen.
