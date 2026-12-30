// Test: Das Ruckel-Ereignis nennt die Ursache (langer Zeitgeber oder Karten-Datenladen).
// Aufruf: node t_ruck_ursache.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({path:f});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(1200);
 const r=await pg.evaluate(async()=>{const o={};o.leer=ruckWhy();
  setInterval(function langsam(){const t=performance.now();while(performance.now()-t<80);},50);
  await new Promise(r=>setTimeout(r,400));o.timer=ruckWhy();
  LT.t=0;MD.t=Date.now();MD.s='flow';o.karte=ruckWhy();MD.t=0;o.spaeter=ruckWhy();return o});
 ok(r.leer==='','Ohne Anlass keine Ursache');ok(/^timer \d+ms langsam/.test(r.timer),'Langer Zeitgeber wird genannt: '+r.timer);
 ok(r.karte==='karte flow','Karten-Datenladen wird genannt: '+r.karte);ok(r.spaeter==='','Alte Ereignisse zählen nicht');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,2).join('|'));await b.close()})();
