// Nachts kürzere Fahrzeit (ETA_NACHT) in timeAdj: node tests/t_nacht_eta.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,x)=>{console.log((x?'OK  ':'FAIL')+' '+n);if(!x)process.exitCode=1};
const a=s.indexOf('const ETA_NACHT='),b=s.indexOf('async function routeCands(');
if(a<0||b<a){console.log('FAIL Codestelle fehlt');process.exit(1)}
const sn=s.indexOf('const sigNight='),sne=s.indexOf('\n',sn);
let NOW=0;const RD=Date;
const TF0=1.2,cityPt=()=>true,routeAt=()=>({lat:0,lon:0});
eval(s.slice(sn,sne)+';'+s.slice(a,b)+';globalThis.T={timeAdj,ETA_NACHT}');
const mk=()=>({steps:[{s:0,st:{distance:1000,duration:100}},{s:1000,st:{distance:1000,duration:100}}],duration:200,total:2000});
const at=(y,mo,d,h)=>{Date.now=()=>new RD(y,mo,d,h,0,0).getTime()};
at(2026,11,30,12);let R=T.timeAdj(mk(),1.2);ok('Dienstag 12 Uhr: unverändert',R.duration===200&&R.tNf===1);
at(2026,11,30,23);R=T.timeAdj(mk(),1.2);ok('Dienstag 23 Uhr: ×0,8',Math.abs(R.duration-160)<1e-6&&R.tNf===0.8&&R.steps[0].st.duration===80);
at(2026,11,30,3);R=T.timeAdj(mk(),1.2);ok('3 Uhr nachts: ×0,8',Math.abs(R.duration-160)<1e-6);
at(2026,11,30,6);R=T.timeAdj(mk(),1.2);ok('6 Uhr (werktags schon Tag): unverändert',R.duration===200);
at(2026,11,26,7);R=T.timeAdj(mk(),1.2);ok('Samstag 7 Uhr: ×0,8',Math.abs(R.duration-160)<1e-6);
at(2026,11,30,23);R=T.timeAdj(mk(),1.2);const d=R.duration;T.timeAdj(R,1.2);ok('zweiter Aufruf ändert nichts',R.duration===d);
Date.now=()=>RD.now();
ok('Protokoll „ankunft“: Start merkt angezeigte Fahrzeit, Ankunft schreibt Ereignis, Neuberechnungen werden gezählt',/navEta0=Math\.round\(tT\(R\)\)/.test(s)&&/tripEv\('ankunft',navEta0,Math\.round\(dur\/1000\),navRR,navNf/.test(s)&&/r\.crit=crit;navRR\+\+;/.test(s));
