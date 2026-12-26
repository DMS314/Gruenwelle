// Test: „Gleich Grün · Motor an“ erscheint beim Halt an der Haltelinie mit Stadt-Sekunden (Fahrt 25.12.2026). Aufruf: node t_motor.js <repo>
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
   for(const[tt,y1,sp]of fx){NOW=tt*1000;G.onFix({coords:{latitude:LAT+y1/111200,longitude:LON+id*0.001,accuracy:5,speed:sp,heading:0},timestamp:tt*1000});cds.push(document.getElementById('cd').textContent);src.push(G.src());(window.MT=window.MT||[]).push([tt,document.getElementById('cd').textContent,document.getElementById('motor').textContent])}
   return{cds,src}}
  // Prognose: Grün 20 s ab gS+err und 90 s später nochmal; Datensatz beginnt 100 s vor gS
  const city=(id,gS,err,state)=>{const base=gS-100,v=[0,0,100+err,1,120+err,0,190+err,1,210+err,0];const sl=(grp,n,dy)=>Array.from({length:n},(_,i)=>({grp,anl:'9',name:'09009 Teststr./Probeweg',lat:LAT+dy/111200,lon:LON+id*0.001+i*0.00003,brg:2,lanes:n,pos:i+1,state,cycle:270,base:base*1000,end:(base+270)*1000,v}));
   return{list:[...sl('9001',3,-16),...sl('9002',1,-16).map(x=>({...x,v:[0,1,30,0],state:'wait'})),...sl('9003',2,-16).map(x=>({...x,brg:180}))],pub:new Date(base*1000).toISOString()}};
  const T=Date.UTC(2026,11,1,10,0,0)/1000;
  G.setOpt('city',1);G.setOpt('motor',1);G.own.CQ.set('9001',{n:100,ok:90,sn:0,s3:0,s10:0,zn:0,z3:0,z10:0});G.own.setCT({});G.addSig(3,LAT,LON+0.003);
  let g3=T+1500;const c=city(3,g3,0,'wait');NOW=(g3-100)*1000;G.setCity(c.list,c.pub,LAT,LON+0.003);
  const mo=[];const orig=document.getElementById('motor');const r3=run(3,g3);
  out.cds=r3.cds.filter(x=>/Grün/.test(x)).slice(0,3);
  out.mo=G.trips().flatMap(tr=>(tr.ev||[]).filter(e=>e[1]==='motor'||e[1]==='motorPruef').map(e=>JSON.stringify(e.slice(1))));
  out.txt=document.getElementById('motor').textContent;out.mt=window.MT.filter(x=>/Grün in (\d|1\d) s/.test(x[1])).map(x=>x[1]+'|'+x[2]);
  return out});
 console.log(JSON.stringify(R));
 
 ok(R.mo.some(e=>/"motor","an"/.test(e)),'Ereignis motor/an im Protokoll: '+R.mo.join(' ; '));
 ok(R.mt.some(x=>/Gleich Grün · Motor an/.test(x)),'Hinweis sichtbar bei Rest ≤ 8 s: '+R.mt.slice(0,14).join(' ; '));
 ok(!R.mt.filter(x=>/Grün in (9|1\d) s/.test(x)).some(x=>/Motor an/.test(x)),'noch nicht bei 9 s oder mehr');
 ok(R.mo.length>0,'Ereignisse motorPruef/motor vorhanden: '+R.mo.join(' ; '));
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
