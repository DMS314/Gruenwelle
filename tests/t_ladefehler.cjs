// A5: Teilausfall der Baustellen-/Sperrdateien behält den letzten guten Stand (node tests/t_ladefehler.cjs)
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const i=s.indexOf('async function loadWorks()'),j=s.indexOf('function drawWorks()',i),f=s.slice(i,j);
let WORKS=null,WORKS_ALL=null,workOn=()=>true,worksT=0,WKa=null,WKb=null,workState='',worksUpd='',set={works:1},cur={};
const drawWorks=()=>{},tfetch=async u=>{const a=cur[u];if(!a)throw new Error('offline');return{ok:true,json:async()=>a}};
eval(f.replace('async function loadWorks','globalThis.loadWorks=async function loadWorks'));
const A={updated:'x',items:[{src:'leipzig',blocked:0},{src:'autobahn'}]},B={updated:'2026-12-24',items:[{src:'leipzig',blocked:1}]};
(async()=>{try{
 cur={'roadworks.json':A,'closures.json':B};await loadWorks();ok('beide geladen: 3 Einträge',WORKS.length===3);
 worksT=0;cur={'roadworks.json':A};await loadWorks();ok('Sperrdatei fehlt: Sperrungen bleiben (3 Einträge)',WORKS.length===3);ok('Hinweis auf letzten Stand',/Abruf fehlgeschlagen, letzter Stand/.test(workState));
 worksT=0;cur={};await loadWorks();ok('beide fehlen: alter Stand bleibt',WORKS.length===3);
 ok('Routenfehler nennt fehlendes Netz',/navigator\.onLine===false\?'Keine Route gefunden: kein Netz'/.test(s));
}catch(e){console.log("ERR",e.message);process.exitCode=1}})();
