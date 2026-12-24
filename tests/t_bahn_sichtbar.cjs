// A17 (24.12.2026): Ereignis „bahn“ schreibt mit, ob die Bahnzeile sichtbar war (show) und ob „Bahn kommt“ galt (due)
const s=require('fs').readFileSync('index.html','utf8').replace(/\r\n/g,'\n');let f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);if(!c)f++};
ok('tripEv bahn hängt show und due an',s.includes("b.rtT,show?1:0,due?1:0)"));
ok('Wechsel der Sichtbarkeit löst neuen Protokolleintrag aus',s.includes("+'|'+(b.bus?1:0)+'|'+(show?1:0):''"));
ok('show wird vor der Signatur berechnet',s.indexOf('show=TRAM_SHOW(')<s.indexOf("const sg=b?tgt.s.id"));
if(f)console.log('FAIL');process.exitCode=f?1:0;
