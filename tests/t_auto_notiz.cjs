// F25 „Mein Auto“: Notiz, eigenes Symbol, Fußweg in der Karten-App (30.12.2026)
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const carNote='),j=s.indexOf('new MutationObserver',i),T=vm.runInNewContext(s.slice(i,j)+';({carNote,walkUrl})');
ok(T.carNote('  Ebene 3,\n Platz 214 ')==='Ebene 3, Platz 214'&&T.carNote('x'.repeat(200)).length===80&&T.carNote(null)==='','Notiz gekürzt und gesäubert');
ok(T.walkUrl({lat:51.3,lon:12.4},'iPhone')==='https://maps.apple.com/?daddr=51.300000,12.400000&dirflg=w'&&/travelmode=walking/.test(T.walkUrl({lat:51.3,lon:12.4},'Android')),'Fußweg: Apple Karten bzw. Google Maps');
const k=s.indexOf('function renameFav('),R=(f,a)=>{const c={FAV:[f],prompt:()=>a,carNote:T.carNote,n:0,saveFav(){c.n++}};vm.runInNewContext(s.slice(k,s.indexOf('function delFav('))+';renameFav',c)(f.id);return{f,n:c.n}};
let r=R({id:'car',name:'Mein Auto',car:1},'Ebene 3');ok(r.f.note==='Ebene 3'&&r.f.name==='Mein Auto','Stift am Auto schreibt eine Notiz, Name bleibt');r=R({id:'car',car:1,note:'alt'},'');ok(r.f.note==='','leere Eingabe löscht');
r=R({id:'car',car:1,note:'alt'},null);ok(r.f.note==='alt'&&!r.n,'Abbrechen lässt sie stehen');r=R({id:5,name:'A'},'B');ok(r.f.name==='B'&&r.f.note===undefined,'andere Orte: weiter Umbenennen');
const c=s.slice(s.indexOf('function carSave()'),s.indexOf('function carSave()')+500);ok(!/note/.test(c),'neuer Parkplatz beginnt ohne alte Notiz');ok(/📝 \$\{esc\(f\.note\)\}/.test(s)&&/'icon-image':\['get','ico'\],'icon-size':\['interpolate',\['linear'\],\['zoom'\],11/.test(s),'Notiz entschärft, eigenes Symbol');process.exitCode=bad?1:0;
