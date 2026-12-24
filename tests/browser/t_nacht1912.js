// Test 19.12.2026: Wartezeit-Spanne auch nachts, „Grün in 9998 s“ abgefangen, lsa_near-Wiederholung, Rohmeldung der Echtzeit im Fahrtprotokoll. Aufruf: node t_nacht1912.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({timezoneId:'Europe/Berlin',locale:'de-DE'});const pg=await ctx.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));let nCalls=0;
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/rest\/v1\/rpc\/lsa_near/.test(u.pathname)){nCalls++;if(nCalls===1)return r.fulfill({status:500,json:{message:'canceling statement due to statement timeout'}});return r.fulfill({json:{now:Date.now(),pub:null,updated:0,signals:[]}})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);if(errs.length)console.log('Seitenfehler:',errs);
 const R=await pg.evaluate(()=>{const G=__gw;const T=Date.UTC(2026,11,19,4,3,0)/1000;const W=[10,14,20,25,28,33,38,41,47,52,58,60],r=[];for(let k=0;k<12;k++){const x=T-(1+k)*86400-(k*97)%1200;r.push([x-W[k],x])}
  G.own.setOBS({'1_0':{g:r.map(a=>a[1]),p:[],q:[],r}});return{sp:G.own.waitSpan('1_0',T,0)}});
 ok(R.sp&&R.sp.n>=6&&R.sp.lo>=5&&R.sp.hi<=100,'Nacht-Spanne aus Nacht-Halten '+JSON.stringify(R.sp));
 const src=fs.readFileSync(repo+'/index.html','utf8');
 ok(/Nachts verkehrsabhängig[^`]*`[^;]*falls Rot: meist|falls Rot: meist[^;]*\$\{wzTxt/.test(src)&&/m\.offN\|\|\(m\.ok&&m\.city&&!m\.cspan\)\?null:waitSpan/.test(src),'Spanne auch für unkN/irrN verdrahtet (offN ausgenommen)');
 ok(/b\.raw/.test(src)&&/rraw=\[/.test(src),'Rohmeldung im bahn-Ereignis');
 await pg.evaluate(()=>__gw.own.cityFetch({lat:51.34,lon:12.38}));await pg.waitForTimeout(3500);
 // lsa_near: erster Abruf 500 → App wiederholt nach 1,5 s
 await pg.evaluate(()=>{for(let i=0;i<3;i++)__gw.onFix({coords:{latitude:51.34+i*1e-4,longitude:12.38,accuracy:5,speed:8,heading:0},timestamp:Date.now()+i*1000})});await pg.waitForTimeout(5000);
 ok(nCalls>=2,'lsa_near nach Fehler wiederholt (Aufrufe: '+nCalls+')');
 // 9998 s: Stadt-Gruppe mit sehr kurzem Grünfenster, Zeit knapp nach Fensterende
 const R2=await pg.evaluate(()=>{const G=__gw;G.ft.set.share=0;G.setOpt('city',1);const out=[];let NOW=Date.UTC(2026,11,19,5,0,0);Date.now=()=>NOW;const T=NOW/1000;const LAT=51.36,LON=12.40;
  G.addSig(2,LAT,LON+0.001);G.own.CQ.set('8001',{n:100,ok:50,sn:60,s3:50,s10:55,zn:0,z3:0,z10:0});
  const gs={b:T,e:T+240,v:[0,0,30,1,31,0]};
  const sl={grp:'8001',anl:'80',name:'Test',lat:LAT-16/111200,lon:LON+0.001,brg:2,lanes:2,turns:'s',state:'wait',cycle:240,base:T*1000,end:(T+240)*1000,v:gs.v};
  G.setCity([sl],new Date(T*1000).toISOString(),LAT,LON+0.001);
  let t=T+1;for(let k=0;k<70;k++){NOW=(T+25+k*.25)*1000;G.onFix({coords:{latitude:LAT-8/111200,longitude:LON+0.001,accuracy:5,speed:0,heading:0},timestamp:NOW});out.push(document.getElementById('cd').textContent)}
  return out});
 const big=R2.filter(x=>/\d{4,}/.test(x));
 ok(big.length===0,'keine Anzeige mit 4-stelliger Sekundenzahl '+JSON.stringify([...new Set(R2)].slice(0,8)));
 if(errs.length)ok(false,'Seitenfehler: '+errs.join('; '));
 await b.close()})();
