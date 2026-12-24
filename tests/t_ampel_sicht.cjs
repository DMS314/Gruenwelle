// Ampel erscheint nicht zu früh (24.12.2026, Marco: Simulation Breslauer Str., Ampel 440 m voraus hinter einem Abbiegen)
const s=require('fs').readFileSync('index.html','utf8').replace(/\r\n/g,'\n');let f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);if(!c)f++};
const a=s.indexOf('const AMP_SICHT='),b=s.indexOf('function turnVorAmpel(');
const {ampelSichtbar}=new Function(s.slice(a,b)+';return{ampelSichtbar}')();
const ms=k=>k/3.6;
ok('Bildfall: 39 km/h, 440 m, Spanne (ohne Empfehlung), Abbiegen davor (Ampel 250 m dahinter) → ausgeblendet',!ampelSichtbar(440,ms(39),false,{noch:true,gap:250}));
ok('ohne Abbiegen, ohne Empfehlung, 30 km/h: erst ab 150 m',!ampelSichtbar(151,ms(30),false,null)&&ampelSichtbar(150,ms(30),false,null));
ok('ohne Abbiegen, ohne Empfehlung, 50 km/h: erst ab 208 m',!ampelSichtbar(210,ms(50),false,null)&&ampelSichtbar(208,ms(50),false,null));
ok('mit Empfehlung, ohne Abbiegen: wie bisher bis 500 m',ampelSichtbar(500,ms(50),true,null)&&!ampelSichtbar(501,ms(50),true,null));
ok('mit Empfehlung, Abbiegen davor (> 100 m vor der Ampel): ausgeblendet bis das Abbiegen geschafft ist',!ampelSichtbar(150,ms(50),true,{noch:true,gap:150}));
ok('mit Empfehlung, Abbiegen schon geschafft (kein turn): bis 500 m',ampelSichtbar(450,ms(50),true,null));
ok('Ampel folgt ≤ 100 m nach dem Abbiegen, mit Empfehlung 30 km/h: ab 200 m, 50 km/h: ab 278 m',ampelSichtbar(200,ms(30),true,{noch:true,gap:80})&&!ampelSichtbar(201,ms(30),true,{noch:true,gap:80})&&ampelSichtbar(277,ms(50),true,{noch:true,gap:80})&&!ampelSichtbar(280,ms(50),true,{noch:true,gap:80}));
ok('Ampel folgt ≤ 100 m nach dem Abbiegen, ohne Empfehlung: normale Spanne (150 m bei 30 km/h)',ampelSichtbar(140,ms(30),false,{noch:true,gap:80})&&!ampelSichtbar(160,ms(30),false,{noch:true,gap:80}));
ok('im Stand: Untergrenze 150 m',ampelSichtbar(150,0,false,null)&&!ampelSichtbar(200,0,false,null));
ok('Anzeige gate: nur für Navigation, nicht bei laufendem Halt',/if\(NAV&&!\(appr&&appr\.id===tgt\.s\.id&&\(appr\.stopT\|\|dRaw<80\)\)\)\{let adv/.test(s));
ok('Lernen/Annäherung unberührt: findTarget nicht an ampelSichtbar gekoppelt',!/function findTarget[\s\S]{0,900}ampelSichtbar/.test(s));
if(f)console.log('FAIL');process.exitCode=f?1:0;
