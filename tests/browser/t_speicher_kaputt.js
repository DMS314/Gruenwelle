// Test (B3): Die App startet auch, wenn der Browserspeicher falsche oder kaputte Werte enthält (anderer Typ, null, Müll).
// Aufruf: node t_speicher_kaputt.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
const KEYS='gw_bahn_nein gw_cams gw_city gw_clk gw_ctrust gw_ctrust_v gw_dgmode gw_diag gw_fav gw_fix1 gw_flowuse gw_hide gw_hist gw_hit gw_lastpos gw_log gw_ltrust gw_nacht_aus gw_navres gw_nq gw_obs gw_opbest gw_pend gw_rbn gw_recent gw_reps gw_set gw_sig gw_sigc gw_stab gw_tripix gw_trips gw_ttkey gw_wxseen'.split(' ');
const WERTE=['"x"','5','{}','[]','null','true','{"a":1}','[1,2]','{kaputt'];
(async()=>{const b=await chromium.launch();
 for(const w of WERTE){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message+' @'+((e.stack||'').split('\n')[1]||'').trim()));
  await pg.addInitScript(([ks,w])=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk();
   Object.defineProperty(navigator,'geolocation',{value:{watchPosition:(cb)=>{window.__geo=cb;return 1},clearWatch:()=>{},getCurrentPosition:()=>{}}});
   if(!sessionStorage.__seed){sessionStorage.__seed=1;for(const k of ks)localStorage.setItem(k,w)}},[KEYS,w]);
  await pg.route('**/*',r=>{const u=new URL(r.request().url());
   if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({path:f});return r.fulfill({status:404,body:''})}
   if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
  await pg.goto('http://gw.test/');await pg.waitForTimeout(1500);
  await pg.evaluate(()=>document.getElementById('go').click()).catch(()=>{});await pg.waitForTimeout(500);
  await pg.evaluate(()=>{window.__T=Date.now();if(window.__geo)for(let i=0;i<3;i++)__geo({coords:{latitude:51.34+i*1e-4,longitude:12.37,accuracy:6,speed:10,heading:0},timestamp:window.__T+i*1000})}).catch(()=>{});await pg.waitForTimeout(500);
  ok(errs.length===0,'Speicherwert '+w+' in allen Schlüsseln: keine JS-Fehler '+errs.slice(0,3).join(' | '));await pg.close()}
 await b.close()})();
