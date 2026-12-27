// Versteckter Diagnosemodus (27.12.2026): standardmäßig unsichtbar, Freischalten per langem Druck auf den Titel
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
ok('Zeile in Einstellungen standardmäßig versteckt',/<div class="sr dgHid" id="dgRow">/.test(s));
ok('Startknopf standardmäßig versteckt',/<button class="btn big dgHid" id="dgHome">/.test(s));
ok('Verstecken per CSS',s.includes('.dgHid{display:none!important}'));
ok('Geste: Titel 2 s halten, Speicher gw_dgmode',s.includes("querySelector('#start h1')")&&s.includes('},2000)')&&s.includes("LS.set('gw_dgmode'"));
ok('Knopf startet Diagnose ohne Fahrtstart-Knopf',s.includes("$('dgHome').onclick=dgStart"));
process.exit(f);
