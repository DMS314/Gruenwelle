// Test Ampel-Qualität auf der Karte (19.12.2026): Datei lsa_status.json und Funktionen aus index.html
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('let AMPQ=null'),b=s.indexOf('async function loadAmpq');
const code=s.slice(a,b);const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
eval(code+';globalThis.P=ampqParse;globalThis.G=AQ_G');
const j=JSON.parse(fs.readFileSync('lsa_status.json','utf8'));const d=P(j);
ok('Datei lesbar, 462 Anlagen in 482 Punkten',d&&d.a.length===482&&new Set(d.a.map(x=>x.id)).size===462&&d.stand==='19.12.2026'&&d.takt!=='');
const n={G:0,U:0,H:0};for(const x of d.a)n[x.c]++;
ok('Klassen G/U/H = 161/122/199 Punkte',n.G===161&&n.U===122&&n.H===199);
ok('Koordinaten in Leipzig',d.a.every(x=>x.lat>51.2&&x.lat<51.5&&x.lon>12.2&&x.lon<12.6));
ok('eindeutig je Anlage und Kreuzungsteil',new Set(d.a.map(x=>x.id+'|'+x.teil)).size===d.a.length);
ok('Teile vollständig (1/n … n/n)',d.a.filter(x=>x.teil).every(x=>{const[i,n]=x.teil.split('/').map(Number);return n>=2&&i>=1&&i<=n&&d.a.filter(y=>y.id===x.id).length===n}));
const m96=d.a.filter(x=>x.id===96);ok('Mölkau (96) zwei Punkte, 001–005 und 012–017',m96.length===2&&/^001/.test(m96[0].g)&&/^012/.test(m96[1].g)&&m96[0].lat>m96[1].lat);
ok('Fenster zeigt Kreuzungsteil',/Kreuzung '\+a\.teil/.test(s));
ok('Gruppen-Texte gültig',d.a.filter(x=>x.c!=='H').every(x=>x.g.split(' ').every(t=>/^\d+[A-Z]\d*\+?$/.test(t)&&G[t.match(/^\d+([A-Z])/)[1]])));
ok('Haltelinien-Anlagen "n/s"',d.a.filter(x=>x.c==='H').every(x=>/^\d+\/\d+$/.test(x.g)));
ok('kaputte Datei → null',P({})===null&&P(null)===null&&P({a:[[1]]}).a.length===0);
ok('Index referenziert Layer lsaq + Schalter',/id:'lsaq'/.test(s)&&/data-ampq="1"/.test(s)&&/ampq:0/.test(s));
// Takt-Messung (20.12.2026 · 2): Feld 8 je Gruppe, Schaltart F/M/V aus der Messung
eval(code+';globalThis.TK=aqTakt;globalThis.COL=AQ_COL');
ok('Takt-Feld gültig',d.a.every(x=>x.t===''||x.t.split(' ').every(t=>/^\d{3}([ab]\d+|[cdn])$/.test(t))));
ok('Takt-Punkte 256, F/M/V = 97/24/80',d.a.filter(x=>x.t).length===256&&d.a.filter(x=>x.f==='F').length===97&&d.a.filter(x=>x.f==='M').length===24&&d.a.filter(x=>x.f==='V').length===80);
ok('H-Anlagen ohne Takt',d.a.filter(x=>x.c==='H').every(x=>x.t===''&&x.f==='?'));
const t1=TK('001a90 002b87 003c 004d 005n');
ok('Takt-Texte',t1[1]==='Takt 90 s, sehr regelmäßig'&&t1[2]==='Takt ca. 87 s, erkennbar'&&t1[3]==='Takt kaum erkennbar'&&t1[4]==='kein fester Takt'&&/selten/.test(t1[5])&&Object.keys(TK('')).length===0);
ok('Farbmodi Qualität/Takt',COL[1][1][1]==='c'&&COL[2][1][1]==='f'&&/data-ampq="2"/.test(s));
ok('Stand-Text Takt',j.takt==='So 20.12.2026, 12–16 Uhr');
