// Wenden als Hinweis auf ein Hindernis (wendeCheck): node tests/t_wende.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('let WENDE=[],SPD=[]'),b=s.indexOf('function updateNav(p)');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
if(a<0||b<0){console.log('FAIL Codestellen nicht gefunden');process.exit(1)}
let heading=0,v=10,ev=[],toasts=0,now=1e12;Date.now=()=>now;
const adiff=(x,y)=>((x-y+540)%360)-180,routeAt=(R,sx)=>({lat:51+sx/111000,lon:12}),tripEv=(...x)=>ev.push(x),toast=()=>toasts++;
eval(s.slice(a,b)+';globalThis.W={chk:wendeCheck,get list(){return WENDE},spd:SPD}');
const mkR=(o={})=>({total:5000,s:1000,t0:now-60e3,wendeDone:0,...o});
const fill=kmh=>{W.spd.length=0;for(let t=10;t<=100;t+=10)W.spd.push([t,kmh/3.6])};
const P={t:101};
fill(40);let r=W.chk(mkR(),P,180);ok('gegen die Route, neue Route (<5 Min): Hinweis, 300 m gesperrt',r&&r.pts.length>=9&&r.block&&W.list.length===1);
W.list.length=0;heading=180;r=W.chk(mkR(),P,180);ok('in Routenrichtung: nichts',r===null);
heading=0;fill(40);r=W.chk(mkR({t0:now-10*60e3}),P,180);ok('alte Route, zügig (40 km/h): nichts',r===null);
fill(5);r=W.chk(mkR({t0:now-10*60e3}),P,180);ok('alte Route, stockend (5 km/h): Hinweis',!!r);
v=1;fill(5);r=W.chk(mkR(),P,180);ok('im Stand (<2,5 m/s): nichts',r===null);v=10;
r=W.chk(mkR({total:1400}),P,180);ok('weniger als 600 m bis Ziel: nichts',r===null);
const R2=mkR();W.chk(R2,P,180);ok('nur einmal je Route',W.chk(R2,P,180)===null);
ok('Sperrstrecke endet 150 m vor dem Ziel',(()=>{W.list.length=0;const R=mkR({total:1500,s:100});const x=W.chk(R,P,180);if(!x)return false;const m=Math.max(...x.pts.map(p=>(p[1]-51)*111000));return m<=1500-150+1})());
