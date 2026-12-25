// Schnellziele Zuhause/Arbeit (24.12.2026): Auswahl nach Namen, „Mein Auto“ zählt nie.
const fs=require('fs'),vm=require('vm');const s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const QUICK_RE'),j=s.indexOf('// Kein Netzabruf beim Öffnen');if(i<0||j<0)throw new Error('fehlt');
const q=vm.runInNewContext(s.slice(i,j)+';quickPick');
let r=q([{id:1,name:'Café'},{id:2,name:'Arbeit Süd'},{id:3,name:'zu Hause'},{id:4,name:'Zuhause'}]);
ok(r.length===2&&r[0].l==='Zuhause'&&r[0].f.id===3&&r[1].l==='Arbeit'&&r[1].f.id===2,'Zuhause (erster Treffer) und Arbeit');
ok(q([{id:1,name:'Büro Mitte'}])[0].l==='Arbeit','Büro zählt als Arbeit');ok(q([{id:1,name:'Arbeitsamt'}]).length===0,'„Arbeitsamt“ zählt nicht');
ok(q([{id:'car',name:'Home',car:1}]).length===0,'Mein Auto nie');ok(q([]).length===0&&q(null).length===0,'leer');
ok(/id="quick"/.test(s)&&/\$\('quick'\)\.onclick/.test(s)&&/renderQuick\(\)\}catch/.test(s),'Startseite verdrahtet');const rq=s.slice(s.indexOf('function quickDist'),s.indexOf('function quickGo'));ok(rq.length>50&&!/fetch|https?:/.test(rq),'Startseite: kein Netzabruf mit Standort oder Zuhause/Arbeit');process.exitCode=bad?1:0;
