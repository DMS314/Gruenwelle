# Auftragsliste für Agentenläufe

Reihenfolge = Priorität. Marco ändert/streicht/ergänzt; neue Wünsche am Ende anhängen. Quelle: PROJEKT.md, Projektspeicher (Stand 19.12.), Code `main` vom 23.12. (· 1).
Kürzel nach der Nummer = zuständiger Bereich (siehe `REGELN.md`).
Status: [ ] offen · [~] begonnen · [x] fertig · [M] braucht Marco.

## A. Fehler und Stabilität (zuerst)
- [x] A1 (24.12.) Tests als Prüfung: Workflow, der bei jedem PR alle `tests/t_*.cjs`/`.mjs` ausführt und rot meldet. (Voraussetzung für alles Weitere.)
- [~] A2 [OPT] (26.12.: `t_stau`, `t_stau_tippen` dazu, laufen mit `geojson-vt@3`/`vt-pbf@3`; jetzt 15 von 45 aus der alten Sammlung, 30 Browser-Tests insgesamt) Alte Browser-Tests: 13 von 45 grün in `tests/browser/` (Workflow „Browser-Tests“). Die 12 mit Fehlschlägen eingeordnet (kein belegter App-Fehler gefunden):
  - Anzeigewortlaut/-regeln seit dem Test geändert (Absicht: Tendenz statt Sekunden 10.12., Rückstau-Text, Spannen-Texte PR 84/85, Sekunden seit 24.12. wieder sichtbar): `t_anzeigeregel`, `t_nachtunbekannt`, `t_rueckfall`, `t_rueckstau`, `t_spanne`. Erwartungen neu festlegen, gehört zum Bereich Ampelprognose.
  - Grünpfeil-/Tastenlogik seit 03.12. geändert (Taste bei Grünpfeil verworfen, eigene Abbiegeampel): `t_eigen`. Ebenso Ampelprognose. (26.12. [AMP]: `t_eigen` nach `tests/browser/` geholt, Erwartungen auf den heutigen Stand gebracht: Halt+Taste bei Stadt-Rot = Grünpfeil, eigene Abbiegeampel nach der 2. Durchfahrt bei Stadt-Rot, alle 13 Prüfungen grün. Alle Ampel-Browser-Tests aus A2 [AMP] sind damit grün, 28 von 28 im Lauf.)
  - Fahrplan kommt in der Testumgebung nicht an („Fahrplan noch nicht verfügbar“, Quelle raw.githubusercontent.com ist gesperrt): `t_bahn`, `t_bahnvoraus`, `t_bus`. Mit nachgestelltem Fahrplan statt Netz neu aufsetzen.
    - 30.12. [AMP]: feste Beispielkachel `tests/fixtures/fahrplan/v2/` (Kachel 2567_414, Stand 30.12.2026, Uhr fest auf Di 05.01.2027). Damit laufen jetzt `tests/browser/t_bahn.js` (Erwartung an die Regel seit 22.12. angepasst: Plan-Bahn ohne Echtzeit → Zeile „Plan“, kein „Bahn kommt“) und `t_bahn_richtung.js`. `t_bahnvoraus` entfällt (Funktion seit PR #189 weg). `t_bus` und `t_steig` offen. Hinweis: Die Kachel gilt nur für die feste Uhr, sie muss nicht erneuert werden.
  - Test liest echte Tagesdaten statt fester Beispieldaten (Zahl der einseitigen Sperrungen ändert sich): `t_wende`; `t_wende.cjs` (B4) deckt das schon ab, alter Test kann entfallen.
  - `t_umbruch` (24.12. neu geschrieben, jetzt grün in `tests/browser/`): Der alte Test maß mit `scrollHeight` und schlug schon bei 1–3 px Schriftunterschied an. Neu wird der sichtbare Text gegen den Rahmen gemessen, Startseite geschlossen; auf SE und Max ist nichts abgeschnitten (Bild geprüft). Ein absichtlich zu niedriges Feld wird erkannt.
  - `t_mehrampeln`: geklärt (30.12. [AMP]): kein Fehler, seit 18.12. (Weg D) gibt es bei schlechter kurzer Sicht nur die Spanne statt Sperre; Erwartung angepasst, Test grün.
  - 20 brechen vor dem Test ab (fehlende Hilfsdateien oder Module `geojson-vt`, `lib.json`): `t_stau`, `t_stau_tippen`, `t_sperrung`, `t_schilder`, `t_flow*`, `t_steig`, `t_rt`, `t_fein`, `t_gruen`, `t_dir`, `t_diag`, `t_arr`, `t_bahn_richtung`, `t_fahrt1012`, `t_rueck`, `t_ziel`, `t_routeschnell`: Hilfsdateien aus dem Projektordner nachziehen oder neu schreiben.
  - Folge: Es gibt keinen Befund, der vor dem nächsten „Übernehmen“ behoben sein müsste. Unsicher bleibt nur der Block der 20 nicht ausführbaren Tests.
- [x] A3 [AMP] (26.12.: alle drei seit PR #65 im Code, jetzt durch `t_a3_fahrt1012.cjs` abgesichert) Fehler aus Fahrt 10.12. nachprüfen, ob behoben: Geister-Durchfahrten abseits der Route, Kreuzungs-Doppelknoten sperrt Gruppe, Richtung von Route. Je Fall Test + Fix.
- [x] A4 [OPT] (24.12.) Service Worker geprüft, kein Fehler gefunden. Test `t_sw.cjs` sichert: Offline-Start, Update-Vorrang, 404 ersetzt nichts, Trennung Live/Test. Echtes Gerät (Flugmodus, Homebildschirm-App) bleibt Marcos Prüfung.
- [x] A5 [OPT] (24.12.) Ladestellen durchgesehen: fast alle hatten Zeitgrenze und Anzeige. Lücke geschlossen: fällt nur Baustellen- oder Sperrdatei aus, bleibt der letzte Stand der anderen erhalten (vorher gingen deren Sperrungen verloren) + Hinweis in den Einstellungen; „Keine Route gefunden: kein Netz“.
- [x] A6 [OPT] (24.12.) Datenjobs: `tools/datenalter.mjs` + Workflow „Datenalter“ (täglich, rot bei zu alten Dateien). Fahrplan (Zweig `fahrplan`) und mobile.json (abgeschaltet) nicht erfasst.
- [ ] A7 [AMP] Fahrtprotokoll-Auswertung: neue Protokolle (Marco legt sie ab) nach festem Schema auswerten, Fehler in A-Liste eintragen.

- [x] A8 (24.12., Nachtfahrt 00:36 ausgewertet, alles wie gewollt) Aus Marcos bisheriger Sitzung (Version 23.12. · 1, „Nachtfragen“, im Auto ungetestet): Auswertung des nächsten Nachtfahrt-Protokolls: standen alle unsicheren Ampeln in der Liste „Waren diese Ampeln aus?“, stimmt „Rot · noch x–y s“ beim Warten, Rückstau nachts aus/tagsüber ≤ 300 m, Bahnzeile ohne Flackern. Protokoll liefert Marco.
- [x] A9 (Marco 24.12.: so lassen) Regel „14 Tage keine Nachfrage nach ‚aus‘“ wurde in der alten Sitzung ohne ausdrückliche Absprache eingebaut: Marco bestätigt oder ändert. Fahrt 24.12.: 4 von 16 Ampeln deshalb nicht gefragt.
- [ ] A10 [AMP] Bahn/Bus ohne echte Echtzeitmeldung wird als „Plan“ geführt (22.12. · 4): an weiteren Protokollen gegenprüfen. (26.12.: Linie 4 hat in 28 Protokollen bei 7 von 7 Auftritten nur den Platzhalter „Halt 0, Verspätung 0“, nie echte Daten; Linie 14 4 von 5, Linie 15 2 von 6. Platzhalter wird richtig als „Plan“ geführt.)
- [x] A11 (24.12., live · 2) Fahrt 23.12. (Version · 1): Signalgruppe 1208007 flackert an der Haltelinie alle 5 s zwischen „Grün in 1–43 s“ und „Grün noch 5 s“.
- [x] A12 (24.12., live · 2) Fahrt 23.12.: „Rot · noch 5–80 s“ fiel nach 27 s auf „du wartest“ zurück, obwohl noch 29 s Rot.
- [x] A13 (24.12., live · 2) Fahrt 23.12.: `lsa_hist` lief beim Start zweimal in Zeitüberschreitung; Wiederholung wie bei `lsa_near` einbauen.
- [x] A14 [AMP] (24.12., Marco: gelernte Sekunden dürfen sichtbar bleiben; bei jedem Protokoll Trefferquote mitzählen) Drei Anzeigen „ca. Grün in x s“ stammten aus Gelerntem, das widerspricht Anzeigeregel A vom 10.12. (Gelerntes nie als Sekunden). Prüfen, ob Fehler; Prognoselogik nur mit Marco.
- [M] A15 [AMP] Stufe „Eher Grün 60–75 %“ stimmte nur 2 von 6 Mal (kleine Stichprobe), weiter beobachten. (24.12. [AMP]: mit allen Protokollen 4 von 9 = 44 %, nicht signifikant, neu rechnen ab ~20 Fällen.)
- [M] A16 [AMP] Dasselbe Pendeln um 50 % ist auch bei Gruppen möglich, für die nur der nächste Wechsel gezeigt wird (`cEvt`, „nur nächster Wechsel“). Bisher in keinem Protokoll gesehen, deshalb nicht geändert.
- [M] A18 [AMP] (24.12., Prager/Naunhofer, Rechtsabbieger OSM 2756398146, Stadt-Gruppe 1557003) Marco stand 50 s im Rückstau bei Rot, die App wählte die Rechtsabbieger-Gruppe, die Grün meldete („Grün noch 23 s“), ohne Rückstau-Hinweis. Idee: Bei Halt > 20 s und Stadt-Grün der gewählten Rechtsabbieger-Gruppe auf die Geradeaus-Gruppe derselben Zufahrt wechseln. Erst bauen, wenn ein zweiter Fall im Protokoll steht oder Marco es will. (Für die Spur Prager/Naunhofer durch A19 überholt: dort gibt es keine Auto-Ampel.)
- [x] A19 [AMP] (24.12., Testversion) Prager/Naunhofer: Marco: auf der Spur nur Fußgängerampel + Zebrastreifen. Liste `FREIE_SPUR` in index.html (Ampel 2756398146, Anfahrt 325° ±45, Route rechts): keine Anzeige, kein Lernen. Weitere Stellen dort ergänzen. Offen: zu welcher Zufahrt die Stadt-Gruppe 1557003 gehört (nur mit Lesezugriff auf Supabase, Rückfrage an Marco).
- [x] A17 [AMP] (24.12., Testversion) Fahrtprotokoll: beim Ereignis `bahn` mitschreiben, ob die Bahnzeile sichtbar war (bisher nur, welche Bahn geprüft wurde).

## B. Funktionsoptimierung
- [ ] B1 [OPT] Start- und Ladezeit messen (Playwright, gedrosselt), größte Posten verkleinern (`index.html` ~460 kB, Fahrplan-Kacheln).
- [x] B2 [OPT] (26.12.) Akku/CPU gemessen (nachgestellt, Software-GL): Startseite 2 % und Simulation 3 % Hauptthread, alle Zeitgeber zusammen unter 10 ms je 15 s. Der JS-Anteil ist kein Akkufresser; was kostet, ist das Zeichnen der Karte (MapLibre, 3D) und der Verkehrsberechnung (siehe Ruckeln 26.12.). Echte Akku-Messung nur auf dem iPhone möglich (Einstellungen > Akku). Idee, nicht gebaut: Bildrate der Karte bei Stillstand senken.
- [x] B3 [OPT] (26.12.) Speicher: `LS.set` verschluckte volle Speicher still (gelernte Daten gingen verloren). Jetzt weichen zuerst die ältesten Fahrtprotokolle (nie das laufende), Fehlschlag wird gezählt, einmal gemeldet; Diagnose zeigt „Speicher (Browser)“ mit Summe und größten Einträgen. Offen: echte Größen auf Marcos iPhone ablesen (Einstellungen > Diagnose).
- [x] B4 [NAV] Navigation: Neuberechnung, Sprachansagen, Wende-Logik an nachgestellten Routen (tools/zeitleiste/route*.json) auf Plausibilität prüfen.
- [x] B5 [NAV] Stau-/Fluss-Routing: Fehlalarme (vgl. Sperrung Zuckelhäuser Str.) per Test absichern.
- [ ] B8 [NAV] (30.12.) Nachtfaktor `ETA_NACHT` (0,8, aus 6 Nachtfahrten einer Strecke) prüfen, sobald weitere Nachtfahrten mit Ereignis `ankunft` vorliegen: `node tools/tomtom_abschnitte.mjs fahrt.json …` zeigt das Verhältnis angezeigt/gefahren. Abweichung > 10 % → Wert anpassen.
- [ ] B9 [NAV] (30.12.) TomTom-Verkehrsdichte gegen echtes Tempo (Marco: Am Schenkberg melde TomTom oft starken Verkehr): braucht eine Fahrt zur Stoßzeit mit Abschnittsprotokoll (`seg`/`segHalt`), Auswertung mit tools/tomtom_abschnitte.mjs. Bisher nur eine ruhige Abendfahrt (65 von 75 Abschnitten frei).
- [M] B10 [NAV] (30.12., bei Marco) Sperrung „Prager Straße“ (Stadtdaten, Vollsperrung bis 08.01.2027, laut Marco nicht mehr vorhanden) der Stadt melden; Regel „befahrene Stadt-Sperrung 14 Tage ignorieren“ ist in der Testversion.
- [ ] B6 [AMP] Bahn/Bus-Hinweis: Trefferquote aus Protokollen messen (Ankunftsschätzung, Platzhalter). (26.12.: erst 3 Kam-Antworten in 28 Protokollen (Bus 70 und 84 „kam“, 74 ohne Antwort), zu wenig für eine Quote; Bahn nie gefragt, weil Marco nicht wartete. Einzelfall Linie 4 25.12. siehe PROTOKOLL.)
- [M] B7 [NEU] Ideen von Marco, noch nicht gebaut: dichter Verkehr/Abstandstipps, Ampeln ohne Daten per Nachbar-Versatz, mobile Kontrollen (keine Quelle), Park+Ride-Belegung. Agent liefert nur Entwurf mit Optionen.

## C. Design
- [x] C1 (24.12., App unverändert) Bestandsaufnahme: Screens (Start, Karte, Navi, Einstellungen, Rückfragen, Ampelkarte) auf iPhone SE/15/Max, Tag und Nacht, Liste der Schwächen (Abschneiden, Kontrast, Touch-Ziele < 44 px, Schriftgrößen).
- [x] C1a (24.12., live · 3) Klare Fehler aus C1 ohne neuen Look:
  - Stau-Karte und Meldungsfrage (`.alert`): Text in schmaler Spalte (SE 54 px, neun Zeilen, unter dem Knopf) → Knöpfe unter den Text.
  - iPhone SE: Menü und Menü-Griff bei Navigation mit Spurempfehlung hinter dem Ampelfeld, Lautstärke nicht erreichbar.
  - Bahnzeile (`#trH .th`): Ziel abgeschnitten, sobald „Ampel in … m“ dabeisteht.
  - Rückfragen (`.bq`): Text auf SE vierzeilig, Weiß auf Rot 3,2:1, neutrale Knöpfe nachts ohne sichtbaren Rand.
  - Suche: „attraction“ ohne deutschen Text (`KIND_TXT`).
  - „Alle eigenen löschen“ (`#delAllReps`) ohne Sicherheitsabfrage.
- [x] C1b (24.12., nur Testversion) Befunde aus C1, die das Aussehen ändern: blaue Annäherungsfüllung läuft durch Text; Routenkarte mit bis zu acht Etiketten und schwachem Kontrast („Verkehr frei“ 2,3:1); Ampelkarte/Legende sehr lang, Schließen nur ganz unten; Tippflächen unter 44 px (Schalter 34, Reiter 37, Kartenknöpfe 40, Menü-Griff 29 breit).
- [x] C1c [DES] (26.12., nur Testversion) Querformat: mit Spurempfehlung wird das untere Feld abgeschnitten, Bahnzeile und Rückfrage sind dann nicht oder nur halb zu sehen (auch schon vor dem 24.12.).
- [x] C2 [DES] (26.12., nur Testversion) Lesbarkeit beim Fahren: Größe/Kontrast von Tempoband, Ampelzeile, Bahnzeile; Varianten A/B als Bild, Marco wählt.
- [x] C3 [DES] (26.12., nur Testversion) Konsistenz im Comic-Stil: Abstände, Ecken, Farben vereinheitlichen (kein neuer Stil).
- [x] C4 [DES] (26.12., nur Testversion) Rückfrage-Dialoge und Meldungen: weniger Text, klarere Knöpfe, auf SE ohne Umbruchfehler.
- [M] C5 [DES] Neue Optik/Symbole/Logo: nur als Vorschlagsbilder.
- [x] C6 [DES] (30.12.) Durchsicht der neuen Ansichten seit dem 26.12. auf iPhone SE und 15: feste Fußleisten in Routenvorschau und Diagnoseblatt, Meldungen unter der Navi-Karte, Kontraste; Einstellungen neu gruppiert, jede Erklärung mit „i“ erreichbar. Nur Testversion.
- [x] C7 [DES] (30.12.) Fahrtansicht mit mehreren Hinweisen: Kartenausschnitt folgt dem wachsenden Feld auch im Stand, Pfeil auf dem SE sichtbar, Meldungen verdecken keine Fragen. Nur Testversion.

## D. Ampelprognose (Abdeckung wartet auf die Stadt)
- [M] D1 [AMP] Wartet auf Antwort Hr. Schulz (Abdeckung ~270/460 Anlagen, Bahnanforderung, fehlende Gruppen). Seit 24.12. gibt es dafür einen eigenen Agenten; was er selbst darf, steht in `REGELN.md`.
- [M] D2 [AMP] Danach neu entscheiden: weiter / kleineres Ziel Navi+Tendenz / Ende.

## F. Neue Funktionen (Agent „Neue Funktionen“)
Fertig (Testversion): F1 Mein Auto, F2 Ankunft senden, F3 Schnellziele Zuhause/Arbeit, F5 Gleich Grün · Motor an (optional), F6 Tempo-Warnton (optional, 24.12.).
Vorschlagsliste 24.12. (Marco wählt; „M“ = braucht Marco):
- [x] F7 (24.12., Testversion) Zwischenstopp (Via-Punkt) in der Route: Waze/Google haben ihn, Nutzen hoch, Aufwand mittel (Routing/Nachrechnen). Bereich Navigation, mit dem Navi-Thread abstimmen.
- [x] F8 (24.12., Testversion) „Wenig sprechen“ gab es schon als „Nur wichtige“ (Seitenmenü während der Fahrt, live); jetzt zusätzlich in den Einstellungen („Umfang der Ansagen“), „Neue Route“ zählt als wichtig.
- [x] F9 (24.12., Testversion) Park+Ride-Belegung Leipzig (offene Daten, ODbL, WFS geodienste.leipzig.de): Nutzen mittel für Pendler, Aufwand mittel; Erreichbarkeit/CORS aus dem Browser erst auf Marcos Gerät prüfbar (diese Umgebung darf den Host nicht erreichen).
- [x] F10 (24.12., Testversion, nur Tankstellen) Ladesäulen/Tankstellen als Karteninfo aus OSM (ohne Preise): Nutzen gering ohne Preise, Aufwand klein.
- [M] F4 Spritpreise (Tankerkönig, CC BY 4.0, Schlüssel nötig, nur bei Nutzeraktion abfragen, 1 Anfrage/min): Nutzen mittel, braucht Schlüssel als Secret + Supabase-Funktion.
- [x] F13 (24.12., Testversion) Eigenes Positionssymbol wählbar (Pfeil/Fahrzeuge) + Größe.
- [x] F14 (26.12., Testversion, optional) Pausen-Erinnerung nach langer Fahrt mit nächster Tankstelle.
- [x] F15 (26.12., Testversion) „Meine Fahrten“: Fahrtenliste mit Summen (nur Gerät).
- [x] F16 Ziel als Link senden, öffnen und fremde Karten-Links einfügen (30.12., nur Testversion).
- Leipzig-Ideen (27.12., Marco: „speziell für den Leipziger Raum“). Stadt-Geodienst `https://geodienste.leipzig.de/l3/OpenData/wfs` ist live geprüft, hat aber keine Freigabe für Abrufe aus dem Browser (kein CORS) → immer über einen GitHub-Job als Datei:
- [x] F17 (27.12., Testversion) Haltverbot-Warnung fürs geparkte Auto (Ebene `verkehrsraumeinschraenkungen`, Umzug/Haltverbotszone/Vollsperrung ab morgen).
- [x] F18 Amtliche Verkehrszeichen: Abgleich mit OSM am 27.12. fertig (Übersicht https://claude.ai/artifact/JGYgggBHDBwrfHkBL9k7nj), „30 mit Uhrzeit“ seit 27.12. in der Testversion (28 Straßen). 165 von 1.215 Tempo-Schildern weichen ab, davon 71 „30 mit Uhrzeit“ (25 Straßen). 176 Grünpfeilschilder der Stadt, in OSM 1. 80 niedrigere Limits am Bild geprüft: 27 übernommen, 53 nicht. Grünpfeil: Daten liegen seit 30.12. als `gruenpfeil.json` bereit, Einbau siehe F18a.
- [x] F18a [AMP] (30.12., Testversion, im Auto ungetestet; `gpSchild`, Test `t_gruenpfeil_nutzen.cjs`, Datei in `build_test.sh`) `gruenpfeil.json` nutzen (168 Schilder [lat, lon, Fahrtrichtung]): `appr.rtr=1`, wenn ein Schild höchstens 40 m von der Ampel steht und die Richtung auf ±40° passt. Wirkung: Rechtsabbiegen bei Rot wird nicht als Grünbeginn gelernt, Zeile „Grünpfeil: nach Halt rechts frei“. OSM kennt nur 1 Schild. Datei dann in `tools/build_test.sh` mitkopieren.
- [x] F19 (27.12., Testversion) Spieltag-Hinweis RB Leipzig in der Routenvorschau mit P+R-Vorschlag (OpenLigaDB). Konzerte/Messe fehlen in der Quelle.
- [x] F20 Ladesäulen auf der Karte, Standard aus (30.12., nur Testversion). Live-Belegung der Stadtwerke evtl. über Mobilithek (Abo durch Marco, Bedingungen ungeprüft).
- [x] F21 Bewohnerparken-Hinweis am Ziel (30.12., nur Testversion).
- [x] F22 Vorschau „Vollsperrung ab …“ auf Route, am Ziel und an gespeicherten Orten (30.12., nur Testversion).
- [x] F24 Schnellsuche nach Kategorien mit „geöffnet“-Anzeige, unterwegs nach Umweg sortiert (30.12., eigene Idee, nur Testversion).
- [x] F25 „Mein Auto“: Notiz, eigenes Kartensymbol, Fußweg in der Karten-App (30.12., eigene Idee, nur Testversion).
- [x] F26 Frost-Hinweis nach dem Parken, abschaltbar (30.12., eigene Idee, nur Testversion).
- [ ] F23 Unfallschwerpunkte (Unfallatlas, dl-de/by-2.0, jährlich): Sachsen-Abdeckung noch nicht belegt; am 30.12. von hier nicht prüfbar (opengeodata.nrw.de und unfallatlas.statistikportal.de sind in der Umgebung nicht freigegeben, Marco müsste sie erlauben). Warnung beim Fahren nur mit Marcos Ja, sonst höchstens Kartenebene.
- [M] F11 Fahrt live teilen (Link mit Position): Nutzen mittel, braucht Supabase + Datenschutz (Marco: „noch nicht“ bei Konten).
- [M] F12 „Wann losfahren?“ mit Fahrzeitverlauf: braucht gesammelte Verkehrsdaten, später.
- Verworfen/zurückgestellt von Marco: KI-Co-Pilot, „Aus/blinkt“-Meldung, Nutzerkonto, Funkempfang, Blitzer standardmäßig.

## E. Später, nur mit Marco
- [M] E1 [DES] Recht vor Veröffentlichung (Impressum, Datenschutz, AV-Vertrag, Haftungshinweis).
- [M] E2 [NEU] Native App (Capacitor, TestFlight).
- [M] E3 [OPT] `index.html` in Dateien aufteilen.
