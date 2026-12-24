// Test 09.12.2026: eigener Server-Takt als Rückfall, wenn die Stadt-Prognose ausfällt. Aufruf: node t_rueckfall.js <repo>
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
  let NOW=Date.UTC(2026,11,9,10,0,0);Date.now=()=>NOW;const T=NOW/1000;const LAT=51.34,LON=12.38;
  // Anfahrt nach Norden auf Ampel id, 300 m bis 40 m davor, 10 m/s; liefert Texte
  function drive(id,t0){const src=[],cds=[];let y=-300,t=t0;while(y<-40){NOW=t*1000;G.onFix({coords:{latitude:LAT+y/111200,longitude:LON+id*0.001,accuracy:5,speed:10,heading:0},timestamp:t*1000});src.push(G.src());cds.push(document.getElementById('cd').textContent);y+=10;t+=1}return{src,cds}}
  const stop=(id,grp,cyc,last)=>[{grp,lat:LAT-16/111200,lon:LON+id*0.001,brg:2,lanes:2,turns:'s',cyc,conf:.9,last}];
  G.setOpt('city',1);
  // 1) Stadt aus (Stand 10 Min alt), eigener Server-Takt 90 s, letzter Grünbeginn 50 s vor Fahrtbeginn
  G.addSig(1,LAT,LON+0.001);G.setCity([],new Date((T-600)*1000).toISOString(),LAT,LON+0.001);G.setOwn(stop(1,'9101',90,T-50),LAT,LON+0.001);
  out.down1=G.cityDown();const r1=drive(1,T);out.src1=r1.src.find(x=>/Server-Takt/.test(x))||null;out.cd1=r1.cds.find(x=>/Voraussichtlich (Grün|Rot)|Wechselt bald/.test(x))||null;out.cd1s=r1.cds.some(x=>/Grün (in|noch) \d/.test(x));
  // 2) Stadt liefert frisch, aber keine Gruppe für diese Ampel → seit 09.12. abends auch Rückfall (Text „ohne Daten“)
  G.addSig(2,LAT,LON+0.002);NOW=(T+1000)*1000;G.setCity([],new Date(NOW).toISOString(),LAT,LON+0.002);G.setOwn(stop(2,'9102',90,T+1000-50),LAT,LON+0.002);
  out.down2=G.cityDown();const r2=drive(2,T+1000);out.src2=r2.src.find(x=>/Server-Takt/.test(x))||false;
  // 3) Stadt aus, aber letzter Grünbeginn 20 Min alt → kein Rückfall
  G.addSig(3,LAT,LON+0.003);NOW=(T+2000)*1000;G.setCity([],new Date((T+2000-600)*1000).toISOString(),LAT,LON+0.003);G.setOwn(stop(3,'9103',90,T+2000-1200),LAT,LON+0.003);
  const r3=drive(3,T+2000);out.src3=r3.src.some(x=>/Server-Takt/.test(x));
  // 4) Rechnung direkt: Grünzeit aus dem Gelernten nur bei passendem Umlauf
  const a={og:'x',ogG:{x:{cyc:90,last:T+3000-50}}};NOW=(T+3000)*1000;G.setCity([],new Date((T+3000-600)*1000).toISOString(),0,0);
  const m4=G.ownModel(a,T+3000,null),m5=G.ownModel(a,T+3000,{ok:true,C:91,G:30}),m6=G.ownModel(a,T+3000,{ok:true,C:70,G:30});
  out.m4=[m4.g0-(T+3000),m4.G,m4.C,m4.srv];out.m5=m5.G;out.m6=m6.G;
  // 5) Anzeige aus (nur lernen) → kein Rückfall
  G.setOpt('city',0);out.m7=G.ownModel(a,T+3000,null);
  return out});
 ok(R.down1===true,'Stadt-Stand 10 Min alt gilt als ausgefallen');
 ok(!!R.src1,'Rückfall angezeigt: '+R.src1);
 ok(!!R.cd1&&!R.cd1s,'Server-Takt seit 10.12. nur als Tendenz ohne Sekunden: '+R.cd1);
 ok(R.down2===false&&/Stadt hier gerade ohne Daten/.test(R.src2||''),'Stadt frisch, aber ohne Gruppe: Rückfall '+R.src2);
 ok(R.src3===false,'letzter Grünbeginn 20 Min alt: kein Rückfall');
 ok(JSON.stringify(R.m4)===JSON.stringify([40,5,90,1]),'Rechnung: nächster Grünbeginn in 40 s, Grünzeit vorsichtig 5 s '+JSON.stringify(R.m4));
 ok(R.m5===30&&R.m6===5,'Grünzeit aus dem Gelernten nur bei passendem Umlauf ('+R.m5+', '+R.m6+')');
 ok(R.m7===null,'Schalter „nur lernen“: kein Rückfall');
 ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
 await b.close()})();
