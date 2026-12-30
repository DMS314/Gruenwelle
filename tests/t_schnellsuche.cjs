// F24 Schnellsuche nach Kategorien (30.12.2026): Öffnungszeiten, Feiertage, Reihenfolge an der Route
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('fehlt '+a);return s.slice(i,j)};
const dist=(a,b)=>Math.hypot((a.lat-b.lat)*111195,(a.lon-b.lon)*69500),fmt=m=>Math.round(m)+' m';
const T=vm.runInNewContext(cut('const CATS=','let CATON=')+';({CATS,feiertag,ohState,ohText,catParse,catRank})',{dist,fmt,Date,Math,snap:(R,la,lo,i)=>({s:(lo-12.3)*69500,d:Math.abs(la-51.3)*111195,i:0})});
const D=(y,m,d,h=12,i=0)=>new Date(y,m-1,d,h,i).getTime(),x=(t,n)=>T.ohText(T.ohState(t,n));
const W=D(2026,12,30,5,30);// Mittwoch
ok(x('24/7',W)==='rund um die Uhr geöffnet','24/7');ok(x('Mo-Fr 05:00-22:00; Sa 06:00-22:00; Su 07:00-22:00',W)==='geöffnet bis 22:00','einfach geöffnet');
ok(x('Mo-Sa 07:00-20:00',W)==='geschlossen, öffnet 07:00'&&x('Mo-Sa 07:00-20:00',D(2026,12,30,21))==='geschlossen','geschlossen, mit und ohne spätere Öffnung');
ok(x('Mo-Fr 08:00-12:00,14:00-18:00',D(2026,12,30,13))==='geschlossen, öffnet 14:00','Mittagspause');ok(x('Mo-Fr 08:00-18:00, Sa 09:00-14:00',D(2027,1,2,10))==='geöffnet bis 14:00','Komma statt Strichpunkt');
ok(x('Mo,We,Fr 08:00-18:00',D(2026,12,30,10))==='geöffnet bis 18:00'&&x('Mo,We,Fr 08:00-18:00',D(2026,12,29,10))==='geschlossen','Tagesliste');
ok(x('Fr-Mo 18:00-02:00',D(2026,12,29,1))==='geöffnet bis 02:00','über Mitternacht, Woche über Sonntag');ok(x('Mo-Su 06:00-24:00',W)===`geschlossen, öffnet 06:00`&&x('Mo-Su 06:00-24:00',D(2026,12,30,23))==='geöffnet bis 24:00','bis 24:00');
ok(x('Mo-Su 00:00-24:00',W)==='rund um die Uhr geöffnet','jeden Tag 0 bis 24');ok(x('Mo-Fr 08:00-18:00; We off',D(2026,12,30,10))==='geschlossen','spätere Regel gewinnt');
ok(x('Mo-Sa 08:00-20:00; PH off',D(2027,1,1,10))==='geschlossen'&&x('Mo-Sa 08:00-20:00',D(2027,1,1,10))===''&&x('24/7',D(2027,1,1,10))==='rund um die Uhr geöffnet','Neujahr: PH-Regel gilt, ohne Regel keine Aussage');
ok(['','Mo-Fr 08:00+','Jan-Mar 08:00-10:00','Mo-Fr 08:00-18:00 "nach Vereinbarung"','sunrise-sunset','Mo[1] 10:00-12:00','nach Absprache'].every(t=>T.ohState(t,W)===null),'Unklares: keine Aussage');
ok(T.ohState('Mo-Fr 08:00-18:00',D(2026,12,31,10))===null&&T.ohState('24/7',D(2026,12,31,10)).o,'Silvester: keine Aussage außer 24/7');
const F=(m,d,y=2027)=>T.feiertag(new Date(y,m-1,d));ok([[1,1],[3,26],[3,29],[5,1],[5,6],[5,17],[10,3],[10,31],[11,17],[12,25],[12,26]].every(a=>F(...a)),'sächsische Feiertage 2027');
ok(![[3,27],[3,28],[1,6],[11,24],[11,1],[12,24],[5,27]].some(a=>F(...a))&&F(11,18,2026)&&F(4,3,2026)&&F(4,6,2026),'keine falschen, 2026 passt (Buß- und Bettag 18.11., Karfreitag 3.4.)');
const cat=T.CATS.find(c=>c[0]==='fuel'),P=T.catParse({elements:[{lat:51.3,lon:12.4,tags:{name:'A'}},{center:{lat:51.3001,lon:12.4},tags:{name:'A'}},{lat:51.31,lon:12.4,tags:{}},{tags:{name:'ohne Ort'}}]},cat);ok(P.length===2&&P[1].name==='Tankstelle','Doppelte (Punkt + Fläche) einmal, ohne Namen lesbar');
const L=[{name:'weit neben',lat:51.31,lon:12.34,oh:''},{name:'an Route',lat:51.3001,lon:12.36,oh:''},{name:'zu',lat:51.3001,lon:12.35,oh:'Mo-Su 08:00-09:00'},{name:'hinter',lat:51.3,lon:12.30,oh:''},{name:'3 km weg',lat:51.33,lon:12.35,oh:''}];
const R=T.catRank(L,null,{R:{},s:700,i:0},W).map(x=>x.name);ok(R.join()==='an Route,weit neben,zu','Route: kleiner Umweg zuerst, Geschlossenes unten, Überholtes und Entferntes weg: '+R);
ok(T.catRank(L,{lat:51.3,lon:12.3},null,W)[0].name==='hinter','ohne Route: das Nächste zuerst');
ok(/id="catRow"/.test(s)&&/if\(my!==qn\)return;\n if\(!L\)/.test(s)&&/nicht erreichbar, bitte gleich noch einmal tippen/.test(s),'verdrahtet, alte Antworten verworfen, Fehler nicht als „nichts gefunden“');ok(/if\(srchBack\)\$\('prevSheet'\)\.classList\.remove/.test(s)&&/const b=srchBack&&PREVIEW&&!NAV/.test(s),'Vorschau verdeckt die Suche nicht, „Abbrechen“ bringt sie zurück');process.exitCode=bad?1:0;
