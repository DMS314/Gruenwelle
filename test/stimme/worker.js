// Natürliche Stimme (Piper „Ramona“) im Browser, ohne Server: Piper-Phonemisierer (eSpeak NG, WebAssembly) + ONNX Runtime Web
// erzeugen die Sprache auf dem Gerät. Läuft in einem Web Worker, damit die Karte beim Erzeugen nicht ruckelt. Nachrichten:
//   → {cmd:'init', base}             lädt die Dateien einmal (danach aus dem Zwischenspeicher) und startet die Stimme; ← {type:'progress',pct}, {type:'ready'}, {type:'error',msg}
//   → {cmd:'say', id, text, speed}   ← {type:'audio', id, samples(Float32Array), sampleRate}
'use strict';
importScripts('ort.wasm.min.js', 'piper_phonemize.js');
const CACHE = 'gw-stimme-v2', SR = 16000, NOISE = 0.667, NOISEW = 0.8;   // Werte aus de_DE-ramona-low.onnx.json
let session = null, pm = null, MAP = {};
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
  const man = await (await fetch(base + 'manifest.json', { cache: 'no-cache' })).json(), F = man.files, total = Object.values(F).reduce((s, x) => s + x, 0);
  let got = 0, last = -1; const prog = k => { got += k; const p = Math.min(99, Math.floor(got / total * 100)); if (p !== last) { last = p; post({ type: 'progress', pct: p }) } };
  MAP = man.map || {}; const D = {}; for (const n of Object.keys(F)) D[n] = await load(base + n, F[n], prog);
  const U = { wasm: blobUrl(D['piper_phonemize.wasm'], 'application/wasm'), data: blobUrl(D['piper_phonemize.data']), ort: blobUrl(D['ort-wasm-simd.wasm'], 'application/wasm') };
  ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': U.ort, 'ort-wasm.wasm': U.ort, 'ort-wasm-simd-threaded.wasm': U.ort, 'ort-wasm-threaded.wasm': U.ort };
  session = await ort.InferenceSession.create(D['model.onnx'], { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  pm = U;
  post({ type: 'ready', sampleRate: SR });
}
// Text → Laute (eSpeak NG über Piper-Phonemisierer, jedes Mal frisch, weil callMain nur einmal läuft). Die Nummern je Laut stehen im Modell (manifest.map);
// ihre eigene Zuordnung des Phonemisierers passt nicht zu dieser Stimme (Fehler „indices out of bounds“).
const phonemize = text => new Promise((ok, no) => {
  createPiperPhonemize({
    print: s => { try { ok(JSON.parse(s).phonemes) } catch (e) { no(e) } }, printErr: s => { if (/^(error|fatal|abort)/i.test(s)) no(new Error(s)) },
    locateFile: u => u.endsWith('.wasm') ? pm.wasm : u.endsWith('.data') ? pm.data : u
  }).then(m => m.callMain(['-l', 'de', '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data'])).catch(no)
});
async function say(text, speed) {
  const ph = await phonemize(text), ids = [1, 0]; for (const c of ph) if (c in MAP) ids.push(MAP[c], 0); ids.push(2);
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
