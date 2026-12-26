// Verkehrsberechnung auf der Route (Ruckeln 26.12.2026): gedrosselt, nur Linien nahe der Route, in Häppchen, Ergebnis wie vorher (node tests/t_flow_ruckeln.cjs)
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const a=s.indexOf('function frClass('),b=s.indexOf('// Animation: helle Striche wandern');const code=s.slice(a,b);
const RAD=Math.PI/180,bearing=(p,q)=>{const y=Math.sin((q.lon-p.lon)*RAD)*Math.cos(q.lat*RAD),x=Math.cos(p.lat*RAD)*Math.sin(q.lat*RAD)-Math.sin(p.lat*RAD)*Math.cos(q.lat*RAD)*Math.cos((q.lon-p.lon)*RAD);return(Math.atan2(y,x)/RAD+360)%360};
function mk(feats){const L={src:[],q:0,ev:[],yields:0};
 // Route: 6,5 km nach Norden bei lon 12.40, Punkte alle 50 m
 const ll=[],cum=[];for(let i=0;i<=130;i++){ll.push([51.30+i*0.00045,12.40]);cum.push(i*50)}
 const R={ll,cum,total:cum[cum.length-1],s:0,off:0,offN:0};
 const map={getLayer:()=>true,getSource:()=>true,setFilter(){},setPaintProperty(){},querySourceFeatures(){L.q++;return feats}};
 const ctx={RAD,bearing,NAV:R,flowOn:()=>true,mapReady:true,map,EMPTY:{},FR:{t:0,on:false,tick:0,ph:[0,0,0,0]},src:(id,fc)=>L.src.push([id,fc]),tripEv:(...x)=>L.ev.push(x),performance,Date,Math,setTimeout:(f,ms)=>{L.yields++;return setTimeout(f,ms)},
  routeAt:(R,s)=>{const i=Math.min(R.ll.length-2,Math.floor(s/50)),u=(s-i*50)/50;return{lat:R.ll[i][0]+(R.ll[i+1][0]-R.ll[i][0])*u,lon:R.ll[i][1]}}};
 vm.createContext(ctx);vm.runInContext(code+';this.flowOnRoute=flowOnRoute;this.flowRun=flowRun',ctx);return{ctx,L,R}}
const line=(la,lo,n,lvl)=>({properties:{traffic_level:lvl},geometry:{type:'LineString',coordinates:Array.from({length:n},(_,k)=>[lo+k*0.00005,la+k*0.00004])}});
const near=[],far=[];for(let i=0;i<40;i++)near.push({properties:{traffic_level:0.1},geometry:{type:'LineString',coordinates:[[12.40,51.30+i*0.0006],[12.40,51.30+i*0.0006+0.0005]]}});
for(let i=0;i<3000;i++)far.push(line(51.25+Math.random()*0.02,12.2+Math.random()*0.05,8,0.9));
(async()=>{
 let t=mk([...near,...far]);t.ctx.flowOnRoute();await new Promise(r=>setTimeout(r,150));
 ok('erster Lauf: Ergebnis geschrieben',t.L.src.length===1&&t.L.src[0][0]==='flowRoute');
 const fc=t.L.src[0][1];ok('Ergebnis: Route als „fließend“-Klasse 3 (Level 0,1) erkannt',fc.features.length>=1&&fc.features.every(f=>f.properties.c===3));
 ok('weit abseits liegende Linien kommen nicht ins Ergebnis',!fc.features.some(f=>f.properties.c===0));
 t.ctx.flowOnRoute();await new Promise(r=>setTimeout(r,50));ok('sofort wieder: kein neuer Lauf',t.L.q===1);
 t.ctx.FR.t-=5000;t.ctx.flowOnRoute();await new Promise(r=>setTimeout(r,50));ok('nach 5 s ohne Bewegung und ohne neue Kacheln: kein Lauf',t.L.q===1);
 t.ctx.FR.dirty=true;t.ctx.flowOnRoute();await new Promise(r=>setTimeout(r,150));ok('neue Kacheln (dirty) nach 4 s: Lauf',t.L.q===2);
 t.ctx.FR.t-=5000;t.ctx.NAV.s=450;t.ctx.flowOnRoute();await new Promise(r=>setTimeout(r,150));ok('450 m weiter: Lauf',t.L.q===3);
 t.ctx.FR.t-=21000;t.ctx.flowOnRoute();await new Promise(r=>setTimeout(r,150));ok('nach 21 s: Lauf auch ohne Bewegung',t.L.q===4);
 t.ctx.flowOnRoute(true);t.ctx.flowOnRoute(true);await new Promise(r=>setTimeout(r,200));ok('erzwungen: läuft sofort (zweimal erzwungen = zwei Läufe)',t.L.q===6&&t.L.src.length===6);
 // viel Arbeit wird in Häppchen verteilt
 const big=[];for(let i=0;i<60000;i++)big.push(line(51.30+Math.random()*0.06,12.39+Math.random()*0.02,10,Math.random()));
 t=mk(big);t.ctx.flowOnRoute();await new Promise(r=>setTimeout(r,2500));ok('60 000 Linien: in Häppchen verteilt ('+t.L.yields+' Pausen) und fertig',t.L.yields>=5&&t.L.src.length===1);
 t.ctx.FR.t-=30000;t.ctx.flowOnRoute(true);await new Promise(r=>setTimeout(r,5));t.ctx.flowOnRoute(true);await new Promise(r=>setTimeout(r,3000));ok('zweimal erzwungen mitten in großer Arbeit: der überholte Lauf bricht ab, ein Ergebnis mehr',t.L.src.length===2);
 // keine Navigation: Ebene leer, kein Lauf
 t=mk(near);t.ctx.NAV=null;t.ctx.FR.on=true;t.ctx.flowOnRoute();ok('ohne Navigation: Route wird geleert, kein Lauf',t.L.q===0&&t.L.src.length===1);
})();
