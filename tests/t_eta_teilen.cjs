// Ankunftszeit teilen (24.12.2026): Text enthält Uhrzeit und Zielname, nie Koordinaten.
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('function etaText'),j=s.indexOf('async function shareEta');if(i<0||j<0)throw new Error('fehlt');
const f=vm.runInNewContext(s.slice(i,j)+';etaText');
const R={total:10000,s:5000,duration:1200,dest:{name:'Augustusplatz',lat:51.33,lon:12.38}};
const now=Date.parse('2026-12-24T10:00:00');const t=f(R,now);const exp=new Date(now+600e3).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
ok(t.includes(exp+' Uhr')&&t.includes('bei Augustusplatz'),'Uhrzeit (Rest 600 s) und Ziel: '+t);ok(!/51\.|12\.3/.test(t),'keine Koordinaten');
ok(/am Ziel/.test(f({...R,dest:{}},now)),'ohne Zielname: „am Ziel“');ok(f(null)==='','ohne Route leer');
ok(f({...R,fx:{s:4000,extra:120}},now).includes(new Date(now+720e3).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})),'Stau-Zuschlag wie in der Anzeige');
ok(/\$\('navShare'\)\.onclick=shareEta/.test(s)&&/id="navShare"/.test(s),'Knopf verdrahtet');process.exitCode=bad?1:0;
