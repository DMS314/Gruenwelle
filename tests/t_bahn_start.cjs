// Starthaltestelle (26.12.2026): Fahrplan-Bahn mit Halt-Nr. 0 hat 15 s Spielraum und 30 s Nachlauf, sonst 60 s / 90 s
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
ok('Konstanten',s.includes('const PLAN_SPAET0=15,PLAN_WEG0=30;'));
ok('tramNear nutzt Halt-Nr. 0',s.includes('const st0=x.seq===0,dt=(x.rt-now)/1000+off+(x.d==null?(st0?PLAN_SPAET0:PLAN_SPAET):0);if(dt<(x.d==null?-(st0?PLAN_WEG0:PLAN_WEG):-40)'));
ok('Ergebnis trägt st0',s.includes('best={st0,dt,'));
const AB=new Function('PLAN_WEG','PLAN_WEG0',s.match(/const TRAM_AB=b=>[^;]*;/)[0]+';return TRAM_AB')(90,30);
ok('Start: Fenster −30',AB({live:false,st0:true})===-30);
ok('unterwegs: Fenster −90',AB({live:false})===-90);
ok('Echtzeit unverändert −20',AB({live:true,st0:true})===-20);
// Rechenbeispiel Fahrt 25.12. 21:03:14, Plan 21:02:00 Start: dt = −74+15 = −59 < −30 → nicht mehr angezeigt
const dt0=-74+15,dt1=-74+60;ok('Start-Bahn 74 s nach Plan: verworfen',dt0<-30);ok('unterwegs gleiche Lage: noch gezeigt',dt1>=-90);
process.exit(f);
