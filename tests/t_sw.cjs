// A4: Service Worker – Offline-Start, Update-Vorrang, Trennung Live/Test (node tests/t_sw.cjs)
const fs=require('fs'),vm=require('vm'),src=fs.readFileSync('sw.js','utf8');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
function mk(scope,netImpl){const store={},L={};
 const caches={_s:store,open:async()=>({put:async(k,v)=>{store[k]=v},addAll:async()=>{}}),match:async k=>store[typeof k==='string'?k:k.url],keys:async()=>[],delete:async()=>true};
 const ctx={self:{registration:{scope},location:new URL(scope+'sw.js'),addEventListener:(t,f)=>L[t]=f,skipWaiting(){},clients:{claim(){}}},caches,fetch:netImpl,URL,Promise,setTimeout,Response:class{}};
 vm.createContext(ctx);vm.runInContext(src,ctx);
 const ask=(url,mode)=>new Promise(res=>{let out;L.fetch({request:{method:'GET',url,mode:mode||'cors',headers:{has:()=>false}},respondWith:p=>{out=p}});res(out)});return{ask,store,caches}}
const R=(t,o=true)=>({ok:o,status:o?200:404,text:t,clone(){return this}});
(async()=>{
 const A='https://x.github.io/Gruenwelle/';
 // Offline mit gespeicherter Fassung: Start klappt
 let w=mk(A,()=>Promise.reject(new Error('offline')));w.store[A]=R('alt');
 ok('offline: index kommt aus dem Speicher',(await(await w.ask(A,'navigate'))).text==='alt');
 // Netz da: neue Fassung gewinnt und wird gespeichert
 w=mk(A,()=>Promise.resolve(R('neu')));w.store[A]=R('alt');
 ok('online: neue Fassung gewinnt',(await(await w.ask(A,'navigate'))).text==='neu');
 // Netz liefert 404: alte Fassung bleibt
 w=mk(A,()=>Promise.resolve(R('404',false)));w.store[A]=R('alt');
 ok('Fehlerantwort ersetzt die Fassung nicht',(await(await w.ask(A,'navigate'))).text==='alt');
 // Daten offline
 w=mk(A,()=>Promise.reject(new Error('offline')));w.store[A+'signals.json']=R('s');
 ok('offline: Daten aus dem Speicher',(await(await w.ask(A+'signals.json'))).text==='s');
 // Live-Worker lässt /test/ in Ruhe, Test-Worker bedient es
 w=mk(A,()=>Promise.resolve(R('x')));ok('Live-Worker ignoriert /test/',(await w.ask(A+'test/index.html','navigate'))===undefined);
 w=mk(A+'test/',()=>Promise.resolve(R('t')));ok('Test-Worker bedient /test/',(await w.ask(A+'test/signals.json'))!==undefined);
 // fremde Herkunft bleibt unberührt
 w=mk(A,()=>Promise.resolve(R('x')));ok('fremde Adresse unberührt',(await w.ask('https://photon.komoot.io/api/?q=a'))===undefined);
})();
