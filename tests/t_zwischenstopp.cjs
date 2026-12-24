// Zwischenstopp (F7): node tests/t_zwischenstopp.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const a=s.indexOf('var VIAPICK=null'),b=s.indexOf('async function shareEta()');if(a<0||b<0){console.log('FAIL Code fehlt');process.exit(1)}
// --- statische Prüfungen: Stopp bleibt bei Neuberechnung, Stau-Umfahrung und Fortsetzen erhalten
ok('reroute behält NAV.final',/const d=NAV\.dest,fin=NAV\.final,f2=NAV\.fin2;[\s\S]{0,400}NAV\.dest=d;NAV\.final=fin;NAV\.fin2=f2;/.test(s));
ok('Stau-Umfahrung (stauTake) behält NAV.final',/o\.R\.dest,fin=o\.R\.final,f2=o\.R\.fin2;[\s\S]{0,300}NAV\.final=fin;NAV\.fin2=f2;/.test(s));
ok('Fortsetzen nach Neustart merkt den Stopp',/fin:NAV\.final\|\|null/.test(s)&&/if\(r\.fin\)R\.final=r\.fin/.test(s));
ok('Ankunft am Stopp führt weiter, statt die Fahrt zu beenden',/function arrived\(said,title\)\{if\(NAV&&NAV\.final\)\{viaSwitch\(NAV,NAV\.final,null,/.test(s));
// --- Ablauf mit Attrappen
const log=[],T={};let NAV=null,cur={lat:51,lon:12},v=10,heading=0,appr=1,calls=[],now=1e12;Date.now=()=>now;
const $=id=>(T[id]=T[id]||{textContent:'',classList:{remove(){},add(){}},onclick:null}),document={querySelector:()=>({textContent:'Wohin?'})};
const announce=(k,t)=>log.push(['say',t]),toast=t=>log.push(['toast',t]),tripEv=(...x)=>log.push(['ev',...x]);
const parkingDest=async d=>({...d,parked:1}),computeOnRoute=()=>{},drawRoute=()=>{},navMark=()=>{},loadRouteSignals=()=>{},updateNav=()=>{},renderNav=()=>{},closeSheets=()=>{};
const rankRoutes=l=>({fast:l[0]}),mkR=(name,dur)=>({dest:{name},duration:dur,total:dur*10,s:0,crit:'fast',ll:[]});
const routeCandsFlow=async(p,t,o)=>{calls.push(t.name+(t.parked?'*':''));if(t.name==='OFFLINE')throw new Error('x');return{list:[mkR(t.name,600)],L:[]}};
const routeCands=async(p,t)=>({list:[mkR(t.name,900),mkR(t.name,1200)]});
const preview=(d,via)=>log.push(['preview',d.name,via&&via.name]);
eval(s.slice(a,b)+';globalThis.V={viaSwitch,viaPicked,viaLeg2,etaText,goDest,viaPickMode,set pvd(x){PVD=x},setNav(x){NAV=x},get nav(){return NAV}}');
(async()=>{
 const ziel={name:'Ziel'},stopp={name:'Bäcker',lat:1,lon:2};
 // 1) Stopp unterwegs hinzufügen
 const R0=mkR('Ziel',1000);R0.dest=ziel;V.setNav(R0);
 await V.viaSwitch(R0,stopp,ziel,'Zwischenstopp hinzugefügt');
 ok('Stopp unterwegs: neue Route zum Stopp, Ziel gemerkt',V.nav!==R0&&V.nav.dest.name==='Bäcker'&&V.nav.final.name==='Ziel'&&calls.join()==='Bäcker');
 await V.viaLeg2(V.nav);ok('zweite Etappe geschätzt (kürzeste, 900 s)',V.nav.fin2&&V.nav.fin2.duration===900);
 // 2) Ankunftszeit am Ziel = Stopp + Pause + zweite Etappe
 const R=V.nav;R.s=0;const t1=V.etaText(R,now),t2=V.etaText({...R,final:null},now);
 const hm=x=>x.match(/um (\d\d):(\d\d)/),m1=hm(t1),m2=hm(t2);const diff=((+m1[1]*60+ +m1[2])-(+m2[1]*60+ +m2[2])+1440)%1440;
 ok('Ankunft senden: nennt das Ziel, nicht den Stopp',/bei Ziel\./.test(t1)&&/bei Bäcker\./.test(t2));
 ok('Ankunft senden: Zeit = Stopp + 5 Min Pause + 15 Min zweite Etappe (±1 Min)',Math.abs(diff-20)<=1,diff+' Min später');
 // 3) Ankunft am Stopp → Weiterfahrt zum Ziel (mit Parkplatz-Zuordnung), Stopp danach weg
 now+=9000;calls.length=0;await V.viaSwitch(V.nav,V.nav.final,null,'Zwischenstopp erreicht. Weiter zum Ziel');
 ok('Weiterfahrt: Route zum Ziel, kein Stopp mehr',V.nav.dest.name==='Ziel'&&!V.nav.final&&calls.join()==='Ziel*');
 ok('Ansage Zwischenstopp erreicht',log.some(x=>x[0]==='say'&&/Zwischenstopp erreicht/.test(x[1])));
 // 4) Stopp entfernen unterwegs
 now+=9000;await V.viaSwitch(V.nav,stopp,ziel,'x');now+=9000;calls.length=0;
 await V.viaSwitch(V.nav,V.nav.final,null,'Zwischenstopp entfernt');ok('Stopp entfernen: direkt zum Ziel',V.nav.dest.name==='Ziel'&&!V.nav.final);
 // 5) Fehlschlag (kein Netz): alte Route bleibt, Wiederholung erst nach 8 s
 now+=9000;const R5=V.nav;await V.viaSwitch(R5,{name:'OFFLINE'},ziel,'x');ok('ohne Netz: alte Route bleibt',V.nav===R5&&!R5.viaBusy);
 const n=calls.length;await V.viaSwitch(R5,{name:'OFFLINE'},ziel,'x');ok('keine Dauerschleife (Sperre 8 s)',calls.length===n);
 // 6) Suche wählt den Stopp statt eines neuen Ziels
 log.length=0;V.pvd={dest:ziel,via:null};
 ok('Suche ohne Stoppmodus: normale Vorschau',(V.goDest({name:'X',lat:1,lon:1}),log.some(x=>x[0]==='preview'&&x[1]==='X'&&!x[2])));
 log.length=0;V.viaPickMode('pv');V.goDest({name:'Tankstelle',lat:3,lon:4});
 ok('Suche im Stoppmodus (Vorschau): Vorschau zum Ziel mit Stopp',log.some(x=>x[0]==='preview'&&x[1]==='Ziel'&&x[2]==='Tankstelle'));
 log.length=0;V.goDest({name:'Y',lat:1,lon:1});ok('Stoppmodus gilt nur einmal',log.some(x=>x[0]==='preview'&&x[1]==='Y'&&!x[2]));
})();
