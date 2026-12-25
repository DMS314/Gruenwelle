// Grünwelle Service Worker (15.12.2026): hält die App-Hülle bereit, damit die App auch ohne Netz startet.
// - Seite (index.html): zuerst Netz, nach 4 s oder ohne Netz die zuletzt geladene Fassung. So bleibt die Update-Prüfung der App wirksam.
// - vendor/ (Karte, Schriften), Icons, Manifest: aus dem Zwischenspeicher. Wird eine dieser Dateien ersetzt, CACHE hochzählen.
// - Daten (*.json auf dieser Adresse): zuerst Netz, ohne Netz der letzte Stand.
// - stimme/ (natürliche Stimme: Worker, Ausspracheliste): wie Daten, damit sie auch ohne Netz spricht.
// - Alles andere (fremde Adressen, Teilabrufe der Update-Prüfung, POST) läuft unverändert am Service Worker vorbei.
const TESTSCOPE=/\/test\/$/.test(self.registration.scope);   // Testversion unter …/test/: eigener Zwischenspeicher, damit sich beide nicht stören
const PFX=TESTSCOPE?'gwt-shell-':'gw-shell-',CACHE=PFX+'v1';
const SHELL=['./','manifest.webmanifest','icon-180.png','icon-512.png','vendor/maplibre-gl.js','vendor/maplibre-gl.css',
 'vendor/fonts/rubik-latin.woff2','vendor/fonts/rubik-latin-ext.woff2','vendor/fonts/baloo2-latin.woff2','vendor/fonts/baloo2-latin-ext.woff2'];
const ROOT=new URL('./',self.location).href;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PFX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(key,res)=>{if(res&&res.ok&&res.status===200){const copy=res.clone();caches.open(CACHE).then(c=>c.put(key,copy)).catch(()=>{})}return res};
// Zuerst Netz; kommt nach ms keine Antwort und liegt eine Fassung im Speicher, gilt die. Ohne gespeicherte Fassung wird auf das Netz gewartet.
function netFirst(req,key,ms){return caches.match(key).then(hit=>{
  const net=fetch(req).then(r=>put(key,r));
  if(!hit)return net;
  const late=new Promise(ok=>setTimeout(()=>ok(hit),ms));
  return Promise.race([net.then(r=>r.ok?r:hit).catch(()=>hit),late])})}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.headers.has('range'))return;
 const u=new URL(q.url);if(u.origin!==self.location.origin||!u.href.startsWith(ROOT))return;
 if(!TESTSCOPE&&u.pathname.startsWith(new URL(ROOT).pathname+'test/'))return;   // Testversion nie in den Live-Speicher legen
 const path=u.pathname.slice(new URL(ROOT).pathname.length);
 if(q.mode==='navigate'||path===''||path==='index.html'){e.respondWith(netFirst(q,ROOT,4000));return}
 if(path.startsWith('vendor/')||/\.(png|webmanifest)$/.test(path)){e.respondWith(caches.match(u.origin+u.pathname).then(hit=>hit||fetch(q).then(r=>put(u.origin+u.pathname,r))));return}
 if(path.startsWith('stimme/')||/\.json$/.test(path))e.respondWith(netFirst(q,u.origin+u.pathname,6000))});
