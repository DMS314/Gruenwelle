#!/usr/bin/env bash
# Baut die Testversion: tools/build_test.sh <Ordner mit Zweig entwicklung> <Zielordner, z. B. test> <Kennung>
# Nur die App-Dateien; die täglichen Daten (*.json) liest die Testversion aus dem Hauptordner (siehe GW_TEST in index.html).
set -euo pipefail
SRC=$1; DST=$2; ID=$3
grep -q "const GW_TEST=" "$SRC/index.html" || { echo "GW_TEST fehlt in index.html: Testversion wäre nicht von der Live-App getrennt, Abbruch"; exit 1; }
rm -rf "$DST"; mkdir -p "$DST"
cp -r "$SRC/index.html" "$SRC/sw.js" "$SRC/manifest.webmanifest" "$SRC"/icon-*.png "$SRC/vendor" "$DST/"
# Natürliche Stimme (Piper/eSpeak NG, GPL-3): nur in der Testversion, solange die Lizenzfrage offen ist. Die Dateien liegen deshalb nicht im
# Hauptordner (den veröffentlicht GitHub Pages als Live-App), sondern kommen aus einem festen Stand des Repos. Ohne sie läuft die Testversion mit der Systemstimme.
STIMME=dd91f90a5e2d324b32e6f0ed13055aad662d90a7
if git -C "$SRC" cat-file -e "$STIMME:stimme" 2>/dev/null || git -C "$SRC" fetch -q --depth 1 origin "$STIMME"; then git -C "$SRC" archive "$STIMME" stimme | tar -x -C "$DST"
else echo "::warning::Stimme nicht geladen, Testversion ohne natürliche Stimme"; fi
# Eigene Kennung in der Version, damit die Testversion sich nach jedem Lauf selbst aktualisiert
sed -i "0,/APP_VERSION='[^']*/s//& · Test $ID/" "$DST/index.html"
sed -i 's/"\(name\|short_name\)"\( *\): *"\([^"]*\)"/"\1"\2: "\3 Test"/g' "$DST/manifest.webmanifest"
sed -i '0,/apple-mobile-web-app-title" content="[^"]*/s//& Test/' "$DST/index.html"
