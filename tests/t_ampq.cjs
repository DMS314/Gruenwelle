// Test Ampel-Qualität auf der Karte (19.12.2026): Datei lsa_status.json und Funktionen aus index.html
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('let AMPQ=null'),b=s.indexOf('async function loadAmpq');
const code=s.slice(a,b);const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
eval(code+';globalThis.P=ampqParse;globalThis.G=AQ_G');
const j=JSON.parse(fs.readFileSync('lsa_status.json','utf8'));const d=P(j);
ok('Datei lesbar, 462 Anlagen',d&&d.a.length===462&&d.stand==='19.12.2026');
const n={G:0,U:0,H:0};for(const x of d.a)n[x.c]++;
ok('Klassen G/U/H = 151/112/199',n.G===151&&n.U===112&&n.H===199);
ok('Koordinaten in Leipzig',d.a.every(x=>x.lat>51.2&&x.lat<51.5&&x.lon>12.2&&x.lon<12.6));
ok('eindeutige Anlagennummern',new Set(d.a.map(x=>x.id)).size===d.a.length);
ok('Gruppen-Texte gültig',d.a.filter(x=>x.c!=='H').every(x=>x.g.split(' ').every(t=>/^\d+[A-Z]\d*\+?$/.test(t)&&G[t.match(/^\d+([A-Z])/)[1]])));
ok('Haltelinien-Anlagen "n/s"',d.a.filter(x=>x.c==='H').every(x=>/^\d+\/\d+$/.test(x.g)));
ok('kaputte Datei → null',P({})===null&&P(null)===null&&P({a:[[1]]}).a.length===0);
ok('Index referenziert Layer lsaq + Schalter',/id:'lsaq'/.test(s)&&/data-ampq="1"/.test(s)&&/ampq:0/.test(s));
