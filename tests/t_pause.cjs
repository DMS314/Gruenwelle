// Pausen-Erinnerung (26.12.2026): optional, nach langer Fahrt ohne Halt.
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const PAUS='),j=s.indexOf('function pauseNearest');
const f=vm.runInNewContext(s.slice(i,j)+';({PAUS,pauseEval,pauseTxt})');
const P={t0:0,mv:0,next:0};
ok(!f.pauseEval(P,1000,0,0),'aus (0): nie');
ok(!f.pauseEval(P,1000,15,120),'Fahrtbeginn: noch nicht');
ok(!f.pauseEval(P,1000+119*60,15,120),'nach 119 Min noch nicht');
ok(f.pauseEval(P,1000+120*60,15,120),'nach 120 Min: Erinnerung');
ok(!f.pauseEval(P,1000+121*60,15,120),'nicht gleich nochmal');
ok(f.pauseEval(P,1000+120*60+3600,15,120),'nach einer weiteren Stunde wieder');
const Q={t0:0,mv:0,next:0};f.pauseEval(Q,0,15,90);f.pauseEval(Q,3000,15,90);
ok(!f.pauseEval(Q,3000+601,0,90)&&Q.t0===0,'über 10 Min Stand = Pause gemacht, Zähler neu');
ok(!f.pauseEval(Q,3000+700,15,90),'danach beginnt neu bei 0');
ok(f.pauseTxt(120)==='2 Stunden'&&f.pauseTxt(90)==='1,5 Stunden'&&f.pauseTxt(60)==='1 Stunde','Text');
ok(/pause:0,/.test(s)&&/data-pause="120"/.test(s)&&/'pause'\]\)/.test(s),'Standard aus, Einstellung, wichtig');
process.exitCode=bad?1:0;
