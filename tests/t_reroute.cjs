// Neuberechnung bei Fehlschlag: Rückmeldung statt Dauerschleife (node tests/t_reroute.cjs)
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const i=s.indexOf('async function reroute(p)'),j=s.indexOf('const lf=t=>',i),f=s.slice(i,j);
ok('Fehlschlag zählt mit und verzögert den nächsten Versuch',/rrFail=\(NAV\.rrFail\|\|0\)\+1;NAV\.last=p\.t\+Math\.min\(48,8\*\(NAV\.rrFail-1\)\)/.test(f));
ok('Ansage "Route wird neu berechnet" nur beim ersten Versuch',/if\(!NAV\.rrFail\)announce\('reroute'/.test(f));
ok('Anzeige nennt den Fehlschlag',/R\.rrFail\?'Keine neue Route gefunden/.test(s));
// Ablauf nachgestellt
let calls=[],NAV={last:0,dest:1,crit:'fast',offN:3,steps:[]},rerouting=false,said=0,txt='',ev=[];
const announce=()=>said++,$=()=>({set textContent(x){txt=x}}),tripEv=(...a)=>ev.push(a),renderNav=()=>{},v=0,heading=null;
const routeCandsFlow=async()=>{throw new Error('offline')};
eval(f.replace('async function reroute','globalThis.reroute=async function reroute'));
(async()=>{let t=100;const times=[];for(let k=0;k<4;k++){await reroute({t});times.push(NAV.last-t);t=NAV.last+13}
 ok('Wartezeit wächst 0/8/16/24 s: '+times.join(','),times.join()==='0,8,16,24');ok('nur eine Ansage',said===1);ok('Fehler im Fahrtprotokoll',ev.filter(e=>e[1]==='fehlgeschlagen').length===4)})();
