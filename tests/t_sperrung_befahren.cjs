// Befahrene Stadt-Vollsperrung wird 14 Tage ignoriert: node tests/t_sperrung_befahren.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,x)=>{console.log((x?'OK  ':'FAIL')+' '+n);if(!x)process.exitCode=1};
const a=s.indexOf('const WKOK_MS='),b=s.indexOf('let CLSEEN=[];');
if(a<0||b<a){console.log('FAIL Code nicht gefunden');process.exit(1)}
const RAD=Math.PI/180,LS={get:(k,d)=>d,set(){}},ev=[];let v=11,SIM={on:false};const tripEv=(...x)=>ev.push(x);
const W={id:'lz-1',src:'leipzig',blocked:true,title:'Sperrung: Teststraße',poly:[[12.40,51.30],[12.4006,51.30],[12.4006,51.3003],[12.40,51.3003],[12.40,51.30]]};
const E1={id:'lz-2',src:'leipzig',blocked:true,dirs:[{d:90}],title:'Einseitig',poly:W.poly};
let WORKS_ALL=[W,E1],WORKS=[...WORKS_ALL],drawn=0;const drawWorks=()=>drawn++;
const workOn=w=>!(typeof wkOk==='function'&&wkOk(w));
const cA=s.indexOf('function cityClosurePts('),cB=s.indexOf('\n',cA);
eval(s.slice(cA,cB)+';'+s.slice(a,b)+';globalThis.T={wkPass,wkOk,cityClosurePts,get WORKS(){return WORKS}}');
const on=(i)=>({lat:51.30015,lon:12.4001+i*1e-5,acc:5});
T.wkPass(on(0));T.wkPass(on(1));ok('nach 2 Messungen noch gesperrt',!T.wkOk(W));
T.wkPass(on(2));ok('nach 3 zügigen Messungen als befahren gemerkt',T.wkOk(W)&&ev.length===1&&ev[0][1]==='stadt');
ok('Sperrung fällt aus der Liste, Karte neu gezeichnet',!T.WORKS.includes(W)&&drawn===1);
ok('B5: gelernte Sperrung liefert keine Stützpunkte mehr für die TomTom-Bestätigung (cityClosurePts), einseitige schon',T.cityClosurePts().length===E1.poly.length);
ok('einseitige Sperrung bleibt',T.WORKS.includes(E1)&&!T.wkOk(E1));
// langsam / daneben / Simulation
WORKS=[...WORKS_ALL];const W2={...W,id:'lz-3'};WORKS.push(W2);v=3;for(let i=0;i<5;i++)T.wkPass(on(i));ok('langsam (11 km/h) zählt nicht',!T.wkOk(W2));
v=11;for(let i=0;i<5;i++)T.wkPass({lat:51.3010,lon:12.4001,acc:5});ok('daneben zählt nicht',!T.wkOk(W2));
for(let i=0;i<2;i++)T.wkPass(on(i));T.wkPass({lat:51.3010,lon:12.4001,acc:5});T.wkPass(on(3));T.wkPass(on(4));ok('unterbrochene Durchfahrt setzt Zähler zurück',!T.wkOk(W2));
SIM.on=true;for(let i=0;i<5;i++)T.wkPass(on(i));ok('Simulation zählt nicht',!T.wkOk(W2));
ok('workOn blendet gemerkte aus',s.includes("typeof wkOk==='function'&&wkOk(w)"));
