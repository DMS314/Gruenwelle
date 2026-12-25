// Test: Pfeil saust beim Fahrtstart nicht über die Karte, wenn die ersten GPS-Werte grob sind.
// Aufruf: node t_start.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk();
  Object.defineProperty(navigator,'geolocation',{value:{watchPosition:(cb)=>{window.__geo=cb;return 1},clearWatch:()=>{},getCurrentPosition:()=>{}}})});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2000);if(errs.length)console.log('Seitenfehler:',errs);
 await pg.evaluate(()=>document.getElementById('go').click());
 const fix=(lat,lon,acc,sp)=>pg.evaluate(([lat,lon,acc,sp])=>{window.__T=(window.__T||Date.now())+1000;__geo({coords:{latitude:lat,longitude:lon,accuracy:acc,speed:sp,heading:-1},timestamp:window.__T})},[lat,lon,acc,sp]);
 const st=()=>pg.evaluate(()=>{const {cur,v,SM,weak}=__gw.gps();return{cur:!!cur,v,weak,acc:cur&&cur.acc,sm:SM.on?{lat:SM.lat,lon:SM.lon}:null,c:cur&&{lat:cur.lat,lon:cur.lon},gps:document.getElementById('gps').textContent,cd:document.getElementById('cd').textContent}});
 const d=(a,b)=>Math.hypot((a.lat-b.lat)*111195,(a.lon-b.lon)*69600);
 // 1) grobe Werte (WLAN/Funkzelle): kein Pfeil, Hinweis "Suche Standort"
 await fix(51.3450,12.3800,1500,-1);await fix(51.3440,12.3790,400,-1);let s=await st();
 console.log('     nach groben Werten:',s.gps,'|',s.cd);ok(!s.cur&&!s.sm&&/Suche/.test(s.cd),'Grobe Werte: noch kein Pfeil, „Suche Standort …“ sichtbar');
 // 2) mittelgenau 45 m → Pfeil erscheint, dann genaue Messung 40 m daneben (iOS: Tempo -1)
 await fix(51.3400,12.3730,45,-1);await pg.waitForTimeout(200);await fix(51.33965,12.3731,6,-1);
 let maxV=0,maxOff=0;for(let i=0;i<6;i++){await pg.waitForTimeout(250);s=await st();maxV=Math.max(maxV,s.v);maxOff=Math.max(maxOff,d(s.sm,s.c))}
 for(let i=0;i<4;i++){await fix(51.33965+(Math.random()-.5)*2e-5,12.3731,6,0);await pg.waitForTimeout(250);s=await st();maxV=Math.max(maxV,s.v);maxOff=Math.max(maxOff,d(s.sm,s.c))}
 console.log('     Tempo max',(maxV*3.6).toFixed(1),'km/h, Pfeil max',maxOff.toFixed(1),'m neben Messung');
 ok(maxV<2,'Genauere Messung im Stand ergibt kein Tempo');ok(maxOff<15,'Pfeil saust nicht weg (bleibt am Standort)');
 // 3) unterwegs: ein grober Ausreißer (±400 m, 800 m weg) wird verworfen
 const before=await st();await fix(51.3470,12.3731,400,-1);s=await st();ok(d(s.c,before.c)<1&&s.v<2,'Grober Ausreißer unterwegs wird verworfen');
 // 4) normale Fahrt 14 m/s mit Tempo vom GPS läuft normal
 let lat=51.33965;for(let i=0;i<6;i++){lat+=14/111195;await fix(lat,12.3731,5,14);await pg.waitForTimeout(120)}s=await st();
 ok(s.v>10&&s.v<16,'Normale Fahrt: Tempo '+(s.v*3.6).toFixed(0)+' km/h');
 // 5) Fahrt beenden + neu starten: alter Standort weg, wieder Suche
 await pg.evaluate(()=>{document.getElementById('stop').click();document.getElementById('go').click()});s=await st();ok(!s.cur&&!s.sm,'Neustart: kein alter Pfeil, wieder Suche');
 // 6) iPhone kreist den Standort ein: Genauigkeit 48 → 8 m, jede Messung 25 m weiter, ohne Tempo (-1)
 {let la=51.3300,mv=0,mo=0,w=[];for(const a of [48,40,32,25,18,12,8]){await fix(la,12.3731,a,-1);la+=25/111195;let q;for(let i=0;i<3;i++){await pg.waitForTimeout(150);q=await st();if(q.sm){mv=Math.max(mv,q.v);mo=Math.max(mo,d(q.sm,q.c)-Math.max(20,q.acc*1.5))}}w.push(q.weak?'Kreis':'Pfeil')}
  console.log('     Einkreisen: Tempo max',(mv*3.6).toFixed(1),'km/h, Pfeil max',mo.toFixed(1),'m über der Haltegrenze; Anzeige',w.join(' '));
  ok(mv<2,'Einkreisen des Standorts ergibt kein Tempo');ok(mo<=0,'Pfeil bleibt im Ungenauigkeitskreis');
  ok(w[0]==='Kreis'&&w[1]==='Kreis'&&w.at(-1)==='Pfeil','Ungenau (±48 m): Kreis statt Pfeil, genau (±8 m): Pfeil')}
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
