// Test: Verkehrsfluss in der Routenplanung (A Bewertung, B Stau umfahren, C Stauwarnung unterwegs). Aufruf: node t_stau.js <repo> <vt-node_modules>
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
 // 1) Decoder
 const dec=await pg.evaluate(async([L,B])=>{const F_=__gw.ft;const [x,y]=F_.tileOf(B+.015,L,13);const b=await __gw.ft.flowBuf(13,x,y,'relative');const F=mvtLines(b,13,x,y);
  return F.map(f=>[f.props.traffic_level,f.props.traffic_road_coverage,f.lines[0][0].map(v=>+v.toFixed(5))])},[L,B]);
 ok(dec.length>=3&&dec.some(f=>f[0]===0.15&&f[1]==='one_side'),'MVT-Decoder liest Ebene, Werte, Koordinaten: '+JSON.stringify(dec.slice(0,4)));
 ok(dec.some(f=>Math.abs(f[2][0]-L)<1e-4||Math.abs(f[2][0]-(L+.009))<1e-4),'Koordinaten passen zur Testlinie');
 // 2) Bewertung einer Route
 const fa=await pg.evaluate(async([RA])=>{const R=buildRoute(RA,{lat:0,lon:0});const f=await __gw.ft.flowRoute(R);return{ex:Math.round(f.extra),j:f.jams.map(j=>[Math.round(j.s0),Math.round(j.s1),j.c]),hit:f.hit,n:f.n}},[RA]);
 console.log('     Route A:',JSON.stringify(fa));
 ok(fa.ex>250&&fa.ex<500&&fa.j.length===1&&fa.j[0][2]===3,'Route A: Stau erkannt, Zusatzzeit '+fa.ex+' s (erwartet ca. 360)');
 // 3) Routensuche mit Umfahrung + Rangfolge
 const rc=await pg.evaluate(async([L,B])=>{const a={lat:B,lon:L},d={lat:B+.03,lon:L,name:'Z'};const{list,L:I}=await __gw.ft.routeCandsFlow(a,d,{});list.forEach(computeOnRoute);const best=rankRoutes(list,I);
  return{n:list.length,st:list.map(R=>[R.src,Math.round(R.duration),R.ft&&Math.round(R.ft.extra),!!R.stau,R.m.block.length,R.m.t]),fast:best.fast&&best.fast.stau?'umfahrung':'stau-route'}},[L,B]);
 console.log('     Kandidaten:',JSON.stringify(rc));
 const exReq=VAL.filter(j=>j.exclude_polygons&&j.exclude_polygons.length);
 ok(exReq.length===1,'Valhalla mit Stau-Ausschlussflächen gefragt ('+(exReq[0]?exReq[0].exclude_polygons.length:0)+' Quadrate)');
 console.log('     Quadrate:',JSON.stringify(exReq[0]&&exReq[0].exclude_polygons.map(p=>p[0].map(v=>+v.toFixed(4)))));ok(exReq[0]&&exReq[0].exclude_polygons.every(p=>p.every(([lo,la])=>la>B+.009&&la<B+.0205)),'Ausschlussflächen nur im Stauabschnitt');
 ok(rc.fast==='umfahrung','„Schnellste“ wählt mit Verkehr die Umfahrung (420 s statt 300 + Stau)');
 // 4) Vorschau-Ansicht
 const pv=await pg.evaluate(async([L,B])=>{const F_=__gw.ft;F_.setCur({lat:B,lon:L,acc:5,t:Date.now()/1000});await __gw.preview({lat:B+.03,lon:L,name:'Z',noPark:true});await new Promise(r=>setTimeout(r,2500));
  const{PVR,PREVIEW}=F_.pv();return{n:PVR.length,sel:PREVIEW&&PREVIEW.stau?'umfahrung':'stau-route',txt:document.getElementById('pvRoutes').innerText.replace(/\s+/g,' ').slice(0,300)}},[L,B]);
 console.log('     Vorschau:',JSON.stringify(pv));
 ok(pv.sel==='umfahrung'&&/Stau: \+\d+ Min/.test(pv.txt)&&/umfährt Stau/.test(pv.txt),'Vorschau: Umfahrung gewählt, Karten zeigen Stau/Umfahrung');
 // 5) Unterwegs: Stau auf der laufenden Route → Angebot, nach 15 s übernommen
 const sc=await pg.evaluate(async([RA,L,B])=>{const R=buildRoute(RA,{lat:B+.03,lon:L,name:'Z'});const F_=__gw.ft,STAU=F_.STAU;F_.clearPV();startNav(R,'fast');F_.setCur({lat:B,lon:L,acc:5,t:Date.now()/1000});STAU.t=0;STAU.altT=0;
  await __gw.ft.stauCheck();const on=document.getElementById('stauBox').classList.contains('on');return{on,t:document.getElementById('sbT').textContent,d:document.getElementById('sbD').textContent}},[RA,L,B]);
 ok(sc.on,'Unterwegs: Angebot angezeigt: '+sc.t+' / '+sc.d);
 await pg.waitForTimeout(16500);
 const tk0=await pg.evaluate(()=>({stau:!!(__gw.ft.nav()&&__gw.ft.nav().stau),box:document.getElementById('stauBox').classList.contains('on')}));
 ok(!tk0.stau&&tk0.box,'Nach 16,5 s ohne Tippen: Angebot steht, nicht übernommen (nur Tippen)');
 await pg.evaluate(()=>document.getElementById('sbYes').click());await pg.waitForTimeout(300);
 const tk=await pg.evaluate(()=>({stau:!!(__gw.ft.nav()&&__gw.ft.nav().stau),box:document.getElementById('stauBox').classList.contains('on'),ev:__gw.ft.trip().ev.filter(e=>/^stau/.test(e[1])).map(e=>e.slice(1,4))}));
 ok(tk.stau&&!tk.box,'Tippen auf „Neue Route“: neue Route übernommen '+JSON.stringify(tk.ev));
 // 6) „Bleiben“ behält die Route
 const bl=await pg.evaluate(async([RA,L,B])=>{const R=buildRoute(RA,{lat:B+.03,lon:L,name:'Z'});const STAU=__gw.ft.STAU;endNav(true);startNav(R,'fast');STAU.t=0;STAU.altT=0;STAU.key='';await __gw.ft.stauCheck();document.getElementById('sbNo').click();await new Promise(r=>setTimeout(r,1500));return __gw.ft.nav()===R&&!document.getElementById('stauBox').classList.contains('on')},[RA,L,B]);
 ok(bl,'„Bleiben“ behält die alte Route');
 // 7) Ohne Stau: kein Angebot, keine Umfahrungsanfrage
 JAM=false;idx=mkIdx();VAL=[];
 const nj=await pg.evaluate(async([RA,L,B])=>{const F_=__gw.ft,STAU=F_.STAU,FLOW=F_.FLOW;FLOW.mem.clear();FLOW.dec.clear();try{for(const k of await caches.keys())await caches.delete(k)}catch(e){}
  const R=buildRoute(RA,{lat:B+.03,lon:L,name:'Z'});endNav(true);startNav(R,'fast');STAU.t=0;STAU.altT=0;STAU.key='';await __gw.ft.stauCheck();const NAV=F_.nav();return{on:document.getElementById('stauBox').classList.contains('on'),fx:NAV.fx&&Math.round(NAV.fx.extra)}},[RA,L,B]);
 ok(!nj.on&&VAL.length===0&&nj.fx===0,'Freie Fahrt: kein Angebot, keine Neuberechnung '+JSON.stringify(nj));
 // 8) Verkehr aus: nichts
 const off=await pg.evaluate(async()=>{const F_=__gw.ft;F_.set.flow=0;const R=F_.nav();const f=await __gw.ft.flowRoute(R);F_.set.flow=1;return f===null});
 ok(off,'Verkehrsfluss aus: keine Bewertung');
 console.log('     Kacheln geladen:',TILES);
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
