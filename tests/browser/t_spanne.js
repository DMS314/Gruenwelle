// Test 18.12.2026 (Weg A+D): Wartezeit-Spanne je Ampel, Stadt-Spanne bei ungenauer Gruppe. Aufruf: node t_spanne.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);if(errs.length)console.log('Seitenfehler:',errs);
 const R=await pg.evaluate(()=>{const G=__gw;G.ft.set.share=0;const out={};
  let NOW=Date.UTC(2026,11,18,14,0,0);Date.now=()=>NOW;const T=NOW/1000;const LAT=51.34,LON=12.38;
  const W=[15,20,22,25,30,35,40,45,50,55];const mkO=ws=>({g:[],p:[],q:[],r:ws.map((w,i)=>[T-86400*(i+1)-w,T-86400*(i+1)])});
  G.own.setOBS({k1:mkO(W),k2:mkO([20,30,40]),k3:mkO(W)});
  out.sp=G.own.waitSpan('k1',T,0);out.wenig=G.own.waitSpan('k2',T,0);
  out.nachts=G.own.waitSpan('k1',Date.UTC(2026,11,19,2,0,0)/1000,0);   // Nacht: keine Nachtdaten
  out.noch=G.own.waitSpan('k1',T,30);                      // schon 30 s gewartet: nur längere Halte zählen
  out.zuLang=G.own.waitSpan('k1',T,54);
  // Anzeige: Gelerntes ohne Takt (zufällige Grünzeiten), viele Halte → „falls Rot: meist x–y s warten“; beim Warten „Meist noch“
  G.addSig(1,LAT,LON+0.001);const rnd=[];let x=T-3000;for(let k=0;k<14;k++){x-=37+(k*53)%61;rnd.push(x)}
  G.own.setOBS({'1_0':{g:rnd,p:[],q:[],r:rnd.map((g,i)=>[g-W[i%10],g])}});G.setCity([],new Date(T*1000).toISOString(),LAT,LON+0.001);G.setOwn([],LAT,LON+0.001);
  const hints=[],cds=[];let y=-300,t=T+10;
  const fix=(yy,v)=>{NOW=t*1000;G.onFix({coords:{latitude:LAT+yy/111200,longitude:LON+0.001,accuracy:5,speed:v,heading:0},timestamp:t*1000});hints.push(document.getElementById('hint').textContent);cds.push(document.getElementById('cd').textContent);t+=1};
  while(y<-12){fix(y,10);y+=10}
  out.anfahrt=[...new Set(hints)].slice(-2);
  for(let k=0;k<12;k++)fix(-8,0);       // 12 s stehen
  out.warten=[...new Set(hints)].slice(-2);out.wartenCd=cds.slice(-1)[0];
  const a=G.appr();out.apprWz=a&&a.wz;
  return out});
 ok(R.sp&&R.sp.n===10&&R.sp.lo===10&&R.sp.hi===75,'Wartezeit-Spanne 10–90 % mit 30 % Rand aus 10 Halten: 10–75 s '+JSON.stringify(R.sp));
 ok(R.wenig&&R.wenig.mix===1,'unter 6 Halten: nur Rückfall „Erfahrung aus allen Ampeln“ (seit 22.12.)');
 ok(R.nachts&&R.nachts.mix===1&&R.nachts.n===0,'Nacht und Tag getrennt: nachts keine Tagesdaten, nur Rückfall');
 ok(R.noch&&R.noch.lo>=1&&R.noch.hi>=15&&R.noch.hi<=40,'30 s schon gewartet: „noch“-Spanne nur aus längeren Halten '+JSON.stringify(R.noch));
 ok(R.zuLang===null,'länger gewartet als fast alle Halte: keine Spanne (zu wenig Vergleich)');
 ok(R.anfahrt.some(x=>/falls Rot: meist \d+(–\d+)?\s?s/.test(x)),'Anfahrt: „falls Rot: meist x–y s“ '+JSON.stringify(R.anfahrt));
 ok(R.warten.some(x=>/Meist so lange/.test(x))||/^Rot · (noch \d+(–\d+)?\s?s|du wartest)$/.test(R.wartenCd),'beim Warten: „Meist noch …“ oder Standardtext '+JSON.stringify(R.warten)+' '+R.wartenCd);
 ok(R.apprWz&&R.apprWz.length===3,'Spanne im Ampel-Ereignis vorgemerkt '+JSON.stringify(R.apprWz));
 if(errs.length)ok(false,'Seitenfehler: '+errs.join('; '));
 await b.close()})();
