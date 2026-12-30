// Test: Licht-Grünpfeil (eigenes Abbiegesignal) automatisch erkennen, Fahrt 02.12.2026 Rostocker/Torgauer Str. Aufruf: node t_pfeil.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const RD=Date,b=new RD(new RD().toLocaleString('en-US',{timeZone:'Europe/Berlin'})),h=b.getHours()+b.getMinutes()/60,off=h>=9&&h<19?0:(12-h)*3600e3;   // Tageszeit festhalten: Test prüft Tagesverhalten (30.12.2026)
  if(off)window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}});
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 // Feste Uhr (15 Uhr Ortszeit): kurz nach 6 Uhr liegen die 50 min Lerndaten sonst im Nachtbetrieb und der Test wird rot (30.12., 6:04)
 await pg.clock.setFixedTime(new Date('2026-12-30T14:00:00Z'));
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);
 const R=await pg.evaluate(()=>{const O=__gw.own,out={};
  // Hauptampel: Umlauf 100 s, Grün 30 s, gelernt aus Halten heute Nachmittag (15 Uhr Ortszeit)
  const now=Math.floor(Date.now()/1000),T0=now-now%100-3000,C=100,G=30,base={g:[],p:[],r:[],q:[]};
  for(let k=0;k<30;k++){const g=T0+k*C;base.g.push(g);base.r.push([g-40,g])}
  const mk=ps=>({'2742177114_3':base,'2742177114_19':{g:[],p:ps,r:[],q:[]}});
  // a) 2 Durchfahrten rechts mitten im Rot der Hauptampel → eigenes Signal
  O.setOBS(mk([T0+5*C+60,T0+12*C+70]));out.a=O.ownSig('2742177114_19');const ma=O.fitTurn('2742177114_19',now,2);out.aOwn=!!ma.own;out.aFb=!!ma.fb;
  // b) nur 1 Durchfahrt (wie heute) → noch Rückfall auf Geradeaus
  O.setOBS(mk([T0+5*C+60]));out.b=O.ownSig('2742177114_19');const mb=O.fitTurn('2742177114_19',now,2);out.bOwn=!!mb.own;out.bFb=!!mb.fb;
  // c) Durchfahrten bei Grün der Hauptampel → kein eigenes Signal
  O.setOBS(mk([T0+5*C+10,T0+12*C+20,T0+15*C+5]));out.c=O.ownSig('2742177114_19');out.cFb=!!O.fitTurn('2742177114_19',now,2).fb;
  // d) knapp am Phasenrand (Gelb/kurz vor Grün) zählt nicht
  O.setOBS(mk([T0+5*C+31,T0+12*C+97]));out.d=O.ownSig('2742177114_19');
  // e) Geradeaus-Schlüssel selbst nie
  O.setOBS(mk([T0+5*C+60,T0+12*C+70]));out.e=O.ownSig('2742177114_3');
  // f) Stadt kennt eigene Gruppe (sep=1) → unverändert, kein Rückfall
  out.f=!!O.fitTurn('2742177114_19',now,1).own;
  return out});
 console.log(JSON.stringify(R));
 ok(R.a===2&&R.aOwn&&!R.aFb,'2 Durchfahrten bei sicherem Haupt-Rot: eigenes Abbiegesignal, kein Rückfall');
 ok(R.b===0&&!R.bOwn&&R.bFb,'1 Durchfahrt: weiter Rückfall auf Geradeaus-Daten');
 ok(R.c===0&&R.cFb,'Durchfahrten bei Grün: kein eigenes Signal');
 ok(R.d===0,'Phasenrand zählt nicht');
 ok(R.e===0&&R.f===false,'Geradeaus-Schlüssel und Stadt-Gruppe unberührt');
 ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));await b.close()})();
