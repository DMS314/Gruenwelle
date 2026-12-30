// Test: Bahn-Kreuzung (T3), Bahn im Fahrtlog (T1), Theodor-Heuss-/Riesaer Str. mit nachgestelltem Fahrplan (tests/fixtures/fahrplan, Kachel 2567_414). Aufruf: node t_bahn.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2],FP=repo+'/tests/fixtures/fahrplan';   // feste Beispielkachel (Stand 30.12.2026), gilt 21 Tage ab 30.12.: Uhr fest auf Di 05.01.2027
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
async function run(b,iso){const pg=await b.newPage();await pg.clock.setFixedTime(new Date(iso));
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='raw.githubusercontent.com'){const f=FP+u.pathname.replace(/.*\/fahrplan\//,'/');if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:'application/json'});return r.fulfill({status:404,body:''})}
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);
 const R=await pg.evaluate(async()=>{const G=__gw.oepnv,O=__gw.own;__gw.setOpt('rt',0);await G.load();await G.area(51.346439,12.445262);await new Promise(r=>setTimeout(r,1500));
  const s={id:2729188981,lat:51.346439,lon:12.445262},a={id:s.id,key:s.id+'_4',minD:80,stopT:0,departT:0,turn:'s'};
  O.setTgt({s,key:s.id+'_4',d:80},a,{lat:51.347,lon:12.4452});
  document.getElementById('cd').textContent='ca. Grün noch 5 s';document.getElementById('hint').textContent='Ampel in 80 m · 15–50 km/h für Grün';
  const nb=G.near(s),nst=G.get()?G.get().stops.size:-1,st=G.state();O.tramHint();return{nb,nst,st,cd:document.getElementById('cd').textContent,hint:document.getElementById('hint').textContent,trh:document.getElementById('trH').textContent,tram:a.tram||null}});
 R.errs=errs;await pg.close();return R}
(async()=>{const b=await chromium.launch();
 const A=await run(b,'2027-01-05T15:35:20+01:00');console.log(JSON.stringify(A));   // Linie 7 (Plan 15:34, an der Ampel ca. 15:35) fällig
 ok(A.tram&&A.tram.L==='7'&&A.tram.live===false,'Plan-Bahn (ohne Echtzeit) fällig: Annäherung merkt sich die Bahn');
 ok(/Böhlitz/.test(A.trh)&&/Plan/.test(A.trh)&&A.cd==='ca. Grün noch 5 s','seit 22.12.: nur Plan → Zeile mit „Plan“, Countdown bleibt, kein „Bahn kommt“');
 const B=await run(b,'2027-01-05T15:38:40+01:00');console.log(JSON.stringify(B));   // nichts fällig (15:36 vorbei, 15:41 in 140 s → nur Hinweiszeile)
 ok(B.cd==='ca. Grün noch 5 s'&&!B.tram,'Keine Bahn in −20…+90 s: Countdown bleibt');
 ok(!A.errs.length&&!B.errs.length,'keine Seitenfehler '+A.errs.concat(B.errs).join(' | '));
 await b.close()})();
