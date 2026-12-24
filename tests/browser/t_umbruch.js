// Test 02.12.2026 (24.12. neu: Startseite geschlossen, echte Schriften, misst den sichtbaren Text statt scrollHeight): Texte in Ampel-/Navi-Karte werden umbrochen statt mit „…“ abgeschnitten (iPhone SE + Max). Aufruf: node t_umbruch.js <repo>
const {chromium,devices}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
 for(const [dn,dev] of [['SE',devices['iPhone SE']],['Max',devices['iPhone 15 Pro Max']]]){
 const ctx=await b.newContext({...dev,locale:'de-DE'});const pg=await ctx.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':f.endsWith('.woff2')?'font/woff2':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/json'});return r.fulfill({status:404,body:''})}
  return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(1500);
 const R=await pg.evaluate(()=>{const $=i=>document.getElementById(i);
  $('start').style.display='none';$('app').classList.add('app-nav');document.body.classList.add('nav-on');$('nav').classList.add('on');$('navCur').classList.add('on');$('vlim').classList.add('on');
  const T={navT:'Leicht links abbiegen in Rostocker Straße',navCurT:'Göteborger Straße',cd:'Rot noch ca. 24 s',hint:'Ampel in 410 m · 32–41 km/h für Grün',src:'Für Linksabbieger · 9 Beobachtungen + 4 Stadt · brauchbar · Umlauf 112 s',etaS:'1 h 12 · 48,3 km · 37 Ampeln'};
  const cut=[];for(const[id,t]of Object.entries(T)){const e=$(id);e.textContent=t;const rg=document.createRange();rg.selectNodeContents(e);const a=rg.getBoundingClientRect(),r=e.getBoundingClientRect(),cs=getComputedStyle(e);if(cs.overflow!=='visible'&&(a.bottom>r.bottom+4||a.right>r.right+1||a.left<r.left-1))cut.push(id)}
  const hasEll=[...document.styleSheets].some(sh=>{let rs=[];try{rs=[...sh.cssRules]}catch(e){}return rs.some(r=>/\.(cd|hint|src)\b/.test(r.selectorText||'')&&/ellipsis/.test(r.cssText))});
  return {cut,hasEll}});
 ok(R.cut.length===0,dn+': nichts abgeschnitten '+JSON.stringify(R.cut));ok(!R.hasEll,dn+': kein „…“ in der Ampelkarte');await ctx.close()}
 await b.close()})();
