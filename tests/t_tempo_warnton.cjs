// Tempo-Warnton (24.12.2026): erst nach 4 s über Limit+5, dann 45 s Pause, anderes Limit warnt sofort wieder.
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const VW_DAUER'),j=s.indexOf('function speedWarn');if(i<0||j<0)throw new Error('fehlt');
const due=vm.runInNewContext(s.slice(i,j)+';vwDue');const st={t:0,last:0,lim:null};const D=(a,b,c,d)=>due(a,b,c,d,5);
ok(!due(30,34,1000,st,5),'34 bei 30: noch ok (Toleranz 5)');ok(!due(30,40,2000,st,5)&&st.t===2000,'40 bei 30: Zähler startet');
ok(!due(30,40,5000,st,5),'nach 3 s: noch nicht');ok(due(30,40,6000,st,5),'nach 4 s: Warnung');
st.last=6000;st.lim=30;ok(!due(30,40,20000,st,5),'45-s-Pause');ok(due(30,40,52000,st,5),'danach wieder');
ok(due(50,70,52500,{t:1,last:52000,lim:30},5),'anderes Limit: sofort wieder');
due(30,29,60000,st,5);ok(st.t===0,'unter Limit: Zähler zurückgesetzt');
ok(!due(50,60,1,{t:0,last:0,lim:null},0),'Aus (0): nie');ok(!due(50,64,1,{t:0,last:0,lim:null},15)&&!due(50,64,9000,{t:1,last:0,lim:null},15),'+15 bei 50: 64 km/h noch nicht');ok(due(50,65,9000,{t:1,last:0,lim:null},15),'+15 bei 50: ab 65');
ok(/data-vwarn="20"/.test(s)&&/Bei Tempo 50 warnt es ab/.test(s),'Stufen +5…+20 mit Beispiel');
ok(/speed:\[\[523/.test(s)&&/data-vwarn="5"/.test(s)&&/carpos:1,motor:0,vwarn:0/.test(s),'Ton, Schalter, Standard aus');process.exitCode=bad?1:0;
