// Auswertungswerkzeug TomTom-Stufe gegen echtes Tempo: node tests/t_tomtom_auswertung.cjs
const {execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const seg=(i,p,mv,st)=>[i*1000,'seg',i,p,mv,st];
const d={ev:[...Array.from({length:10},(_,i)=>seg(i,'09',10,0)),   // frei, 36 km/h
 ...Array.from({length:4},(_,i)=>seg(10+i,'05',20,5)),            // mäßig, 18 km/h
 seg(14,'40',8,0),seg(15,'xx',9,0),seg(16,'',9,0),                  // gesperrt, keine Daten, Profil fehlt
 [20000,'segHalt',500,30],[28000,'ampel',1,'1_1','halt'],            // Ampel-Halt
 [90000,'segHalt',900,12],                                          // Halt ohne Ampel → Rückstau
 [95000,'segHalt',910,2]]};                                         // zu kurz, zählt nicht
const f=path.join(os.tmpdir(),'t_tomtom_'+process.pid+'.json');fs.writeFileSync(f,JSON.stringify(d));
const out=execFileSync(process.execPath,['tools/tomtom_abschnitte.mjs',f],{encoding:'utf8'});fs.unlinkSync(f);
ok('frei: 10 Abschnitte, 36 km/h',/\| frei \(Stufe 9\) \| 10 \| 36 km\/h \|/.test(out));
ok('mäßig: 4 Abschnitte, 18 km/h, 5 s Stand',/\| mäßig \(4–6\) \| 4 \| 18 km\/h \| 5\.0 s \|/.test(out));
ok('gesperrt: 1 Abschnitt, 45 km/h',/\| gesperrt \| 1 \| 45 km\/h \|/.test(out));
ok('keine Daten: 2 Abschnitte (xx und fehlendes Profil)',/\| keine Daten \| 2 \|/.test(out));
ok('Halte: 1 an Ampel (Median 30 s), 1 sonst (12 s), kurzer Halt zählt nicht',/1 an Ampeln \(Median 30 s\), 1 sonst, z\. B\. Rückstau \(Median 12 s\)/.test(out));
ok('Durchfahrt durch Sperrung wird genannt',/Durchfahrten durch laut TomTom gesperrte Abschnitte: 1/.test(out));
