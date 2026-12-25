// Test 10.12.2026 (Weg A „90 % zuverlässig“): Sekunden nur aus nachweislich genauer Stadt-Prognose, Gelerntes/Server-Takt ohne Sekunden. Aufruf: node t_anzeigeregel.js <repo>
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
  let NOW=Date.UTC(2026,11,10,10,0,0);Date.now=()=>NOW;const T=NOW/1000;const LAT=51.34,LON=12.38;
  G.setOpt('city',1);
  // Modell-Ebene: scharfe Gruppe, Grün 40–70 s und 130–160 s
  const gs={b:T,e:T+240,v:[0,0,40,1,70,0,130,1,160,0]};const mk=(grp)=>({cs:[{pub:T,G:{[grp]:{...gs,fz:G.cFuzzy(gs)?1:0}}}],cg:grp});
  const run=(grp,q,ct)=>{G.own.setCT(ct||{});if(q)CQ.set(grp,q);else CQ.delete(grp);const a=mk(grp);const m=G.cityModel(a,T);return{m:m&&{conf:m.conf,evt:m.evt||null,C:m.C,cspan:m.cspan,wlo:m.wlo,whi:m.whi},dis:a.cdis}};
  out.ohne=run('7001',null);
  out.l79=run('7002',{n:100,ok:79,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});
  out.l40=run('7009',{n:100,ok:40,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});
  out.l80=run('7003',{n:100,ok:80,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});
  out.l60k=run('7004',{n:100,ok:60,sn:60,s3:45,s10:55,zn:0,z3:0,z10:0});
  out.l60kb=run('7005',{n:100,ok:40,sn:60,s3:20,s10:30,zn:0,z3:0,z10:0});
  const s=Math.round(T);out.eigenGut=run('7006',{n:100,ok:40,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0},{'7006':[[s-300,1],[s-200,1]]});
  out.eigenSchlecht=run('7007',{n:100,ok:95,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0},{'7007':[[s-300,0],[s-200,0]]});
  out.wenig=run('7008',{n:10,ok:10,sn:5,s3:5,s10:5,zn:0,z3:0,z10:0});
  G.own.setCT({});
  // Anzeige bei Anfahrt
  function drive(id,t0){const src=[],cds=[],hints=[];let y=-300,t=t0;while(y<-40){NOW=t*1000;G.onFix({coords:{latitude:LAT+y/111200,longitude:LON+id*0.001,accuracy:5,speed:10,heading:0},timestamp:t*1000});src.push(G.src());cds.push(document.getElementById('cd').textContent);hints.push(document.getElementById('hint').textContent);y+=10;t+=1}return{src,cds,hints}}
  const sl=(id,grp,b0)=>({grp,anl:'70',name:'Test',lat:LAT-16/111200,lon:LON+id*0.001,brg:2,lanes:2,turns:'s',state:'wait',cycle:240,base:b0*1000,end:(b0+240)*1000,v:[0,0,40,1,70,0,130,1,160,0]});
  // 1) Stadt-Gruppe nachweislich gut (90 %) → Sekunden
  let T1=T+1000;NOW=T1*1000;G.addSig(1,LAT,LON+0.001);CQ.set('7101',{n:200,ok:180,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});
  G.setCity([sl(1,'7101',T1)],new Date(T1*1000).toISOString(),LAT,LON+0.001);out.d1=drive(1,T1);
  // 2) Stadt-Gruppe nur 60 % ohne kurze Sicht → keine Stadt-Sekunden, Hinweis „nicht genau genug“
  let T2=T+2000;NOW=T2*1000;G.addSig(2,LAT,LON+0.002);CQ.set('7102',{n:200,ok:120,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});
  G.setCity([sl(2,'7102',T2)],new Date(T2*1000).toISOString(),LAT,LON+0.002);out.d2=drive(2,T2);
  // 3) Stadt-Gruppe ohne Messung → „noch ungeprüft“
  let T3=T+3000;NOW=T3*1000;G.addSig(3,LAT,LON+0.003);CQ.delete('7103');
  G.setCity([sl(3,'7103',T3)],new Date(T3*1000).toISOString(),LAT,LON+0.003);out.d3=drive(3,T3);
  // 4) Stadt aus, Server-Takt sicher → keine Sekunden, Tendenz
  let T4=T+4000;NOW=T4*1000;G.addSig(4,LAT,LON+0.004);G.setCity([],new Date((T4-600)*1000).toISOString(),LAT,LON+0.004);
  G.setOwn([{grp:'7104',lat:LAT-16/111200,lon:LON+0.004,brg:2,lanes:2,turns:'s',cyc:90,conf:.9,last:T4-50}],LAT,LON+0.004);out.d4=drive(4,T4);
  // 5) Nur Gelerntes (fester 90-s-Takt, viele Halte) → Tendenz ohne Sekunden
  let T5=T+6000;NOW=T5*1000;G.addSig(5,LAT,LON+0.005);G.setCity([],new Date(T5*1000).toISOString(),LAT,LON+0.005);G.setOwn([],LAT,LON+0.005);
  const g=[];for(let k=1;k<=12;k++)g.push(T5-k*90+30);G.own.setOBS({'5_0':{g,p:[],r:g.map(x=>[x-40,x]),q:[]}});out.fit5=(()=>{const m=G.fit('5_0',T5);return m.ok&&G.ft?[m.C,+m.conf.toFixed(2)]:null})();
  out.d5=drive(5,T5);
  return out});
 const sek=a=>a.some(x=>/\d+(–\d+)?\s?s$/.test(x)&&/Grün/.test(x));
 ok(R.ohne.m===null&&R.ohne.dis==='ungeprüft','ohne Messung: keine Stadt-Sekunden, „ungeprüft“ '+JSON.stringify(R.ohne));
 ok(R.l79.m&&R.l79.m.evt==='span'&&R.l79.m.cspan===.79&&R.l79.m.conf<.55&&R.l79.m.wlo===-20&&R.l79.m.whi===20,'79 % auf 10 s: nur Spanne ±20 s, kein Tempoband (Weg D) '+JSON.stringify(R.l79));
 ok(R.l40.m===null&&R.l40.dis==='ungenau','40 % auf 10 s: gesperrt '+JSON.stringify(R.l40));
 ok(R.l80.m&&R.l80.m.conf===.9&&!R.l80.m.evt,'80 % auf 10 s: volle Anzeige '+JSON.stringify(R.l80));
 ok(R.l60k.m&&R.l60k.m.evt==='kurz','60 % lang, kurze Sicht gut: nur nächster Wechsel '+JSON.stringify(R.l60k));
 ok(R.l60kb.m===null,'40 % lang, kurze Sicht schlecht: gesperrt');
 ok(R.eigenGut.m===null,'eigene Treffer heben schlechte Server-Messung nicht mehr auf '+JSON.stringify(R.eigenGut));
 ok(R.eigenSchlecht.m===null&&R.eigenSchlecht.dis==='ungenau','eigene klare Fehlschläge sperren auch gute Gruppe');
 ok(R.wenig.m===null&&R.wenig.dis==='ungeprüft','zu wenig Messungen: ungeprüft');
 ok(sek(R.d1.cds),'Stadt gut: Sekunden angezeigt '+[...new Set(R.d1.cds)].slice(0,4).join(' | '));
 ok(R.d2.cds.some(x=>/Grün in \d+–\d+\s?s$/.test(x))&&R.d2.hints.some(x=>/Stadt ungenau, meist ±30.s/.test(x)),'Stadt 60 %: Spanne statt Sekunde, Breite im Hinweis '+[...new Set(R.d2.cds)].slice(0,3).join(' | ')+' / '+[...new Set(R.d2.hints)].slice(-1));
 ok(!sek(R.d3.cds)&&R.d3.src.some(x=>/noch ungeprüft/.test(x)),'Stadt ohne Messung: keine Sekunden, „noch ungeprüft“ '+[...new Set(R.d3.src)].slice(0,2).join(' | '));
 ok(!sek(R.d4.cds)&&R.d4.src.some(x=>/Server-Takt/.test(x)),'Server-Takt: keine Sekunden '+[...new Set(R.d4.cds)].join(' | '));
 ok(R.d4.cds.some(x=>/Voraussichtlich (Grün|Rot)|Wechselt bald/.test(x)),'Server-Takt: Tendenz angezeigt');
 ok(R.d5.cds.some(x=>/ca\. Grün in \d+ s/.test(x)),'Gelerntes: Sekunden dürfen sichtbar sein (Marco 24.12.) '+[...new Set(R.d5.cds)].join(' | ')+' / '+JSON.stringify(R.fit5));
 ok(R.d5.hints.some(x=>/aus Fahrten gelernt/.test(x)),'Gelerntes zuverlässig: Hinweis „aus Fahrten gelernt“ '+[...new Set(R.d5.hints)].slice(0,3).join(' | '));
 if(errs.length)ok(false,'Seitenfehler: '+errs.join('; '));
 await b.close()})();
