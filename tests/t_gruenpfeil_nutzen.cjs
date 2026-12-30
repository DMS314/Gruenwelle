// Amtliche Grünpfeilschilder in der App (30.12.2026, F18a)
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
const i=s.indexOf('function gpSchild'),j=s.indexOf('const rtrTag=');
const gp=new Function(s.slice(i,j)+';return gpSchild')();
const G=JSON.parse(fs.readFileSync(__dirname+'/../gruenpfeil.json','utf8')).items;
const sch=[51.34311,12.35839,70],amp={lat:51.34314,lon:12.35845};
ok('Schild 5 m neben der Ampel, Fahrt in Schildrichtung: Grünpfeil',gp([sch],amp,70)&&gp([sch],amp,40)&&gp([sch],amp,110));
ok('Richtung 41° daneben: nein',!gp([sch],amp,111)&&!gp([sch],amp,29));
ok('Gegenrichtung (Schild der Gegenseite): nein',!gp([sch],amp,250));
ok('Schild 60 m entfernt: nein',!gp([[51.34311+0.00054,12.35839,70]],amp,70));
ok('Richtung über 0°/360° korrekt',gp([[51.34311,12.35839,350]],amp,10)&&!gp([[51.34311,12.35839,350]],amp,60));
ok('ohne Datei/Kurs/Ampel: nein',!gp(null,amp,70)&&!gp([sch],amp,null)&&!gp([sch],null,70));
ok('echte Datei: Gustav-Adolf-/Waldstraße, Fahrt nach 70°',gp(G,{lat:51.34311,lon:12.35839},70));
ok('Ladecode und Testversions-Kopie',s.includes("new URL('gruenpfeil.json'")&&fs.readFileSync(__dirname+'/../tools/build_test.sh','utf8').includes('gruenpfeil.json'));
ok('Anbindung an appr.rtr',/gpSchild\(GP,s,heading\)\)appr\.rtr=1/.test(s));
process.exit(f);
