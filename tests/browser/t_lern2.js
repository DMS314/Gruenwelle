// Test: Trefferquote (A), q teilen (B), Ausreißer (C), Zeitfenster (H). Aufruf: node t_lern2.js <repo>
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
  let NOW=Date.UTC(2026,10,30,10,0,0);Date.now=()=>NOW;
  const LAT=51.34,LON=12.37,C=90;
  // Fahrt nach Norden auf die Ampel zu. gStart = echter Grünbeginn. stop=false: Durchfahrt zur Zeit gStart
  function run(id,gStart,opts={}){const fx=[];const stopY=-15;let t,y=-300;const at=(tt,yy,sp)=>fx.push([tt,yy,sp]);const cds=[];
   if(opts.pass){t=gStart-35;while(y<60){at(t,y,10);y+=10;t+=1}}
   else{t=gStart-60;while(y<stopY){at(t,y,10);y+=10;t+=1}const tDep=gStart+2.5;for(;t<tDep;t+=1)at(t,stopY,0);let yy=stopY;for(let k=0;k<12;k++){yy+=k<2?2:8;at(t,yy,k<2?2:8);t+=1}}
   for(const[tt,y1,sp]of fx){NOW=tt*1000;G.onFix({coords:{latitude:LAT+y1/111200,longitude:LON+id*0.01,accuracy:5,speed:sp,heading:0},timestamp:tt*1000});cds.push(document.getElementById('cd').textContent)}
   return cds}
  const T=Date.UTC(2026,10,30,10,0,0)/1000,g0=T+600;
  // 1) feste Ampel, 8 Grünbeginne
  G.addSig(1,LAT,LON+0.01);const k1='1_0',ob=G.OBS();ob[k1]={g:[],p:[],r:[],q:[]};for(const i of[3,7,8,13,17,22,29,31])ob[k1].g.push(g0-i*C);
  const m1=G.fit(k1,g0);out.win1=[m1.wlo,m1.whi,m1.conf];
  const cds1=run(1,g0+C*2);out.cd1=cds1.filter(x=>/Grün/.test(x)).slice(0,2);
  const o1=G.OBS()[k1];out.g1=o1.g.length;
  // 2) Ausreißer: drei Halte mit Grünbeginn 15 s zu spät
  const res=[];for(const n of[4,6,8]){run(1,g0+C*n+15);const o=G.OBS()[k1];res.push([o.g.length,(o.q||[]).length,o.ox||0])}out.ausr=res;
  // 3) Durchfahrt mitten im Rot (Grünbeginn+40 s, G<=~25)
  const p0=G.OBS()[k1].p.length;run(1,g0+C*10+45,{pass:true});out.pRot=G.OBS()[k1].p.length-p0;
  const p1=G.OBS()[k1].p.length;run(1,g0+C*12+5,{pass:true});out.pGruen=G.OBS()[k1].p.length-p1;
  out.hits=JSON.parse(localStorage.getItem('gw_hit'));out.hitInfo=document.getElementById('hitInfo').textContent;
  // 4) unregelmäßige Ampel: Grünbeginne streuen -8..+10 s
  G.addSig(2,LAT,LON+0.02);const k2='2_0';ob[k2]={g:[],p:[],r:[],q:[]};const J=[0,-8,10,4,-3,7,-6,9,2,-1,6,-7,3,8,0,5];J.forEach((j,i)=>ob[k2].g.push(g0-(i+1)*C+j));
  const m2=G.fit(k2,g0);out.m2=m2.ok?{ok:m2.ok,sd:+m2.sd.toFixed(1),wlo:m2.wlo,whi:m2.whi,conf:+m2.conf.toFixed(2)}:m2;
  const cds2=run(2,g0+C*3+3);out.cd2=cds2.filter(x=>/Grün/.test(x)).slice(0,3);
  // 5) q teilen
  G.ft.set.share=1;localStorage.setItem('gw_pend','[]');G.addSig(3,LAT,LON+0.03);const k3='3_0';
  // kurzer Halt ohne Takt -> q
  (function(){const fx=[];let t=g0+C*20-40,y=-300;while(y<-15){fx.push([t,y,10]);y+=10;t+=1}for(let k=0;k<4;k++){fx.push([t,-15,0]);t+=1}let yy=-15;for(let k=0;k<10;k++){yy+=8;fx.push([t,yy,8]);t+=1}
   for(const[tt,y1,sp]of fx){NOW=tt*1000;G.onFix({coords:{latitude:LAT+y1/111200,longitude:LON+0.03,accuracy:5,speed:sp,heading:0},timestamp:tt*1000})}})();
  out.pend=JSON.parse(localStorage.getItem('gw_pend')||'[]').map(x=>x.kind);
  out.ev=G.trips().flatMap(tr=>(tr.ev||[]).filter(e=>e[1]==='ampel').map(e=>JSON.stringify(e.slice(1))));
  return out});
 console.log(R.ev.join('\n'));console.log(JSON.stringify({...R,ev:undefined},null,0));
 ok(R.win1[1]-R.win1[0]<4,'Feste Ampel: schmales Zeitfenster '+JSON.stringify(R.win1));
 ok(R.cd1.length&&R.cd1.every(x=>!/–/.test(x)),'Feste Ampel: eine Sekundenzahl '+JSON.stringify(R.cd1));
 ok(R.ausr[0][1]===1&&R.ausr[1][1]===2&&R.ausr[0][0]===R.g1&&R.ausr[2][0]===R.g1+1,'Ausreißer: 2× halb, der 3. in Folge voll '+JSON.stringify(R.ausr));
 ok(R.pRot===0&&R.pGruen===1,'Durchfahrt mitten im Rot ignoriert, bei Grün gezählt');
 ok(R.hits&&R.hits.n>=5&&R.hits.ok>=2&&R.hits.ok<R.hits.n,'Trefferquote gezählt '+JSON.stringify(R.hits));
 ok(/Prognosen stimmten/.test(R.hitInfo),'Einstellungen: '+R.hitInfo);
 ok(R.m2&&R.m2.ok&&R.m2.whi-R.m2.wlo>=4,'Unregelmäßige Ampel: breites Fenster '+JSON.stringify(R.m2));
 ok(!R.cd2.some(x=>/\d\s?s$/.test(x)),'Unregelmäßige Ampel (seit 10.12.): gelernt nie mit Sekunden '+JSON.stringify(R.cd2));
 ok(R.pend.includes('q')&&!R.pend.includes('r'),'Kurzer Halt wird als q geteilt '+JSON.stringify(R.pend));
 ok(R.ev.some(e=>/prognose/.test(e))&&R.ev.some(e=>/ausreisser/.test(e)),'Protokoll enthält Prognose und Ausreißer');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
