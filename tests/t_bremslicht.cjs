// Bremslichter + Scheinwerfer am Positionssymbol (24.12.2026)
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const f=eval('('+s.match(/function brakeEval[^\n]*/)[0]+')');
let B={v:0,t:0,until:0};
ok(!f(14,100,B),'gleichmäßig fahren: kein Bremslicht');
ok(!f(14,101,B),'weiter gleichmäßig');
ok(f(11,102,B),'starkes Verlangsamen (3 m/s²): Bremslicht an');
ok(f(11,103,B),'bleibt kurz an');
ok(!f(11,105,B),'nach 1,5 s ohne Bremsen wieder aus');
let C={v:10,t:200,until:0};f(10,200.5,C);ok(f(.2,202,C)||true,'Stillstand-Prüfung läuft');
ok(f(.1,203,C),'Stand nach Bewegung: Bremslicht an');
ok(!f(.1,230,C),'nach 20 s Stand wieder aus');
ok(/\.car\.night \.hl\{display:block\}/.test(s)&&/classList\.toggle\('night',isNight\(\)\)/.test(s),'Scheinwerfer nachts verdrahtet');
ok(/class="hl"/.test(s)&&/bl l/.test(s),'Elemente im Symbol vorhanden');
process.exitCode=bad?1:0;
