// Natürliche Stimme (Piper „Ramona“) im Browser, ohne Server: fertige Ausspracheliste + ONNX Runtime Web (WebAssembly)
// erzeugen die Sprache auf dem Gerät. Läuft in einem Web Worker, damit die Karte beim Erzeugen nicht ruckelt. Nachrichten:
//   → {cmd:'init', base}             lädt die Dateien einmal (danach aus dem Zwischenspeicher) und startet die Stimme; ← {type:'progress',pct}, {type:'ready'}, {type:'error',msg}
//   → {cmd:'say', id, text, speed}   ← {type:'audio', id, samples(Float32Array), sampleRate}
'use strict';
importScripts('ort.wasm.min.js');
const CACHE = 'gw-stimme-v2', SR = 16000, NOISE = 0.667, NOISEW = 0.8;   // Werte aus de_DE-ramona-low.onnx.json
let session = null, MAP = {};
const post = (m, t) => self.postMessage(m, t || []);
async function load(url, size, onBytes) {
  const c = await caches.open(CACHE); let r = await c.match(url);
  if (r) { const b = new Uint8Array(await r.arrayBuffer()); onBytes(b.length); return b }
  r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url.split('/').pop());
  let buf = new Uint8Array(size || +r.headers.get('content-length') || 1 << 20), n = 0; const rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break;
    if (n + value.length > buf.length) { const g = new Uint8Array(Math.max(buf.length * 2, n + value.length)); g.set(buf.subarray(0, n)); buf = g }
    buf.set(value, n); n += value.length; onBytes(value.length) }
  const out = buf.slice(0, n);
  try { await c.put(url, new Response(out.slice(), { headers: { 'content-type': 'application/octet-stream' } })) } catch (e) { /* Speicher voll: läuft trotzdem, lädt beim nächsten Mal neu */ }
  return out;
}
const blobUrl = (b, t) => URL.createObjectURL(new Blob([b], { type: t || 'application/octet-stream' }));
async function init(base) {
  const man = await (await fetch(base + 'manifest.json', { cache: 'no-cache' }).catch(() => caches.match(base + 'manifest.json'))).json();
  try { const c = await caches.open(CACHE); await c.put(base + 'manifest.json', new Response(JSON.stringify(man)));
    for (const n of ['piper_phonemize.wasm', 'piper_phonemize.data']) await c.delete(base + n) } catch (e) { /* Aufräumen (eSpeak-Dateien bis 25.12.2026) ist nicht wichtig */ }
  const F = {}; for (const n of ['model.onnx', 'ort-wasm-simd.wasm']) F[n] = man.files[n]; const total = Object.values(F).reduce((s, x) => s + x, 0);
  let got = 0, last = -1; const prog = k => { got += k; const p = Math.min(99, Math.floor(got / total * 100)); if (p !== last) { last = p; post({ type: 'progress', pct: p }) } };
  MAP = man.map || {}; LEX = (await (await fetch('aussprache.json')).json()).w;
  const D = {}; for (const n of Object.keys(F)) D[n] = await load(base + n, F[n], prog);
  const u = blobUrl(D['ort-wasm-simd.wasm'], 'application/wasm');
  ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': u, 'ort-wasm.wasm': u, 'ort-wasm-simd-threaded.wasm': u, 'ort-wasm-threaded.wasm': u };
  session = await ort.InferenceSession.create(D['model.onnx'], { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  post({ type: 'ready', sampleRate: SR });
}
// Text → Laute aus der fertigen Ausspracheliste (stimme/aussprache.json, gebaut mit tools/aussprache_bauen.py). Seit 25.12.2026 ohne eSpeak NG (GPL-3) in der App.
// Steht ein Wort nicht in der Liste und lässt es sich nicht aus bekannten Teilen zusammensetzen, liefert die Funktion null: dann spricht die Systemstimme den ganzen Satz.
// Die Lautschrift ist bewusst zerlegt gespeichert („ç“ als c + Häkchen): so wurde die Stimme trainiert, nicht normalisieren.
let LEX = null;
// Ordnungszahlen: „die 2. Ausfahrt“ → „zweite“, „Straße des 18. Oktober“ → „achtzehnten“
const ORD = 'erste zweite dritte vierte fünfte sechste siebte achte neunte zehnte elfte zwölfte dreizehnte vierzehnte fünfzehnte sechzehnte siebzehnte achtzehnte neunzehnte zwanzigste einundzwanzigste zweiundzwanzigste dreiundzwanzigste vierundzwanzigste fünfundzwanzigste sechsundzwanzigste siebenundzwanzigste achtundzwanzigste neunundzwanzigste dreißigste einunddreißigste'.split(' ');
function lautWort(w, L) {
  if (L[w]) return L[w];
  if (/^\d+$/.test(w)) return w.length > 3 ? null : L[String(+w)] || null;
  if (w.includes('-')) { const p = w.split('-').filter(Boolean).map(x => lautWort(x, L)); return p.length && p.every(Boolean) ? p.join('') : null }
  // zusammengesetztes Wort aus zwei bekannten Teilen; der Hauptton des zweiten Teils wird zum Nebenton
  for (let k = w.length - 4; k >= 4; k--) { const a = L[w.slice(0, k)], b = L[w.slice(k)]; if (a && b) return a + b.replace(/ˈ/g, 'ˌ') }
  return null;
}
function lautschrift(text, L) {
  const t = String(text).toLowerCase().replace(/\bdr\.\s?-?/g, 'doktor ').replace(/\bprof\.\s?-?/g, 'professor ').replace(/\bst\.\s?-?(?=\p{L})/gu, 'sankt ').replace(/(?<=^|\s)(die|der|des|am|vom|zum|im) (\d{1,2})\.(?=\s*\p{L})/gu, (m, a, n) => ORD[n - 1] ? a + ' ' + ORD[n - 1] + (a === 'die' || a === 'der' ? '' : 'n') : m).replace(/(\d),(\d)/g, '$1 komma $2').replace(/[„“"»«]/g, '').replace(/\s*[·–\/()]\s*/g, ', ')
    .match(/[\p{L}\d][\p{L}\d'\-]*|[.,!?;:]/gu) || [];
  let out = '';
  for (let i = 0; i < t.length;) {
    if (/^[.,!?;:]$/.test(t[i])) { if (out && !/[.,!?;:] ?$/.test(out)) out = out.trimEnd() + t[i] + ' '; i++; continue }
    let hit = null, n = 1;
    for (let k = Math.min(6, t.length - i); k > 1 && !hit; k--) { const h = L[t.slice(i, i + k).join(' ')]; if (h) { hit = h; n = k } }
    hit = hit || lautWort(t[i], L); if (!hit) return null;
    out += hit + ' '; i += n;
  }
  return out.trim() || null;
}
async function say(text, speed) {
  const ph = lautschrift(text, LEX); if (!ph) throw new Error('unbekanntes Wort: ' + text.slice(0, 80)); const ids = [1, 0]; for (const c of ph) if (c in MAP) ids.push(MAP[c], 0); ids.push(2);
  const out = await session.run({ input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]), scales: new ort.Tensor('float32', Float32Array.from([NOISE, 1 / (speed || 1), NOISEW]), [3]) });
  return new Float32Array(out[Object.keys(out)[0]].data);
}
self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.cmd === 'init') await init(m.base);
    else if (m.cmd === 'say' && session) { const s = await say(m.text, m.speed); post({ type: 'audio', id: m.id, samples: s, sampleRate: SR }, [s.buffer]) }
  } catch (err) { post({ type: 'error', msg: String(err && err.message || err), id: m.id }) }
};
