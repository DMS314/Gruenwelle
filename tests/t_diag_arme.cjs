// Diagnoseblatt: echte Zufahrten aus den Straßen der Karte (27.12.2026)
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
const i=s.indexOf('function dgArme(feats,p)'),j=s.indexOf('function dgArmeKarte');
const dgArme=new Function(s.slice(i,j)+';return dgArme')();
const p={lat:51.32,lon:12.4139},m=51.32,kx=111320*Math.cos(m*Math.PI/180);
const ll=(dx,dy)=>[p.lon+dx/kx,p.lat+dy/110540];
// Schönbachstr. von West nach Ost durch die Ampel, Seitenstraße von Süden
const F=[{nm:'Schönbachstraße',ls:[[ll(-80,0),ll(-40,0),ll(0,2),ll(40,0),ll(90,0)]]},{nm:'Querstraße',ls:[[ll(0,-90),ll(1,-40),ll(0,-3)]]}];
const A=dgArme(F,p);
ok('3 Arme',A.length===3);
const e=A.find(a=>a.nm==='Schönbachstraße'&&a.arm>45&&a.arm<135),w=A.find(a=>a.nm==='Schönbachstraße'&&a.arm>225&&a.arm<315);
ok('Arm Ost: Fahrt nach Westen',e&&e.fahrt>255&&e.fahrt<285);
ok('Arm West: Fahrt nach Osten',w&&w.fahrt>75&&w.fahrt<105);
ok('Querstraße von Süden: Fahrt nach Norden',A.some(a=>a.nm==='Querstraße'&&(a.fahrt<15||a.fahrt>345)));
ok('Straße weit weg zählt nicht',dgArme([{nm:'Fern',ls:[[ll(-80,60),ll(80,60)]]}],p).length===0);
ok('Auswahl nennt Straße und Fahrtrichtung',s.includes('auf ${esc(a.nm)} · Fahrt nach ${z}'));
ok('über 50 m: Hinweis statt Schätzung',s.includes('Zu weit weg:')&&s.includes('if(d>50)return null'));
ok('Definition ein/ab an den Tasten',s.includes('id="dgDef"')&&s.includes('Türen auf'));
ok('Definition in der Datei',s.includes('bahnZ=[ms, Art, Linie'));
process.exit(f);
