// Test: aktueller Straßenname oben (GPS-Feld) und in der Navi-Karte. Aufruf: node t_strasse.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);
 const res=await pg.evaluate(async()=>{const out={};let T=Date.now();const fix=(la,lo,h,acc=6)=>{T+=1000;onFix({coords:{latitude:la,longitude:lo,accuracy:acc,speed:10,heading:h},timestamp:T})};
  const txt=()=>document.getElementById('gps').textContent,str=()=>document.getElementById('gpsP').classList.contains('str');
  // Karl-Liebknecht-Straße (Nord-Süd) und Querstraße Kurt-Eisner-Straße (Ost-West) mit B-Nummer
  __gw.vlAdd([{id:1,tags:{highway:'secondary',name:'Karl-Liebknecht-Straße',maxspeed:'50'},geometry:[{lat:51.3200,lon:12.3740},{lat:51.3300,lon:12.3740}]},
              {id:2,tags:{highway:'primary',name:'Kurt-Eisner-Straße',ref:'B 2'},geometry:[{lat:51.3250,lon:12.3700},{lat:51.3250,lon:12.3800}]},
              {id:3,tags:{highway:'service'},geometry:[{lat:51.3220,lon:12.3760},{lat:51.3220,lon:12.3790}]}],{lat:51.325,lon:12.374});
  fix(51.3230,12.3740,0);fix(51.3232,12.3740,0);out.a=[txt(),str()];
  fix(51.3250,12.3720,90);fix(51.3250,12.3725,90);out.b=[txt(),str()];
  fix(51.3250,12.3725,90,45);out.c=[txt(),str()];
  fix(51.3220,12.3775,90);out.d=[txt(),str()];
  fix(51.3400,12.4000,90);out.e1=txt();T+=13000;fix(51.3401,12.4000,0);out.e=[txt(),str()];
  // Navigation ohne OSM-Wege: Name aus den Schritten der Route
  const pts=[[12.40,51.34],[12.40,51.345],[12.41,51.345]];
  const route={geometry:{type:'LineString',coordinates:pts},distance:1400,duration:120,legs:[{steps:[
   {maneuver:{location:pts[0],type:'depart'},name:'Prager Straße',ref:'B 2',distance:556,duration:50,intersections:[]},
   {maneuver:{location:pts[1],type:'turn',modifier:'right'},name:'Riebeckstraße',distance:700,duration:70,intersections:[]},
   {maneuver:{location:pts[2],type:'arrive'},name:'',distance:0,duration:0,intersections:[]}]}]};
  const R=buildRoute(route,{lat:51.345,lon:12.41,name:'Ziel'});startNav(R,'fast');
  fix(51.3410,12.40,0);fix(51.3415,12.40,0);out.f=[document.getElementById('navCurT').textContent,document.getElementById('navCur').classList.contains('on'),getComputedStyle(document.getElementById('navCur')).display];
  fix(51.3450,12.4030,90);fix(51.3450,12.4040,90);out.g=document.getElementById('navCurT').textContent;
  return out});
 console.log(JSON.stringify(res));
 ok(res.a[0]==='Karl-Liebknecht-Straße'&&res.a[1],'Freie Fahrt: Straßenname oben im GPS-Feld');
 ok(res.b[0]==='Kurt-Eisner-Straße (B 2)','Abgebogen: neuer Name mit Bundesstraßen-Nummer');
 ok(res.c[0]==='±45 m'&&!res.c[1],'Schlechtes GPS: wieder Genauigkeit statt Name');
 ok(res.d[0]==='±6 m','Unbenannte Zufahrt/Parkplatz: Genauigkeit statt Name');
 ok(res.e1==='±6 m'||res.e[0]==='±6 m','Keine Straße in der Nähe: Name verschwindet');
 ok(res.f[0]==='Prager Straße (B 2)'&&res.f[1]&&res.f[2]==='flex','Navigation: Name aus der Route in der Navi-Karte');
 ok(res.g==='Riebeckstraße','Navigation nach dem Abbiegen: neuer Name');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
