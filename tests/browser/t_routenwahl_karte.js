// Routenwahl: Die Karte passt die Routen in den freien Bereich über dem Auswahlfenster ein, auch wenn die Folgeansicht (3D) einen Kartenrand gesetzt hat.
// Aufruf: node t_routenwahl_karte.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:{width:393,height:700}});
 await pg.addInitScript(()=>{Object.defineProperty(navigator,'geolocation',{value:{watchPosition:cb=>{window.__geo=cb;return 1},clearWatch:()=>{},getCurrentPosition:()=>{}}})});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});return r.fulfill({status:404,body:''})}
  return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(3000);
 const r=await pg.evaluate(async()=>{const map=__gw.map;if(!map||typeof map.jumpTo!=='function')return null;
  const ofb=map.fitBounds.bind(map);map.fitBounds=(bb,o)=>ofb(bb,{...o,duration:0});
  map.jumpTo({center:[12.4,51.34],zoom:15,pitch:60,bearing:40,padding:{top:264,bottom:0,left:0,right:0}});
  const ll=[];for(let i=0;i<40;i++)ll.push([51.30+i*.002,12.33+i*.003]);
  __gw.pv.set([{ll}]);const sh=document.getElementById('prevSheet');sh.style.minHeight='300px';sh.classList.add('on');
  __gw.pv.fit();await new Promise(r=>setTimeout(r,500));
  const ys=ll.map(c=>map.project([c[1],c[0]]).y),H=document.getElementById('map').clientHeight;
  return{pitch:map.getPitch(),ymin:Math.min(...ys),ymax:Math.max(...ys),free:H-sh.offsetHeight,pad:map.getPadding().top}});
 const sp=await pg.evaluate(async()=>{const map=__gw.map;if(!map||typeof map.jumpTo!=='function')return null;
  const ofe=map.easeTo.bind(map);map.easeTo=o=>ofe({...o,duration:0});
  const ll=[],cum=[];for(let i=0;i<60;i++){ll.push([51.30+i*.0004,12.40]);cum.push(i*44.5)}
  const R={ll,cum,total:cum[cum.length-1],steps:[{s:0,st:{name:'Teststraße',distance:900,maneuver:{type:'depart'}}},{s:900,st:{name:'Nebenweg',distance:1700,maneuver:{type:'turn',modifier:'right'}}}],ft:{unc:1,uncAt:[400],cl:0,clAt:[]}};
  __gw.pv.sperr(R,'u0');await new Promise(r=>setTimeout(r,300));
  return{m:!!document.querySelector('.spmark'),t:document.getElementById('toast').textContent,z:Math.round(map.getZoom()),la:+map.getCenter().lat.toFixed(4)}});
 if(sp){console.log('     ',JSON.stringify(sp));ok(sp.m&&sp.z===17,'Sperrstelle: Marke gesetzt, herangezoomt');ok(/Teststraße/.test(sp.t)&&/Fahrtrichtung Norden/.test(sp.t)&&/Danach: .* in \d+ m/.test(sp.t),'Hinweis nennt Straße, Fahrtrichtung und nächste Querstraße')}
 if(!r)console.log('     Karte nicht verfügbar (kein WebGL): übersprungen');
 else{console.log('     ',JSON.stringify(r));ok(r.pitch===0&&r.pad===0,'Übersicht von oben, ohne Folgeansicht-Rand');ok(r.ymin>=0&&r.ymax<=r.free,'ganze Route liegt im freien Bereich über dem Fenster')}
 ok(errs.length===0,'keine Seitenfehler '+errs.join(';'));await b.close()})();
