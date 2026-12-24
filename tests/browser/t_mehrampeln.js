// Test 09.12.2026: Prognose an mehr Ampeln – unscharfe Stadt-Gruppen über den nächsten Wechsel, kurze Sicht bei lang ungenauen Gruppen,
// Server-Takt je Gruppe, Stadt-Anzeige standardmäßig an. Aufruf: node t_mehrampeln.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);if(errs.length)console.log('Seitenfehler:',errs);
 const R=await pg.evaluate(()=>{const G=__gw;G.ft.set.share=0;const out={};const CQ=G.own.CQ;
  out.cityDefault=G.ft.set.city;
  let NOW=Date.UTC(2026,11,9,20,0,0);Date.now=()=>NOW;const T=NOW/1000;const LAT=51.34,LON=12.38;
  // Echtes unscharfes Beispiel (Gruppe 44005, 09.12. 20:50): Grün mit fallender Wahrscheinlichkeit, ab 31 s Rot, ab 61 s klar Grün
  const v44=[0,0.99,4,0.95,11,0.9,12,0.89,20,0.82,22,0.8,24,0.79,30,0.76,31,0.05,45,0,56,0.01,61,0.86,64,0.93,66,0.99,80,1,85,0.83,120,0.8,150,0.6,200,0.3];
  const g44={b:T,e:T+265,v:v44};out.fz44=G.cFuzzy(g44);
  const e1=G.cEvt(g44,T+35);out.e1=[e1.st,e1.hi-T,e1.sharp];
  const e0=G.cEvt(g44,T);out.e0=[e0.st,e0.lo-T,e0.hi-T,e0.sharp];
  // Modell: rot, scharfer Wechsel 61 s → volle Anzeige; Grün vorsichtig bis p < 0,8
  const m1=G.cityEvtModel(g44,T,T+35,false);out.m1=[m1.conf,m1.g0-T,m1.G,m1.C,m1.evt];
  // grün mit breiter Rampe → nur Spanne
  const m0=G.cityEvtModel(g44,T,T,false);out.m0=[m0.conf,m0.wlo,m0.whi,m0.evt];
  // Wechsel liegt weiter als 120 s nach Veröffentlichung → keine Anzeige
  out.m2=G.cityEvtModel(g44,T-90,T+35,false);
  // langsame Rampe bei Rot: 64001-ähnlich (0 bis 10 s, 0,7 bei 10, 0,9 bei 17)
  const g64={b:T,e:T+239,v:[0,0,10,0.7,17,0.9,21,1,27,0.9,31,0.4,38,0.2,51,0]};const m3=G.cityEvtModel(g64,T,T,false);out.m3=m3&&[m3.conf,m3.g0-T,m3.wlo,m3.whi,m3.evt];
  // Rot über den ganzen Zeitraum → nichts
  out.m4=G.cityEvtModel({b:T,e:T+240,v:[0,0,100,0.1]},T,T,false);
  // cityModel: unscharfe Gruppe ohne Messung → keine Anzeige; mit guter Messung → Anzeige
  const mk=(grp,g,pub)=>({cs:[{pub,G:{[grp]:{...g,fz:G.cFuzzy(g)?1:0}}}],cg:grp});
  CQ.clear();const a1=mk('44005',g44,T);out.c1=G.cityModel(a1,T+35);
  CQ.set('44005',{n:0,ok:0,sn:50,s3:40,s10:45,zn:40,z3:30,z10:36});out.fok=G.cityFuzzOk('44005');const c2=G.cityModel(a1,T+35);out.c2=c2&&[c2.conf,c2.g0-T,c2.evt];
  CQ.set('44005',{n:0,ok:0,sn:50,s3:40,s10:45,zn:40,z3:10,z10:20});out.c3=G.cityModel(a1,T+35);
  // Scharfe Gruppe, lang ungenau (20 %): ohne kurze Messung gesperrt, mit guter kurzer Messung Anzeige bis 120 s, mit schlechter gesperrt
  const gs={b:T,e:T+240,v:[0,0,40,1,70,0,130,1,160,0]};
  const a2=mk('5001',gs,T);
  CQ.set('5001',{n:100,ok:20,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});out.k1=G.cityModel(a2,T);out.k1dis=a2.cdis;
  CQ.set('5001',{n:100,ok:20,sn:60,s3:45,s10:55,zn:0,z3:0,z10:0});const k2=G.cityModel(a2,T);out.k2=k2&&[k2.conf,k2.g0-T,k2.C,k2.evt];out.k2dis=a2.cdis;
  out.k3=G.cityModel(a2,T+75);   // nächster Grünbeginn 130 s nach Veröffentlichung → über KURZ_H
  CQ.set('5001',{n:100,ok:70,sn:60,s3:10,s10:20,zn:0,z3:0,z10:0});const k4=G.cityModel(a2,T);out.k4=k4&&[k4.conf,k4.wlo,k4.whi,k4.evt];
  // Scharfe, gute Gruppe: wie bisher (ohne evt, Umlauf aus den Abständen)
  CQ.set('5001',{n:100,ok:80,sn:60,s3:45,s10:55,zn:0,z3:0,z10:0});const k5=G.cityModel(a2,T);out.k5=k5&&[k5.g0-T,k5.C,k5.evt||null];
  // Anzeige bei Anfahrt: unscharfe Gruppe mit guter Messung
  function drive(id,t0){const src=[],cds=[];let y=-300,t=t0;while(y<-40){NOW=t*1000;G.onFix({coords:{latitude:LAT+y/111200,longitude:LON+id*0.001,accuracy:5,speed:10,heading:0},timestamp:t*1000});src.push(G.src());cds.push(document.getElementById('cd').textContent);y+=10;t+=1}return{src,cds}}
  G.setOpt('city',1);const T2=T+1000;NOW=T2*1000;G.addSig(1,LAT,LON+0.001);
  const sl=(id,grp,v,b0)=>({grp,anl:'44',name:'Test',lat:LAT-16/111200,lon:LON+id*0.001,brg:2,lanes:2,turns:'s',state:'wait',cycle:265,base:b0*1000,end:(b0+265)*1000,v});
  CQ.set('44005',{n:0,ok:0,sn:50,s3:40,s10:45,zn:40,z3:30,z10:36});
  G.setCity([sl(1,'44005',[0,0.02,45,0,56,0.01,61,0.86,64,0.93,66,0.99,80,1,85,0.83,120,0.8,150,0.6,200,0.3],T2)],new Date(T2*1000).toISOString(),LAT,LON+0.001);
  const r1=drive(1,T2);out.d1=r1.src.find(x=>/nur nächster Wechsel/.test(x))||null;out.d1cd=r1.cds.find(x=>/Grün/.test(x))||null;
  // Stadt frisch, aber ohne Gruppe für diese Ampel; eigener Server-Takt vorhanden → Rückfall mit passendem Text
  const T3=T+3000;NOW=T3*1000;G.addSig(2,LAT,LON+0.002);G.setCity([],new Date(T3*1000).toISOString(),LAT,LON+0.002);
  G.setOwn([{grp:'9102',lat:LAT-16/111200,lon:LON+0.002,brg:2,lanes:2,turns:'s',cyc:90,conf:.9,last:T3-50}],LAT,LON+0.002);
  const r2=drive(2,T3);out.d2=r2.src.find(x=>/Server-Takt/.test(x))||null;out.down=G.cityDown();
  return out});
 ok(R.cityDefault===1,'Stadt-Anzeige standardmäßig an');
 ok(R.fz44===true,'Beispiel 44005 gilt als unscharf');
 ok(JSON.stringify(R.e1)==='["r",61,true]','rot: nächster Grünbeginn 61 s, scharf '+JSON.stringify(R.e1));
 ok(R.e0[0]==='g'&&R.e0[3]===false,'grün mit langsam fallender Wahrscheinlichkeit: unscharf '+JSON.stringify(R.e0));
 ok(R.m1&&R.m1[0]===.9&&R.m1[1]===61&&R.m1[2]>=4&&R.m1[3]===9999&&R.m1[4]==='unscharf','Modell volle Anzeige, kein Takt fortgeschrieben '+JSON.stringify(R.m1));
 ok(R.m0&&R.m0[0]===.5&&R.m0[1]<0&&R.m0[2]>=0,'Grünende unsicher: nur Spanne '+JSON.stringify(R.m0));
 ok(R.m2===null,'Wechsel über 120 s nach Veröffentlichung: keine Anzeige');
 ok(R.m3&&R.m3[0]===.5&&R.m3[1]===10&&R.m3[2]<=0&&R.m3[3]===7,'langsame Rampe: Spanne „ca. Grün in x–y s“ '+JSON.stringify(R.m3));
 ok(R.m4===null,'Rot über den ganzen Zeitraum: keine Anzeige');
 ok(R.c1===null,'unscharfe Gruppe ohne Messung: keine Anzeige');
 ok(R.fok===true&&R.c2&&R.c2[0]===.9&&R.c2[1]===61&&R.c2[2]==='unscharf','unscharfe Gruppe mit guter Messung: Anzeige '+JSON.stringify(R.c2));
 ok(R.c3===null,'unscharfe Gruppe mit schlechter Messung: keine Anzeige');
 ok(R.k1===null&&!!R.k1dis,'lang ungenau ohne kurze Messung: gesperrt wie bisher');
 ok(R.k2&&R.k2[1]===40&&R.k2[2]===9999&&R.k2[3]==='kurz'&&R.k2dis===false,'lang ungenau, kurz gut: Anzeige nur nächster Wechsel '+JSON.stringify(R.k2));
 ok(R.k3===null,'lang ungenau, Wechsel über 120 s: keine Anzeige');
 ok(R.k4&&R.k4[3]==='span','kurze Sicht schlecht, lang 70 %: seit 18.12. (Weg D) nur Spanne statt gesperrt '+JSON.stringify(R.k4));
 ok(R.k5&&R.k5[0]===40&&R.k5[1]===90&&R.k5[2]===null,'scharfe gute Gruppe wie bisher '+JSON.stringify(R.k5));
 ok(!!R.d1&&!!R.d1cd,'Anfahrt: '+R.d1+' / '+R.d1cd);
 ok(R.down===false&&/Stadt hier gerade ohne Daten/.test(R.d2||''),'Stadt ohne Gruppe → Server-Takt: '+R.d2);
 ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
 await b.close()})();
