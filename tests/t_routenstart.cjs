// Routenstart (24.12.2026, Marco): vor dem ersten Losfahren keine Ampel-/Bahn-/Bushinweise (navGo), danach auch im Halt sichtbar
const s=require('fs').readFileSync('index.html','utf8').replace(/\r\n/g,'\n');let f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);if(!c)f++};
ok('startNav setzt navGo: fortgesetzt/Simulation/fährt schon → wahr, sonst falsch',s.includes("function startNav(R,crit,resumed){navGo=!!resumed||SIM.on||v>=TRIP_MOVE;navGoN=0;"));
ok('Annäherung (und damit Ampel-, Bahn-, Busanzeige) wird vor navGo verworfen, vor tgt',(()=>{const i=s.indexOf("if(NAV&&!navGo)appr=null;"),j=s.indexOf(" tgt=appr?{s:SIG.get(appr.id)");return i>0&&j>i&&j-i<200})());
// Logik des Zählers: genau die Zeile aus onFix
const line=s.split('\n').find(l=>l.startsWith(' if(NAV&&!navGo){if(v>=TRIP_MOVE'));ok('Zählerzeile in onFix gefunden',!!line);
const mk=()=>{const st={NAV:{},navGo:false,navGoN:0,v:0,jump:false,TRIP_MOVE:2.8};return{st,fix(v,jump){st.v=v;st.jump=!!jump;new Function('st',`with(st){var NAV=st.NAV,navGo=st.navGo,navGoN=st.navGoN,v=st.v,jump=st.jump,TRIP_MOVE=st.TRIP_MOVE;${line.trim()};st.navGo=navGo;st.navGoN=navGoN}`)(st)}}};
let m=mk();for(let i=0;i<5;i++)m.fix(0.3);ok('Stand: navGo bleibt falsch',!m.st.navGo);
m=mk();m.fix(9,true);m.fix(9,true);ok('GPS-Sprünge im Stand zählen nicht',!m.st.navGo);
m=mk();m.fix(4);ok('ein Fix mit Fahrt reicht nicht',!m.st.navGo);m.fix(5);ok('zwei Fixe mit Fahrt: los',m.st.navGo);
m=mk();m.fix(4);m.fix(0.2);m.fix(4);ok('Anfahren, Stopp, wieder Fahren: Zähler beginnt neu',!m.st.navGo);
ok('Vor dem Losfahren behauptet das Ampelfeld nicht „keine Ampel auf der Route“',s.includes("NAV&&!navGo?'Bereit':'Keine Ampel voraus'")&&s.includes("NAV&&!navGo?'Ampeln erscheinen, sobald du losfährst':NAV?'Bis 500 m keine"));
if(f)console.log('FAIL');process.exitCode=f?1:0;
