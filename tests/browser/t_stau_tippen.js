// Test: Stauwarnung unterwegs nur mit Tippen (kein Auto-Übernehmen nach 15 s mehr). Aufruf: node t_stau_tippen.js <repo> <vt-node_modules>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2],NM=process.argv[3];
const req=n=>{for(const b of[NM,require('path').join(__dirname,'..','..','node_modules')].filter(Boolean)){try{return require(b+'/'+n)}catch(e){}}try{return require(n)}catch(e){console.log('UMGEBUNG: Paket '+n+' fehlt (kein App-Fehler). Bitte `npm i geojson-vt@3 vt-pbf@3` im Repo-Ordner ausführen oder node tests/browser/alle.mjs benutzen, das installiert sie selbst.');process.exit(3)}};   // ohne 3. Argument: Repo-node_modules oder globale Pakete (npm i geojson-vt@3 vt-pbf@3)
const gvt=req('geojson-vt'),vtpbf=req('vt-pbf');
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
const L=12.40,B=51.33,ln=(c,p)=>({type:'Feature',geometry:{type:'LineString',coordinates:c},properties:p});
let JAM=true;
const mkIdx=()=>gvt({type:'FeatureCollection',features:[
 ln([[L,B-.001],[L,B+.01]],{traffic_level:0.9,traffic_road_coverage:'one_side'}),
 ln([[L,B+.01],[L,B+.02]],{traffic_level:JAM?0.15:0.9,traffic_road_coverage:'one_side'}),
 ln([[L,B+.02],[L,B+.031]],{traffic_level:0.9,traffic_road_coverage:'one_side'}),
 ln([[L+.009,B-.001],[L+.009,B+.031]],{traffic_level:0.95,traffic_road_coverage:'full'})]},{maxZoom:14,extent:4096,buffer:64});
let idx=mkIdx(),TILES=0;
const tile=(z,x,y)=>{const t=idx.getTile(z,x,y);return Buffer.from(vtpbf.fromGeojsonVt({'Traffic flow':t||{features:[]}},{version:2,extent:4096}))};
const route=(pts,dur)=>{let d=0;for(let i=1;i<pts.length;i++)d+=Math.hypot((pts[i][1]-pts[i-1][1])*110540,(pts[i][0]-pts[i-1][0])*Math.cos(B*Math.PI/180)*111320);
 return{geometry:{type:'LineString',coordinates:pts},distance:d,duration:dur,legs:[{steps:[{maneuver:{location:pts[0],type:'depart'},name:'A',distance:d,duration:dur,intersections:[]},{maneuver:{location:pts[pts.length-1],type:'arrive'},name:'',distance:0,duration:0,intersections:[]}]}]}};
const line=(a,b,n=40)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
const RA=route(line([L,B],[L,B+.03],60),300),RB=route([...line([L,B],[L+.009,B],10),...line([L+.009,B],[L+.009,B+.03],60).slice(1),...line([L+.009,B+.03],[L,B+.03],10).slice(1)],420);
let VAL=[];
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(u.pathname.endsWith('/functions/v1/flow')){TILES++;const q=u.searchParams;return r.fulfill({body:tile(+q.get('z'),+q.get('x'),+q.get('y')),contentType:'application/x-protobuf',headers:{'access-control-allow-origin':'*'}})}
  if(/valhalla/.test(u.hostname)){const j=JSON.parse(u.searchParams.get('json'));VAL.push(j);const ex=j.exclude_polygons&&j.exclude_polygons.length;return r.fulfill({json:{code:'Ok',routes:[ex?RB:RA]},headers:{'access-control-allow-origin':'*'}})}
  if(/route\/v1/.test(u.pathname))return r.fulfill({json:{code:'Ok',routes:[RA]},headers:{'access-control-allow-origin':'*'}});
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);if(errs.length)console.log('Seitenfehler:',errs);
 const st=()=>pg.evaluate(()=>({box:document.getElementById('stauBox').classList.contains('on'),yes:document.getElementById('sbYes').textContent,nav:!!__gw.ft.nav(),stau:!!(__gw.ft.nav()&&__gw.ft.nav().stau),ev:__gw.ft.trip().ev.filter(e=>/^stau/.test(e[1])).map(e=>e[1])}));
 // 1) Stau-Angebot erscheint, ohne Countdown
 const start=async(R_)=>pg.evaluate(async([RA,L,B])=>{const R=buildRoute(RA,{lat:B+.03,lon:L,name:'Z'});const F_=__gw.ft,STAU=F_.STAU;F_.clearPV();endNav(true);startNav(R,'fast');F_.setCur({lat:B,lon:L,acc:5,t:Date.now()/1000});STAU.t=0;STAU.altT=0;STAU.key='';await __gw.ft.stauCheck();return R},[RA,L,B]);
 await start();
 const s1=await st();
 ok(s1.box&&s1.yes==='Neue Route'&&!/\d/.test(s1.yes),'Angebot da, Knopf ohne Countdown: '+JSON.stringify(s1));
 // 2) Nach 16,5 s noch offen, Route unverändert
 await pg.waitForTimeout(16500);
 const s2=await st();
 ok(s2.box&&!s2.stau&&!s2.ev.includes('stauRoute'),'Nach 16,5 s: Angebot steht noch, Route unverändert, keine Übernahme '+JSON.stringify(s2));
 // 3) Tippen übernimmt die Umfahrung
 await pg.evaluate(()=>document.getElementById('sbYes').click());await pg.waitForTimeout(800);
 const s3=await st();
 ok(!s3.box&&s3.stau&&s3.ev.includes('stauRoute'),'Tippen auf „Neue Route“: Umfahrung übernommen '+JSON.stringify(s3));
 // 4) „Bleiben“ behält die alte Route
 await start();
 await pg.waitForTimeout(300);
 const s4a=await st();
 ok(s4a.box,'Zweiter Versuch: Angebot da');
 await pg.evaluate(()=>document.getElementById('sbNo').click());await pg.waitForTimeout(800);
 const s4=await st();
 ok(!s4.box&&s4.nav&&!s4.stau,'„Bleiben“: alte Route bleibt, Angebot zu '+JSON.stringify(s4));
 // 5) Route endet → Angebot schließt sich
 await start();
 await pg.evaluate(()=>endNav(true));await pg.waitForTimeout(300);
 const s5=await st();
 ok(!s5.box,'Fahrt beendet: Angebot schließt sich');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
