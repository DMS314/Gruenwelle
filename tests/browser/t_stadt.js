// Test: Stadt-Prognose (Mobilithek) in der App: Zuordnung, Vergleich, Lernen, Widersprüche, Anzeige, Bericht. Aufruf: node t_stadt.js <repo>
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
  const LAT=51.34,LON=12.38;
  function run(id,gStart,opts={}){const fx=[];const stopY=-15;let t,y=-300;const at=(tt,yy,sp)=>fx.push([tt,yy,sp]);const cds=[],src=[];
   if(opts.pass){t=gStart-35;while(y<60){at(t,y,10);y+=10;t+=1}}
   else{t=gStart-60;while(y<stopY){at(t,y,10);y+=10;t+=1}const tDep=gStart+2.5;for(;t<tDep;t+=1)at(t,stopY,0);let yy=stopY;for(let k=0;k<12;k++){yy+=k<2?2:8;at(t,yy,k<2?2:8);t+=1}}
   for(const[tt,y1,sp]of fx){NOW=tt*1000;G.onFix({coords:{latitude:LAT+y1/111200,longitude:LON+id*0.001,accuracy:5,speed:sp,heading:0},timestamp:tt*1000});cds.push(document.getElementById('cd').textContent);src.push(G.src())}
   return{cds,src}}
  // Prognose: Grün 20 s ab gS+err und 90 s später nochmal; Datensatz beginnt 100 s vor gS
  const city=(id,gS,err,state)=>{const base=gS-100,v=[0,0,100+err,1,120+err,0,190+err,1,210+err,0];const sl=(grp,n,dy)=>Array.from({length:n},(_,i)=>({grp,anl:'9',name:'09009 Teststr./Probeweg',lat:LAT+dy/111200,lon:LON+id*0.001+i*0.00003,brg:2,lanes:n,pos:i+1,state,cycle:270,base:base*1000,end:(base+270)*1000,v}));
   return{list:[...sl('9001',3,-16),...sl('9002',1,-16).map(x=>({...x,v:[0,1,30,0],state:'wait'})),...sl('9003',2,-16).map(x=>({...x,brg:180}))],pub:new Date(base*1000).toISOString()}};
  const T=Date.UTC(2026,11,1,10,0,0)/1000;
  // 1) Halt, Stadt 1 s daneben → Treffer; Grünbeginne ins Lernen
  G.addSig(1,LAT,LON+0.001);let g1=T+300;let c=city(1,g1,1,'wait');NOW=(g1-100)*1000;G.setCity(c.list,c.pub,LAT,LON+0.001);
  run(1,g1);const o1=G.OBS()['1_0']||{};out.c1=(o1.c||[]).length;out.cst1=JSON.parse(JSON.stringify(G.cst()));
  // 2) Durchfahrt bei Stadt-Grün
  G.addSig(2,LAT,LON+0.002);let g2=T+900;c=city(2,g2,0,'wait');NOW=(g2-100)*1000;G.setCity(c.list,c.pub,LAT,LON+0.002);run(2,g2+5,{pass:true});
  // 3) Halt, Stadt 12 s daneben → kein Treffer; Anzeige der Stadt eingeschaltet
  G.setOpt('city',1);G.own.CQ.set('9001',{n:100,ok:90,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});G.own.setCT({});G.addSig(3,LAT,LON+0.003);   // 10.12.: Sekunden nur bei geprüfter Gruppe
  let g3=T+1500;c=city(3,g3,12,'wait');NOW=(g3-100)*1000;G.setCity(c.list,c.pub,LAT,LON+0.003);const r3=run(3,g3);
  out.src3=r3.src.find(x=>/^(Für .* · )?Stadt Leipzig · Stand/.test(x))||null;out.cd3=r3.cds.filter(x=>/Grün/.test(x)).slice(0,2);G.setOpt('city',0);
  out.cst=G.cst();out.rep=G.cityRep();
  out.ev=G.trips().flatMap(tr=>(tr.ev||[]).filter(e=>e[1]==='ampel').map(e=>JSON.stringify(e.slice(1))));
  // Lernen: Ampel 4 nur mit Stadt-Grünbeginnen bekommt einen Takt
  const ob=G.OBS();ob['4_0']={g:[],p:[],r:[],q:[],c:[0,1,2,3,4,5].map(i=>T+2000+i*90),cr:[0,1,2,3,4].map(i=>[T+2000+i*90+25,T+2000+i*90+89])};const m4=G.fit('4_0',T+2600);out.m4={ok:m4.ok,C:m4.C,nC:m4.nC,conf:m4.conf,wi:m4.wi,sd:m4.sd};
  const m4o=G.fit('4_0',T+2600,1);out.m4o=m4o.ok||false;
  // Teil 3: Verlauf vom Server (150 Grünbeginne im 90-s-Takt) für eine noch nie befahrene Ampel
  const ht=Array.from({length:150},(_,i)=>T-3600*24+i*90);const nh=G.histApply({'6_2':{grp:'9001',anl:'9',t:ht},'7_0':{grp:'x',t:[]}},2);
  const m6=G.fit('6_2',T-3600*24+150*90+30);out.m6={n:nh,ok:m6.ok,C:m6.C,nC:m6.nC,conf:m6.conf};
  // eigene Halte gewinnen: 4 eigene Grünbeginne um 20 s versetzt
  const o6=G.OBS()['6_2'];for(let i=0;i<4;i++)o6.g.push(T-3600*24+(140+i)*90+20);const m6b=G.fit('6_2',T-3600*24+150*90+30);const lo=T-3600*24+143*90+20;let dd=((lo-m6b.g0)%m6b.C+m6b.C)%m6b.C;if(dd>m6b.C/2)dd-=m6b.C;out.m6b={ok:m6b.ok,C:m6b.C,abwEigene:+dd.toFixed(1)};
  return out});
 console.log(R.ev.join('\n'));console.log(JSON.stringify({...R,ev:undefined,rep:undefined}));console.log(R.rep);
 ok(R.cst1.halt.n===1&&R.cst1.halt.ok===1,'Halt: Stadt 1 s daneben zählt als Treffer '+JSON.stringify(R.cst1.halt));
 ok(R.c1===2,'Zwei Grünbeginne der Stadt ins Lernen übernommen ('+R.c1+')');
 ok(R.cst.durch.n===1&&R.cst.durch.ok===1,'Durchfahrt bei Stadt-Grün gezählt '+JSON.stringify(R.cst.durch));
 ok(R.cst.halt.n===2&&R.cst.halt.ok===1,'Halt mit 12 s Abweichung ist kein Treffer '+JSON.stringify(R.cst.halt));
 ok(R.cst.wid.w>=1,'Widerspruch wait bei p=1 erkannt '+JSON.stringify(R.cst.wid.w)+'/'+R.cst.wid.n);
 ok(R.ev.some(e=>/"stadt":\[\{"art":"halt","grp":"9001"/.test(e)),'Protokoll enthält Stadt-Vergleich mit Hauptgruppe 9001 (3 Spuren)');
 ok(!R.ev.some(e=>/9003/.test(e)),'Gegenrichtung (Peilung 180°) nicht zugeordnet');
 ok(!!R.src3,'Anzeige „Stadt Leipzig · Stand“ bei eingeschalteter Stadt-Anzeige: '+R.src3+' '+JSON.stringify(R.cd3));
 ok(/Grünbeginn aus dem Anfahren.*2 Fälle/.test(R.rep)&&/Teststr/.test(R.rep),'Bericht enthält Zahlen und Anlage');
 ok(R.m4.ok&&Math.abs(R.m4.C-90)<=1&&R.m4.nC===6&&!R.m4o,'Nur Stadt-Grünbeginne ergeben Takt 90 s, Prüfungen ohne Stadt bleiben leer '+JSON.stringify(R.m4));
 ok(R.m6.n===150&&R.m6.ok&&Math.abs(R.m6.C-90)<=1,'Verlauf vom Server: Takt ohne eigene Fahrt '+JSON.stringify(R.m6));
 ok(R.m6b.ok&&Math.abs(R.m6b.abwEigene)<=4,'Eigene Halte verschieben den Grünbeginn deutlich Richtung eigene Beobachtung '+JSON.stringify(R.m6b));
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
