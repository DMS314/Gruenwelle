// Test F: kein Flackern zwischen Tempoband und „ausrollen lassen“ (Fahrt 03.12.2026 15:28:55–15:29:01). Aufruf: node t_flacker.js <repo> [alt]
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();await pg.clock.install({time:new Date('2026-12-03T15:28:50+01:00')});
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.clock.runFor(3000);
 const H=[];
 // Gelernte Ampel: Umlauf 112 s, Grün beginnt in 6 s; Auto rollt mit ~4 m/s heran (38 m → 14 m), Abstand nur jede Sekunde neu
 await pg.evaluate(()=>{const O=__gw.own,now=Date.now()/1000,g0=now+6,g=[],r=[];for(let k=1;k<40;k++){g.push(g0-k*112);r.push([g0-k*112-60,g0-k*112])}
  O.setOBS({'9_4':{g,p:[],r,q:[]}});window.__S={s:{id:9,lat:51.38,lon:12.43},key:'9_4',sep:0}});
 for(let i=0;i<14;i++){const half=i%2;
  if(!half)await pg.evaluate(()=>{const S=window.__S,now=Date.now()/1000,m=__gw.own.fitTurn(S.key,now,0),mg=1.5+(1-m.conf)*6;let w=((m.g0-now)%m.C+m.C)%m.C;
   const d=Math.max(2,15/3.6*(w+mg)-0.4);S.d=d;__gw.own.setTgt({s:S.s,key:S.key,sep:0,d},null,{lat:S.s.lat+d/111320,lon:S.s.lon})});
  await pg.evaluate(()=>__gw.render());H.push(await pg.evaluate(()=>document.getElementById('hint').textContent.replace(/[\d–]+/g,'#')));await pg.clock.runFor(500)}
 let ch=0;for(let i=1;i<H.length;i++)if(H[i]!==H[i-1])ch++;
 console.log(H.join(' | '));ok(ch<=2,'Hinweis wechselt höchstens 2× in 7 s (gezählt: '+ch+')');ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));await b.close()})();
