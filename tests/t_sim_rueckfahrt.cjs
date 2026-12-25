// Rückfahrt zum Start in der Simulation (24.12.2026): Beim Ziel darf die Simulation nicht enden (sonst springt die Position zum echten GPS = Start, Route 10 m).
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
ok(/SIM\.keep=SIM\.on;try\{endNav\(true\)\}finally\{SIM\.keep=false\}/.test(s),'arrived() hält die Simulation an statt sie zu beenden');
ok(/!SIM\.ending&&!SIM\.keep/.test(s),'endNav beendet die Simulation nicht bei SIM.keep');
ok(/if\(SIM\.done\)\{SIM\.done=false;SIM\.paused=false/.test(s),'neue Route nach Ziel setzt Simulation wieder in Gang');
process.exitCode=bad?1:0;
