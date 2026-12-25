// Messung TomTom gegen echte Fahrt: segLog schreibt je 100 m "seg" und Halte ab 4 s "segHalt". node tests/t_abschnittslog.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('function segLog('),b=s.indexOf('function updateNav(');
const ok=(n,x)=>{console.log((x?'OK  ':'FAIL')+' '+n);if(!x)process.exitCode=1};
if(a<0||b<a){console.log('FAIL segLog nicht gefunden');process.exit(1)}
let ev=[],SIM={on:false},TRIP={},v=10;const tripEv=(...x)=>ev.push(x);
eval(s.slice(a,b)+';globalThis.segLog=segLog');
const R={offN:0,s:0,ft:{prof:'4012233x0'.padEnd(20,'x')}};
// Fahrt: 0..100 m in 10 s bei 10 m/s, dann 100..200 m mit 6 s Stand bei 150 m
let t=0;const step=(dv,ds)=>{t+=1;v=dv;R.s+=ds;segLog(R,{t})};
step(10,0);for(let i=0;i<10;i++)step(10,10);          // erreicht 100 m
for(let i=0;i<4;i++)step(10,5);                       // bis 120 m
for(let i=0;i<6;i++)step(0,0);                        // 6 s Stand bei 120 m
for(let i=0;i<8;i++)step(10,10);                      // bis 200 m
const seg=ev.filter(e=>e[0]==='seg'),hl=ev.filter(e=>e[0]==='segHalt');
ok('Abschnitt 0 gemeldet mit TomTom-Wert',seg[0]&&seg[0][1]===0&&seg[0][2]==='40'&&seg[0][3]>=9&&seg[0][4]===0);
ok('Abschnitt 1 mit 6 s Stand',seg[1]&&seg[1][1]===1&&seg[1][4]===6);
ok('Halt als eigenes Ereignis (Meter, Sekunden)',hl.length===1&&hl[0][1]===120&&hl[0][2]>=6);
ev=[];R.offN=2;step(10,10);ok('abseits der Route nichts',!ev.length);R.offN=0;
SIM.on=true;ev=[];R.s+=100;step(10,0);R.s+=100;step(10,0);ok('Simulation nichts',!ev.length);SIM.on=false;
const f0=ev.length;TRIP=null;R.s+=100;step(10,0);ok('ohne laufende Fahrt nichts',ev.length===f0);
ok('Quelltext: flowRoute liefert prof',/prof}}/.test(s)&&/const PR=\[\]/.test(s));
