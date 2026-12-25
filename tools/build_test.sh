#!/usr/bin/env bash
# Baut die Testversion: tools/build_test.sh <Ordner mit Zweig entwicklung> <Zielordner, z. B. test> <Kennung>
# Nur die App-Dateien; die täglichen Daten (*.json) liest die Testversion aus dem Hauptordner (siehe GW_TEST in index.html).
set -euo pipefail
SRC=$1; DST=$2; ID=$3
grep -q "const GW_TEST=" "$SRC/index.html" || { echo "GW_TEST fehlt in index.html: Testversion wäre nicht von der Live-App getrennt, Abbruch"; exit 1; }
rm -rf "$DST"; mkdir -p "$DST"
cp -r "$SRC/index.html" "$SRC/sw.js" "$SRC/manifest.webmanifest" "$SRC"/icon-*.png "$SRC/vendor" "$DST/"
# Natürliche Stimme (Piper/eSpeak NG, GPL-3): nur in der Testversion, solange die Lizenzfrage offen ist. Die Dateien liegen deshalb nicht im
# Hauptordner (den veröffentlicht GitHub Pages als Live-App), sondern kommen aus einem festen Stand des Repos, mit Prüfsumme. Ohne sie läuft die Testversion mit der Systemstimme.
STIMME=https://raw.githubusercontent.com/DMS314/Gruenwelle/dd91f90a5e2d324b32e6f0ed13055aad662d90a7/stimme
mkdir -p "$DST/stimme"
for f in ort.wasm.min.js:654435ead2d823e56d5893ec53be49f6ddb7e827096561aae63501071470cf23 piper_phonemize.js:fef0c2fc442d24fdef5c7c7cc37d5da2314407640fe11ab1bfe347c723dff19b worker.js:ec8ec5745c154eba80abb8cc41ead3697038c4f20074fd6009337c218d6a746c; do
 n=${f%%:*}; curl -fsSL --retry 3 -o "$DST/stimme/$n" "$STIMME/$n" && echo "${f#*:}  $DST/stimme/$n" | sha256sum -c - || { echo "::warning::Stimme nicht geladen ($n), Testversion ohne natürliche Stimme"; rm -rf "$DST/stimme"; break; }
done
# Eigene Kennung in der Version, damit die Testversion sich nach jedem Lauf selbst aktualisiert
sed -i "0,/APP_VERSION='[^']*/s//& · Test $ID/" "$DST/index.html"
sed -i 's/"\(name\|short_name\)"\( *\): *"\([^"]*\)"/"\1"\2: "\3 Test"/g' "$DST/manifest.webmanifest"
sed -i '0,/apple-mobile-web-app-title" content="[^"]*/s//& Test/' "$DST/index.html"
