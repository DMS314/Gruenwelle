// Diagnose-Modus: Tipps je Richtung und Auswertung (25.12.2026)
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
const i=s.indexOf('function dgAuswert(tap)'),j=s.indexOf('function dgAuswertHtml');
const dgAuswert=new Function(s.slice(i,j)+';return dgAuswert')();
// Geradeaus Grün 0 s, Rot 30 s, Links Grün 32,5 s; zweiter Umlauf 100/131/133,5
const t=(ms,a,r)=>[ms,a,null,r,'Osten',90];
const A=dgAuswert([t(0,'gruen','s'),t(30000,'rot','s'),t(32500,'gruen','l'),t(45000,'rot','l'),t(100000,'gruen','s'),t(131000,'rot','s'),t(133500,'gruen','l'),[1,'gruen','x']])[0];
ok('Zufahrt Osten',A.zufahrt==='Osten');
ok('Dauer Geradeaus 30–31 s',A.dauerGeradeaus.n===2&&A.dauerGeradeaus.min===30&&A.dauerGeradeaus.max===31);
ok('Abstand Links 2,5 s',A.abstandLinks.n===2&&A.abstandLinks.min===2.5&&A.abstandLinks.max===2.5);
ok('Links-Dauer 12,5 s',A.dauerLinks.n===1&&A.dauerLinks.min===12.5);
ok('Tasten je Richtung im Blatt',['s','l','r'].every(k=>['gruen','gelb','rot'].every(a=>s.includes(`data-dgr="${k}:${a}"`))));
ok('Taste Fußgänger',s.includes('data-dg="fuss"')&&s.includes("fuss:'Fußgänger"));
ok('alte Tasten bleiben',s.includes('data-dg="bahnEin"')&&s.includes('data-dg="busAb"'));
process.exit(f);
