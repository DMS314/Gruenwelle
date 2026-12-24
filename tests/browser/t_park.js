// Test: Ziel auf den zugehörigen Parkplatz (01.12.). Echte OSM-Daten rund ums Paunsdorf Center (tests/park/paunsdorf_overpass.json).
// Aufruf: node t_park.js <repo>   (baut parking.json mit tools/build_parking.py aus den Testdaten)
const {chromium}=require('playwright');const fs=require('fs'),cp=require('child_process'),path=require('path');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
const data=path.join(__dirname,'park','paunsdorf_overpass.json'),out='/tmp/t_park_parking.json';
cp.execFileSync('python3',['-c',`import sys,json;sys.path.insert(0,'${repo}/tools');import build_parking as b;P=b.build('${data}',[12.15,51.20,12.62,51.48]);json.dump({'bbox':[51.20,12.15,51.48,12.62],'p':P},open('${out}','w'))`]);
const PJ=JSON.parse(fs.readFileSync(out));console.log('     parking.json Testdaten:',PJ.p.length,'Parkplätze');
const D=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lon-b.lon)*111320*0.6243);
async function run(withFile,fn,arg){const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(u.pathname==='/parking.json')return withFile?r.fulfill({json:PJ}):r.fulfill({status:404,body:''});
   if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(1500);if(errs.length)console.log('     Seitenfehler:',errs.slice(0,3).join(' | '));const res=await pg.evaluate(fn,arg);await b.close();return{res,errs}}
(async()=>{
 const C={name:'Paunsdorf Center',sub:'Paunsdorfer Allee 1',lat:51.3486045,lon:12.4778652,kind:'shop=mall',hn:true};
 const cases=[
  ['center',C],
  ['haus',{name:'Breslauer Straße 52',lat:51.3486,lon:12.4779,kind:'place=house',hn:true}],
  ['ohneArt',{name:'Ort auf der Karte',lat:51.3486,lon:12.4779}],
  ['markt',{name:'Supermarkt',lat:51.34570,lon:12.47720,kind:'shop=supermarket'}],
  ['laden_weit',{name:'Bäcker',lat:51.3440,lon:12.4835,kind:'shop=bakery'}],
  ['haltestelle',{name:'Paunsdorf Center',lat:51.3494,lon:12.4795,kind:'highway=bus_stop'}],
  ['nopark',{...C,noPark:true}]];
 const {res,errs}=await run(true,async cs=>{const o={};for(const [k,d] of cs){const t=Date.now();const r=await __gw.ft.parkingDest(d);o[k]={lat:r.lat,lon:r.lon,park:r.park&&r.park.name,ms:Date.now()-t}}
  __gw.ft.set.park=0;const r=await __gw.ft.parkingDest(cs[0][1]);o.aus={lat:r.lat,park:!!r.park};return o},cases);
 for(const k in res)console.log('    ',k,JSON.stringify(res[k]));
 const west={lat:51.347453,lon:12.474743};
 ok(res.center.park&&D(res.center,west)<30,'Paunsdorf Center (mit Hausnummer) → mitten auf Kundenparkplatz West, nicht Paunsdorfer Allee');
 ok(res.center.ms<1000,'Ohne Wartezeit aus parking.json ('+res.center.ms+' ms)');
 ok(!res.haus.park&&res.haus.lat===51.3486,'Wohnadresse bleibt');
 ok(!res.ohneArt.park,'Kartenpunkt ohne Art bleibt');
 ok(res.markt.park&&D(res.markt,{lat:51.345334,lon:12.477621})<20,'Supermarkt → Parkplatz direkt daneben');
 ok(!res.laden_weit.park,'Laden ohne Parkplatz daneben bleibt (kein Parkplatz 2 Straßen weiter)');
 ok(!res.haltestelle.park,'Haltestelle bleibt');
 ok(!res.nopark.park,'„lieber direkt zum Gebäude“ bleibt beim Gebäude');
 ok(!res.aus.park,'Schalter „Ziele zum Parkplatz führen“ aus → Gebäude');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));
 const r2=await run(false,async d=>{const t=Date.now();const r=await __gw.ft.parkingDest(d);return{park:!!r.park,lat:r.lat,ms:Date.now()-t}},C);
 ok(!r2.res.park&&r2.res.lat===C.lat&&r2.res.ms<7000,'Ohne Datei und ohne Overpass: Gebäudepunkt nach '+r2.res.ms+' ms, kein Fehler');
 ok(r2.errs.length===0,'Keine JS-Fehler ohne Datei '+r2.errs.slice(0,3).join(' | '));
})();
