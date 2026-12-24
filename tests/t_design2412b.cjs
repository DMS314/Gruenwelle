// Design-Punkte C1b (24.12.2026): ruhige Füllung über die ganze Navi-Karte, Routenkarte, zusammengefasste Signalgruppen, Legende mit Reitern, Tippflächen.
const fs=require('fs'),path=require('path'),vm=require('vm');const s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');let bad=0;
const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};const cut=(a,b)=>{const i=s.indexOf(a);if(i<0)throw new Error('nicht gefunden: '+a);return s.slice(i,s.indexOf(b,i)+b.length)};
const g=vm.runInNewContext(cut('function aqGruppen(',".join('')}")+';aqGruppen');const n=h=>(h.match(/class="aqg"/g)||[]).length;
let h=g(['002','003','004','005'].map(x=>[x,'gleich']));ok(n(h)===1&&h.includes('4 Signalgruppen: 002–005'),'gleiche Gruppen nur einmal, als Bereich');
h=g([['001','a'],['002','b'],['003','a'],['004','a']]);ok(n(h)===2&&h.includes('3 Signalgruppen: 001, 003, 004')&&h.includes('Signalgruppe 002'),'Lücken bleiben sichtbar, keine Gruppe geht verloren');ok(g([])==='','leer bleibt leer');
const k=vm.runInNewContext(cut('const bdKrit=','\n')+';bdKrit');ok(k(['fast','short'],1,'fast').length===0,'eine Route: kein Etikett');ok(k(['fast','short'],2,'short')[0]==='short','gewähltes Kriterium zuerst');ok(k(['fast','short'],2,'eco').join()==='fast','sonst nur das erste');ok(k([],3,'fast').length===0,'ohne Vorteil kein Etikett');
const nav=cut('#nav .main::before{','}');ok(/top:0;bottom:0/.test(nav)&&/z-index:-1/.test(nav),'Annäherung füllt die ganze Karte, hinter dem Text');ok(/color-mix\(in srgb,var\(--blue\) var\(--npf\),transparent\)/.test(nav)&&!/90deg|270deg/.test(nav),'Füllung gleichmäßig, kein Verlauf quer durch den Text');
// Lesbarkeit: Text auf der kräftigsten Füllung (letzte 60 m) mindestens 4,5:1, Tag und Nacht
const hx=h=>[1,3,5].map(i=>parseInt(h.length<7?h[(i+1)/2]+h[(i+1)/2]:h.slice(i,i+2),16)),mx=(a,b,p)=>a.map((v,i)=>v*p+b[i]*(1-p)),lum=c=>{const l=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*l[0]+.7152*l[1]+.0722*l[2]},kon=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const pf=+s.match(/#nav\.near \.main\{--npf:(\d+)%/)[1]/100,tp=+s.match(/#nav \.main \.tx span[^{]*\{color:color-mix\(in srgb,var\(--ink\) (\d+)%/)[1]/100,blau=hx(s.match(/data-look=comic\]\{--blue:(#\w+)/)[1]);
for(const ui of['day','night']){const z=s.match(new RegExp(`data-look=comic\\]\\[data-ui=${ui}\\]\\{([^}]+)`))[1],v=n=>hx(z.match(new RegExp(`--${n}:(#\\w+)`))[1]),f=mx(blau,v('card'),pf),k=kon(mx(v('ink'),v('card'),tp),f);ok(k>=4.5,`Kontrast ${ui}: ${k.toFixed(1)}:1`)}
const tabs=[...s.matchAll(/data-ltab="(\w+)"/g)].map(m=>m[1]),pan=[...s.matchAll(/data-leg="(\w+)"/g)].map(m=>m[1]);ok(tabs.length===4&&tabs.join()===pan.join(),'Legende: zu jedem Reiter ein Bereich');
for(const id of['legSheet','workSheet'])ok(/class="shx">.*?data-close aria-label="Schließen"/s.test(s.slice(s.indexOf(`id="${id}"`),s.indexOf(`id="${id}"`)+700)),id+': Schließen-Kreuz oben');
process.exitCode=bad?1:0;
