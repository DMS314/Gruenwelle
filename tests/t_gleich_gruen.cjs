// „Gleich Grün · Motor an“ (24.12.2026): erscheint nur im Stand bei Rot mit sicherer Stadt-Sekundenprognose, nie bei breiter Spanne.
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const MOT_AN'),j=s.indexOf('function motorUpdate');if(i<0||j<0)throw new Error('fehlt');
const f=vm.runInNewContext(s.slice(i,j)+';({motorOk,motorEval,MOT_AN,MOT_STAND,setL:x=>{MOTL=x}})');
ok(f.motorOk(true,true,true,false,6),'Stand ≥5 s, Rot, Stadt-Sekunden, enge Spanne: ja');
ok(!f.motorOk(true,true,true,true,30),'breite Spanne: nein');ok(!f.motorOk(true,false,true,false,30),'keine Stadt-Sekunden (nur Tendenz/gelernt): nein');
ok(!f.motorOk(false,true,true,false,30),'nicht an der Haltelinie wartend: nein');ok(!f.motorOk(true,true,false,false,30),'Grün: nein');ok(!f.motorOk(true,true,true,false,2),'erst 2 s Stand: nein');
ok(f.motorEval({k:'a',lf:9},100)===null,'noch 9 s: kein Hinweis');ok(f.motorEval({k:'a',lf:5},100).lf===5,'noch 5 s: Hinweis');
f.setL(f.motorEval({k:'a',lf:5},100));ok(f.motorEval(null,101)&&f.motorEval(null,101).k==='a','kurze Lücke (1 s): Hinweis bleibt');ok(f.motorEval(null,110)===null,'nach 10 s ohne Daten: weg');
ok(/carpos:1,motor:0/.test(s),'Standard: aus (Marco: optional)');
ok(/function render\(\)\{MOTR=null;renderCore\(\);motorUpdate\(\)/.test(s)&&/data-motor="1"/.test(s),'verdrahtet');process.exitCode=bad?1:0;
ok(f.MOT_AN===8,'Fenster 8 s (Fahrt 25.12.: Anfahrt vor „noch 5 s“)');
ok(s.includes("tripEv('motorPruef'"),'Protokoll motorPruef je Halt (Stand ≥5 s, Rest ≤12 s)');
