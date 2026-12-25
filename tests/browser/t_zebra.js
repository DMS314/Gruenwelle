// Test 24.12.2026: Zebrastreifen entlang der Route werden auch innerhalb der Leipzig-Datei geladen (CROSS war dort immer leer),
// damit „Halt am Fußgängerüberweg nicht lernen“ greift (Fahrt Prager/Naunhofer). Aufruf: node t_zebra.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));let qs=[];
 await pg.route('**/*',r=>{const u=new URL(r.request().url()),q=r.request().postData()||'';
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/overpass|mail\.ru|coffee|kumi/.test(u.hostname)){qs.push(decodeURIComponent(q));return r.fulfill({json:{elements:[{type:'node',id:1,lat:51.31815,lon:12.4081,tags:{highway:'crossing',crossing:'zebra'}},{type:'node',id:2,lat:51.3170,lon:12.4090,tags:{highway:'crossing',crossing:'traffic_signals'}}]}})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2000);
 const R=await pg.evaluate(async()=>{const C=__gw.crossing,R={ll:[[51.3180,12.4081],[51.3190,12.4082]],cum:[0,111],total:111};const n0=C.size();await C.load(R);
  return{n0,n1:C.size(),near:C.near({lat:51.318,lon:12.4081}),far:C.near({lat:51.33,lon:12.43})}});
 ok(R.n0===0,'vorher keine Zebrastreifen');ok(R.n1===1,'ein Zebrastreifen geladen, Ampelübergang (crossing=traffic_signals) nicht: '+R.n1);
 ok(R.near&&!R.far,'Halt 15 m neben dem Zebrastreifen zählt, weit weg nicht');
 ok(qs.some(x=>/highway"="crossing"/.test(x)&&/around:30/.test(x)),'Abfrage geht an Overpass');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
