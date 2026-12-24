// Klare Fehler aus der Design-Bestandsaufnahme (24.12.2026): deutsche Ortsarten, Nachfrage vor „Alle eigenen löschen“, Layoutregeln für iPhone SE.
// Echte Bilder/Messungen brauchen einen Browser (Projektordner design/bestandsaufnahme-2412/werkzeug); hier werden Logik und Regeln abgesichert.
const fs=require('fs'),path=require('path'),vm=require('vm');const s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');let bad=0;
const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};const cut=(a,b)=>{const i=s.indexOf(a);if(i<0)throw new Error('nicht gefunden: '+a);return s.slice(i,s.indexOf(b,i)+b.length)};
const k=vm.runInNewContext(cut('const KIND_TXT=','};')+cut('const kindTxt=','\n')+';kindTxt');
ok(k('tourism=attraction')==='Sehenswürdigkeit','Sehenswürdigkeit statt attraction');ok(k('amenity=fuel')==='Tankstelle','Tankstelle bleibt');ok(k('shop=florist')==='Geschäft','unbekannter Laden: Geschäft');
ok(k('man_made=tower')===''&&k('')===''&&k(undefined)==='','unbekannte Art: nichts statt Englisch');
let gel=0,tm=null;const b={dataset:{},textContent:'Alle eigenen löschen'};const cx={$:()=>b,REPS:[1,2],removeRep:()=>gel++,renderMyReps(){},renderLearn(){},toast(){},setTimeout:f=>{tm=f;return 1},clearTimeout:()=>{tm=null}};
vm.runInNewContext(cut('let delAllT=0;',"gelöscht')};"),cx);
b.onclick();ok(gel===0&&/Wirklich/.test(b.textContent),'erster Tipp löscht nichts');tm();ok(!b.dataset.sure&&/^Alle/.test(b.textContent),'nach 4 s zurückgesetzt');b.onclick();ok(gel===0,'danach wieder erst Nachfrage');b.onclick();ok(gel===2&&/^Alle/.test(b.textContent),'zweiter Tipp löscht');
ok(/\.alert\.on\{[^}]*flex-wrap:wrap/.test(s),'Stau-Karte: Knöpfe unter dem Text');ok(/\.app-nav \.top\{[^}]*top:min\([^}]*--panh/.test(s),'Menü bleibt über dem Ampelfeld');
ok(!/\.trh \.th\{[^}]*ellipsis/.test(s),'Bahnziel wird nicht abgeschnitten');ok(!/\.bq button\.nein\{[^}]*#fff/.test(s),'„Nein“ nicht Weiß auf Rot');
process.exitCode=bad?1:0;
