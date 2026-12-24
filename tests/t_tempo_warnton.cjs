// Tempo-Warnton (24.12.2026): erst nach 4 s über Limit+5, dann 45 s Pause, anderes Limit warnt sofort wieder.
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const VW_UEBER'),j=s.indexOf('function speedWarn');if(i<0||j<0)throw new Error('fehlt');
const due=vm.runInNewContext(s.slice(i,j)+';vwDue');const st={t:0,last:0,lim:null};
ok(!due(30,34,1000,st),'34 bei 30: noch ok (Toleranz 5)');ok(!due(30,40,2000,st)&&st.t===2000,'40 bei 30: Zähler startet');
ok(!due(30,40,5000,st),'nach 3 s: noch nicht');ok(due(30,40,6000,st),'nach 4 s: Warnung');
st.last=6000;st.lim=30;ok(!due(30,40,20000,st),'45-s-Pause');ok(due(30,40,52000,st),'danach wieder');
ok(due(50,70,52500,{t:1,last:52000,lim:30}),'anderes Limit: sofort wieder');
due(30,29,60000,st);ok(st.t===0,'unter Limit: Zähler zurückgesetzt');
ok(/speed:\[\[523/.test(s)&&/data-vwarn="1"/.test(s)&&/carpos:1,motor:0,vwarn:0/.test(s),'Ton, Schalter, Standard aus');process.exitCode=bad?1:0;
