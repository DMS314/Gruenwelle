// Test: Bahn-Hinweis an der Ampel nach Fahrtrichtung (09.12.2026). Aufruf: node t_bahn_richtung.js <repo> (Fahrplan: tests/fixtures/fahrplan)
// 1. Regeln von tramVia an gebauten Fällen. 2. Echte Kacheln an Theodor-Heuss-/Riesaer Str.: jede Abfahrt der Steige ≤ 130 m wird
// eingeordnet (über die Ampel weiter / vorher über die Ampel gekommen / fährt weg); Ampel an einer Querstraße zählt keine Bahn.
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2],FP=process.argv[2]+'/tests/fixtures/fahrplan';
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();await pg.clock.setFixedTime(new Date('2027-01-05T15:35:30+01:00'));
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='raw.githubusercontent.com'){const f=FP+u.pathname.replace(/.*\/fahrplan\//,'/');return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:'application/json'}):r.fulfill({status:404,body:''})}
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'}):r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2000);
 const R=await pg.evaluate(async()=>{const G=__gw.oepnv,V=G.via;__gw.setOpt('rt',0);
  const t={lat:51,lon:12},N={lat:51.00054,lon:12},S={lat:50.99946,lon:12},near={lat:51.00009,lon:12};
  const u={
   alt:V(t,N,{}),                         // alte Kacheln ohne Richtung
   weiterN:V(t,N,{nb:0,pb:0}),            // fährt nach Norden, Ampel 60 m nördlich: weiter über die Ampel
   herN:V(t,N,{nb:180,pb:180}),           // kam von Norden (fährt nach Süden), Ampel nördlich: vorher darüber
   wegS:V(t,S,{nb:0,pb:0}),               // fährt nach Norden, Ampel südlich und schon passiert? pb=0 heißt von Süden gekommen → her
   weg:V(t,S,{nb:0,pb:null}),             // erster Halt, fährt nach Norden, Ampel südlich: weg
   kurve:V(t,N,{nb:60,pb:null}),          // Bahn biegt ab (60°), Ampel nördlich: zählt noch
   gegen:V(t,N,{nb:120,pb:300}),          // fährt Richtung Südost, kam aus Nordwest… Ampel nördlich: 120° → weg, pb 300 vs 0: 60° → her
   direkt:V(t,near,{nb:180,pb:null})};    // Ampel 10 m am Steig: zählt immer
  await G.load();const A={id:'a',lat:51.346439,lon:12.445262};await G.area(A.lat,A.lon);await new Promise(r=>setTimeout(r,1500));
  const st=[...G.get().stops.values()].filter(s=>Math.abs(s.lat-A.lat)<0.002&&Math.hypot((s.lat-A.lat)*111320,(s.lon-A.lon)*69700)<130);
  const now=Date.now(),rows=[];
  for(const s of st)for(const x of G.deps(s,now,-60,1800)){const v=V(s,A,x);rows.push({stop:s.n,p:s.p,L:x.L[0],h:x.h,nb:x.nb,pb:x.pb,v})}
  // Ampel an einer Querstraße: 100 m senkrecht zur Fahrtrichtung neben Steig 2 (Bahn 8/7 Richtung Osten) → Bahnen fahren nicht darüber
  const s2=st.find(s=>s.t&&s.p==='2'&&G.deps(s,now,-60,1800).length)||st.find(s=>s.t&&G.deps(s,now,-60,1800).length)||st[0],Q={id:'q',lat:s2.lat+0.0009,lon:s2.lon};const quer=G.deps(s2,now,-60,1800).map(x=>V(s2,Q,x));
  const near8=G.near(A,300);return{u,rows,near8,quer,st:st.map(s=>s.n+' '+s.p)}});
 const u=R.u;
 ok(u.alt===0,'Alte Kacheln ohne Richtung: zählt wie bisher');
 ok(u.weiterN===0,'Fährt nach der Abfahrt über die Ampel: zählt ab Abfahrt');
 ok(u.herN===-30,'Kam vorher über die Ampel: zählt etwa 30 s vor der Abfahrt ('+u.herN+')');
 ok(u.weg===null,'Fährt von der Ampel weg: zählt nicht');
 ok(u.kurve===0,'Biegt nach der Abfahrt ab (60°): zählt noch');
 ok(u.direkt===0,'Ampel direkt am Steig (≤ 15 m): zählt immer');
 const seen={};for(const r of R.rows){const k=`${r.stop} Steig ${r.p} · ${r.L} → ${r.h} (weiter ${r.nb}°, her ${r.pb}°)`;seen[k]=r.v===0?'weiter über die Ampel':r.v===null?'fährt weg':`vorher über die Ampel (${r.v} s)`}
 console.log('     Steige ≤ 130 m:',R.st.join(', '));for(const[k,v]of Object.entries(seen))console.log('     '+k+': '+v);
 const vals=Object.values(seen);
 ok(R.rows.length>0&&R.rows.every(r=>r.nb!=null||r.pb!=null),'Echte Kacheln haben Richtungen');
 ok(vals.every(v=>v!=='fährt weg'),'Theodor-Heuss-/Riesaer: alle Steige liegen vor oder hinter der Kreuzung auf dem Weg darüber, alle zählen');
 ok(vals.some(v=>/vorher über die Ampel/.test(v)),'Bus-Steig hinter der Kreuzung zählt jetzt schon vor der Ankunft (vorher erst ab Abfahrt)');
 ok(R.quer.length>0&&R.quer.every(v=>v===null),`Ampel an einer Querstraße 100 m neben dem Steig: keine Bahn zählt (${R.quer.length} Abfahrten aussortiert)`);
 console.log('     Hinweis jetzt:',JSON.stringify(R.near8));
 ok(errs.length===0,'keine Seitenfehler '+errs.join('|'));await b.close()})();
