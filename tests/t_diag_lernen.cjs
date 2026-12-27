// Diagnose → Lernen (27.12.2026): getippte Grünbeginne gehen in die Beobachtungen
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
const i=s.indexOf('function dgLearn(d)'),j=s.indexOf('function dgEnd()');
const mk=new Function('OBS','DG_DIR','$','saveObs','fitCache','tripEv',s.slice(i,j)+';return dgLearn');
const OBS={'7_2':{g:[1,2,3],p:[],r:[]},'7_6':{g:[5,6,7],p:[],r:[]},'7_0':{g:[],p:[],r:[]}};
const L=mk(OBS,['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'],()=>null,()=>{},new Map(),()=>{});
const start=1.8e12,tap=[[49099,'rot','spur:gerade'],[71129,'gruen','spur:gerade'],[94945,'rot','spur:gerade'],[120083,'gruen','spur:gerade'],[143940,'rot','spur:gerade'],[168925,'gruen','spur:gerade']];
const z2={amp:{id:7},start,tap,zufahrt:{z:'Osten',sicher:1}};
ok('zu wenige Tipps lernen nichts',L({...z2,tap:tap.slice(0,3)})===0);
const n=L({amp:{id:7},start,tap});
ok('ohne belegte Zufahrt nichts',n===0&&OBS['7_2'].g.length===3);
ok('unsichere Zufahrt lernt nichts',L({...z2,zufahrt:{z:'Osten',sicher:0}})===0);
const n2=L(z2);
ok('3 Grünbeginne nur in der belegten Richtung',n2===3&&OBS['7_6'].g.length===3);
ok('2-fach gewichtet, 0,5 s Reaktion',OBS['7_2'].g.filter(t=>Math.abs(t-((start+71129)/1000-.5))<.06).length===2);
ok('Rot-Intervall dazu',OBS['7_2'].r.length===3&&OBS['7_6'].r.length===0);
ok('Richtung ohne Beobachtungen bleibt leer',OBS['7_0'].g.length===0);
ok('keine Doppelzählung',L(z2)===0);
process.exit(f);
