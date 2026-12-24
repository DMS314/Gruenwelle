// Fahrt 23.12.2026: A11 Flackern im unsicheren Anstieg (1208007), A12 „Rot · noch“ endete zu früh, A13 Wiederholung bei Serverfehler
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('fehlt: '+a);return s.slice(i,j)},line=a=>cut(a,'\n');
let n=0,f=0;const ok=(t,c,x)=>{console.log((c?'OK  ':'FAIL')+' '+t+(c||x===undefined?'':' → '+JSON.stringify(x)));c?n++:f++};
// --- A11 ---
const M=new Function(`const mod=(a,b)=>((a%b)+b)%b,set={city:1},CQ=new Map(),CQ_N=8,KQ_N=8,SPAN_MIN=.5;
const cityLongOk=()=>true,cityShortOk=()=>false,cityFuzzOk=()=>false,spanP=()=>0,cityOwnBad=()=>false,cityEvtModel=()=>null,spanW=()=>20;
${line('const phaseOf=')}\n${line('const canAdvise=')}\n${line('const cP=')}\n${cut('function cWin(','// ')}\n${line('const EVT_RAMP=')}
${cut('function cityModel(a,now)','// Kein Quellen-Flackern')}
return{cityModel,phaseOf,canAdvise}`)();
// Verlauf als [Sekunde, Wahrscheinlichkeit]: Anzeige wie in renderCore (Art der Zeile + ob Lampe/Tempo erlaubt sind)
const G=(v,st='wait',e=200)=>({b:1000,e:1000+e,v:v.flat(),st});
const zeile=(g,t)=>{const m=M.cityModel({cs:[{pub:1000,G:{A:g}}],cg:'A'},1000+t);if(!m)return null;const p=M.phaseOf(m,1000+t),wide=m.whi-m.wlo>=4&&!M.canAdvise(m);return(p.st==='g'?'grün noch':'grün in')+(wide?' Spanne':'')+(M.canAdvise(m)?' sicher':'')};
const folge=(g,a,b)=>{const L=[];for(let t=a;t<=b;t+=.5){const z=zeile(g,t);if(z!==L.at(-1))L.push(z)}return L};
const pendel=G([[0,0],[44,.3],[46,.55],[51,.4],[54,.6],[59,.45],[62,.55],[95,.3],[130,1],[150,0]]);
let L=folge(pendel,30,62);ok('pendelt um 50 %: eine Anzeige statt Wechsel alle 5 s',L.length===1&&L[0]==='grün in Spanne',L);
const steigt=G([[0,0],[40,.3],[45,.6],[60,.9],[80,0],[130,1],[150,0]]);
L=folge(steigt,30,79);ok('erreicht später 80 %: erst Spanne, dann sicher Grün',JSON.stringify(L)==='["grün in Spanne","grün noch sicher"]',L);
const scharf=G([[0,0],[40,1],[60,0],[120,1],[140,0]]);
L=folge(scharf,20,79);ok('scharfe Prognose unverändert: rot, grün, rot',JSON.stringify(L)==='["grün in sicher","grün noch sicher","grün in sicher"]',L);
const faellt=G([[0,0],[40,1],[52,.7],[60,0],[120,1],[140,0]]);
ok('Grün läuft unsicher aus: bleibt Grün',zeile(faellt,55)==='grün noch sicher',zeile(faellt,55));
const offen=st=>G([[0,.6],[10,0],[60,1],[80,0],[140,1],[160,0]],st);
ok('Stand beginnt mitten im Grün („go“, fällt): bleibt Grün',zeile(offen('go'),4)==='grün noch sicher',zeile(offen('go'),4));
ok('Stand beginnt im Anstieg („wait“): Spanne',zeile(offen('wait'),4)==='grün in Spanne',zeile(offen('wait'),4));
// --- A12 ---
const wz=(halte,alle)=>new Function('H','W',`const merged=()=>({r:H.map((d,i)=>[i*1000,i*1000+d])}),sigNight=()=>false,alleStat=()=>({w:W});${line('const WZ_N=')}
${cut('function waitSpan(','// ----------')}return el=>waitSpan('k',0,el)`)(halte,alle);
const STD=[7,13,20,28,36,45,50,55,62];const w=wz([8,10,12,15,25,40,58],STD);
ok('Anfahrt: eigene Halte wie bisher',w(0)&&!w(0).mix&&w(0).n===7,w(0));ok('kurz gewartet: eigene Halte',w(5)&&!w(5).mix,w(5));
{let leer=[],falsch=[];for(let el=1;el<=50;el++){const x=w(el);if(!x)leer.push(el);else if(58-el<x.lo||58-el>x.hi)falsch.push([el,58-el,x.lo,x.hi])}
 ok('58 s Rot: Spanne bleibt bis 50 s stehen',!leer.length,leer);ok('und die Restzeit liegt immer darin',!falsch.length,falsch)}
ok('länger als alle Erfahrung: ehrlich ohne Spanne',w(70)===null,w(70));
// --- A13 ---
(async()=>{const lauf=async(antworten,punkte)=>{const calls=[],an=[];const R=new Function('rpc','setTimeout','cityHistApply',`const SIM={on:false},keyOf=s=>s.id,cityOwn=()=>0,cityAlt=()=>0,CITY_BOX=()=>true,mod=(a,b)=>((a%b)+b)%b;
${cut('const HIST_T=new Map();','// Schaltet nach Bedarf')}return{cityHist,HIST_T}`)((fn,b)=>{calls.push(fn);const a=antworten[calls.length-1];return a==='x'?Promise.reject(new Error('500')):Promise.resolve(a)},cb=>cb(),(j,k)=>an.push(k));
  await R.cityHist({onRoute:Array.from({length:punkte},(_,i)=>({sig:{id:'s'+i,lat:51,lon:12},brg:0}))});return{calls:calls.length,an,offen:R.HIST_T.size}};
 let r=await lauf(['ok'],10);ok('ohne Fehler: eine Abfrage',r.calls===1&&r.an.length===1,r);
 r=await lauf(['x','ok'],10);ok('ein Fehler: wiederholt und übernommen',r.calls===2&&r.an[0]===10&&r.offen===10,r);
 r=await lauf(['x','x'],10);ok('zwei Fehler: Schluss, Ampeln später erneut fragen',r.calls===2&&!r.an.length&&r.offen===0,r);
 r=await lauf(['x','x','ok'],70);ok('lange Route: zweiter Teil wird trotzdem geladen',r.calls===3&&r.an[0]===10&&r.offen===10,r);
 console.log(`${n} ok, ${f} Fehler`);process.exitCode=f?1:0})();
