#!/usr/bin/env python3
"""Baut den Ordner für den Zweig `agent/stimme-daten` (Piper-Stimme Ramona im Browser). Aufruf:
   python3 tools/stimme_bauen.py <Ausgabeordner> <entpacktes vits-piper-de_DE-ramona-low> <@diffusionstudio/piper-wasm package/build> <onnxruntime-web@1.17.3 package/dist>
Quellen (Stand 24.12.2026): Modell https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-de_DE-ramona-low.tar.bz2,
`npm pack @diffusionstudio/piper-wasm@1.0.0` und `npm pack onnxruntime-web@1.17.3`. Der Code dazu liegt in stimme/ (worker.js, ort.wasm.min.js, aussprache.json). Seit 25.12.2026 lädt die App piper_phonemize.* (eSpeak NG) nicht mehr;
piper_phonemize.js liegt im Stand dd91f90 und wird nur noch von tools/aussprache_bauen.py gebraucht."""
import json, os, shutil, sys
out, model, phon, ortdir = sys.argv[1:5]
os.makedirs(out, exist_ok=True)
for src, dst in [(os.path.join(model, 'de_DE-ramona-low.onnx'), 'model.onnx'), (os.path.join(phon, 'piper_phonemize.wasm'), 'piper_phonemize.wasm'),
                 (os.path.join(phon, 'piper_phonemize.data'), 'piper_phonemize.data'), (os.path.join(ortdir, 'ort-wasm-simd.wasm'), 'ort-wasm-simd.wasm')]:
    shutil.copy(src, os.path.join(out, dst))
sizes = {n: os.path.getsize(os.path.join(out, n)) for n in ('model.onnx', 'piper_phonemize.wasm', 'piper_phonemize.data', 'ort-wasm-simd.wasm')}
cfg = json.load(open(os.path.join(model, 'de_DE-ramona-low.onnx.json')))
json.dump({'v': 2, 'files': sizes, 'map': {k: v[0] for k, v in cfg['phoneme_id_map'].items()}, 'inference': cfg['inference']}, open(os.path.join(out, 'manifest.json'), 'w'), ensure_ascii=False)
open(os.path.join(out, 'LIZENZ.txt'), 'w').write("""Dateien der Stimme „Ramona“ für die App Grünwelle (Testversion)
- model.onnx: Piper-Stimme de_DE-ramona-low (Piper/rhasspy, MIT), trainiert auf dem M-AILABS Speech Dataset (https://www.caito.de/2019/01/03/the-m-ailabs-speech-dataset/).
- piper_phonemize.wasm/.data: Piper-Phonemisierer mit eSpeak NG (GPL-3.0-or-later, https://github.com/espeak-ng/espeak-ng), WebAssembly-Bau von @diffusionstudio/piper-wasm / wide-video.
- ort-wasm-simd.wasm: ONNX Runtime Web 1.17.3 (Microsoft, MIT).
""")
print(sizes)
