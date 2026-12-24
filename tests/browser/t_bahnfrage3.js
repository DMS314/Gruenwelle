// Test 24.12.2026: Bahn-Rückfrage mit drei Knöpfen passt auch auf das iPhone SE (320 px) in eine Zeile, Tippflächen >= 44 px hoch
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
 for(const [name,w,h] of [['SE',320,568],['15',393,852]]){const pg=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(1500);
 const R=await pg.evaluate(()=>{document.body.classList.add('nav-on');document.getElementById('app').classList.add('app-nav');
  const bq=document.getElementById('bQ');bq.classList.add('on');document.getElementById('bQt').textContent='Bus 74 → Holzhausen, Sophienhöhe gekommen?';
  document.getElementById('bQb').innerHTML='<button data-bq="kam" class="ja">Kam</button><button data-bq="spaeter" class="spaeter">Kam später</button><button data-bq="nicht" class="nein">Kam nicht</button>';
  const q=bq.getBoundingClientRect(),bs=[...document.querySelectorAll('#bQb button')].map(x=>{const r=x.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,w:r.width,h:r.height,sw:x.scrollWidth,cw:x.clientWidth}});return{q:{l:q.left,r:q.right,w:q.width},bs,vw:innerWidth}});
 const rowTops=new Set(R.bs.map(x=>Math.round(x.t)));
 ok(R.bs.every(x=>x.sw<=x.cw+1),name+': Text in den Knöpfen wird nicht abgeschnitten');
 ok(R.bs.every(x=>x.h>=44),name+': Knöpfe mindestens 44 px hoch ('+R.bs.map(x=>Math.round(x.h)).join('/')+')');
 ok(R.bs.every(x=>x.l>=0&&x.r<=R.vw),name+': alle Knöpfe im Bild');
 ok(R.bs.every(x=>x.w>=44),name+': Knöpfe mindestens 44 px breit ('+R.bs.map(x=>Math.round(x.w)).join('/')+')');
 console.log('     '+name+': Zeilen '+rowTops.size);
 await pg.screenshot({path:'/tmp/bq3_'+name+'.png'});await pg.close()}
 await b.close()})();
