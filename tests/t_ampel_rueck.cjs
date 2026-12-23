// Test Ampel-Rückfragen (20.12.2026 · 4): Logik aus index.html mit Attrappen
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('fehlt: '+a);return s.slice(i,j)};
const code=cut('// Rückfrage-Leiste allgemein','const BQ_NACH=')+cut('// ---------- Ampel-Rückfragen','function finalizeAppr(a,t){');
let n=0,f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);c?n++:f++};
const store={},els={},calls=[],evs=[],said=[],timers=[];
const ctx=`
const LS={get:(k,d)=>store[k]??d,set:(k,x)=>{store[k]=x}};
const $=id=>els[id]||(els[id]={textContent:'',innerHTML:'',classList:{s:new Set(),add(c){this.s.add(c)},remove(c){this.s.delete(c)},contains(c){return this.s.has(c)}}});
const esc=x=>String(x??''),say=t=>said.push(t),tripEv=(...x)=>evs.push(x),rpc=(fn,p)=>{calls.push([fn,p]);return Promise.resolve()};
const set={share:1},SIM={on:false};let v=0,PEND=[];const drive={aus:1,green:0};const HITS={n:5,ok:2,an:1,aok:0,d:[1,-8.5]};
const saveObs=()=>{},renderStats=()=>{},renderLearn=()=>{},hitInfo=()=>{},toSrv=x=>x+100;
const setTimeout=fn=>timers.push(fn),setInterval=()=>{},tripEvL=tripEv,toast=()=>{},closeSheets=()=>{},NAV=null,TRIP=null,watch=null,SIG=new Map(),AMPQ=null,OBS={};
${code}
return {frage,frageAntwort,ampFrageMerk,ampFrageTick,nachtAusBek,setV:x=>{v=x},setPend:x=>{PEND=x},getPend:()=>PEND,drive,HITS,getAQP:()=>AQP,setAt:x=>{AQP.at=x}};`;
const M=new Function('store','els','calls','evs','said','timers',ctx)(store,els,calls,evs,said,timers);
const btn=()=>[...els.bQb.innerHTML.matchAll(/data-bq="(\w+)"/g)].map(m=>m[1]).join(',');
// Nacht
const oN={g:[],p:[],r:[]},aN={id:5,key:'5_3',nacht:'unbekannt',stopT:null};
M.ampFrageMerk(aN,oN,1000);ok('Nacht-Durchfahrt gemerkt',M.getAQP()&&M.getAQP().art==='nacht');
M.setV(10);M.setAt(Date.now()-20000);M.ampFrageTick();ok('fahrend → keine Frage',!els.bQ||!els.bQ.classList.contains('on'));
M.setV(0);M.setAt(Date.now()-2000);M.ampFrageTick();ok('zu früh → keine Frage',!els.bQ||!els.bQ.classList.contains('on'));
M.setAt(Date.now()-30000);M.ampFrageTick();ok('im Stand → Frage „war sie aus?“',els.bQ.classList.contains('on')&&/war sie aus\?/.test(els.bQt.textContent)&&btn()==='aus,an'&&!M.getAQP());
M.frageAntwort('an');ok('War an → zählt als Grün und wird gelernt',M.drive.aus===0&&M.drive.green===1&&oN.p[0]===1000&&aN.nacht===null);
ok('Antwort an Server',calls[0][0]==='add_ampel_rueck'&&calls[0][1].p.art==='nacht'&&calls[0][1].p.antwort==='an');
const aN2={id:6,key:'6_1',nacht:'unbekannt'};M.ampFrageMerk(aN2,{g:[],p:[],r:[]},2000);M.setAt(Date.now()-30000);M.ampFrageTick();M.frageAntwort('aus');
ok('War aus → Ampel nachts als aus gemerkt',M.nachtAusBek('6_1')&&store.gw_nacht_aus.length===1&&!M.nachtAusBek('5_3'));
// Halt
const r0=[90,99.5],oH={g:[50,100],p:[],r:[[40,49.5],r0]},aH={id:7,key:'7_0',full:1,hit:{art:'halt',ok:false,abw:-8.5},pred:{adv:1}};
M.setPend([{sig:7,sec:0,kind:'g',t:200},{sig:7,sec:0,kind:'r',t:190,t2:199.5},{sig:7,sec:0,kind:'g',t:150}]);
M.ampFrageMerk(aH,oH,100);ok('Halt mit Fehlprognose gemerkt',M.getAQP().art==='halt'&&M.getAQP().gs===100);
M.setAt(Date.now()-40000);M.ampFrageTick();ok('Frage „bei Grün losgefahren?“',/bei Grün losgefahren\?/.test(els.bQt.textContent)&&btn()==='ja,spaet');
M.frageAntwort('spaet');
ok('Nein, später → Grünbeginn und Rot aus dem Lernen',oH.g.join()==='50'&&oH.r.length===1&&oH.r[0][0]===40);
ok('… und aus der Sende-Warteschlange',M.getPend().length===1&&M.getPend()[0].t===150);
ok('… Fehlprognose zählt nicht',M.HITS.n===4&&M.HITS.an===0&&M.HITS.d.join()==='1');
const aH2={id:8,key:'8_0',full:1,hit:{art:'halt',ok:true,abw:2}};M.ampFrageMerk(aH2,{g:[1],p:[],r:[[0,.5]]},1);ok('Prognose stimmte → keine Frage',M.getAQP()===null);
const aH3={id:9,key:'9_0',full:1,hit:{art:'halt',ok:false,abw:9}};M.ampFrageMerk(aH3,{g:[1],p:[],r:[[0,.5]]},1);M.setAt(Date.now()-200000);M.ampFrageTick();
ok('nach 3 min verfallen',M.getAQP()===null&&evs.some(e=>e[0]==='ampelFrage'&&e[4]==='verfallen'));
// Vorrang: offene Frage blockiert
M.frage('Bahn 3 gekommen?',[['kam','Kam']],()=>{},20000);M.ampFrageMerk({id:10,key:'10_0',nacht:'aus'},{g:[],p:[],r:[]},5);M.setAt(Date.now()-30000);M.ampFrageTick();
ok('Bahn-Frage offen → Ampel-Frage wartet',M.getAQP()!==null&&/Bahn 3/.test(els.bQt.textContent));
M.frageAntwort(null);M.ampFrageTick();ok('danach gestellt',/war sie aus/.test(els.bQt.textContent));
timers[timers.length-1]();ok('ohne Antwort weg, nichts gesendet',!els.bQ.classList.contains('on')&&calls.length===3);
console.log(`${n} ok, ${f} Fehler`);if(f)process.exitCode=1;
