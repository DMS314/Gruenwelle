// „Meine Fahrten“ (26.12.2026): kleine Fahrtenliste mit Summen, nur auf dem Gerät.
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const HIST_MAX'),j=s.indexOf('function renderHist');
const f=vm.runInNewContext(s.slice(i,j)+';({histMake,histSum})');
ok(f.histMake({start:0,end:600e3,km:5.23},{pass:4,green:3,stops:1}).k===5.2,'Fahrt 10 Min, 5,2 km wird erfasst');
ok(f.histMake({start:0,end:30e3,km:5},{})===null,'unter 1 Minute: nicht');ok(f.histMake({start:0,end:600e3,km:.1},{})===null,'unter 300 m: nicht');
const T=f.histSum([{s:1,d:1800,k:20,p:10,g:7,h:3},{s:2,d:1800,k:10,p:5,g:4,h:1}]);
ok(T.n===2&&T.km===30&&T.s===3600&&T.avg===30&&T.p===15&&T.g===11&&T.h===4,'Summen und Ø-Tempo');
ok(/function tripEnd\(\)\{carSave\(\);if\(!TRIP\)return;histAdd\(TRIP\)/.test(s)&&/id="hist"/.test(s)&&/renderHist\(\)/.test(s),'verdrahtet');
process.exitCode=bad?1:0;
