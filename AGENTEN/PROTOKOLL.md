# Protokoll der Agentenläufe
- 30.12. [AMP] Fahrten 30.12. (zwei Fahrten, Test 144, vor der Supabase-Änderung 17:56) ausgewertet: „Meist Grün“ 12/14 (86 %, gesamt mit 29.12. 82 %), „Eher Grün“ 3/7 (43 %, angesagt 67 %, n klein), Spannen 8/10 drin. Befund: Anlage 96 Linksabbieger (2441447985): Stadt 14,8 s zu früh, nach GPS nachgestellt nur ~5 s falsches „Grün noch 51 s“, dann „passt nicht“, danach richtiges Grün beim Anrollen: wie gebaut, keine Änderung. Ein „Muster 13–15 s“ gibt es nicht (1328005 am 10.12. war Stadt zu SPÄT, andere Vorzeichen). Bericht `fahrt-2912/Auswertung_Tagfahrten_30-12-2026.md`.
- 30.12. [AMP] F18a: amtliche Grünpfeilschilder (`gruenpfeil.json`, 168 Schilder) in der App: Schild ≤ 40 m von der Ampel und Richtung ±40° zur Fahrtrichtung setzt `appr.rtr=1` wie das OSM-Schild (Rechtsabbiegen bei Rot wird nicht als Grünbeginn gelernt, Zeile „Grünpfeil: nach Halt rechts frei“). Datei wird einmal geladen (wie tempo_zeit), in `tools/build_test.sh` mitkopiert. Nur Testversion, im Auto ungetestet. Test 76/76.
- 30.12. [AMP] Fahrten 29.12. (zwei Tagfahrten, Test 115, n klein) ausgewertet: Stadt-Ansage 6/6 richtig, Tendenz 4/5, Spannen 3/3 drin (aber sehr breit), 1 Bahnfrage „nicht“ (Linie 15, Plan ohne Echtzeit). Auffällig: Schönbachstr. (12312937265) zeigte „Takt meist stabil, Grün in 14 s“, real Halt 8 s (Abweichung ~6 s); ein Fall, keine App-Änderung. Kleines Flackern an 7881858511_16. Bericht `fahrt-2912/Auswertung_Tagfahrten_29-12-2026.md`. Außerdem `t_eigen` fest auf Tageszeit gesetzt (war nachts rot, weil die App nachts anders lernt). Browser-Tests 33/33.
- 30.12. [AMP] A2: nachgestellter Fahrplan `tests/fixtures/fahrplan/v2/` (eine echte Kachel, 200 kB, feste Uhr 05.01.2027); `t_bahn` und `t_bahn_richtung` laufen wieder in `tests/browser/` (t_bahn: Erwartung an die Regel seit 22.12. angepasst). Nur Tests, keine App-Änderung.
- 30.12. [AMP] Randfälle Diagnose-Lernen/Kompass durchgesehen: **Fehler gefunden und behoben**: zwei Diagnosen mit Doppeltipps (gleiche Zeit, Umlauf 0) hätten über eine NaN-Phase „übereinstimmend“ gelernt. `dgLearn` lernt jetzt nur bei Umlauf 20–300 s. Neue Tests (Doppeltipp, 3 s, 15 min, NaN) und Kompass-Randfälle (360°, −10°, Genauigkeit −1/unbekannt, alter Wert, ohne Arme). `t_mehrampeln`-Rest in AUFTRAEGE als geklärt vermerkt (Weg D vom 18.12.). Test 64/64, nur Testversion, im Auto ungetestet.
- 30.12. [AMP] Fünf-Stunden-Auftrag: neue Fahrtprotokolle seit 26.12. gibt es nicht (A7/A10/B6 warten auf Daten, nur 3 Kam-Antworten in 28 Protokollen). `tests/t_bahn_plan.cjs` um 5 funktionale Fälle für Plan-Bahnen an der Starthaltestelle erweitert (15 s Spielraum, nach 30 s weg, Zwischenhalt wie bisher, Echtzeit unverändert) statt nur Quelltext-Prüfung. Alte Fahrplan-Browser-Tests (`t_bahn`, `t_bus`, `t_bahn_richtung`) bleiben aus, weil sie echte Fahrplan-Kacheln mit festen Daten aus Dezember brauchen (Fahrplan gilt nur 21 Tage), Neuaufbau mit festen Beispielkacheln wäre ein eigener Auftrag. Nichts in Supabase angefasst. Test 64/64.
- 28.12. [AMP] Disk-IO Messung (Marco-Ja zum Lesen, nur Statistik-Abfragen, lsa_green_h nicht durchsucht): WAL jetzt ~7 KB/s (0,64 GB/Tag; gesamt 35 GB seit 13.11., 19.12. waren es 22 GB → ~1,2 GB/Tag im Schnitt), Cache-Trefferquote ~100 %, kaum Lesezugriffe. Größter Schreiber: RPC `lsa_put` (lsa-refresh jede Minute, ~2 Mio. dirty Blöcke von ~2,4 Mio.). Datenbank 243 MB, davon `lsa_green_u` 102 MB ungenutzt (Mess-Job seit 22.12. aus), `lsa_green_h` 68 MB, `lsa_profil` 30 MB. Folgerung: weniger Datenschreibe-Last als Ursache, eher Speicherdruck der Nano-Instanz (~400 MB RAM, siehe 14.12.); aus SQL nicht beweisbar (Dashboard-Diagramme Speicher/Swap nötig). `supabase/disk_io_28-12.sql` um optionales `drop table lsa_green_u` ergänzt. Cron-Jobs aktuell: lsa-refresh und lsa-refresh-ersatz noch `* * * * *`.
- 28.12. [AMP] Disk-IO erneut gemeldet (Marco): Option 2 aus dem 19.12. vorbereitet, nichts in Supabase gelesen oder geändert. `supabase/disk_io_28-12.sql` stellt `lsa-refresh` UND den Ersatz-Job `lsa-refresh-ersatz` auf alle 2 Min (der Ersatz-Job ruft sonst bei fehlendem Stand jede Minute erneut auf). Marco führt es im SQL-Editor aus. App: `cityDown` Schwelle 180 → 240 s (Testversion, live erst nach „Übernehmen“). Folge 2-Min-Takt: Stand im Schnitt 1 Min älter (Prognose gilt ~4,5 Min voraus), kurze Sicht (lsa_kurz 1–2 Min voraus) trifft etwas seltener.
- 27.12. [AMP] Richtungsvorschlag korrigiert (Koordination): Blick = Fahrtrichtung (wer Grün/Gelb/Rot sehen will, schaut wie der Fahrer aufs Signal). Blick nach Westen schlägt jetzt „Fahrt nach Westen, auf X-Straße“ vor (vorher um 180° verdreht). Lage-Schätzung im Stand passt dazu (östlich der Ampel = Fahrt nach Westen). Test angepasst. Nur Testversion.
- 27.12. [AMP] Diagnoseblatt Richtungsanzeige (Marco): im Blatt „Du fährst/schaust nach Westen (272°)“ mit Pfeil (oben = Norden). Beim Fahren GPS-Kurs, im Stand Kompass; iPhone: Knopf „Kompass erlauben“ (requestPermission), Hinweise bei abgelehnt, ungenau (>25°) und ohne Signal. Passt der Blick zu einer Zufahrt (±30°): Vorschlag „Schaust du auf die Zufahrt X von Westen? Dann fährt der Verkehr nach Osten“ mit Knopf Übernehmen (setzt die Auswahl, nie automatisch sicher). Test `t_diag_kompass.cjs`, Bilder design/diagnose-2712/. Nur Testversion, Kompass auf dem iPhone ungetestet.
- 27.12. [AMP] Diagnoseblatt überarbeitet (Marco, Bild vom iPhone): oben Ampelname aus Straßennamen der Karte (oder Stadt-Anlage-Name), darunter Haltestelle, Stadt-Anlage und klein OSM-Nr.; „Zufahrt“-Auswahl direkt darunter mit den echten Zufahrten der Kreuzung („auf X-Straße · Fahrt nach Westen“, aus `dgArme` über die Kartenstraßen), nicht acht Himmelsrichtungen; über 50 m Entfernung Hinweis „Zu weit weg“ statt Schätzung; Definition ein/ab/Fußgänger an den Tasten und in der Datei (`bahnZ` mit Linie/Ziel/Haltestelle aus dem Fahrplan). Signalgruppen-Auswahl jetzt volle Breite. Test `t_diag_arme.cjs`, Bilder design/diagnose-2712/. Nur Testversion.
- 27.12. [AMP] Versteckter Diagnosemodus (Marco): Diagnose ist standardmäßig nirgends sichtbar (Zeile in Einstellungen und Startknopf `dgHid`). Freischalten/Ausschalten: auf der Startseite den Titel „Grünwelle Live“ 2 s gedrückt halten (nur auf diesem Gerät, LS `gw_dgmode`). Danach Startknopf „Diagnose an der Ampel“ (öffnet direkt das Diagnoseblatt, ohne Fahrt starten) und die Zeile in Einstellungen. Kein getrennter Homescreen-Link (iPhone: getrennter Speicher). Test `t_diag_versteckt.cjs`, im echten Browser Geste geprüft. Nur Testversion.
- 27.12. [AMP] Konstante Rotdauer (Marco: Rotbeginn unbekannt, aber wer hält, weiß dass Rot läuft): `waitSpan` zählte bisher nur eine aus eigenen Halten gelernte Spanne herunter, keine feste Obergrenze. Neu: `dgRot` übernimmt aus Rot→Gelb→Grün-Tipps die Rotdauer (≥2 Werte ≤1 s Streuung je Messung) als `o.rotK` erst nach ZWEI Messungen mit gleicher Rotdauer (±1 s), nur für belegte Zufahrt, getrennt vom Takt (Grün darf schwanken); spätere abweichende Messung (>2 s) nimmt sie zurück. Anzeige im Stand: „Rot · noch höchstens x s“ (x = Rotdauer − Standzeit, auf 5 s aufgerundet), über der Obergrenze ausgeblendet, kein Countdown auf eine Sekunde; ohne Standzeit „falls Rot: höchstens 25 s“. Nur Tag/Nacht wie gemessen. Test `t_diag_lernen.cjs`. Nur Testversion, für 12312937267 erst nach zwei Diagnosen mit Zufahrt (Test ≥107).
- 27.12. [AMP] Diagnose-Lernen verschärft (Lücke: erste Messung 12312937267 hatte gleichmäßige 49-s-Abstände, obwohl die Ampel bedarfsabhängig ist): eine einzelne Diagnose lernt nie, sie wird nur vorgemerkt (`o.dgP`); erst eine zweite derselben Zufahrt mit gleichmäßigen Abständen, gleichem Umlauf (±1 s) und passender Phase (±3 s) übernimmt beide (`o.dgC`); eine spätere ungleichmäßige oder phasenfremde Diagnose nimmt Übernommenes wieder zurück. Test `t_diag_lernen.cjs`. Nur Testversion.
- 27.12. [AMP] KORREKTUR zu Ampel 12312937267 (Schönbachstr.): „fester Takt 49 s“ stimmt NICHT. Zweite Diagnose (Test 103, 16:20–16:24 UTC): Rot→Grün konstant 25,0 s (Rot-Gelb ~1 s, Gelb ~2,7 s), Grün 30,0 / 26,4 / 21,4 / 21,3 s, Grünbeginn-Abstände 57,8 / 54,0 / 49,2 s. Erste Messung: Grün 21,0–21,5 s, Abstände 49,0 / 48,8 / 49,0 s, Phase passt nicht zur zweiten (703 s = 14,35 Umläufe). Marco sah in der zweiten Messung eine Fußgängeranforderung (verlängertes Grün 30 und 26 s wahrscheinlich daher, Umlauf nicht notiert); Bus 74 nicht belegt (zweite Messung ohne Bus-Tipps, Bus nur nach Plan, in der ersten Bus-Halt 44,5–75,9 s, Grün danach normal 21 s, davor Rot nur 22 s statt 25). `dgLearn` lernt jetzt nur bei gleichmäßigen Grünabständen (≤1 s Streuung), nie Rot-Intervalle. Neue Diagnose-Taste „Fußgänger drückt“. Nur Testversion.
- 27.12. [AMP] Diagnose: Zufahrt automatisch (`dgAutoZuf`): beim Fahren aus dem GPS-Kurs (sicher), im Stand nur aus der Lage zur Ampel (unsicher, Anzeige „bitte unten wählen“), Kompass nur mitgeschrieben. Anzeige oben im Diagnoseblatt; Datei bekommt `zufahrt` {z, quelle, sicher, kurs, kompass, lage}. `dgLearn` lernt nur bei sicherer oder gewählter Zufahrt, nie geraten. Test `t_diag_lernen.cjs`. Nur Testversion.
- 27.12. [AMP] Ampel 12312937267 (Schönbachstr., Videoauswertung Marco): Hauptsignal Grün 21 s, Gelb 3 s, Rot 24 s, Rot-Gelb 1 s, Umlauf 49 s. Linksabbieger hinter der Kreuzung: gelbes Blinken ab Grünbeginn 16 s, dann grüner Linkspfeil Sek. 16–21, endet mit dem Hauptgrün (kein eigener Grünbeginn, keine eigene Phase). Lernen: Diagnose-Tipps mit Richtung (s/l/r) gehen NICHT in `dgLearn`, nur Tipps ohne Richtung; ein Linksabbieger, der erst bei Sek. 16 losfährt, landet nur im Abbieger-Schlüssel (`keyWithTurn`), nicht im Geradeaus-Schlüssel. Keine neue Anzeige gebaut (Marco will sie nicht). Nur Doku.
- 27.12. [AMP] Diagnose → Lernen: `dgLearn` (beim Beenden der Diagnose) übernimmt ab 3 getippten Grün-Beginnen Grünbeginne (−0,5 s, 2-fach) und Rot-Intervalle in die Beobachtungen der gewählten Zufahrt, sonst der Richtungen dieser Ampel mit schon ≥3 Beobachtungen; Tag/Nacht trennt `fit` über die Uhrzeit. Ereignis `diagLernen`. Test `tests/t_diag_lernen.cjs`. Anlass: Diagnose 27.12. Ampel 12312937267 (Takt 49 s, Modell 85/43 s). Nur Testversion.
- 26.12. [AMP] „Bahn voraus“ entfernt (Marco 18:51: Bahn-/Busanzeige nur für die Ampel direkt davor, Hintergrund deren Prognose). `tramAhead()` liefert nichts mehr, keine Zeile und kein Fahrtlog `bahnVoraus` mehr; Ziel-Ampel-Hinweis (`tramHint`, Fenster PR #179) bleibt. Keine Ansage/kein Schalter hing daran. Tests 57/57; Browser 26/28 (t_stau, t_stau_tippen scheitern auch ohne diese Änderung). Nur Testversion.
Neueste zuerst. Einträge: Datum · Auftrag · PR · Ergebnis · im Auto prüfen

## 30.12.2026 · C7 Fahrtansicht mit mehreren Hinweisen gleichzeitig [DES]
- Fehler: Stand man an der Ampel und unten kam die Bahnzeile oder eine Rückfrage dazu, blieb der Kartenausschnitt auf der alten Höhe. Der Pfeil rutschte an den Rand, oben drängten sich weit entfernte Ampeln (SE: bis zu 72 Kartenbilder in 5 s, nur nachgestellt gemessen). Jetzt wird der Ausschnitt neu gesetzt.
- Ist die Karte sehr klein (SE mit Spuren, Bahnzeile und Rückfrage), bleibt der Pfeil zwischen Navi-Karte und Feld sichtbar; die Karte ist dann mit 45° statt 60° geneigt.
- Wetterzeichen lag im Hochformat unter dem Menü-Reiter und auf dem SE über „Noch da“, jetzt daneben bzw. dahinter. Kurze Meldungen verdecken keine offene Frage mehr; im Querformat stehen sie rechts neben der Navi-Karte (vorher über der Blitzer-Zeile).
- Test in `t_design3012.js`. Im Auto prüfen: Halt an einer Ampel mit Bahnzeile, Pfeil bleibt sichtbar?

## 30.12.2026 · C6 dritter Durchgang: Schnellsuche, Auto-Notiz, Frost-Hinweis, Ankunft [DES]
- Suche: ✕ bleibt beim Scrollen oben (vorher nur „Abbrechen“ unter bis zu 12 Treffern). Bei aktiver Schnellsuche rücken die Treffer hoch, „Aktuellen Standort speichern“ ist dann ausgeblendet; die Knopfreihe beginnt beim Öffnen wieder links.
- Ortsblatt „Mein Auto“ zeigt jetzt auch Haltverbot und Frost (vorher nur in der Suchliste), gespeicherte Orte eine angekündigte Vollsperrung.
- Kontrast: „geöffnet“ 3,4 und rote Löschen-Knöpfe 3,9, jetzt über 4,5. Test in `t_design3012.js`.
## 30.12.2026 · Test `t_pfeil.js` mit fester Uhr (Funktions-Agent, App unverändert)
- Der Test nahm die echte Uhrzeit und wurde kurz nach 6 Uhr rot, weil Tag und Nacht getrennt gelernt werden. Mit Uhr auf 6:04 nachgestellt (2 Fehler), 6:30, 15:00 und 22:04 grün. Jetzt feste Uhr 15:00.

## 30.12.2026 · C6 Durchsicht der neuen Ansichten seit dem 26.12. [DES] (Marco: 5 Stunden selbstständig weiterarbeiten)
- Aufgenommen und gemessen: iPhone SE und 15, hoch und quer, Tag und Nacht (Diagnoseblatt, Routenvorschau mit Spieltag-Hinweis, Haltverbot am Auto, Meine Fahrten, Pausen-Meldung, Rotdauer).
- Routenvorschau: „Los“, „Simulieren“, „+ Zwischenstopp“ und „Abbrechen“ stehen in einer festen Fußleiste. Mit Spieltag-Hinweis lagen sie auf dem SE und im Querformat unterhalb des Bildschirms.
- Diagnoseblatt: Fußleiste mit Rückgängig, Beenden, Ausblenden und dem letzten Tipp (vorher ganz unten, ohne Rückmeldung nach dem Tippen); „Andere Ampel“ oben neben dem Titel, Zufahrt und Signalgruppe nebeneinander, damit Grün/Gelb/Rot auch auf dem SE ohne Scrollen erreichbar sind. Hinweis „bitte oben wählen“ stimmte nicht, jetzt „unten“.
- Schild „Diagnose läuft“ verdeckte „Wohin?“, sitzt jetzt darunter. Meldungen während der Fahrt lagen auf dem unteren Rand der Navi-Karte, jetzt darunter.
- Kontrast: Haltverbot-Hinweis 3,1, Textlinks 2,9, „Mehr zur App“ 2,6, rote Diagnosetasten 3,3 bis 3,7; alle jetzt ab 4,5.
- Zweiter Durchgang (Ziel als Link, Sperrungs-Vorschau, Ladesäulen, Bewohnerparken): In der Routenvorschau schaute beim Scrollen ein Streifen über der Kopfzeile hervor, behoben.
- Einstellungen: 11 Schalter hatten eine Erklärung, aber kein „i“ zum Aufklappen (z. B. Pausen-Erinnerung, Ladesäulen, Parkplatz merken), jetzt alle. Der Reiter „Verkehr“ war auf 15 Einträge gewachsen und ist neu verteilt: Fahrt › „Hinweise beim Fahren“ (Tempolimit, Tempo-Warnton, Gleich Grün, Pause), Karte › „Auf der Karte“ (dazu Park+Ride, Tankstellen, Ladesäulen) und Symbol, Verkehr › „Am Ziel und am Parkplatz“. Neue Schalter bitte in die passende Gruppe und mit „i“ einbauen (Test prüft das). Keine Einstellung geändert oder entfernt.
- Test `tests/browser/t_design3012.js`.
- Auf dem iPhone prüfen: Routenvorschau und Diagnoseblatt (Fußleiste über dem Home-Balken).
## 30.12.2026 · Gegenprüfung F16 bis F26 (Funktions-Agent, nur Testversion)
- Fremde oder kaputte Links in „Wohin?“ gingen als Text an den Suchdienst Photon. Jetzt Hinweis, kein Abruf.
- Ziel aus einem Link ging ohne Standort verloren. Es steht jetzt sofort unter „Zuletzt gesucht“, mit Hinweis nach 90 s. Eine inzwischen gestartete Navigation bleibt.
- Schnellsuche: Trefferliste war bei 200 Einträgen abgeschnitten (Innenstadt, lange Route), jetzt 1500. Kundenparkplätze stehen unten. Hinweise bei langsamem Dienst und fehlendem Standort.
- Datenschutz: Standort und Route der Schnellsuche nur auf rund 100 m gerundet, Abruf in „Quellen und Lizenzen“ genannt, ebenso der Frost-Hinweis.
- Google-Links ohne Ort nehmen die Kartenmitte; Klammern im geteilten Namen werden kodiert.

Geprüft im Browser (320 px, Tag und Nacht): kein Standort, offline, Dienst langsam, fehlerhaft, leer, kaputter Link, Link während der Navigation. Test `t_neu_randfaelle.cjs`. Auf iPhone und im Auto ungeprüft.

## 30.12.2026 · F18 Grünpfeil: Daten für [AMP] vorbereitet (Funktions-Agent, App unverändert)
- `tools/build_gruenpfeil.py` → `gruenpfeil.json`: 168 amtliche Schilder [lat, lon, Fahrtrichtung], ohne Rad-Grünpfeile und ohne quer geführte. Abstand zur nächsten Ampel der App im Mittel 7 m, höchstens 25 m. Richtung an Gustav-Adolf-/Waldstraße geometrisch geprüft. Test `t_gruenpfeil_daten.cjs`.
- Einbau verändert Lernen und Anzeige an der Ampel (`appr.rtr`), deshalb als F18a an [AMP].

## 30.12.2026 · F26 Frost-Hinweis nach dem Parken (Funktions-Agent, eigene Idee, nur Testversion)
- Wer nach 12 Uhr parkt, sieht auf der Ankunftskarte und bei „Mein Auto“, ob bis 10 Uhr am nächsten Morgen Frost (ab rund 0 °C), Reif (klare Nacht bis 3 °C), Schnee oder Hagel vorhergesagt ist. Vorhersage: DWD über Bright Sky (derselbe Dienst wie die Wetterwarnungen), Ort nur auf rund 1 km gerundet. Schalter „Frost-Hinweis nach dem Parken“, Standard an. Keine Ansage.
- Schwellen für Reif sind eine Faustregel, im Alltag prüfen. Von hier nur mit nachgestellten Antworten getestet. Test `t_frost.cjs`.

## 30.12.2026 · F25 „Mein Auto“: Notiz, eigenes Symbol, Fußweg (Funktions-Agent, eigene Idee, nur Testversion)
- Stift am Eintrag „Mein Auto“ speichert eine Notiz („Ebene 3, Platz 214“), beim nächsten Parken beginnt sie leer. Auf der Karte steht ein Auto mit P statt des Sterns. Antippen bietet „Fußweg in der Karten-App“ (Apple Karten, sonst Google Maps); der Parkplatz geht erst dabei an die Karten-App.
- Auf dem iPhone prüfen: öffnet sich Apple Karten aus der Home-Bildschirm-App. Test `t_auto_notiz.cjs`.

## 30.12.2026 · F24 Schnellsuche nach Kategorien (Funktions-Agent, eigene Idee, nur Testversion)
- „Wohin?“ hat eine Zeile zum Antippen: Tanken, Parken, Laden, Supermarkt, Bäcker, Apotheke, Geldautomat, Imbiss, Toilette, Autowäsche. Ohne Route nach Entfernung, mit Route nur Orte bis 1,5 km neben der Reststrecke, kleiner Umweg zuerst („in 2,1 km, 80 m daneben“). „Parken“ sucht unterwegs am Ziel.
- Öffnungszeiten aus OpenStreetMap: „geöffnet bis 22:00“ nur bei eindeutigen Angaben; an sächsischen Feiertagen nur mit Feiertagsregel, Heiligabend/Silvester nie. Geschlossenes steht unten.
- Dabei gefunden und behoben: Bei offener Routenvorschau lag diese über der Suche und verdeckte die Treffer („+ Zwischenstopp“ und „Wohin?“).
- Abruf über Overpass erst beim Antippen, 10 Minuten gemerkt. Von hier nur mit nachgestellten Antworten geprüft (Overpass gesperrt). Auf dem iPhone prüfen: Tempo und Treffer unterwegs. Test `t_schnellsuche.cjs`.

## 30.12.2026 · F20 Ladesäulen + F21 Bewohnerparken am Ziel (Funktions-Agent, nur Testversion)
- F20: 418 Ladestandorte in Leipzig (752 Säulen aus dem Register der Bundesnetzagentur) als Kartensymbole, Schnelllader ab 50 kW orange. Einstellungen › Verkehr „Alle / Nur schnell / Aus“, Standard aus. Keine Belegung. Namen von Privatpersonen aus dem Register werden nicht übernommen.
- F21: Die Routenvorschau nennt den Bewohnerparkbereich (A bis H), wenn das Ziel höchstens 35 m von einer Adresse des Bereichs liegt und die Route nicht zu einem Parkplatz führt. Standard an. Uhrzeiten und Gebühren stehen nicht in den Daten, deshalb „Schilder beachten“.
- Dateien von Hand gebaut: `tools/build_stadtdaten.py` → `ladesaeulen.json`, `parkzonen.json`. Test `t_laden_parkzone.cjs`.

## 30.12.2026 · F22 Vorschau „Vollsperrung ab …“ (Funktions-Agent, nur Testversion)
- Routenvorschau zeigt angekündigte Vollsperrungen der Stadt, die heute oder in 14 Tagen beginnen und auf der Route (mind. 5 m durch die Fläche) oder am Ziel (bis 60 m) liegen. Gespeicherte Orte zeigen denselben Hinweis in der Liste „Wohin?“. Vergleich nur auf dem Gerät, Routing unverändert.
- Keine Benachrichtigung von selbst: nur sichtbar, wenn man Route oder Liste öffnet. Test `t_sperrvorschau.cjs`.
- Prüfen: ab 04.01. z. B. Dürrstraße, Walter-Günther-Weg (Stadtdaten vom 29.12.).

## 30.12.2026 · F16 Ziel als Link senden und einfügen (Funktions-Agent, nur Testversion)
- Teilen-Knopf oben rechts in der Routenvorschau und im Orts-Blatt. Der Link trägt nur Ziel und Namen hinter dem „#“ (geht an keinen Server), nie den eigenen Standort. „Zuhause“/„Mein Auto“ werden als Adresse bzw. ohne Namen verschickt.
- Öffnen: Karte „Ziel aus einem Link“ auf der Startseite, nichts startet von selbst; läuft eine Navigation, landet das Ziel nur unter „Zuletzt gesucht“. Der Link übersteht das Auto-Update.
- „Wohin?“ nimmt auch Links aus Google Maps, Apple Karten, OpenStreetMap, geo: und Koordinaten an. Kurzlinks (maps.app.goo.gl) enthalten keine Koordinaten: mit Name wird danach gesucht, sonst Hinweis.
- Grenze: iPhone öffnet Links in Safari, nicht in der Home-Bildschirm-App; dafür „Link kopieren“ auf der Karte. Test `t_ziel_link.cjs`.
- Auf dem iPhone prüfen: Senden über das Teilen-Menü, Link aus Google Maps einfügen.

## 27.12.2026 · Stau-Browsertests „scheitern“ wieder (Test 108, Bereichs-Agent Debugging/Optimierung)
- Auf `entwicklung` (0b597b8): `t_stau` 14 OK, `t_stau_tippen` 7 OK, alle 31 Browser-Tests grün. Kein App-Fehler. Bei frischer Umgebung ohne `geojson-vt`/`vt-pbf` stürzten die Tests mit einem Python-artigen Stapel ab, was wie ein Testfehler aussah.
- Behoben: Fehlen die Pakete, sagt der Test „UMGEBUNG: Paket fehlt (kein App-Fehler)“ mit Anleitung; `node tests/browser/alle.mjs` installiert sie bei Bedarf selbst (ins Repo-`node_modules`, per `.gitignore` ausgeschlossen).

## 27.12.2026 · F18 niedrigere Dauerlimits, einzeln am Bild geprüft (Funktions-Agent, nur Testversion)
- 80 Schilder mit niedrigerem Limit als OSM in Street View angesehen (Bilder 08/2022 bis 08/2023): 27 bestätigt (15 Straßen) und übernommen. 4 widerlegt (Bornaische Straße: „Ende 30“; Torgauer Straße 2×: 60 statt 50; Hersvelder Straße: 50 statt 70), 18 jünger als das Bild, 15 ohne Bild, 16 nicht gefunden. Diese 53 bleiben unverändert und stehen in der Übersicht (Artifact aus F18).
- `tempo_zeit.json` enthält sie als `h:[0,24]`; Liste `GESEHEN` in `tools/build_tempo_zeit.py`. Ende: nächstes Limit-/Endeschild bis 1.000 m, sonst Gegenrichtung, sonst 200 m (Annahme, 5 Strecken). `tzLimit` nimmt bei zwei Treffern das niedrigere. Test `t_tempo_zeit.cjs`.
## 27.12.2026 · F18 „30 mit Uhrzeit“ aus dem Schilderverzeichnis der Stadt (Funktions-Agent, nur Testversion)
- Prüfung in Street View (Bilder Aug. 2022 bis Aug. 2023): In 14 von 25 Straßen war das Schild zu sehen, jedes Mal „30, Mo-Fr 6–18 h“ wie in den Stadtdaten. Leipziger Straße und Lindenthaler Straße: Schild an der Stelle nicht zu sehen, weggelassen. Die übrigen 9 haben kein Bild oder ein Schild, das jünger ist als das Bild; übernommen, weil alle prüfbaren stimmten.
- Dazu 5 Straßen, an denen OSM gar kein Limit nennt (Delitzscher, Friedrich-Bosse-, Markranstädter, Odermann-, Windscheidstraße), ebenfalls ohne Bildprüfung. Zusammen 28 Straßen, 79 Strecken.
- Neu: `tools/build_tempo_zeit.py` → `tempo_zeit.json` (von Hand gebaut, Schilderliste 109 MB; kein Job). Ende einer Strecke: nächstes Limit-/Endeschild in Fahrtrichtung, sonst das letzte Zeitschild der Gegenrichtung, sonst 200 m (Annahme, 4 Strecken).
- App: `tzLimit` senkt in `updateVL` das Limit nur auf der gleichnamigen Straße, in Fahrtrichtung und in der angegebenen Zeit. Ein niedrigeres Limit der Karte bleibt. Feiertage werden nicht ausgenommen. Test `t_tempo_zeit.cjs`.
## 27.12.2026 · F19 RB-Spieltag-Hinweis + F18 Abgleich amtlicher Tempo-Schilder (Funktions-Agent)
- F19: An RB-Heimspieltagen zeigt die Routenvorschau einen gelben Hinweis, wenn die Route stadtauswärts über Ranstädter Steinweg/Jahnallee oder durch den Sperrkreis Waldstraßenviertel führt oder am Stadion endet; dort auch Park+Ride mit freien Plätzen. Einmal am Spieltag eine Meldung beim Öffnen. Schalter „RB-Heimspiel: Hinweis am Stadion“ (Standard an). Das Routing bleibt unverändert.
- Regeln aus den Ankündigungen 13.09., 07.11., 05.12.2026: Sperrkreis 3 h vor Anpfiff bis Anpfiff. Für die Jahnallee nennt die Stadt keine Uhrzeit: 3 h vor bis 3 h nach Anpfiff ist angenommen. Die Grenze des Sperrkreises ist nach den Straßennamen gezeichnet.
- Neu: `tools/build_spieltage.py` → `spieltage.json` (nur Männer, alle Wettbewerbe; Job „Sperrungen Leipzig“, live erst nach Übernahme). Die App fragt OpenLigaDB nicht selbst. Test `t_spieltag.cjs`.
- F18: 1.215 Tempo-Schilder (274) mit OSM verglichen: 824 gleich, 197 anders (davon 165 echte Abweichungen, 20 nur versetzt, 12 Nässe/Lkw/Anlieger), 60 ohne Kartentempo, 134 nicht zuzuordnen. Schildrichtung geklärt: Fahrtrichtung = −`so_sym_wk` (Kompass, `vz_rtg_id` B; bei A + 180°). In der App nichts geändert.
## 27.12.2026 · F17 Haltverbot-Warnung fürs geparkte Auto + Leipziger Datenquellen (Funktions-Agent, Marco: Funktionen speziell für Leipzig)
- „Mein Auto“ wird beim Parken und beim Öffnen der App mit angekündigten Umzügen, Haltverbotszonen und Vollsperrungen der Stadt verglichen (nächste 14 Tage, 20 m). Hinweis als Meldung (einmal am Tag) und rot am Eintrag. Vergleich nur auf dem Gerät.
- Grenzen: Die Stadt nennt nur die beantragte Fläche, kein bestätigtes Haltverbot → Text „möglich, Schilder beachten“. Keine Nachricht bei geschlossener App.
- Neu: `tools/build_haltverbote.py` → `haltverbote.json` (283 Einträge, 72 KB). Live über den Job „Sperrungen Leipzig“ alle 2 h, erst nach Übernahme. Die Testversion bekommt die Datei bei jedem Testbau, sie kann also älter sein.
- Test `t_haltverbot.cjs`, Bilder design/leipzig-2712/. Weitere geprüfte Quellen: AUFTRAEGE F18–F23.
## 26.12.2026 · Stau-Browsertests scheitern „bei Ampelprognose“ (Bereichs-Agent Debugging/Optimierung)
- Geprüft auf `entwicklung` (b850dc4, nach Ruckel-Umbau PR 186 und PR 189): `t_stau` (14 OK) und `t_stau_tippen` (7 OK) bestehen, ebenso alle 31 Browser-Tests; der Workflow „Browser-Tests“ war auf PR 189 grün. Kein App-Fehler durch den Verkehrsumbau.
- Ursache der Fehlmeldung: Ohne drittes Argument (Ordner mit `geojson-vt@3`/`vt-pbf@3`) brachen die Tests mit „Cannot find module 'undefined/geojson-vt'“ ab. Die Tests suchen die Pakete jetzt auch im Repo-`node_modules` und global. Aufruf: `npm i geojson-vt@3 vt-pbf@3` und `node tests/browser/alle.mjs`.

## 26.12.2026 · Ausarbeitung der jetzigen App: C1c, C2, C3, C4 [DES] (Marco: „Alle Agenten sollen weiter an der App arbeiten“, Comic-Stil bleibt)
- C1c Querformat: Navi-Karte mit Spuren rund ein Viertel flacher, unteres Feld mit Bahnzeile vollständig. Rückfrage im Querformat als eigene Karte unten rechts (Platz der Meldungen). Die vier Knöpfe unter der Navi-Karte stehen dort 2 × 2.
- C2 Lesbarkeit: Bahnzeit und Verspätung am Tag kräftiger (Kontrast 2,3 bis 3,7 → über 4,5), Entfernung mit Spuren 24 statt 20 px, Straßenname 15 statt 13 px, Tempoband 14 statt 10 px.
- C3 Einheitlichkeit: Antwortknöpfe und gewählte Felder überall mit Tuschekontur, nicht gewählte Reiter lesbarer, Fahrzeugnamen in der App-Schrift, „Übersicht“ steht nicht mehr über den Knopf hinaus.
- C4: nur Knöpfe und drei kürzere Hinweise. Ampel-/Bahnfragen dienen laut Marco (26.12.) nur der Diagnose und fallen später weg, darum nicht weiter ausgebaut.
- Test `tests/browser/t_design2612.js` (iPhone 15 quer, SE quer/hoch, Tag/Nacht). Im Auto prüfen: Querformat mit Spurempfehlung, Lesbarkeit bei Sonne.
## 26.12.2026 · B2 Akku/CPU, A2 zwei Stau-Tests (Bereichs-Agent Debugging/Optimierung)
- B2: Hauptthread bei nachgestellter Fahrt 2–3 %, alle Zeitgeber zusammen < 10 ms je 15 s: kein Akku-Problem im Skript. Teuer sind Kartenzeichnen und die (inzwischen entschärfte) Verkehrsberechnung. Echte Akkudaten nur auf dem iPhone.
- A2: `t_stau` und `t_stau_tippen` laufen wieder (brauchen `geojson-vt@3` und `vt-pbf@3`, der Workflow „Browser-Tests“ installiert sie). `t_sperrung` hat noch 3 Fehlschläge (Sperrungswortlaut/Karte), gehört zur Navigation.
- Im Auto nichts zu prüfen, App unverändert.

## 26.12.2026 · Ruckeln bei der Routenführung (Marco: Live-App, oft beim Geradeausfahren)
- Befund: Pfeil bleibt kurz stehen und gleitet dann weiter = das Bild hängt kurz (die Pfeilanimation springt nach dem Hänger nach). Verdächtig war alles, was periodisch im Hauptthread läuft. Gemessen (nachgestellte Fahrt, echter Seitencode, 70 s, 1 Hz): GPS-Verarbeitung je Fix 3 ms (Median), 15 ms (max); Protokoll speichern <1 ms; Zeitgeber insgesamt unauffällig. Der große Posten ist die Verkehrsberechnung `flowOnRoute`: alle 4 s fragt sie alle geladenen Verkehrslinien der Karte ab, baut daraus Segmente und ein Raster und tastet 6 km Route ab, alles in einem Stück. Mit nachgestellten Daten (2 000 bis 15 000 Linien) 23–67 ms am PC; auf dem iPhone ein Vielfaches, dazu die Abfrage in MapLibre selbst (hier nicht messbar, kein Kartenstil erreichbar). Das passt zu „kein Muster, oft Geradeaus“ (alle paar Sekunden, am Geradeausfahren fällt ein Stehenbleiben am meisten auf). Beweis auf dem Gerät steht noch aus.
- Behoben (nur Testversion): Berechnung nur bei neuen Kacheln, nach 400 m oder alle 20 s statt alle 4 s; nur Linien nahe der nächsten 6 km Route werden aufgenommen; Arbeit in Häppchen (je ca. 8 ms, dazwischen Pause); überholte Läufe brechen ab.
- Messung eingebaut: Bildlücken > 120 ms werden gezählt und im Fahrtprotokoll als `ruck` (Länge, ob kurz nach der Verkehrsberechnung) festgehalten; Diagnose-Zeile „Bildruckler“ (Anzahl, längster, letzte Verkehrsberechnung). `flowJob`-Ereignis bei langen Blöcken.
- Test `t_flow_ruckeln.cjs`. Version unverändert.
- Im Auto prüfen: Fahrt mit Navigation in der Testversion; Ruckeln spürbar weniger? Danach Fahrtprotokoll abgeben (Ereignisse `ruck`/`flowJob`) und Einstellungen > Diagnose „Bildruckler“ ablesen.

## 26.12.2026 · B3 Browserspeicher (Bereichs-Agent Debugging/Optimierung)
- Befund: `LS.set` schluckte jeden Fehler. Wäre der Speicher (iPhone etwa 5 MB) voll, wären gelernte Daten (Beobachtungen, Stadt-Zähler …) still nicht gespeichert worden, während bis zu 3 Fahrtprotokolle Platz belegen. Die meisten Listen sind schon gedeckelt (Log 40, Diag 400, Pending 500, Trust 400, Nacht 300, Recent 6); echte Größen auf dem Gerät kenne ich nicht, es liegen keine Fahrtprotokolle im Projektordner.
- Jetzt: bei vollem Speicher weichen zuerst die ältesten Fahrtprotokolle (nie das laufende), dann neuer Versuch; scheitert es doch, wird es gezählt und einmal angezeigt („Speicher voll …“). Diagnose zeigt Zeile „Speicher (Browser)“: Summe, größte drei Einträge, Fehlschläge.
- Test `t_speicher.cjs` (Speicher mit Grenze nachgestellt). Version unverändert.
- Im Auto/auf dem iPhone prüfen: Einstellungen > Diagnose > Zeile „Speicher (Browser)“ ablesen und Marco/Thread melden (Summe und größte Einträge).
## 26.12.2026 · A2 [AMP]: t_eigen in tests/browser (Bereich Ampelprognose)
- `t_eigen.js` (eigene Abbiegeampel, 03.12.) lag nur in den Projektdateien. Jetzt in `tests/browser/`. Erwartungen an die Logik seit PR #41 angepasst: Halt+Taste bei Stadt-Rot zählt als Grünpfeil (nichts gelernt), erst die 2. Durchfahrt bei Stadt-Rot macht die Ampel zur „eigenen Abbiegeampel“. Kein App-Fehler. Die übrigen Ampel-Tests aus A2 ([AMP]) waren seit PR #120 grün.

## 26.12.2026 · F14 Pausen-Erinnerung und F15 „Meine Fahrten“ (Funktions-Agent, Auftrag: nächste sinnvolle Funktionen)
- F14 (Einstellungen › Verkehr, Standard aus): nach 1,5 / 2 / 3 Stunden Fahrt ohne Halt (10 Min Stand zählt als Pause) Ansage „Du fährst seit … Zeit für eine Pause?“ plus nächste Tankstelle aus den geladenen Kartendaten (bis 15 km), danach stündlich erneut. Zählt als wichtige Ansage („Wenig sprechen“ bleibt hörbar). In der Simulation aus.
- F15 (Einstellungen › Mehr › „Meine Fahrten“): Liste der letzten Fahrten (bis zu 100, ab 300 m und 1 Min) mit Summen (Fahrten, km, Zeit, Ø-Tempo, Ampeln bei Grün/Halte). Nur auf dem Gerät (`gw_hist`), löschbar. Die Fahrtprotokolle bleiben unverändert (nur 3).
- Tests `t_pause.cjs`, `t_fahrtenliste.cjs`; Bilder design/funktionen-2612/. Nur Testversion, im Auto ungetestet.
## 26.12.2026 · A3 abgesichert, A10/B6 Zählung, Linie 4 ohne Echtzeit (Bereich Ampelprognose und ÖPNV)
- A3: Die drei Fehler der Fahrt 10.12. (Geister-Durchfahrten abseits der Route, Doppelknoten, Richtung von der Route) sind seit PR #65 behoben. Neu: `t_a3_fahrt1012.cjs` prüft die Mechanismen im Code, damit sie nicht verloren gehen. A3 erledigt.
- A10: In 28 Protokollen hatte Linie 4 bei 7 von 7 Auftritten nur den gtfs.de-Platzhalter („Halt 0, Verspätung 0“, Fahrt ist im Strom, aber ohne Messwert), Linie 14 4 von 5, Linie 15 2 von 6, Busse fast nie. Die Fahrten werden also richtig zugeordnet, die Quelle liefert für Linie 4 keine echten Werte. Zweite Quelle (SIRI ET Oberelbe gehört zum VVO Dresden, nicht belegt für LVB) ist ungeprüft und braucht Zertifikat/Supabase: nur mit Marcos Ja.
- B6: nur 3 Antworten zu Bahn/Bus in 28 Protokollen (2× „kam“), zu wenig für eine Trefferquote. Weiter sammeln; „Kam später“ (PR #126) und die Starthaltestellen-Regel (PR #179) liefern ab jetzt Daten.

## 26.12.2026 · Bahn an der Starthaltestelle (Bereich ÖPNV, Marco: Linie 4 „kam“, war aber weit weg; Abendfahrt 25.12.)
- Befund: Linie 4 (Richtung Gohlis) startet an der Endstelle Naunhofer Str. (Halt-Nr. 0, Plan 21:02, 45 m von der Ampel Prager/Naunhofer, Peilung Steig→Ampel 341°, Fahrt nach 329°, also fährt sie über die Ampel; Richtungsprüfung (PR 61) stimmt). Sie fuhr pünktlich ab (Messe M gleichauf mit Marco um 21:03:03, Plan Altes Messegelände 21:03) und war um 21:03:14 schon rund 400 m hinter der Ampel. Die App zeigte sie noch, weil bei Fahrplan-Bahnen ohne Echtzeit 60 s Verspätung angenommen werden und das Fenster bis 90 s danach offen bleibt (dt −14).
- Fix: Fahrplan-Bahn mit Halt-Nr. 0: Spielraum 15 s, Nachlauf 30 s (PLAN_SPAET0/PLAN_WEG0), ab Halt 1 unverändert 60/90 s. Test `t_bahn_start.cjs`. Eine Beobachtung, mit den nächsten Fahrten gegenprüfen.

## 26.12.2026 · Zwei „Ausreißer“ von ~88 s in der Abendfahrt 25.12. (Bereich Ampelprognose)
- Ursache: Beide Halte (2728484848 bei 863 s, 2728492685 bei 1031 s) hatten als Prognose nur „nur nächster Wechsel“ (Umlauf 9999). Die Halte kamen NACH dem Ende des angesagten Grüns. `predEval` rechnete trotzdem den Abstand zur nächsten Grünphase (71 s Halt + Restgrün) als Abweichung, obwohl die Prognose dazu nichts sagte. Auswirkung: falscher Fehltreffer, außerdem die Rückfrage „Ampel …?“ (ampelFrage 89,6 s).
- Fix: Bei C ≥ 9999 und Halt nach Grünende gilt „keine Aussage“: nicht gezählt, keine Rückfrage, im Protokoll `keineAussage` und `nachGruenEnde`. Bewertung mit Takt und Halt im angesagten Fenster unverändert. Test `t_pred_keineaussage.cjs`.
- Zahlen der Fahrt danach: eigenes Lernen 8 von 10 gewertet (statt 8 von 12). Der Halt bei 863 s: Stadt-Grünbeginn auf 0,9 s genau getroffen, die Stadt war dort also richtig.

## 25.12.2026 · Stimme „Ramona“ ohne eSpeak NG (Marco: „Wie löse ich das Lizenzproblem“, empfohlener Weg 1)
- Die App rechnet die Aussprache nicht mehr selbst aus, sondern schlägt sie in `stimme/aussprache.json` nach (12.700 Einträge, 437 kB): alle Ansagetexte, Zahlen, Wetterwarnungen und 8.681 Straßennamen aus Leipzig und Umgebung (© OpenStreetMap-Mitwirkende, ODbL, über Overture Maps). eSpeak NG (GPL-3) läuft nur noch beim Bauen der Liste (`tools/aussprache_bauen.py`), die App liefert es nicht mehr aus. Download 74 statt 92 MB.
- Unbekannter Name: erst Zusammensetzen aus bekannten Teilen, sonst spricht die Systemstimme diesen Satz.
- Nebenbei behoben: „2. Ausfahrt“ (war „zwei. Ausfahrt“), „18. Oktober“, Schkeuditz/Schkopau (wurden buchstabiert), „Dr.“, „Allee“, „ur“ in Burg/durch/Eilenburger.
- Neue Ansagetexte: Liste neu bauen; `tests/t_aussprache_liste.cjs` schlägt an, wenn ein Wort fehlt.
- Weiter nur Testversion (`PIPER_AN`), live nach Marcos „Übernehmen“. Vor dem App Store Lizenzlage fachlich prüfen lassen. Die alten Dateien `piper_phonemize.*` liegen noch im Datenzweig `agent/stimme-daten`, die App lädt sie nicht mehr.
- Im Auto/iPhone prüfen: Klang, Straßennamen, wie oft die Systemstimme einspringt (Fahrtprotokoll: „stimme / Fehler / unbekanntes Wort“).

## 25.12.2026 · Übernahme in die Live-App, Version 25.12.2026 · 2 (Marco: „Übernehmen“) [DES]
- Schnellziele mit Luftlinie statt Netzabruf sind live. Stimme „Ramona“ weiter nur in der Testversion.
- Testversion: Test 81 kam ohne Stimmdateien (GitHub-Download gab 503). `tools/build_test.sh` holt sie jetzt über git statt über den Download.

## 25.12.2026 · Schnellziele ohne Netzabruf beim Öffnen [DES]
- Zuhause/Arbeit zeigen statt der Fahrzeit die Luftlinie, auf dem Gerät gerechnet. Vorher gingen beim Öffnen letzter Standort und Zielort an den Routing-Dienst. Die Fahrzeit steht nach dem Antippen in der Routenvorschau.
- Test `t_schnellziele.cjs`. Nur Testversion.

## 25.12.2026 · Übernahme in die Live-App, Version 25.12.2026 · 1 (Marco: „Übernehmen“) [DES]
- Alles aus `entwicklung` seit 24.12.2026 · 3 geht live, außer der Stimme „Ramona“ (`PIPER_AN` nur in der Testversion). Ihre Dateien liegen nicht mehr im Hauptordner, `tools/build_test.sh` holt sie mit Prüfsumme nach `test/stimme/`.
- `supabase/bahn_rueck_spaeter.sql` hat Marco vorher ausgeführt, „Kam später“ ist live.
- Sicherheitsdurchsicht der Änderungen von Hand (Plugin Claude Security startet hier nicht): keine ernsten Befunde. Behoben: Kennungen gespeicherter Orte wurden ohne Maskierung ins HTML gesetzt (nur über eine manipulierte Importdatei ausnutzbar). Offen, gering: Schnellziele senden beim Öffnen der App letzten Standort und Zuhause/Arbeit an den Routing-Dienst (Fahrzeit); Browser-Tests installieren Playwright ohne feste Version.
- Behoben: Vor dem Losfahren stand „Bis 500 m keine Ampel auf der Route“, obwohl Ampeln nur ausgeblendet waren. Jetzt „Bereit · Ampeln erscheinen, sobald du losfährst“.
- Test `tests/browser/t_live_aus.js` prüft Live- und Testadresse.
- Im Auto prüfen: die Punkte der Einträge darunter.

## 25.12.2026 · Diagnose-Modus: Tasten je Richtung + Auswertung (Bereich Ampelprognose, Marco: „Trennt der Diagnosemodus zwischen Geradeaus, Links, Rechts?“)
- Vorher nicht: nur Stadt-Gruppen wählbar, ein Tipp je Gruppe. Neu: Block mit Grün/Gelb/Rot je Geradeaus, Links, Rechts nebeneinander (ohne Gruppenwahl), dazu Auswahl „Zufahrt“ (Fahrtrichtung, sonst aus GPS). Jeder Tipp speichert [ms, Art, Gruppe, Richtung, Zufahrt, GPS-Richtung°]. Bahn/Bus-Tasten und Gruppenwahl bleiben.
- Auswertung (im Diagnosefenster und im Bericht `auswertung`): Dauer Geradeaus-/Links-/Rechts-Grün und Abstand „Ende Geradeaus (Rot/Gelb) → Links-Grün“, je Zufahrt als Anzahl, Spanne, Mitte. Test `t_diag_richtung.cjs`.
- Im Auto prüfen: an Am Schenkberg Geradeaus und Links parallel antippen, Bericht nach „Beenden“.

## 25.12.2026 · Diagnose-Modus: Spur ohne Stadt-Gruppe wählbar (Bereich Ampelprognose, Marco: „dann brauchst du die Dauer der Grünphase“)
- Auswahlfeld „Ich beobachte“ hat jetzt „Linksspur (ohne Stadt-Gruppe)“ und „Geradeaus-Spur (ohne Stadt-Gruppe)“. Die Tasten Grün/Gelb/Rot werden dann mit `spur:links` bzw. `spur:gerade` im Diagnosebericht markiert, so lässt sich Dauer von Geradeaus-Grün und Abstand zu Links-Grün messen (Anlage 159). Das Ereignis `gruppenKreuzung` (PR #168) enthält je Grünfenster Beginn und Ende, also auch die Dauer von 159002.

## 25.12.2026 · Anlage 159: Links-Grün nach Geradeaus (Bereich Ampelprognose, Marco: Links wird 2–3 s nach Rot für Geradeaus grün)
- Befund: 159002 hängt in den Protokollen an der Südzufahrt (OSM 10656981092, Sektor 4), die Linksabbieger-Ampel von Am Schenkberg ist 4449618788 (Sektor 2, Links = Schlüssel `_10`) und hat keine Stadtgruppe. 159 ist in der Statusdatei „nur Haltelinie“, 159002 kam zuletzt unscharf. Gespeichert sind nur Grünbeginne, kein Grünende.
- Deshalb noch KEIN Ansagen. Neu nur Messung: Ereignis `gruppenKreuzung` schreibt an 4449618788 je Prognosestand alle Stadtgruppen der Kreuzung mit Peilung, Abbiegerichtungen, unscharf und Grünfenstern (Sekunden ab jetzt). Test `t_kreuzung159.cjs`.
- Danach prüfen: Welche Gruppe wird 2–3 s vor Links-Grün rot? Dann Kopplung bauen.

## 24.12.2026 · Ebene Ampel-Qualität während Navigation/Simulation ausgeblendet (Bereich Ampelprognose, Marco: „Ampelpunkte sind hier versetzt“)
- Die Punkte sind die Qualitätsebene (Mitte der Stadt-Haltelinien je Anlage), nicht die Ampeln. Sie sind jetzt nur in der Kartenansicht sichtbar, nicht während Navigation oder Simulation; Einstellung bleibt unverändert.

## 24.12.2026 · Fix: „Rückfahrt zum Start“ in der Simulation (Marco, Bild: Route nur 10 m)
- Ursache: Am Ziel beendete `arrived()` über `endNav` auch die Simulation. Die App schaltete zurück auf das echte GPS (steht am Start), die Rückfahrt wurde von dort aus berechnet: 10 m.
- Jetzt bleibt die Simulation am simulierten Ziel stehen; „Rückfahrt zum Start“ rechnet von dort, „Los“/„Simulieren“ startet die Fahrt wieder. Test `t_sim_rueckfahrt.cjs`. Nur Testversion, in der Simulation auf dem iPhone prüfen.
## 24.12.2026 · Bremslichter und Scheinwerfer am Positionssymbol (Funktions-Agent, Marco: „wenn die Geschwindigkeit verringert wird, Bremslichter … nachts Scheinwerfer“)
- Bremslichter (zwei rote Leuchten hinten) gehen an bei Verlangsamen über 1,2 m/s² (1,5 s Nachleuchten) und nach dem Anhalten für 20 s (Ampel); Scheinwerfer-Lichtkegel nach vorn, sobald die App nachts ist (Tag/Nacht wie die Karte). Bei ungenauem GPS (Kreis mit Punkt) beides aus.
- Test `t_bremslicht.cjs`, Bild design/fahrzeug-2412/licht_bremse.png. Nur Testversion, im Auto ungetestet.
## 24.12.2026 · Mehr Autotypen und schrullige Symbole (Funktions-Agent, Marco: „unterschiedliche Autos wie SUV, Kombi … Blumen oder Zombie-Rettungswagen“)
- Positionssymbole jetzt 14: Pfeil, Kleinwagen, Limousine, Kombi, SUV, Pickup, Rennwagen, Bus, Lastwagen, Motorrad, Fahrrad sowie Blumenauto, Zombie-Rettung, Marienkäfer. Alle im Comic-Stil, eigene Standardfarbe, Farbwahl wirkt auf die Karosserie.
- Alte Auswahl „Auto“ heißt jetzt Kleinwagen (gleiche Kennung), „Sportwagen“ → „Rennwagen“. Bild: design/fahrzeug-2412/vergleich_comic_v3.png. Nur Testversion.
## 24.12.2026 · Simulation: Rotphase passt zur Anzeige (Bereich Ampelprognose, Marco: Leiste „Rot · 36 s“, unten „Rot · noch 1–60 s“)
- Ursache: Die Simulation würfelte die Rotdauer (12–40 s) unabhängig von der Spanne, die die App unten zeigt (waitSpan, Rückfall 5–60 s).
- Neu: `simRotDauer()` zieht die Dauer aus der angezeigten Spanne der Ziel-Ampel (sonst 12–40 s). Die Leiste heißt jetzt „Sim · Rot x s“, damit erkennbar ist, dass die Zeit simuliert ist. Position der Leiste und Spuranzeige unverändert.
- Breite Spannen (1–60 s): Entscheidung 18.12. (A+D) bleibt, Spanne trifft 8 von 9; kein Beleg für eine Änderung. Die Anzeige beim frühen Erscheinen deckt PR #145 (nur im Halt immer sichtbar).
- Im Auto/Simulation prüfen: Leiste und Feld unten nennen ähnliche Zeiten.

## 24.12.2026 · Radstreifen aus der Spuranzeige im Automodus (Bereichs-Agent Navigation, Marco: Luftbild Prager Str./Russenstr. + Regel vom 06.12.)
- Luftbild (Marco, Apple Karten): stadtauswärts zwei Autospuren (links geradeaus, rechts geradeaus + rechts) und ganz rechts ein Radstreifen mit vorgezogener Haltlinie. Das passt zur Anzeige „geradeaus | geradeaus + rechts | geradeaus“: die dritte „Spur“ war der Radstreifen. Dass der Radstreifen in OSM als Spur mitgezählt ist, ist nicht belegt (Daten aus der Sitzung nicht lesbar), aber die einzige Erklärung, die zu Bild und Anzeige passt.
- Regel (allgemein, nur bei ausdrücklichen OSM-Tags je Spur): Spuren mit `vehicle`/`motor_vehicle`/`access:lanes` = no, oder `bicycle`/`bus`/`psv:lanes` = designated ohne Freigabe für Autos, zählen nicht als Autospur und fallen im Automodus aus der Spuranzeige und der Empfehlung. Voraussetzung: Spurzahl in OSM = Spurzahl des Routers, Tags der Straße vor der Kreuzung (≤ 80 m). Radmodus unverändert. Ohne solche Tags ändert sich nichts. Test `t_radspur.cjs`.
- Offen: Ob diese Stelle in OSM wirklich so getaggt ist (z. B. nur `bicycle:lanes`), zeigt der nächste Simulationslauf im Fahrtprotokoll (Ereignis `spuren`, Feld „x“ = ausgeblendet). Fehlen die Tags, bleibt die dritte Spur; dann wäre die OSM-Angabe unvollständig, und Marco entscheidet, ob sie ergänzt werden soll (nicht vor seiner Zustimmung).

## 24.12.2026 · Spuranzeige Prager Str./Russenstr. und Simulationsleiste (Bereichs-Agent Navigation, Marco: „mittlere Spur zeigt geradeaus und rechts“)
- Befund: Die App zeigt, was der Router liefert (3 Spuren: geradeaus | geradeaus+rechts | geradeaus, rechte zwei als Weiterfahrt-Spuren empfohlen wegen „danach 2 Spuren“). Ob das so in OpenStreetMap steht oder die dritte Spur eine Bus-/Radspur ist, ist NICHT belegt: Die Daten waren aus meiner Sitzung nicht lesbar (Overpass gesperrt, der Prüflauf in GitHub Actions wurde von der Sicherheitsprüfung blockiert). Darum bewusst keine Regel in die Spurlogik eingebaut.
- Neu: Das Fahrtprotokoll schreibt jetzt zu jeder Spuranzeige die Router-Rohdaten (Ereignis `spuren`: Spuren mit Hinweisen, * = nutzbar, empfohlene Spuren, Straße). Damit ist der nächste Durchlauf der Simulation an dieser Stelle eine Datenprüfung.
- Simulationsleiste: wird nicht mehr vom Tachofeld verdeckt (rückt nach oben, sonst vor das Tachofeld). Test `t_simleiste.cjs`.

## 24.12.2026 · [AMP] Ampelfeld erscheint nicht mehr zu früh (Marco 16:55, Simulation Breslauer Str.)
- Vorher: Mit Route erschien jede Ampel der Route bis 500 m voraus, auch hinter einem noch ausstehenden Abbiegen und auch nur als Spanne („ca. Grün in 56–96 s · schaltet unregelmäßig“).
- Neu (nur Anzeige, `ampelSichtbar` in renderCore): Ohne Tempo-Empfehlung (Spanne, gelernt, unbekannt) erst ab max(150 m, 15 s Fahrt): 30 km/h → 150 m, 50 km/h → 208 m. Mit verlässlicher Stadt-Prognose und Tempo-Empfehlung wie bisher bis 500 m. Liegt noch ein Abbiegen davor, erscheint die Ampel erst nach dem Abbiegen, außer sie folgt ≤ 100 m danach; mit Empfehlung dann ab max(200 m, 20 s): 30 km/h → 200 m, 50 km/h → 278 m. Währenddessen steht „Gute Fahrt · Die nächste Ampel erscheint rechtzeitig“.
- Annäherung, Lernen und Fahrtprotokoll laufen unverändert (die Anzeige ist nur ausgeblendet; bei Halt oder < 80 m immer sichtbar). Ohne Navigation unverändert.
- Test `t_ampel_sicht.cjs`; 37 Tests und 24 Browser-Tests grün.
- Im Auto prüfen: Fahrt mit Route, Ampel hinter einem Abbiegen erscheint erst danach; auf freier Strecke Spannen-Ampeln erst ab ~150–200 m.

## 24.12.2026 · Natürliche Stimme „Ramona“ (Piper) auf dem Gerät (Bereichs-Agent Navigation, Marco: „Starte Weg 2“, Hörprobe → Ramona)
- Einstellungen › Stimme: „Natürliche Stimme laden (92 MB)“ → lädt einmal (am besten WLAN), danach an/aus. Sie läuft ohne Netz, kostenlos, ohne Server und Konto. Bis sie bereit ist oder bei einem Fehler spricht weiter die Systemstimme. „Probe“, Tempo und alle Ansagen nutzen sie.
- Technik: Web Worker `stimme/worker.js` (Piper-Phonemisierer mit eSpeak NG + ONNX Runtime Web, WebAssembly). Dateien (Modell 61 MB, Phonemisierer 18 MB, ONNX-Wasm 10 MB) liegen im Zweig `agent/stimme-daten` (gebaut mit `tools/stimme_bauen.py`) und im Zwischenspeicher `gw-stimme-v2`. Gesprochene Sätze werden gemerkt, das „Jetzt …“ der nächsten Abbiegung wird bei der Vorankündigung vorbereitet (Erzeugen dauert ~1 s).
- Geprüft: echter Chromium-Worker erzeugt Sprache aus dem Modell (3,6 s Audio in ~1 s), App-Ablauf mit Attrappen-Worker (`tests/browser/t_piper.js`). Nicht geprüft: Klang und Geschwindigkeit auf dem iPhone, Stummschalter (Ton läuft über Web Audio, `audioSession=playback`), Speicherverbrauch.
- OFFEN VOR LIVE (Marco): Lizenz. eSpeak NG ist GPL-3 (steckt im Phonemisierer, getrennt als Wasm im Worker geladen); Stimme „Ramona“ stammt aus dem M-AILABS-Datensatz (Lizenz siehe Quelle). Quellenvermerk steht in „Quellen und Lizenzen“, LIZENZ.txt im Datenzweig. Vor der Übernahme nach main bitte rechtlich einordnen (zusammen mit Impressum/Datenschutz).
- Im Auto/iPhone prüfen: Laden im WLAN, dann Probe, Fahrt mit Ansagen, Flugmodus, Stummschalter, Hörbarkeit.

## 24.12.2026 · Positionssymbole im Comic-Stil mit Farben (Funktions-Agent, Marco: „folgen nicht dem Comic Style und alle sind gelb“)
- Neu gezeichnet: dicke dunkle Kontur, flache Farben, weiße Glanzkante, weißer Aufkleber-Rand (auch am Tag). Jedes Fahrzeug hat eine eigene Standardfarbe: Pfeil gelb, Auto rot, Sportwagen blau, Bus grün, Lastwagen orange, Motorrad violett, Fahrrad türkis.
- Einstellungen › Verkehr: Farbwahl (Regenbogen = je Fahrzeug eigene Farbe, sonst Gelb/Rot/Blau/Grün/Orange/Violett/Pink), `set.carCol`.
- Vergleich mit Kartensymbolen: design/fahrzeug-2412/vergleich_comic.png. Nur Testversion.
## 24.12.2026 · Stummschalter-Hinweis bei der Stimmen-Probe auffälliger (Bereichs-Agent Debugging/Optimierung)
- Prüfung: Der Hinweis aus PR #137 war in der ausgelieferten Testversion (Test 48) enthalten, stand aber nur als letzter Satz im langen Grautext unter der Stimmenauswahl. Jetzt eigene fette Zeile direkt unter „Probe“. Marcos Bild (IMG_8556) zeigte: auch die erste Fassung wäre unsichtbar geblieben, denn Absätze der Klasse `sx` sind in den Einstellungen bis zum Tippen auf das „i“ ausgeblendet (`.sr .sx{display:none}`); der Hinweis steht deshalb ohne diese Klasse. Test `t_stumm_hinweis.cjs` prüft das, gemessen: Höhe 59–78 px, display:block.
- Erkennen kann eine Web-App den Stummschalter nicht (keine Abfrage in Safari). Möglich wäre nur, `navigator.audioSession.type='playback'` zu setzen (Ton ignoriert dann den Stummschalter, unterbricht aber Musik anderer Apps). Nicht gebaut, Ausgabe unverändert, bei Marco nachfragen.

## 24.12.2026 · Blätter ragten oben unter die Safari-Adressleiste (Bereichs-Agent Debugging/Optimierung)
- Marcos Bild (Legende, Testversion, iPhone-Safari): Reiter oben abgeschnitten, „Schließen“ mit Leerraum darunter. Ursache: `.sheet` war `max-height:88vh`; `vh` ist auf dem iPhone die Höhe ohne eingefahrene Leisten, das Blatt war also höher als der sichtbare Teil und ragte oben unter die Adressleiste (Titel, X und Reiter lagen außerhalb). Betrifft alle Blätter und auch die Live-Version (dort noch `88vh`). Die Einstellungen hatten schon `dvh`.
- Behoben: `dvh` hinter jedem `vh` (Blatt, Querformat, Routenliste, Navi-Menü). Test `t_blatt_dvh.cjs` (jede vh-Höhe braucht dvh dahinter). Echtes Safari lässt sich hier nicht nachstellen.
- Im Auto/auf dem iPhone prüfen: Legende öffnen in Safari und als Homebildschirm-App, Titel und Reiter oben sichtbar, in jedem Reiter bis „Schließen“ scrollbar; ebenso Suche, Routenvorschau.

## 24.12.2026 · Eigenes Positionssymbol wählbar (Funktions-Agent, Marco: „Fahricon gelber Pfeil soll änderbar sein … Größenänderung … kleine Fahrzeuge“)
- Neu in der Testversion (Einstellungen › Verkehr › „Symbol für deine Position“): Pfeil (Standard, wie bisher) oder Comic-Fahrzeug von oben: Auto, Sportwagen, Bus, Lastwagen, Motorrad, Fahrrad; dazu Größe Klein/Mittel/Groß. Auswahl wird gespeichert (`set.carIco`, `set.carSz`).
- Fahrtrichtung bleibt bei jedem Symbol klar (kleiner Pfeil vor der Front); der Kreis mit Punkt bei ungenauem GPS bleibt unverändert.
- Test `t_fahrzeug_symbol.cjs`; Vorschau Tag/Nacht in design/fahrzeug-2412/. Nur Testversion.
- Im Auto/iPhone prüfen: Auswahl bleibt nach Neustart; Größe ändert sich sofort; Front zeigt bei geneigter Karte klar nach vorn.
## 24.12.2026 · Natürlichere Stimmen: Hörproben zum Vergleichen (Bereichs-Agent Navigation, Marco: „etwas normalere Stimmen“)
- Befund: Web-Apps bekommen auf dem iPhone nur die fest eingebauten Stimmen; in iOS nachgeladene Premium/Erweitert-Stimmen und Siri-Stimmen gibt Safari nicht an Webseiten weiter (WebKit-Fehler 290497; gleiche Aussage in [Issue #18](https://github.com/Petit-a-petit-francais/Petit-a-petit-francais.github.io/issues/18), [Issue #150](https://github.com/mbenfowler/bird-alert/issues/150)). Die App wählt schon die beste vorhandene Stimme.
- Neu in der Testversion (Einstellungen › Stimme): „Alle Stimmen anhören“ spielt jede deutsche Stimme mit Namen und demselben Satz nacheinander vor, „Diese nehmen“ übernimmt die gerade laufende; dazu Tempo (Langsamer/Normal/Schneller). Test `tests/browser/t_stimmen.js`.
- Wege zu wirklich natürlicheren Stimmen (Entscheidung Marco, braucht Dienst/Kosten): Sprachdienst im Netz (z. B. Azure/Google Neural über Supabase-Funktion, Cache je Satz), Neuronale Stimme im Browser (Piper, ~60 MB, offline, hier nicht testbar), vorab erzeugte Sätze (nur feste Teile, Straßennamen bleiben Systemstimme), native App (Capacitor) mit allen iOS-Stimmen.
- Im Auto/iPhone prüfen: „Alle Stimmen anhören“, welche Stimmen erscheinen?
## 24.12.2026 · Fix: P+R- und Tankstellen-Symbole beim Herauszoomen zu groß (Marco, Bild)
- Ursache: Die Symbole waren feste Bildschirm-Elemente (HTML-Marker, 40 px) ohne Zoom-Anpassung und lagen über allen Kartenebenen.
- Jetzt echte Kartenebenen wie Ampeln und Blitzer: Größe wächst mit dem Zoom (Tankstelle ab Zoom 12, P+R ab Zoom 8), liegen unter Baustellen, Ampeln, Favoriten, Blitzern (Ampeln und Zahlen werden nie verdeckt), Tankstellen blenden sich bei Gedränge selbst aus, markenlose zuletzt. Bilder entstehen im Comic-Stil mit Nachtrand wie die anderen. P+R-Zahl und Markenschild sind ins Bild eingebaut und können nichts mehr überdecken.
- Test `t_pr_tank.cjs` erweitert; im Browser mit Kartenstil-Attrappe geprüft (Zoom 10 und 15, Bilder design/pr-tank-2412/karte_zoom*.png). Nur Testversion.
- Auf dem iPhone prüfen: Herauszoomen (gekippt): Größe der Symbole etwa wie Ampeln/Baustellen?

## 24.12.2026 · Fehler: P+R- und Tankstellen-Symbole blieben beim Verschieben der Karte stehen (Marco)
- Ursache: Mein Comic-Stil setzte `position:relative` auf die Symbole und überschrieb damit die Kartenposition (MapLibre braucht `position:absolute`). Behoben, Test `t_pr_tank.cjs` prüft das jetzt. Im Browser geprüft: Symbole liegen absolut mit je eigener Kartenposition.
- Im Auto/iPhone prüfen: Karte verschieben und zoomen, die Symbole wandern mit.

## 24.12.2026 · F9/F10 Comic-Symbole für P+R und Tankstellen (Wunsch Marco)
- P+R: blaues „P+R“-Schild mit dicker dunkler Kontur wie die übrigen Kartensymbole, darunter ein Zahlen-Schild in Ampelfarbe (grün/gelb/rot, grau „?“ bei veralteten Daten, wie vorher).
- Tankstelle: Comic-Zapfsäule statt ⛽, daran ein kleines selbst gestaltetes Markenschild (Farbe + Kürzel, keine Original-Logos): Aral A, Shell S, Esso E, TotalEnergies T, Jet J, HEM, Star ★, Orlen OR, OMV, bft, Avia AV u. a.; Marke aus OSM-Feldern brand/operator/name. Ohne bekannte Marke nur die Zapfsäule.
- Nachts weißer Rand wie bei den anderen Symbolen. Test `t_pr_tank.cjs` um Marken erweitert. Bilder: design/pr-tank-2412/comic_tag.png, comic_nacht.png. Nur Testversion.

## 24.12.2026 · F9 Park+Ride-Plätze + F10 Tankstellen (Wunsch Marco: „Freie Plätze klingt gut sowie Tankstellenanzeige“)
- F9: Auf der Karte erscheinen die 7 Leipziger Park+Ride-Anlagen als Pille „P+R 207“ (grün ab 20 % frei, gelb ab 5 %, rot darunter oder 0, grau „?“ ohne aktuelle Daten). Tipp öffnet Details (freie von gesamt, Stand, Adresse, Kosten, E-Laden) mit „Navigieren“. Quelle: Stadt Leipzig Open Data (WFS/GeoJSON, ODbL, alle 5 Min), direkt aus dem Browser; die Antwort erlaubt CORS für dms314.github.io (in dieser Umgebung geprüft, Format an echter Antwort vom 24.12. 13:30 gebaut, liegt als Testdatei bei). Daten gelten nur bis 60 Min Alter: am 24.12. meldeten 2 Anlagen (Knauthain, Völkerschlachtdenkmal) seit 09.03.2026 nichts, Krakauer Straße seit 05:14 → grau. Fehlt die Verbindung, steht „Park+Ride: keine Daten erreichbar“ und in den Einstellungen der Zustand. Schalter „Park+Ride: freie Plätze“ (Standard an).
- F10: Tankstellen (OSM amenity=fuel) als ⛽ ab Kartenzoom 12, per Overpass je 0,1°-Feld einmal, höchstens ein Abruf alle 15 s. Tipp = Name, Adresse, Öffnungszeiten, „Navigieren“. Keine Preise. Schalter „Tankstellen auf der Karte“ (Standard an). Ladesäulen nicht gebaut (nicht genannt).
- Test `t_pr_tank.cjs` (mit echter Antwort in `tests/daten/`); Browser-Probelauf: 7 Pillen, keine Fehler. Bild: design/pr-tank-2412/symbole.png.
- Im Auto/auf dem iPhone prüfen: Erscheinen die P+R-Pillen auf der Karte mit Zahlen? Wenn nicht: Einstellungen > „Park+Ride: freie Plätze“ zeigt den Grund. Tankstellen: Karte auf Leipzig zoomen, kommen ⛽ nach ein paar Sekunden?
## 24.12.2026 · [AMP] A19 Freie Rechtsabbiegespur Prager → Naunhofer ohne Ampel
- Marco: Auf der Spur gibt es nur eine Fußgängerampel und einen Zebrastreifen. Neu: Liste `FREIE_SPUR` (Ampel 2756398146, Anfahrt 325° ±45°, Route biegt rechts ab). Dort wird die Ampel nicht angezeigt (findTarget überspringt sie) und deshalb auch nichts gelernt. Geradeaus auf der Prager, Linksabbiegen, andere Zufahrten und andere Ampeln bleiben unberührt. Keine allgemeine Regel: die Daten tragen sie nicht, die Liste wächst mit Marcos Hinweisen.
- Test `t_freie_spur.cjs`; 32 Tests und 22 Browser-Tests grün.
- Im Auto prüfen: Prager Richtung Nordwest, rechts in die Naunhofer: kein Ampelfeld an der Spur. Geradeaus: Ampel wie bisher.

## 24.12.2026 · F7 Zwischenstopp (Bereichs-Agent Navigation, Marco: „Zwischenstopp macht Sinn“)
- Vor dem Start: in der Routenvorschau „+ Zwischenstopp“ → Ort suchen → Vorschau zeigt „Stopp: … · danach weiter zu …“; „Zwischenstopp entfernen“ nimmt ihn wieder heraus. Unterwegs: im Navi-Menü „+ Stopp“ / „Stopp entfernen“.
- Ein Stopp ist eine Etappe (`NAV.dest` = Stopp, `NAV.final` = Ziel). Bei Ankunft am Stopp („Zwischenstopp erreicht. Weiter zum Ziel“) rechnet die App automatisch zum Ziel (mit Parkplatz-Zuordnung). Neuberechnung nach Abweichen, Stau-/Sperr-Umfahrung und Fortsetzen nach App-Neustart behalten den Stopp. Ohne Netz bleibt die alte Route, Wiederholung frühestens nach 8 s.
- „Ankunft senden“ nennt das Ziel; Zeit = Ankunft am Stopp + 5 Min Pause (Annahme) + geschätzte zweite Etappe (ohne Verkehr). Oben im Navi zeigt die Ankunft den Stopp („Stopp · …“).
- Grenzen: nur ein Stopp; Stopp wird in der Suche gewählt (nicht per Kartenpunkt); Etappe 2 wird erst am Stopp mit aktuellem Verkehr gerechnet.
- Test `t_zwischenstopp.cjs`. Version unverändert.
- Im Auto prüfen: Stopp in der Vorschau setzen, losfahren, am Stopp ankommen (Ansage + Weiterfahrt), „Ankunft senden“, Flugmodus beim Wechsel zur zweiten Etappe.
## 24.12.2026 · F8 „Wenig sprechen“ (Marco: „sollte eigentlich schon drin sein“)
- Befund: Gab es schon. Live und Testversion haben im Seitenmenü während der Navigation die Wahl Lautlos / Wichtige / Alle (`set.vol`). Wichtig war: Jetzt abbiegen, Blitzer, Wetter, Verkehrswarnung, Test. Es fehlte in den Einstellungen und „Neue Route“ war nicht wichtig.
- Neu: Einstellung „Umfang der Ansagen“ (Alle / Wenig sprechen), mit Erklärung; „Neue Route“ zählt jetzt als wichtig. Vorankündigung 150 m, Spurhinweise, Start/Ziel entfallen weiter.
- Test `t_wenig_sprechen.cjs`. Nur Testversion.

## 24.12.2026 · F6b Tempo-Warnton einstellbar in 5er-Schritten (Marco)
- Marco: „Tempo Warnton sollte einstellbar sein mit 5er Schritten, 55 km/h, 60 km/h“. Gelesen als Schwelle über dem Limit: Aus, +5, +10, +15, +20 (bei Tempo 50: ab 55, 60, 65, 70). Die Einstellung zeigt das Beispiel für Tempo 50. Der alte Schalter „An“ zählt als +5.
- Test `t_tempo_warnton.cjs` erweitert. Nur Testversion.

## 24.12.2026 · F6 Tempo-Warnton (optional, Agent Neue Funktionen)
- Nach Marcos Auftrag „weitere Funktionsvorschläge“: Liste in AUFTRAEGE.md (F7–F12); oberste Empfehlung ohne Marcos Zutun: Tempo-Warnton.
- Neu: Schalter „Warnton bei zu schnell“ (Standard aus). Dreifach-Ton + „Tempolimit 30“, wenn 4 s lang mehr als 5 km/h über einem eingetragenen Limit; danach 45 s Pause oder anderes Limit. Nicht bei vermutetem Limit, nicht in der Simulation. Ereignis `tempoWarnung` im Fahrtprotokoll.
- Test `t_tempo_warnton.cjs`. Nur Testversion.
- Im Auto prüfen: Kommt der Ton nur bei echtem Zu-schnell, nicht an Limitwechseln (Limit-Wechsel kann kurz verzögert sein)?

## 24.12.2026 · [AMP] Bahn-/Bus-Rückfrage: dritte Antwort „Kam später“ (Marco 11:52)
- Fahrt 24.12. 11:13, Linie 74: Plan 12:22, Echtzeit +136 s. Bei 647 s fragte die App „gekommen?“ (Planzeit −14 s), du hast nicht geantwortet (Fenster lief ab, bahnAntwort leer). Bei 701 s stand dieselbe Linie 74 mit +21 s an der nächsten Ampel (Schönbachstr.): Der Bus kam also später als angezeigt. Zwei Antworten reichten nicht.
- Neu: Knöpfe „Kam“ · „Kam später“ (gelb) · „Kam nicht“. „Kam später“ sperrt die Fahrt nicht (anders als „Kam nicht“), steht als `bahnAntwort … spaeter` im Fahrtprotokoll und geht als antwort=spaeter an den Server, getrennt von „nicht“ zu zählen. Drei Knöpfe ohne Symbole, kleinere Schrift, auf dem iPhone SE (320 px) eine Zeile, 46 px hoch, 56–107 px breit.
- Tests: `t_bahn_rueck.cjs` (+4), `tests/browser/t_bahnfrage3.js`. SQL für den Server: `supabase/bahn_rueck_spaeter.sql` (Marco führt es VOR dem Übernehmen im SQL-Editor aus, sonst lehnt der Server „spaeter“ ab, die App ignoriert den Fehler).
- Trefferquote B6: kam / später / nicht getrennt zählen.

## 24.12.2026 · [AMP] Zebrastreifen-Halt wurde in Leipzig nie erkannt (Prager/Naunhofer, Fahrt 11:13)
- Befund: Marco hielt dort 50 s an der Rechtsabbiegespur mit Zebrastreifen. Die App wertete das als Rechtsabbieger-Halt der Ampel (Ergebnis „grünpfeil“), nicht als „Zebra“. Gleiche Ecke wie am 05.12. (PR #46, E: Halte ≤ 30 m am Zebrastreifen nicht lernen; Marco bestätigte am 06.12., dass der Zebrastreifen in OSM steht).
- Ursache: Die Zebrastreifen (CROSS) wurden nur für Routen außerhalb der Leipzig-Datei geladen, in Leipzig also nie. Regel E lief hier nie.
- Fix: `loadRouteCrossings` lädt die Zebrastreifen (highway=crossing, nicht Ampelübergänge) im Umkreis von 30 m der Route immer. Test `tests/browser/t_zebra.js`; 28 Tests und 21 Browser-Tests grün.
- Offen: Die Rechtsabbieger-Ampel 2756398146 wird dort weiter angezeigt (Stadt führt eine Rechtsabbieger-Gruppe 1557003 mit Haltelinie); ob die freie Abbiegespur signalgesteuert ist, steht nicht fest. Nicht geändert.
- Im Auto prüfen: Halt am Zebrastreifen an Prager/Naunhofer: im Fahrtprotokoll erscheint „zebra“ statt „grünpfeil“, nichts wird gelernt.

## 24.12.2026 · F5 „Gleich Grün · Motor an“ (Wunsch Marco, Agent Neue Funktionen)
- Marco: Start-Stopp schaltet den Motor im Stand selbst aus → keine „Motor aus“-Empfehlung, nur der Hinweis vor Grün. Kein Mindestwert nötig.
- Blaue Pille „Gleich Grün · Motor an“ (plus kurzer Ton) erscheint nur, wenn: du an der Haltelinie wartest (mind. 5 s Stand), die Ampel Rot ist, die Restzeit aus der Stadt-Prognose als Sekunden gezeigt wird (nicht Tendenz/gelernt/Spanne) und noch höchstens 5 s fehlen. Bei breiter Zeitspanne (unregelmäßige Ampel) nie, damit kein sicheres Grün vorgetäuscht wird. Verschwindet beim Losfahren. Schalter in den Einstellungen („Gleich Grün“ im Stand, Standard aus, Marco: optional). Fahrtprotokoll: Ereignis `motor`.
- Test `t_gleich_gruen.cjs`. Nur Testversion, Ampelanzeige selbst unverändert (nur eine Zeile merkt sich die Restzeit).
- Im Auto prüfen: Kommt der Hinweis ca. 5 s vor Grün an Ampeln mit Stadt-Sekunden? Stadt-Grünbeginn kann bis ~13 s nach echtem Grün liegen (1328005), dort kommt er dann zu früh.

## 24.12.2026 · [AMP] Routenstart: keine Ampel-, Bahn-, Bushinweise vor dem Losfahren (Marco 10:59)
- Neu `navGo`: Nach „Route starten“ ist die Annäherung (und damit Ampelfeld, Bahn- und Bushinweis, Lernen) aus, bis zwei Fixe nacheinander echte Fahrt (≥ 2,8 m/s, kein GPS-Sprung) melden. Danach bleibt alles an, auch bei Halt an der Ampel oder im Stau. Fortgesetzte Navigation, Simulation und Start während der Fahrt: sofort an.
- Test `t_routenstart.cjs`; alle 26 Tests und 20 Browser-Tests grün.
- Im Auto prüfen: Route im Stand starten, nichts Ampel-/Bahnartiges bis zum Anfahren; dann normal.

## 24.12.2026 · C1b Nachtrag 2: Annäherungsanzeige beginnt später [DES]
- Fahrt 24.12. 10:46 (Test 27): Füllung begann immer 500 m vor der Abbiegung bzw. gleich nach der letzten. Marco: viel zu früh.
- Jetzt rund 10 s vorher: 80 m (bis 29 km/h), 111 m bei 40, 139 m bei 50, 278 m bei 100, höchstens 400 m. Beginn bleibt je Abbiegung stehen, damit beim Bremsen nichts zurückspringt.
- Im Auto prüfen: Beginn passend, vor allem in Tempo 30 und auf der Bundesstraße?
## 24.12.2026 · [AMP] Bahnhinweis beim Routenstart (Fahrt 24.12. 10:46, Test 27)
- Befund: 66 s Stand am Start, dann Anfahren auf 23 km/h. Bei 77 s zeigte die App „Linie 15 → Miltitz“ (nur Plan 10:48, keine Echtzeit) an der Ampel 500 m voraus. Ursache: Die Ankunftsschätzung nutzt das geglättete Tempo (noch ~0 nach dem Stand) mit Untergrenze 15 km/h: 119 s statt real ca. 75 s. Damit lag die Bahn scheinbar „kurz nach uns“ und wurde gezeigt, obwohl sie real erst deutlich später gekommen wäre.
- Fix: Beschleunigt man > 2 m/s über dem geglätteten Tempo, zählt das aktuelle Tempo (ETA_AT). Kriechen und Stop-and-go bleiben bei der Untergrenze. Test in `t_ankunft.cjs` (+2).
- Auswertung derselben Fahrt: 5 Ampeln, alle ohne Halt; „Meist/Eher Grün“ (82 %, 71 %, 55 %) 3 von 3 durchgefahren; keine Spanne ohne Halt prüfbar; gelernte Sekunden („aus Fahrten gelernt“) kamen nicht vor, die Sekunden bei 2756385252 stammten von der Stadt. Zählstand gesamt: „Eher Grün“ 7 von 12.
- Im Auto prüfen: Routenstart nach längerem Stand an einer Ampel mit Bahn in der Nähe: kein Bahnhinweis, wenn die Bahn real erst nach uns käme.

## 24.12.2026 · A2 [AMP] Sechs alte Browser-Tests an den heutigen Stand angepasst
- `t_mehrampeln`: „kurze Sicht schlecht: gesperrt“ war KEIN App-Fehler. Seit Weg D (18.12., Marco: A+D) zeigt eine Gruppe mit 70 % auf 10 s nur die Spanne ±20 s statt gesperrt zu sein. Test erwartet jetzt die Spanne.
- `t_anzeigeregel`, `t_nachtunbekannt`, `t_rueckfall`, `t_rueckstau`, `t_spanne`: Erwartungen waren überholt durch gewollte Änderungen: Texte „Voraussichtlich Grün/Rot“, „Wechselt bald“ (groß), „nachts oft aus“, „Immer eine Prognose“ (22.12., Chance statt leerer Zeile), Rückfall „Erfahrung aus allen Ampeln“ unter 6 Halten, und gelernte Sekunden bleiben sichtbar (Marco 24.12.).
- Alle 19 Browser-Tests grün. Keine App-Änderung.

## 24.12.2026 · C1b Nachtrag: Annäherung wieder über die ganze Navi-Karte [DES]
- Marco: Anzeige soll die ganze Karte füllen. Jetzt gleichmäßige Füllung (24 %, letzte 60 m 38 %) statt Verlauf mit Pfeil, dazu der kräftige Balken unten; Nebentext dunkler (nachts heller).
- Test `t_design2412b.cjs` rechnet den Kontrast nach (mindestens 4,5:1, Tag und Nacht).
- Im Auto prüfen: ist die Füllung beim kurzen Hinsehen erkennbar?
## 24.12.2026 · B1 Startzeit, A2 alte Browser-Tests (Bereichs-Agent Debugging/Optimierung)
- B1 gemessen (390×844, lokal): Seite lädt in ~0,4 s, JS-Heap 10 MB. Übertragen werden gezippt ca. 170 kB (index.html) + ca. 300 kB (Karte); daten: signals 37, roadworks 13, closures 9 kB gezippt. Also kein Engpass. Kleine Verbesserung: die zwei Hauptschriften werden vorab geladen (spart eine Wartezeit beim ersten Text). `arr.png`, `arr_full.png`, `nav.png` (250 kB) liegen im Repo, werden aber nirgends geladen (nur Altlast, nichts gelöscht).
- A2: 45 alte Browser-Tests gegen den heutigen Stand gelaufen: 13 grün (jetzt `tests/browser/`, eigener Workflow), 12 mit Fehlschlägen, 20 brechen vor dem Test ab. Einordnung in der Auftragsliste (A2).
- Im Auto prüfen: nichts Neues; Schrift erscheint beim Start einen Tick früher.


## 24.12.2026 · B4 Sprachansagen-Zeitpunkte (Bereichs-Agent Navigation)
- Neuer Test `t_ansagen.cjs` auf erfundener Strecke (keine echten Orte) bei 10, 30, 50, 90, 130 km/h: je Abbiegung genau eine „Jetzt“-Ansage ≥ 3 s vor der Abbiegung (33 m bei 10–30 km/h, 56 m bei 50, 100 m bei 90, ~125 m bei 130), Vorankündigung höchstens einmal, zwei Abbiegungen 120 m hintereinander bekommen beide „Jetzt“, Ziel ohne „Jetzt“. Kein Fehler gefunden, App-Code unverändert.
## 24.12.2026 · A14 Gelerntes nie als Sekunden ([AMP], Marco: „Lass die Regel wieder gelten“)
- Gelernte Phasen ohne Stadt- oder Servertakt zeigten „ca. Grün in x s“. Jetzt nur noch Tendenz („Wechselt bald“, „Voraussichtlich Grün/Rot“) wie in Anzeigeregel A vom 10.12. Legendentext angepasst. Test `t_gelernt_ohne_sek.cjs`.
- Im Auto prüfen: an Ampeln mit nur eigenem Lernen steht keine Sekundenzahl mehr im Ampelfeld.
## 24.12.2026 · A14 abgeschlossen: gelernte Sekunden bleiben sichtbar ([AMP], Marco 08:55)
- Marco: Gelernte Zeiten wie „ca. Grün in x s · aus Fahrten gelernt“ dürfen sichtbar bleiben. Die kurz zuvor gebaute Einschränkung (PR #114) ist zurückgenommen, Anzeige wie vorher. Gilt als Ausnahme von Anzeigeregel A (nur für gelernte Sekunden ohne Stadt-/Servertakt).
- Messen: in künftigen Fahrtprotokollen zählen, wie oft diese Sekundenwerte stimmen (Abweichung beim Grünbeginn); bisher 3 von 3 (23.12.).

## 24.12.2026 · B4 Wende-Logik abgesichert (Bereichs-Agent Navigation)
- Neuer Test `t_wende.cjs` für „Wenden als Hinweis auf ein Hindernis“: Hinweis nur bei Gegenrichtung und (neue Route <5 Min oder Ø <12 km/h); nicht im Stand, nicht kurz vor dem Ziel, nur einmal je Route; Sperrstrecke ≈300 m und endet 150 m vor dem Ziel. Alles besteht, App-Code unverändert.
- Nicht geprüft: Sprachansagen-Zeitpunkte (Abstände je Tempo) an echten Routen; dafür fehlen nachgestellte Routen im Repo (`tools/zeitleiste/route*.json` liegen nur im Projektordner).

## 24.12.2026 · C1b Aussehen: Navi-Karte, Routenkarte, Ampelkarte, Legende, Tippflächen [DES]
- Je zwei Varianten gebaut, nach Marcos Dauerregel die empfohlene umgesetzt (Bilder: Projektordner `design/varianten-2412/`).
- Annäherung an die Abbiegung: blauer Balken am unteren Rand statt Fläche hinter dem Text (Alternative: Pfeil-Kachel füllt sich, zu klein).
- Routenkarte: höchstens ein Etikett, keins bei nur einer Route; größere, kontrastreiche Hinweise (Alternative: farbige Schilder, höher).
- Ampelkarte: gleiche Signalgruppen zusammengefasst, Schließen-Kreuz oben. Legende: vier Reiter statt drei Bildschirmlängen (Alternative Ampelkarte: Kennzahlen, passt nur bei gleichen Gruppen).
- Tippflächen in Einstellungen, Karte und Start mindestens 44 px, Knöpfe sehen gleich aus (Alternative: größere Knöpfe, auf SE muss man dann scrollen).
- Test `t_design2412b.cjs`; Aufnahmen auf SE, 15, Pro Max im nachgestellten Browser.
- Im Auto prüfen: ist der Balken vor der Abbiegung gut zu sehen?
## 24.12.2026 · A4 Service Worker / Offline (Bereichs-Agent Debugging/Optimierung)
- `sw.js` durchgesehen und mit nachgestelltem Speicher getestet (`t_sw.cjs`, 7 Fälle): kein Fehler gefunden, App unverändert.
- Im Auto/zu Hause prüfen: iPhone in den Flugmodus, App vom Homebildschirm starten (muss ohne Netz laden).

## 24.12.2026 · A5 Ladefehler (Bereichs-Agent Debugging/Optimierung)
- Alle 21 Abrufe durchgesehen: Zeitgrenzen und Fehleranzeige sind fast überall da. Echte Lücke: `loadWorks` ersetzte beide Teile, auch wenn nur einer ankam. Fiel `closures.json` (Stadtsperrungen) aus, fehlten Sperrungen für Routen, ohne Hinweis. Jetzt bleibt der letzte gute Stand je Datei, Einstellungen sagen „Abruf fehlgeschlagen, letzter Stand“.
- Ohne Netz sagt die Routensuche „Keine Route gefunden: kein Netz“.
- Test `t_ladefehler.cjs`. Version unverändert.
- Im Auto prüfen: Flugmodus, Ziel wählen: Meldung mit „kein Netz“.



## 24.12.2026 · F2 Ankunft senden + F3 Schnellziele Zuhause/Arbeit (Agent Neue Funktionen)
- F2: Im Navi-Menü neuer Knopf „Ankunft senden“: Teilen-Menü mit „Ich bin voraussichtlich um 17:42 Uhr bei <Ziel>. (Grünwelle)“. Nur Text, nie Standort oder Route; ohne Teilen-Menü wird kopiert. Uhrzeit wie in der Anzeige (inkl. Stauzuschlag).
- F3: Gespeicherte Orte, die „Zuhause“ oder „Arbeit“ (auch Büro, Home, zu Hause) heißen, erscheinen als Schnellziele auf der Startseite mit ungefährer Fahrzeit (OSRM, ohne Verkehrslage, ab letzter Position). Tipp startet die Fahrt und zeigt die Routen, sobald GPS da ist. Name ändern per ✎ in der Suche.
- Tests `t_eta_teilen.cjs`, `t_schnellziele.cjs`. Nur Testversion, Version unverändert, keine Supabase-Änderung.
- Im Auto prüfen: „Ankunft senden“ in WhatsApp/Nachrichten; Startseite mit umbenanntem Ort: Fahrzeit plausibel, Tipp startet Fahrt + Routenwahl.
## 24.12.2026 · [AMP] Auswertung Spannenbreite und „Eher Grün“ (A14/A15, ohne Codeänderung)
- Grundlage: alle Fahrtprotokolle mit `wartezeit`/`chance` (18.12.–24.12., 5 Fahrten). Echte Halte mit Spanne: 9, davon 8 getroffen (Rückfall „Erfahrung aus allen Ampeln“ 5/6, eigene Halte ≥ 6: 3/3). Echte Wartezeiten (13 Halte): Median 25 s, 80 %-Quantil rund 45–58 s. Der Rückfall 5–60 s liegt damit richtig; breiter (5–90/125 s) wird es nur bei Gruppen mit stark schwankenden Halten.
- „Eher Grün“ (55–75 %): 4 von 9 ohne Halt (44 %), „Meist Grün“ 85–90 %: 13 von 14. Bei n = 9 nicht signifikant (erwartet etwa 6 von 9), also kein belegter Eingriff. Beobachten, ab etwa 20 Fällen neu rechnen.
- Folgerung: Keine belegte Verbesserung; schmalere Spannen würden die Trefferquote unter die 80 % drücken. A14 bleibt bei Marco (die drei gelernten Sekundenwerte waren richtig, 3/3, widersprechen aber Anzeigeregel A).

## 24.12.2026 · F1 Neue Funktion: „Mein Auto“ (Parkplatz merken)
- Nach jeder Fahrt über 300 m legt die App die letzte Position als gespeicherten Ort „Mein Auto“ ab (ein Eintrag, wird überschrieben, Straße per Ortssuche ergänzt). Er steht oben in der Suche, wird mit 🚗 markiert und auf der Karte angezeigt; Tippen = Route dorthin, ✕ löscht. Schalter „Parkplatz des Autos merken“ in den Einstellungen (Standard an). Bleibt auf dem Gerät, wird nie geteilt, keine Supabase-Änderung.
- Test `t_auto_parken.cjs`; Testharness `t_nachtfragen.cjs` um einen Stub erweitert.
- Im Auto prüfen: Fahrt beenden, aussteigen, Suche öffnen: steht „Mein Auto“ am richtigen Ort? Nach Ankunft am Ziel (Zielflagge) ebenso.
## 24.12.2026 · B5 Sperrung/Stau-Fehlalarme per Test abgesichert (Bereichs-Agent Navigation)
- Neuer Test `t_stau_sperrung.cjs` für den Fall Zuckelhäuser Str. (08.12.): Ausweichroute durch dieselbe Sperrung erbt Zeit und Abschnitt; Gegenrichtung, Parallelstraße (40 m) und schon bekannte Sperrung erben nicht; Titel „Stau“/„Sperrung“/„danach Sperrung“.
- Gegenprobe: ein eingebauter Fehler (Abstandsprüfung entfernt) wird erkannt. App-Code unverändert, im Auto nichts zu prüfen.

## 24.12.2026 · A17 Bahnzeile im Fahrtprotokoll (Bereich Ampelprognose und ÖPNV)
- Das Ereignis `bahn` trägt jetzt zwei Felder am Ende: `show` (Bahnzeile war sichtbar, 1/0) und `due` („Bahn kommt“ galt, 1/0). Ein Wechsel der Sichtbarkeit schreibt einen neuen Eintrag, damit man sieht, wann die Zeile erschien oder verschwand.
- Dient der Messung B6 (Trefferquote Bahn/Bus-Hinweis). Anzeige und Prognose unverändert. Test `t_bahn_sichtbar.cjs`.
- Im Auto nichts zu prüfen; im nächsten Fahrtprotokoll nachsehen.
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

## 24.12.2026 · Navigation: Spuranzeige ohne OSM-Kennzeichnung, Simulationsleiste frei
- Prager Straße: PR #147 griff nicht (keine Spur-Tags in OSM). Neu `rightStraight`: im Automodus fällt die äußerste reine Geradeaus-Spur weg, wenn links daneben eine Spur mit Rechtspfeil liegt (min. 3 Spuren, Lage der Radspur laut Luftbild). Empfehlung/„Danach n Spuren“ nutzen die verbleibenden Spuren. Radmodus unverändert. Test `t_radspur.cjs`.
- Simulationsleiste in der Navigation unten links über dem Panel statt oben rechts, damit Fahrzeug und Ampel auf der Karte frei bleiben. Test `t_simleiste.cjs`.

## 24.12.2026 · Navigation: Spurregel auch ohne passende OSM-Daten
- Marco 24.12. 17:50 (Prager Straße, vier Router-Spuren): die Regel `rightStraight` griff nicht, weil sie nur mit einem OSM-Profil gleicher Spurzahl lief. Jetzt gilt sie immer im Automodus, auch bei abweichender Spurzahl oder fehlendem Profil; OSM-Tags (nc) haben weiter Vorrang. Test `t_radspur.cjs`.

## 24.12.2026 · Navigation: eine Stimmenauswahl
- Marco: Feld zeigte „Automatisch (Anna)“, obwohl Ramona an war. Jetzt steht Ramona als erster Eintrag im selben Feld (zeigt Laden/Fehler/„laden · 92 MB“); andere Stimme wählen schaltet sie ab, „Diese nehmen“ ebenso. Eigener Ein/Aus-Knopf versteckt (Code bleibt). Test `tests/browser/t_piper.js`.

## 24.12.2026 · Navigation: Ort der TomTom-Sperrung auf der Routenkarte
- Marco 24.12. abends: zwei der Routen zeigten „Sperrung laut TomTom (+10 Min)“. Der Zuschlag ist pauschal 600 s je Sperrabschnitt. Die Karte nennt jetzt die Straße der Sperrung („bei …“), damit man sie vor Ort prüfen kann. Rechenlogik unverändert.

## 24.12.2026 · Navigation: Routenwahl lässt die Karte frei
- Marco: In der Routenauswahl verdeckte das Fenster fast die ganze Karte. Ursache: Seit dem Zwischenstopp (F7) hat das Fenster zwei zusätzliche große Knöpfe; es füllte bis zu 70 % der Höhe. Jetzt: Zwischenstopp und Abbrechen in einer Zeile, kleinere Abstände, Routenliste höchstens 30 % der Höhe, Karte wird auf höchstens die obere Hälfte eingepasst und beim Nachladen weiterer Routen erneut. Je Route steht „über <Straße>, <Straße>“. Test `t_routenwahl.cjs`. Am Gerät (Safari mit beiden Leisten, kleines iPhone) ungeprüft.

## 24.12.2026 · Navigation: Routen in der Vorschau wirklich einpassen
- Marco: Die Karte blieb in der Routenwahl schräg und ohne Route. Ursache (nachgestellt mit echter MapLibre-Karte): Die Folgeansicht setzt einen Kartenrand (padding, bis 50 % der Höhe). Mit ihm plus dem Rand für das Auswahlfenster passte die Route nicht mehr in die Karte, `fitBounds` tat dann stillschweigend nichts. Jetzt wird der Rand vor dem Einpassen zurückgesetzt. Test `tests/browser/t_routenwahl_karte.js`.
- „0 von 22 Ampeln gelernt“ nach 22 Uhr: Nachtzeiten werden getrennt gelernt (`band` 0 ab 22 Uhr). Der Text sagt jetzt, dass Nachtzeiten noch fehlen und die Tageszeiten bleiben.
- Sperrung „bei BMW-Allee“: Lage und Richtung nicht belegbar (kein TomTom-Zugriff von hier); Zuordnung unverändert. Ortsangabe in der Routenkarte bleibt als Prüfhilfe.
- Test `t_nacht0312.js` war abends (Berlin ab 22 Uhr) rot, unabhängig von dieser Änderung: er prüft den Tagbetrieb und läuft jetzt nachts mit auf Mittag verschobener Uhr.

## 24.12.2026 · Navigation: Sperrung BMW-Allee prüfen
- Geprüft: `closures.json` (52 Einträge) und `roadworks.json` (204) in `main` haben im Raum BMW-Werk/AS Leipzig-Mitte keinen Eintrag (nur A-14-Baustellen Messegelände–Nordost und Ost–Nordost sowie Molitorstraße/Sandgrubenweg weiter südlich bzw. östlich). TomTom (Supabase `flow`) und der Router sind von der Umgebung aus gesperrt, Geometrie von Route 1 nicht prüfbar. Neu: Ereignis `sperrung` im Fahrtprotokoll (Route, Anzahl, Koordinaten und Richtung der gemeldeten Sperrpunkte), damit sich Lage und Richtung am Protokoll prüfen lassen. Zuordnung unverändert.

## 24.12.2026 · Navigation: Protokoll einer Simulation mit TomTom-Sperrung ausgewertet
- Das Protokoll (Test 64) hatte kein Ereignis „sperrung“ und keine „routes“-Ereignisse: `tripEv` verwirft alles, solange keine Fahrt läuft, also auch die Planung vor „Los“. Jetzt werden Planungsereignisse (routes, routesVerkehr, sperrung, routeZeit, routeSpaet) bis zu 30 Min vorgemerkt und beim Fahrtbeginn mit negativer Zeit nachgetragen.
- Sprung der Routenposition an einer Autobahnauffahrt (Routenmeter +540 m, „Abseits der Route“): Die globale Suche nahm einen weit voraus liegenden Routenpunkt, obwohl man nur knapp neben der Route war. Jetzt kein Sprung über 250 m voraus, solange die Abweichung unter 80 m bleibt.
- „Auf mittlerer Spur einordnen“ bei vier Spuren mit „rechts*“ auf den beiden rechten: nicht eindeutig falsch (Spur 3 von 4 ist erlaubt), nur unglücklich formuliert; unverändert.

## 24.12.2026 · Navigation: Sperrungen zählen nur mit Stadtdaten
- Marco: Sperrungen sollen aus der Baustellendatenbank der Stadt kommen, nicht von TomTom. Jetzt zählt eine TomTom-Sperrung (road_closure) für Fahrzeit, Reihenfolge und Umfahrung nur, wenn in `closures.json`/`roadworks.json` (Stadt Leipzig, Autobahn GmbH; nicht OSM) eine Voll- oder einseitige Sperrung höchstens 80 m vom TomTom-Sperrpunkt liegt (Linie, Fläche oder Mittelpunkt). Sonst: kein 10-Min-Zuschlag, keine Umfahrung, nur der Hinweis „TomTom meldet Sperrung bei …, von der Stadt nicht bestätigt“. Fehlt die Baustellendatei ganz, gilt weiter TomTom. Verkehrsfluss und Stau bleiben bei TomTom. Nutzermeldungen und Stadtsperrungen auf der Route (`m.block`) unverändert.
- Zuckelhäuser Str. 5: Stadt meldet dort nur eine Richtung (einseitig, mit Linie und Fläche), TomTom markiert die Strecke; liegt am selben Stück, deshalb weiter bestätigt. Test `t_stau_sperrung.cjs` (erfundene Koordinaten).
- Aktualität: Stadtdatei alle 2 Stunden neu gebaut (Workflow closures, Cron `41 */2 * * *`), die App lädt sie höchstens alle 30 Min. Fahrtprotokoll-Ereignis `sperrung` enthält jetzt auch „unbestätigt“ mit Zahl und Straße.
- Test `t_rueckstau.js` lief abends (Berlin ab 19 Uhr) rot; wie `t_nacht0312` jetzt mit auf Mittag verschobener Uhr.

## 25.12.2026 · Navigation: Aussprache von Abkürzungen und Straßennamen
- Marco: „BMW“ wurde als kurzes B gesprochen. Neu `speakText()` vor der Sprachausgabe (Systemstimme und Piper, auch beim Vorerzeugen): Abkürzungen aus Großbuchstaben (2–6) werden buchstabiert (BMW → „Be Em We“), „Str.“ → „Straße“, „Pl.“ → „Platz“, Straßenkennungen mit Buchstabennamen („B 2“ → „Be 2“, „S 38“ → „Es 38“, „A 14“ unverändert). Ausnahmen als Wort: NATO, UNO, TÜV u. a. Der angezeigte Text bleibt gleich. Test `t_aussprache.cjs`. Das Ergebnis ist nicht gehört, nur die Textumschreibung getestet.

## 25.12.2026 · Navigation: Baustellen nur im gültigen Zeitraum
- Marco: Eine Autobahn-Baustelle, die erst am 04.01. gilt, wurde jetzt berücksichtigt und gezeigt. Ursache: Die Autobahn-Kurzbaustellen haben `start: null`, der Zeitraum steht nur im Text. `incidents()`, Karte und Sperrwarnung nahmen jeden Eintrag. Neu `workOn()`: Zeitraum aus start/end oder Beschreibung („04.01.27 von 11:00 bis 15:00 Uhr“, „27.12.26 22:00 bis zum 28.12.26 05:00 Uhr“, „Beginn:/Ende:“, Berliner Zeit); nur gültige Einträge kommen in `WORKS` (bei jedem Laden und Planen neu gefiltert). Ohne lesbaren Zeitraum gilt der Eintrag wie bisher. Heute ausgeblendet: 7 von 204 Einträgen aus `roadworks.json` (Autobahn-Kurzbaustellen); `closures.json` (Stadt, Vollsperrungen und einseitig) hat dieselbe Prüfung über das Feld `end`, heute keine abgelaufenen. Die Dateien selbst bleiben unverändert, die Live-Version ist nicht betroffen. Test `t_baustellenzeit.cjs`.

## 25.12.2026 · Navigation: Stelle der TomTom-Sperrung auf der Karte zeigen
- Marco: „Wo soll die Sperrung genau sein?“ Der Hinweis „TomTom meldet Sperrung bei …“ (und „Sperrung laut TomTom …“) ist antippbar („Stelle zeigen“): Karte zoomt auf den Sperrpunkt (Zoom 17, von oben, über dem Auswahlfenster), rote Marke; ein Hinweis nennt die Straße, die Fahrtrichtung, die nächste Abbiegung auf der Route und ob die Stadt die Sperrung bestätigt. Die Marke verschwindet beim Schließen/Wechseln. Zuschlag unverändert (nur bestätigte Sperrungen). Test `tests/browser/t_routenwahl_karte.js` (echte Karte) und `t_routenwahl.cjs`.

## 25.12.2026 · Navigation: Gesperrte Abschnitte bleiben in Navigation und Simulation sichtbar
- Marco sah in der Simulation keinen Verkehrsfluss. Das ist so gewollt (seit 28.11.): Die allgemeine Ebene war in Navigation und Simulation unsichtbar (Deckkraft 0), nur die Route selbst wird eingefärbt. Neu: In Navigation/Simulation zeigt die Ebene nur noch die von TomTom gesperrten Abschnitte (dunkelgrau, Filter `road_closure`); der übrige Verkehr abseits der Route bleibt aus. Zur Routenfärbung in der Simulation: Code unverändert (Abfrage alle 4 s auf die geladenen Kacheln, bis 6 km voraus); mit echten TomTom-Daten von hier nicht prüfbar. Test `t_routenwahl.cjs`.

## 25.12.2026 · Navigation: Umkehrsuche verwirft weit entfernte Treffer
- Marco: Das Ortsfenster zeigte für einen angetippten Punkt eine Adresse in einer anderen Stadt, 18 km entfernt. Die Photon-Umkehrsuche kann einen Treffer weit vom Punkt liefern; die App übernahm ihn. Jetzt wird ein Treffer, der mehr als 400 m vom angetippten Punkt liegt, verworfen („Ort auf der Karte“ ohne Adresse) und als Ereignis `revGeoFern` im Fahrtprotokoll vermerkt (Punkt, Abstand, Name). Ursache der Abweichung ist damit nicht belegt (Umkehrsuche von hier nicht abrufbar). Test `t_revgeo.cjs`.

## 25.12.2026 · Navigation · Messung TomTom-Verkehr gegen echte Fahrt (nur Testversion)
- Anlass: Marco hält die TomTom-Verkehrsdichte für unzuverlässig (Stellen mit gemeldetem Stau, die man normal durchfährt). Erst messen, nichts an Routenwahl oder Anzeige ändern, keinen anderen Anbieter einbauen.
- Neu im Fahrtprotokoll: `seg` je 100 m Route [Abschnitt, TomTom „Klasse+Stufe 0–9“ (x = keine Daten, Klasse 4 = gesperrt), Sekunden in Fahrt, Sekunden im Stand] und `segHalt` [Routenmeter, Sekunden] für Halte ab 4 s. Ampel-Halt und Rückstau lassen sich über die vorhandenen Ampel-Ereignisse (Zeit) trennen.
- `flowRoute` liefert dafür `prof` (zwei Zeichen je 100 m, schlechtester Wert im Abschnitt). Test: tests/t_abschnittslog.cjs.
- Auswertung der alten Protokolle: Tempo ließ sich für eine Stelle rekonstruieren, die TomTom-Stufe war nicht gespeichert.

## 25.12.2026 · Navigation · Befahrene Stadt-Vollsperrung nicht mehr zählen (nur Testversion)
- Anlass: Die Stadt meldete (Verkehrsraumeinschränkungen, Vollsperrung bis 08.01.2027) eine Sperrung, die laut Fahrer nicht mehr besteht; GPS zeigt zügige Durchfahrt (37–40 km/h). Quelle war die Stadt-Datei, nicht TomTom.
- Gewählt (Dauerregel, empfohlene Option): Fährt man mit ≥ 25 km/h auf 3 aufeinanderfolgenden Messungen durch eine Stadt-Vollsperrung (≤ 12 m, ohne Richtungsangabe), gilt sie 14 Tage nicht mehr (Hinweise, Routing, Karte). Einseitige und TomTom-Sperrungen unverändert. Protokoll: `sperrungBefahren`,'stadt',id. Stadt-Datei bleibt unverändert; Meldung an die Stadt macht Marco.
- Test: tests/t_sperrung_befahren.cjs.

## 25.12.2026 · Navigation · „Gleich Grün · Motor an“ erschien nicht (nur Testversion)
- Fahrt 25.12. 14:15, Schalter war an: kein Ereignis `motor`. Zwei Halte an der Haltelinie mit Stadt-Sekunden (Stand 41 s und 47 s); Anfahrt jeweils schon vor „noch 5 s“ bzw. rund 2 s davor, Vermutung: das Fenster war zu kurz (nicht belegt, deshalb das neue Protokoll). Die übrigen Halte standen in der Schlange (50–60 m vor der Ampel), mit breiter Spanne oder ohne Stadt-Sekunden.
- Fenster von 5 auf 8 s. Neu im Protokoll: `motorPruef` [Ampel, Stadt-Sekunden, Phase, breite Spanne, Standzeit, Rest-Sekunden] einmal bei Stand ≥ 5 s und einmal bei Rest ≤ 12 s, damit klar ist, woran es liegt. Test: tests/t_gleich_gruen.cjs.

## 26.12.2026 · Navigation · „Gleich Grün · Motor an“ lief nie (Fehler gefunden, nur Testversion)
- Ursache: Weiter unten im Code ersetzt `render=function(){renderCore();…}` die erste Fassung von `render()`. Nur die erste rief `motorUpdate()` auf, also lief der Hinweis seit PR #124 nie. Fahrt 25.12. 19:44: `motorPruef` zeigte erfüllte Bedingungen (Stand 58 s, Stadt-Sekunden, Rest 12 s), aber kein Ereignis `motor`.
- Fix: die spätere Fassung ruft `motorUpdate()` mit auf. Neuer Browser-Test tests/browser/t_motor.js (Halt an der Haltelinie mit Stadt-Sekunden: Hinweis ab Rest 8 s sichtbar, Ereignis `motor`, nicht bei 9 s).

## 26.12.2026 · Navigation · B4/B5 Durchsicht (nur Testversion)
- B5: Test ergänzt (t_sperrung_befahren): Eine gelernte (befahrene) Stadt-Sperrung liefert keine Stützpunkte mehr für die TomTom-Bestätigung (`cityClosurePts`), TomTom-Sperrungen dort zählen dann nicht mehr; einseitige bleiben. Die übrigen Fehlalarm-Fälle (unbestätigte TomTom-Sperrung, Vererbung, Titel) sind in t_stau_sperrung/t_routenwahl abgedeckt.
- B4: Fahrt 25.12. geprüft: Neuberechnung nach verpasster Abbiegung kam nach 3 s (abseits ≥ 3 Messungen), Ansagen kamen passend („Sperrung in 250 Metern“, Abbiegehinweise). Kein neuer Fehler gefunden; die Routenposition blieb beim Verpassen erwartungsgemäß stehen.

## 28.12.2026 · Debugging · Alarm „Datenalter“ (nur Prüfwerkzeug)
- Der Lauf vom 28.12. war rot, weil `lsa_status.json` 222 h alt war (erlaubt 216 h). Die Datei ist eine Momentaufnahme von Hand (kein täglicher Job), die App funktioniert damit unverändert. Alle täglichen Dateien (Ampeln, Blitzer, Parken, Baustellen, Sperrungen) waren frisch.
- Fix: `lsa_status.json` aus der Altersprüfung genommen (tools/datenalter.mjs), Test angepasst. Die App ist nicht geändert.

## 30.12.2026 · Debugging · B3 Speicher kaputt (nur Testversion)
- Neuer Browser-Test `t_speicher_kaputt`: App startet mit falschen Werten (Text, Zahl, `null`, anderer Typ, halbe Objekte, Müll) in allen Speicherschlüsseln. Fand echte Abstürze: z. B. beim Start `.map is not a function`, `Cannot access 'SIM' before initialization`, kaputte Stadt-Zähler, Meldungen mit unbekanntem Typ, Beobachtungen ohne Grünliste.
- Fix: `LS.get` gibt bei falschem Typ den Standardwert zurück; Stadt-Zähler, `gw_obs` (Einträge ohne `g` verworfen) und Meldungen (`TYPES`) geprüft. Normale Daten laufen unverändert.
- `t_eigen` scheiterte nachts (22–6 Uhr, weil dann Nachtwerte gelernt werden) und war damit von der Tageszeit abhängig: Uhr im Test auf Mittag gelegt.
## 30.12.2026 · Navigation · Fahrzeit nachts kürzer (nur Testversion)
- Befund aus 21 Fahrtprotokollen (Ziel erreicht): Auf derselben Strecke (13,4 km, 6 Nachtfahrten 02.12.–23.12.) war die tatsächliche Fahrzeit im Mittel 0,75 der angezeigten (0,70–0,83), tagsüber 0,94–1,07 (die Ausnahme 02.12. nachmittags: Stau). Angezeigte Zeit nachts also rund 30 % zu lang.
- Neu: `ETA_NACHT = 0,8` in `timeAdj` für Routen, die nachts (22–5 Uhr, am Wochenende bis 8 Uhr) berechnet werden. Vorsichtig gewählt, weil die Stichprobe klein ist und nur eine Strecke betrifft; bei weiteren Nachtfahrten prüfen und ggf. durch gemessenen Wert ersetzen. Verkehrs-/Sperrzuschläge sind nicht betroffen.
- Test: tests/t_nacht_eta.cjs.

## 30.12.2026 · Navigation · Sperrung lernen strenger (nur Testversion)
- Eine Stadt-Sperrung gilt erst als befahren, wenn die zügige Durchfahrt (≥ 25 km/h) mindestens 40 m lang ist (bisher nur 3 Messungen). Das bloße Kreuzen einer Querstraße am Rand der Sperrung zählt so nicht. Test: t_sperrung_befahren (Kreuzen ~17 m: noch gesperrt, 50 m: gelernt).
## 30.12.2026 · Navigation · Ansage beim Wenden (nur Testversion)
- Fahrt 25.12. 19:44: Die App sagte „In 150 Metern am Ende der Straße wenden abbiegen in …“. Jetzt „Am Ende der Straße wenden“ (auch an Gabelungen nur „Wenden“). Test: tests/t_wenden_text.cjs.

## 30.12.2026 · Navigation · Auswertung TomTom-Stufe gegen Tempo (Werkzeug, keine App-Änderung)
- `tools/tomtom_abschnitte.mjs fahrt.json …` wertet `seg`/`segHalt` aus: je TomTom-Stufe (gesperrt, keine Daten, frei, leicht, mäßig, dicht) Anzahl 100-m-Abschnitte, Tempo in Fahrt, Stand je Abschnitt; Halte ab 4 s getrennt nach Ampel (ampel-Ereignis ≤ 20 s danach) und Rückstau; Durchfahrten durch gesperrte Abschnitte. Test: tests/t_tomtom_auswertung.cjs.
- Erste Anwendung (Fahrt 25.12. abends, kaum Verkehr): 65 von 75 Abschnitten frei/leicht, Tempo 35–43 km/h; mäßig (4 Abschnitte) 33 km/h mit 11 s Stand je Abschnitt (Ampel).

## 30.12.2026 · Navigation · Ansagetexte Wenden/Kreisverkehr (nur Testversion)
- Aus allen Protokollen die Abbiegetexte gezählt: „Wenden halten auf …“ (3×, bei Manövern „weiter/Namenswechsel“ mit Wenden) und „Im Kreisverkehr geradeaus abbiegen“ (2×) klangen falsch. Jetzt „Wenden“ bzw. „Im Kreisverkehr geradeaus weiter auf …“, kleiner Kreisverkehr mit Wenden: „Im Kreisverkehr wenden“. Test: tests/t_wenden_text.cjs (Ausspracheliste bleibt grün).

## 30.12.2026 · Debugging · Bildruckler in Fahrten 29.12. (Test 115) ausgewertet
- Zwei Fahrten (5,2 und 5,6 km): 10 und 7 Bildruckler von 230–440 ms, etwa alle 1–3 Minuten. Nur 2 von 17 hängen an der Verkehrsberechnung (`flow`), es gibt keinen Eintrag `flowJob` (kein Block >60 ms). Der alte 4-s-Block ist weg, die Pfeil-Animation friert aber noch gelegentlich. Ruckler fallen nicht auf Ereignisse (Ampel, Ansage); in Fahrt 1 werden sie länger (255 → 438 ms).
- Ursache bleibt offen. Verdächtig: Kartenkacheln laden/hochladen oder ein Zeitgeber. Neu in der Testversion: Das Ereignis `ruck` nennt jetzt die Ursache (`timer <ms> <name>` bei Zeitgebern über 40 ms, `karte <Quelle>` bei Kartendaten in den letzten 0,5 s). Test `t_ruck_ursache`.
## 30.12.2026 · Navigation · Ankunftszeit in der Routenkarte (nur Testversion)
- In der Routenauswahl steht hinter der Strecke jetzt „an 21:57“ (Jetzt + angezeigte Fahrzeit, wie in der Navigation). Test: tests/t_ankunft_karte.cjs.

## 30.12.2026 · Navigation · Ereignis „ankunft“ im Fahrtprotokoll (nur Testversion)
- Beim Ziel schreibt die App `ankunft` [angezeigte Fahrzeit beim Start s, tatsächliche s, Neuberechnungen, Nachtfaktor, km]. Damit lässt sich die Annahme „nachts 0,8“ (ETA_NACHT) mit weiteren Fahrten prüfen und durch einen gemessenen Wert ersetzen. `tools/tomtom_abschnitte.mjs` gibt die Verhältnisse je Fahrt aus. Tests: t_nacht_eta, t_tomtom_auswertung.

## 30.12.2026 · Navigation · Ansagetexte robust (nur Testversion)
- Durchprobiert: alle Manöverarten × Richtungen (auch fehlend/unbekannt). Gefunden: „turn“/„weiter“ ohne Richtung stürzte ab (Fehler im Anweisungstext), „Am Ende der Straße geradeaus abbiegen“, doppelte Leerzeichen bei Auf-/Ausfahrt ohne Richtung. Alles behoben, Fuzz-Test in tests/t_wenden_text.cjs.

## 30.12.2026 · Navigation · Browser-Tests unabhängig von der Uhrzeit (nur Tests)
- Mehrere Browser-Tests prüfen Tagesverhalten und scheiterten abends/nachts/früh (t_nacht0312, t_rueckstau, t_eigen, t_pfeil; gemeinsam: zwischen 19 und 9 Uhr Berlin). Jetzt lädt `tests/browser/alle.mjs` für jeden Test `tests/browser/_zeit.cjs`: die Uhr der Seiten steht außerhalb 9–19 Uhr auf Mittag. Tests mit eigener Uhr bleiben unberührt. Geprüft: t_pfeil ohne eigenen Zeit-Fix scheitert um 06 Uhr ohne, besteht mit dem Hilfsmodul. t_pfeil und t_eigen haben zusätzlich ihren eigenen Fix (Aufruf einzeln ohne alle.mjs).

## 30.12.2026 · Debugging · Ruckeln: Ursache Strich-Animation (nur Testversion)
- Fahrten 30.12. (Test 144): 11 und 27 Bildruckler (230–430 ms, ein Mal 868 und 1254 ms bei Neuberechnung). Kein Zeitgeber über 40 ms, kein `flowJob`: die eigene Rechenarbeit ist es nicht. In Fahrt 1 steht bei 9 von 11 `karte flowRoute`.
- Messung im Browser (echte MapLibre, CPU 8-fach gedrosselt wie ein iPhone): Die wandernden Verkehrsstriche (`setPaintProperty line-dasharray` alle 90 ms bis zu 3 Linien) bauen die Routenlinie jedes Mal neu (566 Kartendaten-Ereignisse in 8 s statt 32). Bilddauer im Mittel 16,7 ms ohne, 39–51 ms mit Animation, mit Spitzen bis 100 ms. Ohne Drosselung kein Unterschied (16,7 ms).
- Fix: Nach 3 Bildrucklern schaltet die App die Strich-Animation für diese Sitzung ab (Ereignis `animAus`), die Farben der Verkehrslinie bleiben. Schnelle Geräte behalten die Animation. Test `t_strich_anim`. Ob damit die Ruckler auf dem iPhone verschwinden, zeigt erst die nächste Fahrt (Test 145 oder neuer: Ereignis `animAus`, danach weniger `ruck`).
