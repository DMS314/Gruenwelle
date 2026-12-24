// Test: Bedarfsampel (Haltestellen-Ampel Holzhäuser/Rudolph-Herrmann-Str., Rathaus Stötteritz; korrigiert 02.12. nachmittags) wird blass gezeigt, nicht angesagt, nicht gelernt, nicht auf Routen gezählt. Aufruf: node t_bedarf.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras|parking)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(3000);if(errs.length)console.log('ERR',errs);
 const res=await pg.evaluate(()=>{const {SIG,isBd,setH}=__gw.bd;const dist=(a,b)=>{const R=6371e3,r=Math.PI/180,x=(b.lon-a.lon)*r*Math.cos((a.lat+b.lat)/2*r),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*R};const out={};const B=[2718550682];
  out.n=SIG.size;out.bd=B.map(id=>SIG.has(id)&&isBd(SIG.get(id)));
  out.nachbarn=[67438106,11802339252,11802339253,11802339254,11802339255,9027075673,10618925396,19814205,2711509007,11802228096].map(id=>SIG.has(id)&&isBd(SIG.get(id)));
  out.alleBd=[...SIG.values()].filter(isBd).map(s=>s.id).sort();
  const cl=sigClusters().filter(g=>g.every(isBd));out.cl=cl.map(g=>g.length);
  // Fahrt ostwärts auf der Holzhäuser Str. von Anlage 32 Richtung Kolmstr.
  setH(75);const f1=findTarget({lat:51.31950,lon:12.42080});out.t1=f1&&f1.s.id;
  // Fahrt nordwärts aus Süden an die Kreuzung
  setH(355);const f2=findTarget({lat:51.31880,lon:12.42215});out.t2=f2&&f2.s.id;
  // Route über die Kreuzung: Rudolph-Herrmann nicht gezählt, Lange Reihe schon
  const ll=[[51.31925,12.41900],[51.319325,12.42055],[51.31962,12.42210],[51.32008,12.42600],[51.32020,12.42700]];
  const R={ll,cum:[0],total:0};for(let i=1;i<ll.length;i++){R.cum.push(R.cum[i-1]+dist({lat:ll[i-1][0],lon:ll[i-1][1]},{lat:ll[i][0],lon:ll[i][1]}))}R.total=R.cum.at(-1);R.ref={lat:ll[0][0],lon:ll[0][1]};R.xy=ll.map(c=>[(c[1]-R.ref.lon)*Math.cos(R.ref.lat*Math.PI/180)*111320,(c[0]-R.ref.lat)*110540]);
    try{computeOnRoute(R);out.route=R.onRoute.map(o=>o.sig.id);out.routeBd=R.onRoute.some(o=>isBd(o.sig))}catch(e){out.routeErr=e.message}
  return out});
 console.log(JSON.stringify(res));
 ok(res.n>1000,'Ampeldatei geladen ('+res.n+')');
 ok(res.bd.every(x=>x),'Punkt Rudolph-Herrmann-Str. (2718550682) ist Bedarfsampel');
 ok(res.nachbarn.every(x=>x===false),'Lange Reihe (Anlage 95, 5 Punkte), Arnoldstr., Kolmstr. bleiben normal');
 ok(res.alleBd.length===1,'genau 1 Bedarfspunkte in ganz Leipzig');
 ok(res.cl.length===1&&res.cl[0]===1,'ein blasser Kreuzungs-Cluster');
 ok(res.t1&&!res.alleBd.includes(res.t1),'ostwärts: Ziel ist nicht die Bedarfsampel ('+res.t1+')');
 ok(!res.t2||!res.alleBd.includes(res.t2),'nordwärts: Ziel ist nicht die Bedarfsampel ('+res.t2+')');
 ok(!res.routeErr&&res.route&&res.route.length>=1&&!res.routeBd,'Route zählt Bedarfsampel nicht '+(res.routeErr||JSON.stringify(res.route)));
 ok(res.route&&res.route.some(id=>[67438106,11802339252,11802339253,11802339254,11802339255].includes(id)),'Lange Reihe wird auf der Route wieder gezählt');
 ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
 await b.close()})();
