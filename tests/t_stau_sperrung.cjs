// Fehlalarme bei Sperrung/Stau absichern (B5): jamPass/jamInherit/stauTitle. node tests/t_stau_sperrung.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('function jamPass('),b=s.indexOf('const sayDist='),c=s.indexOf('function stauTitle('),d=s.indexOf('// Kein Countdown mehr');
if(a<0||b<0||c<0||d<0){console.log('FAIL Codestellen nicht gefunden');process.exit(1)}
const ok=(n,x)=>{console.log((x?'OK  ':'FAIL')+' '+n);if(!x)process.exitCode=1};
// einfache ebene Geometrie: 1 Grad = 111 km, Routen als dichte Punktfolgen [lat,lon]
const M=111000,ev=[];
const dist=(p,q)=>Math.hypot((p.lat-q.lat)*M,(p.lon-q.lon)*M*0.64);
const mk=(pts)=>{const ll=pts;const cum=[0];for(let i=1;i<ll.length;i++)cum.push(cum[i-1]+dist({lat:ll[i-1][0],lon:ll[i-1][1]},{lat:ll[i][0],lon:ll[i][1]}));return{ll,cum,xy:1,ft:null}};
const snap=(R,la,lo)=>{let best={d:1e9,s:0};R.ll.forEach((p,i)=>{const dd=dist({lat:la,lon:lo},{lat:p[0],lon:p[1]});if(dd<best.d)best={d:dd,s:R.cum[i]}});return best};
const routeAt=(R,sx)=>{let i=0;while(i<R.cum.length-1&&R.cum[i]<sx)i++;return{lat:R.ll[i][0],lon:R.ll[i][1]}};
const bearing=(p,q)=>(Math.atan2((q.lon-p.lon)*0.64,q.lat-p.lat)*180/Math.PI+360)%360;
const adiff=(x,y)=>((x-y+540)%360)-180;
const fmt=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km';
const tripEv=(...x)=>ev.push(x);
eval(s.slice(a,b)+s.slice(c,d)+';globalThis.T={jamPass,jamInherit,stauTitle}');
const line=(lat0,lon,n,step)=>Array.from({length:n},(_,i)=>[lat0+i*step,lon]);   // Nord-Süd-Straße, step ~ 11 m
const R=mk(line(51.30,12.40,100,1e-4)),jamPts=line(51.304,12.40,10,1e-4).map(([la,lo])=>[lo,la]);
const jam={pts:jamPts,ex:600,exT:600,cl:1,s0:400,cs:400};
const J=[jam];
const same=mk(line(51.30,12.40,100,1e-4));
T.jamInherit(same,J,R);ok('Kandidat durch dieselbe Sperrung erbt Zeit und Abschnitt',same.ft&&same.ft.extra===600&&same.ft.jams.length===1&&same.ft.cl===1&&ev.length===1);
const opp=mk(line(51.30,12.40,100,1e-4).reverse());T.jamInherit(opp,J,R);ok('Gegenrichtung erbt nicht (einseitige Sperrung)',!opp.ft);
const far=mk(line(51.30,12.4006,100,1e-4));T.jamInherit(far,J,R);ok('Parallelstraße 40 m weiter erbt nicht',!far.ft);
const know=mk(line(51.30,12.40,100,1e-4));know.ft={extra:600,exT:600,cl:1,jams:[{pts:jamPts}]};T.jamInherit(know,J,R);ok('Kandidat kennt Sperrung schon: nichts doppelt',know.ft.extra===600&&know.ft.jams.length===1);
T.jamInherit(R,J,R);ok('laufende Route erbt von sich selbst nichts',!R.ft);
ok('Titel Stau',T.stauTitle(800,5,{cl:false})==='Stau in 800 m · +5 Min');
ok('Titel Sperrung ohne Stauzeit',/^Sperrung in [^·]*$/.test(T.stauTitle(800,10,{cl:true,first:true,minT:0})));
ok('Titel Sperrung mit Stauzeit',/Sperrung in .* · Stau \+3 Min/.test(T.stauTitle(800,10,{cl:true,first:true,minT:3})));
ok('Titel Stau, danach Sperrung',/^Stau in .* · \+1 Min · danach Sperrung$/.test(T.stauTitle(800,10,{cl:true,first:false,minT:0})));
// Sperrung mit Ortsangabe auf der Routenkarte (24.12.2026)
{const s2=require('fs').readFileSync('index.html','utf8');const okk=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
okk('Sperrstelle (Straße) wird je Route erfasst und angezeigt',/clAt\.push\(s\)/.test(s2)&&/fclN:/.test(s2)&&/Sperrung laut TomTom\$\{m\.fclN/.test(s2))}
{const s3=require('fs').readFileSync('index.html','utf8');console.log((/tripEv\('sperrung',i,R\.ft\.cl/.test(s3)?'OK  ':'FAIL')+' Lage der TomTom-Sperrung je Route im Fahrtprotokoll (Ereignis „sperrung“)');if(!/tripEv\('sperrung',i,R\.ft\.cl/.test(s3))process.exitCode=1}
