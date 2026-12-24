// Test nach Fahrt 03.12.2026: „Nachts vermutlich aus“ nur ohne Hinweis auf Betrieb, Nachtende werktags 5 Uhr, Rückstau-Fehlalarme, Anzeige im Fahrtlog.
// Aufruf: TZ=Europe/Berlin node t_nacht0312.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage({timezoneId:'Europe/Berlin'});
 // Die Prüfungen gelten für den Tagbetrieb: nachts (Berlin 19–9 Uhr) die Uhr auf Mittag verschieben, sonst kippt der Test mit der Tageszeit
 await pg.addInitScript(()=>{const RD=Date,b=new RD(new RD().toLocaleString('en-US',{timeZone:'Europe/Berlin'})),h=b.getHours()+b.getMinutes()/60,off=h>=9&&h<19?0:(12-h)*3600e3;
  if(off)window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}});
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);
 const R=await pg.evaluate(()=>{const G=__gw,Q=G.rq,o={};
  const T=s=>new Date(s).getTime()/1000;
  o.night=[T('2026-12-03T04:59:00+01:00'),T('2026-12-03T05:01:00+01:00'),T('2026-12-05T07:00:00+01:00'),T('2026-12-02T22:30:00+01:00')].map(Q.sigNight);
  // Nachts unregelmäßige Grünbeginne (verkehrsabhängig) an 4 Nächten um 3 Uhr
  const now=T('2026-12-03T03:20:00+01:00'),days=[1,2,3,4].map(k=>T('2026-12-03T03:00:00+01:00')-k*86400),off=[13,71,140,217];
  const gs=days.map((d,i)=>d+off[i]);
  const mk=(rlen,c)=>({g:gs,p:gs.map(x=>x+4),q:[],r:gs.map(x=>[x-rlen,x-.5]),...(c?{c}:{})});
  G.own.setOBS({'a_0':mk(30),'b_0':mk(2),'c_0':mk(2,days.flatMap(d=>[d+5,d+61,d+170,d+233,d+300]))});
  const f=k=>{const m=G.fit(k,now);return[!!m.ok,!!m.offN,!!m.irrN]};
  o.a=f('a_0');o.b=f('b_0');o.c=f('c_0');
  // Anzeige
  const S={id:777,lat:51.38,lon:12.43};G.addSig(777,S.lat,S.lon);const at=m=>({lat:S.lat+m/111320,lon:S.lon}),tg={s:S,key:'777_0'};
  o.dOff=Q.set({reset:1,fit:()=>({ok:false,offN:true,n:5}),cur:at(200),tgt:tg,v:8});
  o.dIrr=Q.set({fit:()=>({ok:false,irrN:true,n:5})});
  // Stadt liefert Daten (auch unscharf) → an
  const t0=Date.now()/1000;o.cOn=[Q.cityOn({cs:[{pub:t0-30,G:{X:{b:t0-60,e:t0+200,fz:1}}}],cg:'X'},t0),Q.cityOn({cs:[{pub:t0-400,G:{X:{b:t0-60,e:t0+200}}}],cg:'X'},t0),Q.cityOn({cs:[{pub:t0-30,G:{}}],cg:'X'},t0)];
  // Rückstau
  const M=()=>({ok:true,conf:.8,C:90,g0:Date.now()/1000-10,G:30,sd:1,inl:1,wi:5,n:9,amb:false,wlo:0,whi:0}),N=Date.now();
  o.park=Q.set({reset:1,fit:M,cur:at(396),tgt:tg,v:0,qf:0,qs0:N-6000});
  o.brake=Q.set({reset:1,cur:at(175),v:0,qf:N-10000,qs0:N-1000});
  o.real=Q.set({reset:1,cur:at(230),v:0,qf:N-20000,qs0:N-5000});
  const step=(s,t,m)=>({s,st:{maneuver:{type:t,modifier:m}}});
  o.turn=[Q.turnT({s:0,steps:[step(100,'turn','right')]},300),Q.turnT({s:0,steps:[step(290,'turn','left')]},300),Q.turnT({s:0,steps:[step(100,'continue','straight')]},300),Q.turnT({s:0,steps:[step(100,'turn','left')]},80)];
  o.evA=Q.evA();
  return o});
 console.log(JSON.stringify(R));
 ok(R.night.join()===[true,false,true,true].join(),'Nacht: werktags bis 5 Uhr, Wochenende bis 8 Uhr, ab 22 Uhr '+JSON.stringify(R.night));
 ok(R.a.join()==='false,false,true','Nachts kein Takt, aber lange Wartezeiten → verkehrsabhängig, nicht „aus“');
 ok(R.b.join()==='false,true,false','Nachts kein Takt, nur kurze Halte, keine Stadt → weiter „vermutlich aus“');
 ok(R.c.join()==='false,false,true','Nachts Grünbeginne der Stadt → verkehrsabhängig, nicht „aus“');
 ok(/vermutlich aus/.test(R.dOff.hint)&&/verkehrsabhängig/.test(R.dIrr.hint)&&!/aus/.test(R.dIrr.hint),'Anzeige: „aus“ vs. „verkehrsabhängig · schaltet unregelmäßig“');
 ok(R.cOn.join()==='true,false,false','Stadt liefert aktuelle Prognose (auch unscharf) = Ampel an; alte/fehlende nicht');
 ok(!/Rückstau/.test(R.park.cd),'Geparkt am Start (nie zügig gefahren): kein Rückstau');
 ok(!/Rückstau/.test(R.brake.cd),'Nur 1 s Stillstand: kein Rückstau');
 ok(/Rückstau/.test(R.real.cd),'Nach zügiger Fahrt ≥ 4 s Stillstand: Rückstau');
 ok(R.turn.join()==='true,false,false,false','Abbiegen zwischen Auto und Ampel verhindert Rückstau, Abbiegen an der Ampel/geradeaus nicht '+JSON.stringify(R.turn));
 ok(R.evA.some(e=>/vermutlich aus/.test(e[4]))&&R.evA.some(e=>/verkehrsabhängig/.test(e[4]))&&R.evA.length<12,'Anzeige im Fahrtlog, nur bei Änderung ('+R.evA.length+' Einträge)');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
