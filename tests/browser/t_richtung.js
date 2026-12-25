// Test: Abbiegerichtung an Ampeln (01.12.): Signalgruppe je Richtung, Lernen je Richtung, Grünpfeil. Aufruf: node t_richtung.js <repo>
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
  let NOW=Date.UTC(2026,11,1,10,0,0);Date.now=()=>NOW;
  const LAT=51.34,LON=12.38,M=111200,ML=111200*Math.cos(51.34*Math.PI/180);
  // Fahrt nach Norden auf die Ampel zu, Halt 15 m davor, Abfahrt bei tDep, dann geradeaus/links/rechts
  function run(id,tDep,turn,opts={}){const fx=[];const x0=LON+id*0.001;let t=tDep-80,y=-300;const at=(tt,yy,xx,sp,h)=>fx.push([tt,yy,xx,sp,h]);
   if(opts.pass){t=tDep-35;while(y<0){at(t,y,0,10,0);y+=10;t+=1}}else{while(y<-15){at(t,y,0,10,0);y+=10;t+=1}for(;t<tDep;t+=1)at(t,-15,0,0,0);y=-15}
   let x=0;const h=turn==='l'?270:turn==='r'?90:0;
   for(let k=0;k<4;k++){y+=k<2?3:7;at(t,y,0,k<2?2:7,0);t+=1}   // bis auf die Kreuzung
   for(let k=0;k<8;k++){if(h===0)y+=8;else x+=(h===90?8:-8);at(t,y,x,8,h);t+=1}
   const src=[];for(const[tt,yy,xx,sp,hh]of fx){NOW=tt*1000;G.onFix({coords:{latitude:LAT+yy/M,longitude:x0+xx/ML,accuracy:5,speed:sp,heading:hh},timestamp:tt*1000});src.push(G.src())}
   return src}
  // Stadtdaten: Gruppe A (geradeaus + rechts, 2 Spuren), Gruppe B (links, 1 Spur). Grün A ab gA, Grün B ab gB (je 20 s), Datensatz ab base.
  const city=(id,base,gA,gB,turnsA='sr',turnsB='l')=>{const row=(grp,n,tu,g)=>Array.from({length:n},(_,i)=>({grp,anl:'9',name:'09009 Teststr.',lat:LAT-16/M,lon:LON+id*0.001+i*0.00003,brg:2,lanes:n,pos:i+1,turns:tu,state:'wait',cycle:270,base:base*1000,end:(base+270)*1000,v:[0,0,g-base,1,g-base+20,0]}));
   return{list:[...row('A'+id,2,turnsA,gA),...row('B'+id,1,turnsB,gB)],pub:new Date(base*1000).toISOString()}};
  const T=Date.UTC(2026,11,1,10,0,0)/1000;const ev=()=>G.trips().flatMap(tr=>(tr.ev||[]).filter(e=>e[1]==='ampel'||e[1]==='grünpfeil').map(e=>JSON.stringify(e.slice(1))));
  // 1) Gruppenwahl
  const GG={A:{tu:'sr',n:2,d:1},B:{tu:'l',n:1,d:1},C:{tu:'slr',n:3,d:1}};out.pick=[G.cityPick(GG,'s'),G.cityPick(GG,'l'),G.cityPick(GG,'r'),G.cityPick(GG,'u'),G.cityPick({X:{tu:'',n:3,d:2},Y:{tu:'',n:1,d:1}},'l')];
  // 2) Routenabbiegung aus dem Navi-Schritt
  const st=(s,type,ba,mod)=>({s,st:{maneuver:{type,bearing_after:ba,modifier:mod}}});
  out.rt=[G.routeTurn({steps:[st(120,'turn',95,'right')]},{s:100,brg:0}),G.routeTurn({steps:[st(110,'turn',268,'left')]},{s:100,brg:0}),G.routeTurn({steps:[st(300,'turn',90,'right')]},{s:100,brg:0}),G.routeTurn({steps:[st(105,'new name',5,'straight')]},{s:100,brg:0}),G.routeTurn({steps:[st(105,'roundabout',90,'right')]},{s:100,brg:0})];
  // 3) Ohne Route links abbiegen nach Halt: eigenes Signal laut Stadt → Schlüssel 1_8, Stadt-Vergleich mit Gruppe B
  G.addSig(1,LAT,LON+0.001);let t1=T+300;let c=city(1,t1-100,t1-40,t1);NOW=(t1-100)*1000;G.setCity(c.list,c.pub,LAT,LON+0.001);
  run(1,t1+2.5,'l');out.k1=Object.keys(G.OBS()).filter(k=>/^1_/.test(k));out.o1=G.OBS()['1_8']&&G.OBS()['1_8'].g.length;out.pend1=G.pend();
  // 4) Rechts abbiegen nach Halt, Gruppe A gilt auch geradeaus → gemeinsamer Schlüssel 2_0; Abfahrt bei Grün von A
  G.addSig(2,LAT,LON+0.002);let t2=T+900;c=city(2,t2-100,t2,t2+60);NOW=(t2-100)*1000;G.setCity(c.list,c.pub,LAT,LON+0.002);
  run(2,t2+2.5,'r');out.k2=Object.keys(G.OBS()).filter(k=>/^2_/.test(k));out.o2=(G.OBS()['2_0']||{g:[]}).g.length;
  // 5) Grünpfeil: rechts abbiegen nach Halt, obwohl A noch 30 s rot ist → nichts gelernt
  G.addSig(3,LAT,LON+0.003);let t3=T+1500;c=city(3,t3-100,t3+30,t3+60);NOW=(t3-100)*1000;G.setCity(c.list,c.pub,LAT,LON+0.003);
  run(3,t3+2.5,'r');const o3=G.OBS()['3_0']||{g:[],q:[],r:[]};out.o3=[o3.g.length,(o3.q||[]).length,o3.r.length];
  // 6) Grünpfeil-Schild aus OSM ohne Stadtdaten
  G.setCity([],null,LAT,LON);G.addSig(4,LAT,LON+0.004);G.vlAdd([{type:'way',id:44,tags:{highway:'primary','red_turn:right:forward':'yes'},geometry:[{lat:LAT-500/M,lon:LON+0.004},{lat:LAT+5/M,lon:LON+0.004}]}],{lat:LAT,lon:LON+0.004});let t4=T+2100;NOW=(t4-100)*1000;
  const s4=run(4,t4+2.5,'r');const o4=G.OBS()['4_16']||G.OBS()['4_0']||{g:[],q:[]};out.o4=[o4.g.length,(o4.q||[]).length];out.src4=s4.find(x=>/Grünpfeil/.test(x))||null;
  // 7) Ohne Stadtdaten rechts abbiegen → eigener Schlüssel 5_16; Anzeige greift auf geradeaus zurück
  G.addSig(5,LAT,LON+0.005);let t5=T+2700;NOW=(t5-100)*1000;run(5,t5+2.5,'r');out.k5=Object.keys(G.OBS()).filter(k=>/^5_/.test(k));
  const ob=G.OBS();ob['5_0']={g:[0,1,2,3,4,5,6].map(i=>T+3000+i*90),p:[],r:[],q:[]};const now=T+3000+7*90+10;
  const f1=G.fitTurn('5_16',now,2),f2=G.fitTurn('5_16',now,1),f0=G.fit('5_0',now);out.fb={fb:f1.fb||0,ok:f1.ok,C:f1.C,conf:+(f1.conf||0).toFixed(2),c0:+(f0.conf||0).toFixed(2),cityOk:f2.ok};
  // 8) Kreuzungsweit: Abbieger-Schlüssel weder Ziel noch Quelle
  out.j=[G.junctionObs('5_16').length];
  out.ev=ev();return out});
 console.log(R.ev.join('\n'));console.log(JSON.stringify({...R,ev:undefined}));
 ok(JSON.stringify(R.pick)==='["A","B","A","B","X"]','Gruppenwahl: geradeaus A, links B, rechts A (spezifischste), wenden → links, ohne Richtungen meiste Spuren '+JSON.stringify(R.pick));
 ok(JSON.stringify(R.rt)==='["r","l","s","s","s"]','Abbiegerichtung aus dem Navi-Schritt (rechts, links, zu weit weg = geradeaus, Straßenname, Kreisverkehr) '+JSON.stringify(R.rt));
 ok(R.k1.includes('1_8')&&!R.k1.includes('1_0')&&R.o1===1&&R.pend1===0,'Links abbiegen ohne Route: eigener Schlüssel 1_8 mit Grünbeginn '+JSON.stringify([R.k1,R.o1,R.pend1]));
 ok(R.ev.some(e=>/"ampel",1,"1_8","halt".*"richtung":"l".*"eigenesSignal":"laut Stadt".*"stadt":\[\{"art":"halt","grp":"B1","anl":"9","ok":true/.test(e)),'Protokoll: Richtung links, Stadt-Vergleich mit Linksabbieger-Gruppe B1, Treffer');
 ok(JSON.stringify(R.k2)==='["2_0"]'&&R.o2===1,'Rechts abbiegen mit gemeinsamem Signal: Schlüssel 2_0 '+JSON.stringify([R.k2,R.o2]));
 ok(R.o3.join()==='0,0,0'&&R.ev.some(e=>/"ampel",3,"3_0","grünpfeil"/.test(e)),'Grünpfeil laut Stadt (noch 30 s rot): kein Grünbeginn gelernt '+JSON.stringify(R.o3));
 ok(R.o4.join()==='0,0'&&!!R.src4,'Grünpfeil-Schild (OSM): nichts gelernt, Hinweis angezeigt: '+R.src4);
 ok(JSON.stringify(R.k5)==='["5_16"]','Ohne Stadtdaten rechts: eigener Schlüssel 5_16 '+JSON.stringify(R.k5));
 ok(R.fb.fb===1&&R.fb.ok&&Math.abs(R.fb.C-90)<=1&&R.fb.conf<R.fb.c0&&!R.fb.cityOk,'Rückgriff auf Geradeaus-Daten nur ohne Stadtwissen, unsicherer '+JSON.stringify(R.fb));
 ok(R.j[0]===0,'Abbieger-Schlüssel lernen nicht kreuzungsweit');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
