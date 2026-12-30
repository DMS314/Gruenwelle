#!/usr/bin/env bash
# Baut die Testversion: tools/build_test.sh <Ordner mit Zweig entwicklung> <Zielordner, z. B. test> <Kennung>
# Nur die App-Dateien; die täglichen Daten (*.json) liest die Testversion aus dem Hauptordner (siehe GW_TEST in index.html).
set -euo pipefail
SRC=$1; DST=$2; ID=$3
grep -q "const GW_TEST=" "$SRC/index.html" || { echo "GW_TEST fehlt in index.html: Testversion wäre nicht von der Live-App getrennt, Abbruch"; exit 1; }
rm -rf "$DST"; mkdir -p "$DST"
cp -r "$SRC/index.html" "$SRC/sw.js" "$SRC/manifest.webmanifest" "$SRC"/icon-*.png "$SRC/vendor" "$DST/"
# Natürliche Stimme: Worker, ONNX Runtime (MIT) und fertige Ausspracheliste. eSpeak NG (GPL-3) wird seit 25.12.2026 nicht mehr mitgeliefert.
cp -r "$SRC/stimme" "$DST/"
# Angekündigte Haltverbote: liegt bis zur Übernahme nicht im Hauptordner. Beim Bau frisch laden, sonst Stand aus dem Zweig.
python3 "$SRC/tools/build_haltverbote.py" "$DST/haltverbote.json" || cp "$SRC/haltverbote.json" "$DST/"
# Tempo 30 mit Uhrzeit (amtliche Schilder): Stand aus dem Zweig
cp "$SRC/tempo_zeit.json" "$DST/"
# Amtliche Grünpfeilschilder (F18a): Stand aus dem Zweig
cp "$SRC/gruenpfeil.json" "$DST/"
# Ladesäulen und Bewohnerparken (tools/build_stadtdaten.py): ebenso
cp "$SRC/ladesaeulen.json" "$SRC/parkzonen.json" "$DST/"
# RB-Heimspiele: ebenso
python3 "$SRC/tools/build_spieltage.py" "$DST/spieltage.json" || cp "$SRC/spieltage.json" "$DST/"
# Eigene Kennung in der Version, damit die Testversion sich nach jedem Lauf selbst aktualisiert
sed -i "0,/APP_VERSION='[^']*/s//& · Test $ID/" "$DST/index.html"
sed -i 's/"\(name\|short_name\)"\( *\): *"\([^"]*\)"/"\1"\2: "\3 Test"/g' "$DST/manifest.webmanifest"
sed -i '0,/apple-mobile-web-app-title" content="[^"]*/s//& Test/' "$DST/index.html"
