// Test: eigene Abbiegeampel, die in den Stadtdaten fehlt, automatisch erkennen (Fahrt 03.12.2026 BMW-Allee → rechts Am Schenkberg). Aufruf: node t_eigen.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const RD=Date,b=new RD(new RD().toLocaleString('en-US',{timeZone:'Europe/Berlin'})),h=b.getHours()+b.getMinutes()/60,off=h>=9&&h<19?0:(12-h)*3600e3;   // Tageszeit festhalten: Test prüft Tagesverhalten (30.12.2026, nachts rot)
  if(off)window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}});
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);
 const R=await pg.evaluate(()=>{const O=__gw.own,out={},ev=[];O.setOBS({});
  const ID=10656981092,BK=ID+'_4',TK=ID+'_20';
  // Haltelinien wie in den Stadtdaten: eine Gruppe 159002 für geradeaus und rechts
  O.CITY().list=[{grp:'159002',lat:51.3973,lon:12.458987,brg:171,turns:'s'},{grp:'159002',lat:51.3973,lon:12.458987,brg:171,turns:'r'}];
  // Stadt-Prognose 159002 (geradeaus + rechts): Rot, Grün erst 170 s nach Prognosebeginn (wie 03.12. 15:23)
  const grp=(b0)=>({b:b0,e:b0+270,v:[0,0,170,1,200,0],tu:'sr',anl:'159',name:'BMW-Allee',n:1,d:1,fz:0});
  const appr=(b0,o)=>Object.assign({id:ID,key:BK,minD:3,stopT:0,stopD:5,departT:0,h0:171,hb:171,turn:'r',sep:0,v0:13,vmin:0,cs:[{pub:b0,G:{'159002':grp(b0)}}],cg:'159002'},o);
  const now=Date.now()/1000;
  // 1) Halt + Taste 44 s nach Prognosebeginn (Stadt: Grün erst bei 170 s) → daneben, Beobachtung in den Rechts-Schlüssel, noch nicht erkannt
  let b0=now-3000,a=appr(b0,{stopT:b0+30,departT:b0+46,btnT:b0+44});O.finalizeAppr(a,b0+50);
  out.a1={key:a.key,gpf:a.gpf,cg:a.cg,cw:(O.OBS()[TK]||{}).cw,own:O.cityOwn(TK),baseG:(O.OBS()[BK]||{g:[]}).g.length,turnG:(O.OBS()[TK]||{g:[]}).g.length+((O.OBS()[TK]||{}).q||[]).length};
  // 2) Durchfahrt ohne Halt bei Stadt-Rot (wie 02.12.) → zweites Mal daneben → erkannt
  b0=now-2500;a=appr(b0,{});O.finalizeAppr(a,b0+60);out.a2a={own:O.cityOwn(TK),turnP:(O.OBS()[TK]||{p:[]}).p.length};   // 1. Durchfahrt bei Stadt-Rot (26.12.: Halt+Taste zählt seit PR 41 als Grünpfeil)
  b0=now-2000;a=appr(b0,{});O.finalizeAppr(a,b0+60);
  out.a2={key:a.key,gpf:a.gpf,own:O.cityOwn(TK),turnP:(O.OBS()[TK]||{p:[]}).p.length};
  // Folgen: Abbiegerrichtung eigener Schlüssel, kein Rückfall auf geradeaus, keine Stadt-Gruppe mehr, geradeaus unberührt
  const s={id:ID,lat:51.397308,lon:12.459002};out.sepR=O.turnSep(s,171,'r');out.sepS=O.turnSep(s,171,'s');
  out.fit=!!O.fitTurn(TK,now,2).own;
  b0=now-1000;a=appr(b0,{stopT:b0+30,departT:b0+46,btnT:b0+44});O.finalizeAppr(a,b0+50);out.a3={cg:a.cg,key:a.key};
  // 3) Gegenprobe: Taste passt zur Stadt (Grün bei 170 s) an anderer Ampel → passt, bleibt auf Geradeaus-Schlüssel
  O.setOBS({});b0=now-900;a=appr(b0,{stopT:b0+150,departT:b0+173,btnT:b0+169.6});O.finalizeAppr(a,b0+176);
  out.g={key:a.key,cw:(O.OBS()[TK]||{}).cw,own:O.cityOwn(TK)};
  // 4) Geradeaus nie
  O.setOBS({});b0=now-800;a=appr(b0,{turn:'s'});O.finalizeAppr(a,b0+60);out.s={cw:Object.values(O.OBS()).some(o=>o.cw),gpfS:a.gpf};
  // 5) Halt ohne Taste bei Stadt-Rot (echtes Grünpfeil-Schild möglich) → weiter Grünpfeil, kein Beweis
  O.setOBS({});b0=now-700;a=appr(b0,{stopT:b0+30,departT:b0+46});O.finalizeAppr(a,b0+50);out.h={gpf:a.gpf,cw:!!(O.OBS()[TK]||{}).cw};
  return out});
 console.log(JSON.stringify(R));
 ok(/^Stadt/.test(R.a1.gpf||'')&&R.a1.key.endsWith('_4')&&!R.a1.own&&R.a1.baseG===0&&R.a1.turnG===0,'Halt+Taste weit neben Stadt-Rot: seit PR 41 Grünpfeil, nichts gelernt, nicht erkannt');
 ok(!R.a2a.own&&R.a2a.turnP===1,'1. Durchfahrt bei Stadt-Rot: gelernt, noch nicht erkannt');
 ok(R.a2.own&&R.a2.key.endsWith('_20')&&!R.a2.gpf&&R.a2.turnP>=2,'2. Durchfahrt bei Stadt-Rot: erkannt, Durchfahrt gelernt');
 ok(R.sepR===2&&R.sepS===0&&R.fit,'danach eigener Schlüssel rechts, geradeaus unverändert, „eigenes Abbiegesignal“ statt Rückfall');
 ok(R.a3.cg===null&&R.a3.key.endsWith('_20'),'erkannt: keine Stadt-Gruppe mehr für rechts');
 ok(R.g.key.endsWith('_4')&&!R.g.own&&!(R.g.cw&&R.g.cw.some(x=>x[1]===1)),'Taste passt zur Stadt: bleibt Stadt-Gruppe, kein Treffer daneben, nicht erkannt');
 ok(!R.s.cw,'geradeaus wird nie geprüft');
 ok(/^Stadt/.test(R.h.gpf||'')&&!R.h.cw,'Halt ohne Taste bei Stadt-Rot: weiter Grünpfeil, kein Beweis');

 const Q=await pg.evaluate(()=>{const O=__gw.own,out={};O.setOBS({});const ID=2729188981,BK=ID+'_4';
  O.CITY().list=[{grp:'1328001',lat:51.346428,lon:12.445299,brg:182,turns:'s'},{grp:'1328001',lat:51.346428,lon:12.445299,brg:182,turns:'r'},{grp:'1328002',lat:51.346428,lon:12.445299,brg:182,turns:'l'}];
  // 1328001 (mittlere Spuren): Grün 0–50 s, wieder ab 150 s; 1328002 (rechte Spur laut Foto): Grün ab 76 s
  const G=b0=>({'1328001':{b:b0,e:b0+270,v:[0,1,50,0,150,1],tu:'sr',anl:'1328',name:'Riesaer',n:3,d:3,fz:0},'1328002':{b:b0,e:b0+270,v:[0,0,76,1,110,0],tu:'l',anl:'1328',name:'Riesaer',n:1,d:3,fz:0}});
  const ap=(b0,o)=>Object.assign({id:ID,key:BK,minD:37,stopT:0,stopD:12,departT:0,h0:182,hb:182,turn:'s',sep:0,v0:13,vmin:0,cs:[{pub:b0,G:G(b0)}],cg:'1328001'},o);
  const now=Date.now()/1000,ev=[];let b0,a;
  // 1) Halt, Anfahren passt zu 1328002 (Grün 76 s → losfahren 77 s), 1328001 weit daneben
  b0=now-3000;a=ap(b0,{stopT:b0+60,departT:b0+77});O.finalizeAppr(a,b0+80);ev.push([a.calt&&a.calt.besser,O.cityAlt(BK),a.cg,a.cown]);
  // 2) nochmal → umgestellt
  b0=now-2000;a=ap(b0,{stopT:b0+60,departT:b0+77,btnT:b0+75.6});O.finalizeAppr(a,b0+80);ev.push([a.calt&&a.calt.besser,O.cityAlt(BK),a.cg]);
  out.ev=ev;out.pick=O.cityPickK?null:null;
  // 3) Gegenprobe: Durchfahrt bei Grün der mittleren Gruppe an anderer Ampel → bleibt
  O.setOBS({});b0=now-1000;a=ap(b0,{});O.finalizeAppr(a,b0+20);out.g=[a.calt&&a.calt.besser,O.cityAlt(BK),a.cg];
  // 4) Bahn war fällig → zählt nicht
  O.setOBS({});b0=now-600;a=ap(b0,{stopT:b0+60,departT:b0+77,tram:{L:'8'}});O.finalizeAppr(a,b0+80);out.tr=[a.calt,(O.OBS()[BK]||{}).ca||null];
  return out});
 console.log(JSON.stringify(Q));
 ok(Q.ev[0][0]==='1328002'&&Q.ev[0][1]===null&&Q.ev[0][2]==='1328001'&&!Q.ev[0][3],'Riesaer 1. Halt: rechte-Spur-Gruppe passt besser, noch nicht umgestellt, kein eigenes Signal');
 ok(Q.ev[1][1]==='1328002'&&Q.ev[1][2]==='1328002','Riesaer 2. Mal (Taste): Gruppe der rechten Spur gilt jetzt');
 ok(Q.tr[0]===null&&Q.tr[1]===null,'Bahn fällig: Halt zählt nicht für die Gruppenwahl');
 ok(Q.g[0]===null&&Q.g[1]===null&&Q.g[2]==='1328001','Gewählte Gruppe passt: bleibt');
 ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));await b.close()})();
