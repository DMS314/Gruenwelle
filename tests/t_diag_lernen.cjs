// Diagnose → Lernen (27.12.2026): eine Diagnose allein lernt nie, zweite passende übernimmt, ungleiche nimmt zurück
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
const i=s.indexOf('function dgLearn(d)'),j=s.indexOf('function dgEnd()');
const mk=new Function('OBS','DG_DIR','mod','saveObs','fitCache','tripEv',s.slice(i,j)+';return dgLearn');
const OBS={'7_2':{g:[1,2,3],p:[],r:[]}},mod=(a,b)=>((a%b)+b)%b;
const L=mk(OBS,['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'],mod,()=>{},new Map(),()=>{});
const Z={z:'Osten',sicher:1},tp=(t0,C)=>[0,1,2,3].map(k=>[t0*1000+k*C*1000,'gruen','x']);
const A={amp:{id:7},start:1.8e12,tap:tp(70,49),zufahrt:Z};
ok('zu wenige Tipps lernen nichts',L({...A,tap:A.tap.slice(0,2)})===0);
ok('ohne Zufahrt nichts',L({...A,zufahrt:null})===0&&!OBS['7_2'].dgP);
ok('unsichere Zufahrt nichts',L({...A,zufahrt:{z:'Osten',sicher:0}})===0&&!OBS['7_2'].dgP);
ok('eine Diagnose allein lernt nie',L(A)===0&&OBS['7_2'].g.length===3&&!!OBS['7_2'].dgP);
// zweite: 703 s später, Umlauf 49, Phase passt (703 = 14,35 Umläufe → Versatz 17 s) → nicht passend
ok('zweite mit falscher Phase ersetzt nur die Vormerkung',L({...A,start:1.8e12+703e3})===0&&OBS['7_2'].g.length===3);
// passende Phase: Abstand 49*15=735 s
ok('zweite passende Diagnose übernimmt beide',L({...A,start:1.8e12+1438e3})===8&&OBS['7_2'].g.length===3+16&&!OBS['7_2'].dgP);
ok('keine Doppelzählung',L({...A,start:1.8e12+1438e3})===0);
ok('keine Rot-Intervalle',OBS['7_2'].r.length===0);
const uneb=[0,57.8,111.8,161].map(x=>[(70+x)*1000,'gruen','x']);
ok('ungleiche Diagnose nimmt Übernommenes zurück',L({...A,start:1.8e12+2e6,tap:uneb})===0&&OBS['7_2'].g.length===3&&!OBS['7_2'].dgC);
process.exit(f);
