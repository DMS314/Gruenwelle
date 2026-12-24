// Test 08.12.2026 (Fahrt 00:41 Rostocker/Göteborger, Ampel aus, App zeigte Rot aus Tagesdaten):
// (1) nachts zu wenige Nachtdaten → „Nachts unbekannt“ statt Tagesdaten-Rückfall, (2) unsichere Schätzung ohne leuchtende Lampe.
// Aufruf: TZ=Europe/Berlin node t_nachtunbekannt.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage({timezoneId:'Europe/Berlin'});
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);
 const R=await pg.evaluate(()=>{const G=__gw,Q=G.rq,o={};const T=s=>new Date(s).getTime()/1000;
  // Tagesdaten: sauberer Takt 90 s, 6 Grünbeginne je Tag um 10 Uhr an 4 Tagen (Di–Fr)
  const day=[];for(const k of[1,2,3,4])for(let j=0;j<6;j++)day.push(T('2026-12-08T10:00:00+01:00')-k*86400+j*90);
  const night=[T('2026-12-05T00:35:00+01:00'),T('2026-12-04T00:38:00+01:00')];   // nur 2 Nacht-Grünbeginne (Gewicht < 3)
  const mk=(gs,rlen)=>({g:gs,p:gs.map(x=>x+4),q:[],r:gs.map(x=>[x-rlen,x-.5])});
  const both=(rl)=>{const x=mk(day,20),y=mk(night,rl);return{g:[...x.g,...y.g],p:[...x.p,...y.p],q:[],r:[...x.r,...y.r]}};
  G.own.setOBS({'a_0':both(2),'b_0':both(15)});
  const f=(k,t)=>{const m=G.fit(k,T(t));return[!!m.ok,!!m.offN,!!m.irrN,!!m.unkN,m.prog||'']};
  o.nA=f('a_0','2026-12-08T00:41:00+01:00');      // Nacht, kurze Halte → unbekannt
  o.nB=f('b_0','2026-12-08T00:41:00+01:00');      // Nacht, eigener Halt 15 s → läuft, verkehrsabhängig
  o.dA=f('a_0','2026-12-08T10:20:00+01:00');      // Tag → Tagestakt wie bisher
  // Anzeige
  const S={id:778,lat:51.38,lon:12.43};G.addSig(778,S.lat,S.lon);const at=m=>({lat:S.lat+m/111320,lon:S.lon}),tg={s:S,key:'778_0'};
  const lamps=()=>[...document.querySelectorAll('#sig i.on')].map(e=>e.className.replace(' on','')).join(',');
  const now=Date.now()/1000;
  o.unk=Q.set({reset:1,fit:()=>({ok:false,unkN:true,n:2}),cur:at(40),tgt:tg,v:8});o.unk.l=lamps();
  const M=c=>()=>({ok:true,conf:c,C:112,g0:now-30,G:20,sd:c>.7?1:3,inl:1,wi:c>.7?5:2,n:12,amb:false,wlo:0,whi:0});   // Phase 30 s nach Grünbeginn bei G=20 → Rot
  o.uns=Q.set({reset:1,fit:M(.5),cur:at(40),tgt:tg,v:8});o.uns.l=lamps();
  o.sure=Q.set({reset:1,fit:M(.8),cur:at(40),tgt:tg,v:8});o.sure.l=lamps();
  return o});
 console.log(JSON.stringify(R));
 ok(R.nA.slice(0,4).join()==='false,false,false,true'&&!/Tagesdaten/.test(R.nA[4]),'Nachts, zu wenige Nachtdaten: unbekannt (unkN), kein Rückfall auf Tagesdaten '+JSON.stringify(R.nA));
 ok(R.nB.slice(0,4).join()==='false,false,true,false','Nachts wenige Daten, aber eigener Halt ≥ 10 s: verkehrsabhängig (irrN) '+JSON.stringify(R.nB));
 ok(R.dA[0]===true,'Tagsüber unverändert: Tagestakt gilt '+JSON.stringify(R.dA));
 ok(/nachts oft aus/.test(R.unk.hint)&&R.unk.cls==='sig unk'&&R.unk.l==='','Anzeige unkN: grau, „Nachts unbekannt“, keine Lampe '+JSON.stringify(R.unk));
 ok(!/\d\s?s$/.test(R.uns.cd)&&R.uns.l===''&&/noch unsicher/.test(R.uns.src),'Unsichere Schätzung (seit 10.12.): keine Sekunden, keine Lampe, Hinweis unsicher '+JSON.stringify(R.uns));
 ok(/ca\. Grün in \d+ s/.test(R.sure.cd)&&/aus Fahrten gelernt/.test(R.sure.hint)&&R.sure.l==='','Sichere Schätzung: gelernte Sekunden sichtbar (Marco 24.12.), ohne Lampe '+JSON.stringify(R.sure));
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
