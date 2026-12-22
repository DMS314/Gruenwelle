// Test 22.12.2026 · 3: an jeder Ampel eine Prognose (Chance ohne Halt, Wartezeit auch ohne eigene Halte, Sperre bei gelernten Fehlschlägen)
const fs=require('fs'),src=fs.readFileSync(__dirname+'/../index.html','utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('nicht gefunden: '+a);return src.slice(i,j)};
const X=new Function(`let OBS={};const LS={get:(k,d)=>d,set(){}},merged=k=>OBS[k];`+cut('const sigNight=','const ageW')+cut('const WZ_N=6','function cityFuzzOk')+
 `;return{setO:o=>{OBS=o;alleC=null},anfahrten,alleStat,chance,chTxt,chSrc,waitSpan,lernBad,lernRec,wzTxt}`)();
let ok=0,bad=0;const T=(n,g,w)=>{if(JSON.stringify(g)===JSON.stringify(w)){ok++;console.log('ok  '+n)}else{bad++;console.log('FAIL '+n+': '+JSON.stringify(g)+' statt '+JSON.stringify(w))}};
const D=86400,tag=Math.floor(new Date(2026,11,15,12).getTime()/1000),nacht=tag+11*3600;   // Di 12 Uhr, Di 23 Uhr
const frei=(n,t=tag)=>Array.from({length:n},(_,i)=>t-(i%4)*3600*0-i*7*D);
X.setO({});
T('ganz neu: trotzdem eine Prognose',X.chTxt(X.chance('neu',tag)),'Eher Grün · 75\u00a0%');
T('Quelle neu',X.chSrc(X.chance('neu',tag)),'hier neu, Schnitt aller Ampeln');
T('Wartezeit ganz ohne Halte',!!X.waitSpan('neu',tag,0),true);
X.setO({a:{g:[],p:frei(12),r:[],q:[]},b:{g:[],p:[],r:frei(12).map(t=>[t,t+40]),q:[]}});
T('12× frei',/^Meist Grün · (9\d)/.test(X.chTxt(X.chance('a',tag))),true);
T('12× Halt',/^Meist Rot · (8|9)\d/.test(X.chTxt(X.chance('b',tag))),true);
T('Halt, Grün und Abfahrt sind eine Anfahrt',X.anfahrten({r:[[tag,tag+60]],g:[tag+60.5],p:[tag+64],q:[]}).length,1);
T('Halt unter 3 s zählt nicht als Halt',X.anfahrten({r:[[tag,tag+2]],g:[],p:[],q:[]})[0].h,0);
T('Nacht zählt nicht für den Tag',X.chance('a',nacht).n,0);
const w=X.waitSpan('b',tag,0);T('eigene Halte: Spanne enthält 40 s',w.lo<=40&&w.hi>=40&&!w.mix,true);
T('Wartezeit läuft herunter',X.waitSpan('a',tag,30).hi<=X.waitSpan('a',tag,0).hi,true);
T('nach 200 s keine Spanne mehr',X.waitSpan('a',tag,200),null);
X.lernRec('k',0);T('1 Fehlschlag sperrt nicht',X.lernBad('k'),false);X.lernRec('k',0);T('2 Fehlschläge sperren',X.lernBad('k'),true);
X.lernRec('k',1);X.lernRec('k',1);T('2 Treffer geben wieder frei',X.lernBad('k'),false);
for(const p of[0,.2,.49,.5,.79,1])T('Text bei '+p,/^(Meist|Eher) (Grün|Rot) · \d\d\u00a0%$/.test(X.chTxt({p,n:1})),true);
console.log(`${ok} ok, ${bad} Fehler`);process.exit(bad?1:0)
