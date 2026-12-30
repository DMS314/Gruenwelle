// Test Bahn ohne Echtzeit und Rückstau ohne Takt (22.12.2026 · 4), Fälle aus der Fahrt vom 22.12.2026 13:04
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error(a);return s.slice(i,j)};
let n=0,f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);c?n++:f++};
const T0=Date.UTC(2026,11,22,13,11,0);   // Plan 14:11:00
const code=cut('const RT_WEIT=','// Straßenbahn an der Ampel voraus')+cut('const TRAMNEAR=','// Fahrtlog (19.12.')+cut('const TRAM_AB=','// Bahn an den nächsten Ampeln')+cut('const tramW=','function tramHint')+cut('const trDm=','const trDlT=')+cut('const trWhen=','function tramRow');
const mk=(rt,now,sq=5)=>new Function('RT','now',`const Date=class extends globalThis.Date{constructor(...a){a.length?super(...a):super(now)}static now(){return now}};
const set={tram:1,bus:1,rt:1},SIM={on:false},TRAM={stops:new Map([['a',{t:1,lat:0,lon:0,n:'Theodor-Heuss-Str.',p:''}]])};let v=8;
const dist=()=>10,tramTiles=()=>{},rtWant=()=>{},isBus=()=>false,tramVia=()=>0,bahnKey=()=>'k',bahnNein=()=>false;
const nextDeps=(t,nw,a,b)=>{const r=(${T0}-nw)/1000;return r>=a&&r<=b?[{t:${T0},L:['8'],h:'Grünau-Nord',tid:'wkn8',seq:${sq},day:'D'}]:[]};
${code};return{b:tramNear({id:1,lat:0,lon:0},150),TRAM_SHOW,trWhen,trDl}`)({map:new Map(rt?[['wkn8|D',rt]]:[]),back:900,ok:now,t:0},now);
const leer=[[0,0,0,0],[31,0,0,0]],echt=[[0,0,0,0],[5,0,81,0],[31,0,81,0]];
let r=mk(leer,T0-40e3);ok('nur Platzhalter: keine Echtzeit, erwartet 60 s nach Plan',r.b&&!r.b.live&&Math.round(r.b.dt)===100);
ok('Anzeige als Uhrzeit mit „Plan“, keine Sekunden',/^\d\d:11$/.test(r.trWhen(r.b))&&/Plan</.test(r.trDl(r.b)));
r=mk(leer,T0+81e3);ok('81 s nach Plan (tatsächliche Ankunft) noch sichtbar',r.b&&r.TRAM_SHOW(r.b,0,5));
r=mk(leer,T0+160e3);ok('nach 2,5 min weg',!r.b);
r=mk(echt,T0+40e3);ok('mit Echtzeit: +81 s genau, Sekunden-Countdown',r.b.live&&Math.round(r.b.dt)===41&&/^in 40 s$/.test(r.trWhen(r.b)));
r=mk(echt,T0+125e3);ok('mit Echtzeit: 40 s nach der Zeit weg wie bisher',!r.b);
// Plan-Bahn an ihrer Starthaltestelle (Halt-Nr. 0, PR 179): nur 15 s Spielraum nach Plan, nach 30 s weg (statt 60 s / 90 s)
r=mk(leer,T0-10e3,0);ok('Start-Halt, nur Plan: erwartet 15 s nach Plan (dt 25)',r.b&&r.b.st0&&Math.round(r.b.dt)===25);
r=mk(leer,T0+40e3,0);ok('Start-Halt, 40 s nach Plan: noch da (dt −25)',!!r.b);
r=mk(leer,T0+50e3,0);ok('Start-Halt, 50 s nach Plan: weg (dt −35)',!r.b);
r=mk(leer,T0+50e3,5);ok('Zwischenhalt wie bisher: 50 s nach Plan noch da',!!r.b);
r=mk([[0,0,81,0],[31,0,81,0]],T0+50e3,0);ok('Start-Halt mit Echtzeit: unverändert (+81 s)',!!r.b&&r.b.live);
ok('„Bahn kommt“ nur mit Echtzeit',s.includes("if(!b.bus&&b.live&&/^ca\\. Grün/"));
const Q=new Function('phaseOf',cut('const Q_MAX_M=','let QS=').replace(/;let.*/,';')+cut('function queueEtaR','const qPhase=')+';return{queueEtaR,queueKnown}');
const q=(m,ph,n)=>{const M=Q(()=>ph),e=M.queueEtaR(m,n,0);return M.queueKnown(m,e,ph)};
ok('Grün noch 16 s, 14 Autos, nur nächster Wechsel bekannt → keine Zeit',!q({C:9999,G:16},{st:'g',left:16},14));
ok('Grün noch 40 s, 5 Autos → dieses Grün',q({C:9999,G:40},{st:'g',left:40},5));
ok('Rot, nächstes Grün reicht → Zeit',q({C:9999,G:40},{st:'r',left:25},11));
ok('Rot, nächstes Grün reicht nicht → keine Zeit',!q({C:9999,G:15},{st:'r',left:25},14));
ok('voller Takt wie bisher',q({C:90,G:30},{st:'g',left:5},14));
console.log(`${n} ok, ${f} Fehler`);if(f)process.exitCode=1;
