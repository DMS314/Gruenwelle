// Test: Die wandernden Verkehrsstriche gehen auf langsamen Geräten (nach 3 Bildrucklern) aus, sonst laufen sie.
// Aufruf: node t_strich_anim.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({path:f});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(1200);
 const r=await pg.evaluate(()=>{FR.on=true;FR.noAnim=false;RUCK.n=0;ruckAnim();const n0=!!FR.noAnim;RUCK.n=2;ruckAnim();const n2=!!FR.noAnim;RUCK.n=3;FR.on=false;ruckAnim();const off=!!FR.noAnim;FR.on=true;ruckAnim();return{n0,n2,off,n3:!!FR.noAnim}});
 ok(!r.n0&&!r.n2,'Bei 0 und 2 Bildrucklern laufen die Striche');ok(!r.off,'Ohne Verkehrslinie auf der Route nichts umschalten');ok(r.n3,'Ab 3 Bildrucklern aus');
 const html=fs.readFileSync(repo+'/index.html','utf8');ok(/setInterval\(\(\)=>\{if\(!FR\.on\|\|FR\.noAnim\|\|document\.hidden/.test(html),'Zeitgeber der Striche prüft FR.noAnim');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,2).join('|'));await b.close()})();
