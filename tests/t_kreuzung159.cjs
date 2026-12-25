// Anlage 159: Protokoll aller Gruppen der Kreuzung (25.12.2026). Prüft Aufruf vor dem Abbruch "keine Gruppe" und die Felder.
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
ok('kreuzungLog vor der Gruppenauswahl',s.indexOf('kreuzungLog(a,s,pub);const G={}')>0&&s.indexOf('kreuzungLog(a,s,pub);const G={}')<s.indexOf('a.cityNone=1;return'));
ok('Ereignis gruppenKreuzung mit Fenstern',/tripEv\('gruppenKreuzung',a\.id,a\.key,\{stand:[^}]*gruppen:L\}/.test(s)&&s.includes('fenster:cWin(g)'));
ok('nur Anlage 159 (Linksabbieger-Ampel)',s.includes('const KREUZUNG_LOG=[4449618788]'));
process.exit(f);
