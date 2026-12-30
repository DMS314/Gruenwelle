// Ankunftszeit in der Routenkarte: node tests/t_ankunft_karte.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const i=s.indexOf('const arrClock='),j=s.indexOf('\n',i);if(i<0){console.log('FAIL arrClock fehlt');process.exit(1)}
const RD=Date;const T0=new RD(2026,11,30,21,50,0).getTime();Date.now=()=>T0;
const arrClock=new Function(s.slice(i,j)+';return arrClock')();
ok('21:50 + 7 Min = 21:57',arrClock(7*60)==='21:57');
ok('über Mitternacht: 23:55 + 10 Min = 00:05',(()=>{Date.now=()=>new RD(2026,11,30,23,55,0).getTime();return arrClock(600)==='00:05'})());
ok('Routenkarte zeigt „an <Uhrzeit>“ hinter der Strecke',/<span>\$\{fmt\(x\.total\)\}<\/span><span class="eta">an \$\{arrClock\(m\.t\)\}<\/span>/.test(s));
ok('Zeit der Karte = angezeigte Fahrzeit m.t (mit Verkehr)',/<b>\$\{fmtDur\(m\.t\)\}<\/b>/.test(s));
