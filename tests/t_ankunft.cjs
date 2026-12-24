// Ankunftsschätzung für die Bahn/Bus-Zeile (ETA_AT): node tests/t_ankunft.cjs (im Repo-Ordner)
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('const ETA_VMIN='),b=s.indexOf('const TRAM_ETA=');
let v=0,clock=1e12;Date.now=()=>clock;
eval(s.slice(a,b)+';globalThis.E={tick:vSlowTick,at:ETA_AT,get vs(){return vSlow}}');
const ok=(n,c,x)=>{console.log((c?'OK  ':'FAIL')+' '+n+' ('+x+')');if(!c)process.exitCode=1};
const run=(sp,sec)=>{for(let i=0;i<sec*2;i++){clock+=500;v=sp;E.tick()}};
v=13.9;E.tick();run(13.9,30);let e=E.at(300);ok('zügig 50 km/h, 300 m: wie bisher ca. 22 s',Math.abs(e-300/13.9)<0.5,e.toFixed(1));
run(0,5);e=E.at(200);ok('5 s Stand, 200 m: später als früher (24 s)',e>24&&e<40,e.toFixed(1));
run(0,60);e=E.at(200);ok('langer Stand, 200 m: 48 s (15 km/h Untergrenze)',Math.abs(e-200/4.2)<0.1,e.toFixed(1));
run(2,60);e=E.at(200);ok('Kriechen 7 km/h: Untergrenze gilt',Math.abs(e-200/4.2)<0.1,e.toFixed(1));
run(13.9,60);e=E.at(300);ok('wieder zügig: zurück bei ca. 22 s',Math.abs(e-300/13.9)<1.5,e.toFixed(1));
clock+=120000;v=8;E.tick();ok('nach langer Pause: Start mit aktuellem Tempo',E.vs===8,E.vs);
