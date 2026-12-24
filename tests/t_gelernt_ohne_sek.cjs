// A14 (24.12.2026, Marco: Anzeigeregel A vom 10.12. gilt): Gelerntes erscheint nie als Sekunden
const s=require('fs').readFileSync('index.html','utf8').replace(/\r\n/g,'\n');let f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);if(!c)f++};
const i=s.indexOf('tend=!sek&&!m.city'),l=s.slice(i,s.indexOf('\n',i));
ok('Tendenz-Zeile gefunden',i>0);
ok('Tendenz enthält keine Sekundenzahl („ca. Grün in“)',!/ca\. Grün in/.test(l));
ok('nur Wörter: Wechselt bald / Voraussichtlich Grün / Rot',/Wechselt bald/.test(l)&&/Voraussichtlich Grün/.test(l)&&/Voraussichtlich Rot/.test(l));
ok('Legende verspricht keine gelernten Sekunden',!/Sekunden aus deinen Fahrten/.test(s));
if(f)console.log('FAIL');process.exitCode=f?1:0;
