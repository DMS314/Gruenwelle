// „Wenig sprechen“ (24.12.2026): gab es als „Nur wichtige“ im Seitenmenü; jetzt auch in den Einstellungen, Neue Route zählt als wichtig.
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const W=eval('new Set('+s.match(/const WICHTIG=new Set\((\[[^\]]*\])\)/)[1]+')');
for(const k of['near','blitz','wx','vwd','speed','reroute'])ok(W.has(k),k+' bleibt hörbar');for(const k of['far','lane','start','arrive'])ok(!W.has(k),k+' entfällt bei „Wenig sprechen“');
ok(/data-vol2="wichtig">Wenig sprechen/.test(s)&&/data-vol2="alle"/.test(s)&&/\[data-vol2\]/.test(s),'Einstellung vorhanden und verdrahtet');process.exitCode=bad?1:0;
