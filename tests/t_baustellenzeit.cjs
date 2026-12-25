// Baustellen/Sperrungen gelten nur im angegebenen Zeitraum: node tests/t_baustellenzeit.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const i0=s.indexOf('const berlinMs='),i1=s.indexOf('async function loadWorks()');
const T=new Function(s.slice(i0,i1)+';return{workOn,workWindows,berlinMs}')();
const B=(y,mo,d,h,mi)=>T.berlinMs(y,mo,d,h,mi);
const now=B(2026,12,25,10,30);
ok('Berlin-Zeit im Winter = UTC+1',B(2026,12,25,10,30)===Date.UTC(2026,11,25,9,30));
ok('Berlin-Zeit im Sommer = UTC+2',B(2026,7,1,12,0)===Date.UTC(2026,6,1,10,0));
const day=d=>({desc:['Die Baustelle ist zu folgenden Zeiträumen gültig:',d,'A14: Leipzig -> Halle']});
ok('Kurzbaustelle am 04.01.: heute nicht gültig',!T.workOn(day('04.01.27 von 11:00 bis 15:00 Uhr'),now));
ok('…am 04.01. um 12 Uhr gültig',T.workOn(day('04.01.27 von 11:00 bis 15:00 Uhr'),B(2027,1,4,12,0)));
ok('…am 04.01. um 16 Uhr wieder vorbei',!T.workOn(day('04.01.27 von 11:00 bis 15:00 Uhr'),B(2027,1,4,16,0)));
ok('Nachtbaustelle über Mitternacht: mittendrin gültig',T.workOn(day('27.12.26 22:00 bis zum 28.12.26 05:00 Uhr.'),B(2026,12,28,2,0)));
ok('Nachtbaustelle: vorher nicht gültig',!T.workOn(day('27.12.26 22:00 bis zum 28.12.26 05:00 Uhr.'),now));
ok('mehrere Zeiträume: einer passt',T.workOn({desc:['x','24.12.26 von 08:00 bis 16:00 Uhr','25.12.26 von 10:00 bis 12:00 Uhr']},now));
ok('Bauphase mit Beginn in der Vergangenheit, ohne Ende: gültig',T.workOn({desc:['Zeitraum dieser Bauphase:','Beginn: 17.12.26 um 00:00 Uhr']},now));
ok('Bauphase mit Beginn in der Zukunft: nicht gültig',!T.workOn({desc:['Zeitraum dieser Bauphase:','Beginn: 03.02.27 um 08:00 Uhr']},now));
ok('Bauphase mit Ende in der Vergangenheit: nicht gültig',!T.workOn({desc:['Beginn: 01.10.26 um 00:00 Uhr','Ende: 30.11.26 um 18:00 Uhr']},now));
ok('Feld start in der Zukunft: nicht gültig',!T.workOn({start:'2027-02-03T08:00:00+01:00',desc:[]},now));
ok('Stadt: Ende vorbei: nicht gültig',!T.workOn({end:'2026-12-24',desc:['Seit 03.07.2024']},now));
ok('Stadt: Ende in der Zukunft („Seit …“ in der Vergangenheit): gültig',T.workOn({end:'2027-06-30',desc:['Vollsperrung.','Seit 03.07.2024']},now));
ok('Stadt: letzter Tag gilt noch',T.workOn({end:'2026-12-25',desc:[]},now));
ok('ohne lesbaren Zeitraum: gilt wie bisher',T.workOn({desc:['Arbeiten an Schutzeinrichtungen']},now)&&T.workOn({},now));
// echte Dateien im Repo-Zweig main, falls vorhanden
for(const f of['roadworks.json','closures.json'])if(fs.existsSync(f)){const d=JSON.parse(fs.readFileSync(f,'utf8')).items||[];ok(f+': liest ohne Fehler ('+d.filter(w=>!T.workOn(w,now)).length+' von '+d.length+' heute nicht gültig)',true)}
ok('incidents, Karte und Sperrwarnung nutzen die gefilterte Liste (WORKS)',/WORKS=WORKS_ALL\.filter\(w=>workOn\(w\)\)/.test(s)&&/WORKS_ALL=\[/.test(s));
