// Ausspracheliste der natürlichen Stimme (ohne eSpeak in der App): alle Ansagen und Straßennamen müssen sprechbar sein. node tests/t_aussprache_liste.cjs
const fs=require('fs'),h=fs.readFileSync('index.html','utf8'),w=fs.readFileSync('stimme/worker.js','utf8');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0){console.log('FAIL Codestelle fehlt: '+a);process.exit(1)}return s.slice(i,j)};
const L=JSON.parse(fs.readFileSync('stimme/aussprache.json','utf8')).w,laut=new Function(cut(w,'const ORD =','async function say(')+';return lautschrift')();
const A=new Function(cut(h,'const LETTER=','function say(text)')+cut(h,'const MODS={','// Abbiegepfeile')+cut(h,'const lf=t=>','const farText=')+cut(h,'const SIDEADJ=','\n')+';'+cut(h,'const laneSay=','\n')+';return{speakText,MODS,stepText,lf,inDist,laneSay,SIDEADJ}')();
const say=t=>laut(A.speakText(t),L),S=[];
// Abbiegehinweise: alle Arten × Richtungen, mit und ohne Straße, nah und fern
for(const type of['depart','arrive','turn','new name','continue','end of road','fork','merge','on ramp','off ramp','roundabout','rotary','roundabout turn','exit roundabout','exit rotary','notification'])for(const modifier of Object.keys(A.MODS))for(const name of['','Prager Straße'])for(const exit of[undefined,1,2,3,4,5,6]){
 if(exit&&!/^(roundabout|rotary)$/.test(type))continue;const t=A.stepText({maneuver:{type,modifier,exit},name});S.push(t,'Jetzt '+A.lf(t),A.inDist(300)+' '+A.lf(t))}
for(let d=0;d<1000;d+=10)S.push(A.inDist(d)+' erreichst du dein Ziel');for(let d=1000;d<60000;d+=100)S.push(A.inDist(d)+' links abbiegen');
for(const s of Object.keys(A.SIDEADJ))for(const p of[0,1])for(const f of[0,1])S.push(A.laneSay(s,p,f));
S.push('Auf rechter Geradeausspur bleiben','Auf linken Geradeausspuren einordnen');
// feste Texte aller announce()-Aufrufe
for(const m of h.matchAll(/announce\('\w+',([^\n]*)/g))for(const q of m[1].split(/;(?![^`']*[`'][,)])/)[0].matchAll(/'([A-ZÄÖÜ][^'<]{3,})'/g))S.push(q[1]);
for(const n of['Sperrung','Einseitige Sperrung','Stau','Stockender Verkehr','Vollsperrung','Baustelle','Unfall','Gefahr'])S.push(`Achtung, ${n} in 1,5 Kilometern`,`Achtung, ${n} in 150 Metern`);
for(let m=1;m<=120;m++)S.push(`Stau in 800 Metern, etwa ${m} Minuten länger. Keine schnellere Route.`,`Stau voraus. Eine schnellere Route spart etwa ${m} Minuten.`);
S.push('Stau in 1,2 Kilometern, danach eine Sperrung. Keine andere Route.','Stau und Sperrung voraus. Es gibt eine andere Route.','Achtung mobiler Blitzer. Erlaubt sind 50.','Achtung, heute angekündigte Geschwindigkeitskontrolle. Erlaubt sind 100.','Tempolimit 30','Route gestartet. In 200 Metern links abbiegen','Navigation fortgesetzt. ','Zwischenstopp erreicht. Weiter zum Ziel','Du bist da. Fahrt beendet. Möchtest du eine weitere Route starten?');
for(const n of['Wetterwarnung','Markantes Wetter','Unwetterwarnung','Extremes Unwetter'])for(const e of['FROST','GLÄTTE','GLATTEIS','WINDBÖEN','STURMBÖEN','SCHWERE STURMBÖEN','ORKANBÖEN','GEWITTER','STARKES GEWITTER','SCHWERES GEWITTER mit ORKANBÖEN','STARKREGEN','HEFTIGER STARKREGEN','DAUERREGEN','LEICHTER SCHNEEFALL','STARKER SCHNEEFALL','SCHNEEVERWEHUNG','TAUWETTER','NEBEL','HITZE'])S.push(`${n}: ${e}.`);
const no=[...new Set(S)].filter(t=>!say(t));ok(`alle ${new Set(S).size} Ansagen sprechbar`,!no.length,no.slice(0,8).join(' | '));
const N=fs.readFileSync('tools/strassennamen.txt','utf8').split('\n').filter(l=>l&&l[0]!=='#'),nn=N.filter(n=>!say('Jetzt links abbiegen in '+n));ok(`alle ${N.length} Straßennamen sprechbar`,N.length>8000&&!nn.length,nn.slice(0,8).join(' | '));
ok('keine Platzhalter oder Sprachwechsel in der Lautschrift',!Object.values(L).some(v=>/[?()]/.test(v)));
ok('Ordnungszahl: 2. Ausfahrt = zweite',say('Im Kreisverkehr die 2. Ausfahrt nehmen').includes(L['zweite']));
ok('Satzende nach Zahl bleibt eine Zahl',say('Erlaubt sind 30. Weiter').includes(L['30']+'.'));
ok('Datum: des 18. Oktober = achtzehnten',say('Weiter auf Straße des 18. Oktober').includes(L['achtzehnten']));
ok('Weg klingt wie „Weg“, nicht wie „weg“',L['weg']==='vˈeːk',L['weg']);
ok('zusammengesetzter neuer Name geht',!!say('Weiter auf Birkenkirchweg'));
ok('unbekanntes Wort: null (dann spricht die Systemstimme)',say('Weiter auf Xyzkwrtq')===null);
ok('kein eSpeak in der App',!fs.readdirSync('stimme').some(f=>/phonemize|espeak/i.test(f))&&!/importScripts\([^)]*phonemize|createPiperPhonemize/.test(w)&&!/eSpeak NG \(GPL/.test(h.replace(/\/\/[^\n]*/g,'')));
