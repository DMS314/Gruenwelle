// A3 (26.12.2026): Die drei Fehler der Fahrt 10.12. (PR #65) sind im Code und bleiben es.
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let f=0;const ok=(n,c)=>{console.log((c?'ok  ':'FAIL ')+n);if(!c)f=1};
// 1 Geister-Durchfahrten: abseits der Route (offN>0) sucht findTarget nach Fahrtrichtung, dieselbe Ampel ist nach einer Durchfahrt gesperrt
const ft=s.slice(s.indexOf('function findTarget(p)'),s.indexOf('const HALT_KURZ'));
ok('1a findTarget nutzt die Route nur ohne offN',ft.includes('NAV&&NAV.onRoute&&!(NAV.offN>0)'));
ok('1b abseits: Suche nach Fahrtrichtung (heading, Winkel, Seitenabstand)',ft.includes('if(heading==null)return null')&&ft.includes('lat>25')&&ft.includes('SIG.values()'));
ok('1c Sperre nach Durchfahrt (FIN_LOCK 45 s) in der Annäherung',s.includes('FIN_LOCK=45')&&s.includes('LASTFIN&&LASTFIN.id===f.s.id&&t-LASTFIN.t<FIN_LOCK'));
// 2 Kreuzungsknoten: bis 50 m zusammenfassen, kurz danach ohne Halt keine eigene Durchfahrt
ok('2a JUNC_M 50 m',s.includes('JUNC_M=50,JUNC_T=12'));
ok('2b zweiter Knoten ohne Halt zählt nicht (gleicheKreuzung)',s.includes("pf.id!==a.id&&t-pf.t<JUNC_T&&!a.stopT")&&s.includes("tripEv('gleicheKreuzung'"));
ok('2c Routenknoten bis JUNC_M zusammengefasst',s.includes('o.s-l.s>JUNC_M||dist(o.sig,l.sig)>JUNC_M'));
// 3 Abbiegerichtung: weicht der echte Weg um mehr als 60° von der Route ab, gilt der echte Weg
ok('3 echte Richtung bei > 60° Abweichung',s.includes("Math.abs(adiff(dA,TURN_DEG[a.rturn]??0))>60){a.turn=turnOfDeg(dA);a.turnSrc='Fahrt (Route: '+a.rturn+')'"));
process.exit(f);
