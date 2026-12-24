// Design-Punkte C1b (24.12.2026): Balken statt Fläche in der Navi-Karte, Routenkarte, zusammengefasste Signalgruppen, Legende mit Reitern, Tippflächen.
const fs=require('fs'),path=require('path'),vm=require('vm');const s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');let bad=0;
const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};const cut=(a,b)=>{const i=s.indexOf(a);if(i<0)throw new Error('nicht gefunden: '+a);return s.slice(i,s.indexOf(b,i)+b.length)};
const g=vm.runInNewContext(cut('function aqGruppen(',".join('')}")+';aqGruppen');const n=h=>(h.match(/class="aqg"/g)||[]).length;
let h=g(['002','003','004','005'].map(x=>[x,'gleich']));ok(n(h)===1&&h.includes('4 Signalgruppen: 002–005'),'gleiche Gruppen nur einmal, als Bereich');
h=g([['001','a'],['002','b'],['003','a'],['004','a']]);ok(n(h)===2&&h.includes('3 Signalgruppen: 001, 003, 004')&&h.includes('Signalgruppe 002'),'Lücken bleiben sichtbar, keine Gruppe geht verloren');ok(g([])==='','leer bleibt leer');
const k=vm.runInNewContext(cut('const bdKrit=','\n')+';bdKrit');ok(k(['fast','short'],1,'fast').length===0,'eine Route: kein Etikett');ok(k(['fast','short'],2,'short')[0]==='short','gewähltes Kriterium zuerst');ok(k(['fast','short'],2,'eco').join()==='fast','sonst nur das erste');ok(k([],3,'fast').length===0,'ohne Vorteil kein Etikett');
const nav=cut('#nav .main::before{','}');ok(/bottom:0/.test(nav)&&/height:7px/.test(nav)&&!/top:0/.test(nav),'Annäherung als Balken am Rand, nicht hinter dem Text');
const tabs=[...s.matchAll(/data-ltab="(\w+)"/g)].map(m=>m[1]),pan=[...s.matchAll(/data-leg="(\w+)"/g)].map(m=>m[1]);ok(tabs.length===4&&tabs.join()===pan.join(),'Legende: zu jedem Reiter ein Bereich');
for(const id of['legSheet','workSheet'])ok(/class="shx">.*?data-close aria-label="Schließen"/s.test(s.slice(s.indexOf(`id="${id}"`),s.indexOf(`id="${id}"`)+700)),id+': Schließen-Kreuz oben');
process.exitCode=bad?1:0;
