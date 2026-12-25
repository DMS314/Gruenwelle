// Test Rückstau (02.12.2026): Stillstand >45 m vor der Ampel → Autos schätzen, Grünphase, blasse Ampel. Aufruf: node t_rueckstau.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage({timezoneId:'Europe/Berlin'});
 // Tagbetrieb prüfen: nachts (Berlin 19–9 Uhr) die Uhr auf Mittag verschieben, sonst kippt der Test mit der Tageszeit
 await pg.addInitScript(()=>{const RD=Date,b=new RD(new RD().toLocaleString('en-US',{timeZone:'Europe/Berlin'})),h=b.getHours()+b.getMinutes()/60,off=h>=9&&h<19?0:(12-h)*3600e3;
  if(off)window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}});
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);if(errs.length)console.log('ERR',errs);
 const R=await pg.evaluate(()=>{const o={},queueEtaR=__gw.rq.queueEtaR,X=__gw.rq.set;const T0=1796228784;   // 02.12.2026 15:26:24
  // Ampel 2690043085: Umlauf 112 s, Grünbeginn 15:26:06 (aus der Fahrt), Grün ~28 s
  const M={ok:true,conf:.8,C:112,g0:T0-18,G:28,sd:1,inl:1,wi:5,n:9,amb:false,wlo:0,whi:0};
  const n=d=>Math.round((d-10)/7.5);
  o.e1=queueEtaR(M,n(280),T0-18-21);   // 15:25:45, 280 m, Rot noch 21 s
  o.e2=queueEtaR(M,n(230),T0+6);       // 15:26:30, 230 m, Grün noch 4 s
  o.e3=queueEtaR(M,n(230),T0-2);       // Screenshot: Grün noch 12 s
  o.e3b=queueEtaR(M,n(230),T0);        // Grün noch 10 s
  o.e4=queueEtaR(M,4,T0);              // nur 4 Autos im Grün → noch in diesem Grün
  o.e5=queueEtaR(M,10,T0-30);          // Rot, 10 Autos → nächstes Grün
  // Anzeige
  const S={id:999,lat:51.380079,lon:12.434758};__gw.addSig(999,S.lat,S.lon);
  const fitM=()=>({...M,g0:Date.now()/1000-18});
  const at=m=>({lat:S.lat+m/111320,lon:S.lon}),tg={s:S,key:'999_4'};
  const F=()=>({qf:Date.now()-20000,qs0:Date.now()-5000});   // seit 03.12.: vorher zügig gefahren, schon 5 s im Stand
  o.q=X({fit:fitM,cur:at(230),tgt:tg,v:0,...F()});
  o.qMove=X({v:4});                         // Stop-and-go: kurz danach noch Rückstau
  o.qOld=X({qt:Date.now()-31000});          // 30 s nicht mehr gestanden → normale Anzeige
  o.fast=X({v:12,qt:Date.now()});           // zügig: kein Rückstau
  o.near=X({reset:1,v:0,cur:at(20)});       // an der Haltelinie: normal
  o.noModel=X({reset:1,cur:at(150),fit:()=>({ok:false,n:0}),...F()});
  o.ev=__gw.rq.ev();
  return o});
 console.log(JSON.stringify(R,null,1));
 ok(R.e1.k===3,'15:25:45, ca. 36 Autos bei Rot: durch in 3 Grünphasen (so war es)');
 ok(R.e3.k===2,'Screenshot 15:26, ca. 29 Autos bei Grün noch 12 s: übernächste Grünphase (so war es)');
 ok(R.e2.k===2&&R.e3b.k===2&&R.e4.k===0&&R.e5.k===1,'Weitere Fälle: Grünphase richtig');
 ok(Math.abs(R.e1.eta-(4*60+12))<25,'Ankunft 15:25:45 → ca. 15:30 (eta '+R.e1.eta+' s)');
 ok(/Rückstau · ~29\sAutos/.test(R.q.cd)&&/Durch: übernächstes Grün/.test(R.q.hint)&&/\bq\b/.test(R.q.cls)&&/Ampel vorne: (Voraussichtlich (Grün|Rot)|Wechselt bald|keine sichere Prognose)/.test(R.q.src)&&!/\d\s?s\b/.test(R.q.src)&&R.q.wrap&&!R.near.wrap,'Anzeige im Stau: Autos, Grünphase, blass, Ampelzeit klein');
 ok(/Rückstau/.test(R.qMove.cd),'Beim Aufrücken bleibt der Rückstau');
 ok(!/Rückstau/.test(R.qOld.cd)&&/Grün/.test(R.qOld.cd),'30 s ohne Halt: wieder normale Anzeige');
 ok(!/Rückstau/.test(R.fast.cd),'Zügig fahren: kein Rückstau');
 ok(!/Rückstau/.test(R.near.cd)&&!/\bq\b/.test(R.near.cls),'An der Haltelinie: normale Anzeige');
 ok(/Rückstau · ~19\sAutos/.test(R.noModel.cd)&&/Abstand halten/.test(R.noModel.hint),'Ohne Schaltzeiten: Rückstau trotzdem gezeigt');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
