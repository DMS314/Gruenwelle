// Fahrt 25.12.2026: Halt nach dem Ende des angesagten Grüns bei C=9999 ist kein Prognosefehler
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
const i=s.indexOf('function predEval(a,art,x)'),j=s.indexOf('function hitInfo');
const mk=()=>{const HITS={n:0,ok:0,an:0,aok:0,d:[]};const LS={set(){}};const SIM={on:false};const mod=(a,b)=>((a%b)+b)%b;const hitInfo=()=>{};const lernRec=()=>{};
 return new Function('HITS','LS','SIM','mod','hitInfo','lernRec',s.slice(i,j)+';return{predEval,HITS}')(HITS,LS,SIM,mod,hitInfo,lernRec)};
let {predEval,HITS}=mk();
// angesagtes Grün: begann vor 19 s, dauert noch 1 s (G=20), nur nächster Wechsel
const m={g0:1000-19,G:20,C:9999,conf:.5,adv:false,t:1000,lernt:null,fenster:[-19,1]};
let a={pred:m};predEval(a,'halt',1089.6);
ok('Halt 88 s nach Grünende: keine Aussage',a.hit&&a.hit.keineAussage===1&&a.hit.ok===null);
ok('nicht gezählt',HITS.n===0&&HITS.ok===0&&HITS.d.length===0);
ok('keine Abweichung für Rückfrage',a.hit.abw===undefined);
// echter Halt im angesagten Fenster zählt weiter
({predEval,HITS}=mk());a={pred:{...m,wlo:-19,whi:1,fenster:true}};predEval(a,'halt',1000.5+0);
ok('Halt im Fenster wird gezählt',HITS.n===1);
// Prognose mit Takt (C=104) bleibt unverändert bewertet
({predEval,HITS}=mk());a={pred:{g0:900,G:30,C:104,conf:.9,adv:true,t:900}};predEval(a,'halt',1050);
ok('Takt-Prognose weiter bewertet',HITS.n===1&&a.hit.abw!==undefined);
process.exit(f);
