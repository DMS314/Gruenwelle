// Diagnose → Lernen (27.12.2026): eine Diagnose allein lernt nie, zweite passende übernimmt, ungleiche nimmt zurück
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
const i=s.indexOf('function dgLearn(d)'),j=s.indexOf('function dgEnd()');
const i0=s.indexOf('function dgRot(d,o)');
const mk=new Function('OBS','DG_DIR','mod','saveObs','fitCache','tripEv','sigNight',s.slice(i0,j)+';return dgLearn');
const OBS={'7_2':{g:[1,2,3],p:[],r:[]}},mod=(a,b)=>((a%b)+b)%b;
const L=mk(OBS,['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'],mod,()=>{},new Map(),()=>{},()=>false);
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
// Rotdauer getrennt (konstantes Rot, schwankendes Grün)
const rt=(t0,gr)=>{let x=t0,o=[];for(const g of gr){o.push([x*1000,'rot','x'],[(x+24)*1000,'gelb','x'],[(x+25)*1000,'gruen','x']);x+=25+g+3}return o};
const R1={amp:{id:9},start:1.8e12,tap:rt(10,[21,30,26,21]),zufahrt:Z},R2={amp:{id:9},start:1.8e12+9e5,tap:rt(15,[21,21,21,21]),zufahrt:Z};
L(R1);const O9=OBS['9_2'];
ok('eine Messung: nur vorgemerkt',O9.rotP&&Math.abs(O9.rotP.d-25)<.1&&!O9.rotK);
L(R2);
ok('zweite Messung mit gleicher Rotdauer übernimmt',O9.rotK&&O9.rotK.n===2&&Math.abs(O9.rotK.d-25)<.1);
ok('Rotdauer wird auch bei schwankendem Grün gelernt, Takt nicht',!O9.dgC);
L({...R2,start:1.8e12+2e6,tap:rt(15,[21,21,21,21]).map(x=>[x[0]*1.0,x[1],x[2]]).filter((x,k)=>k%3!==1).map(x=>x)});
const ws=new Function('merged','sigNight','wzR','WZ_N','alleStat',s.slice(s.indexOf('function waitSpan'),s.indexOf('// ---------- Immer eine Prognose'))+';return waitSpan');
const W=ws(()=>O9,()=>false,(x,u)=>u(x/5)*5,6,()=>({w:[10,20,30]}));
ok('Wartespanne „höchstens 25 s“ ohne Standzeit',W(1,0,0).max===1&&W(1,0,0).hi===25);
ok('Standzeit 10 s → höchstens 15 s',W(1,0,10).hi===15);
ok('Standzeit über Obergrenze → ausgeblendet',W(1,0,30)===null);
ok('Nacht: nur wenn dort gemessen',(()=>{const w2=ws(()=>O9,()=>true,(x,u)=>u(x/5)*5,6,()=>({w:[10,20,30]}));return !w2(1,0,0)||!w2(1,0,0).rot})());
// Randfälle (30.12.): Doppeltipps (Umlauf 0) und winzige/riesige Abstände lernen nichts, keine NaN-Zeiten
{const O={'5_2':{g:[],p:[],r:[]}};const L2=mk(O,['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'],mod,()=>{},new Map(),()=>{},()=>false);
 const B=(C)=>({amp:{id:5},start:1.8e12,tap:[0,1,2,3].map(k=>[k*C*1000,'gruen','x']),zufahrt:Z});
 L2(B(0));L2(B(0));ok('Doppeltipps (gleiche Zeit) lernen nie',O['5_2'].g.length===0&&!O['5_2'].dgP);
 L2(B(3));L2(B(3));ok('Abstand 3 s lernt nie',O['5_2'].g.length===0&&!O['5_2'].dgP);
 L2(B(900));ok('Abstand 15 min lernt nie',O['5_2'].g.length===0&&!O['5_2'].dgP);
 ok('keine NaN-Zeiten',O['5_2'].g.every(Number.isFinite))}
process.exit(f);
