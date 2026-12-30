// F22 Vorschau „Vollsperrung ab …“ auf Route, am Ziel und an gespeicherten Orten (30.12.2026)
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const code=s.slice(s.indexOf('const HV_M='),s.indexOf('function svRender('))+s.slice(s.indexOf('function svFav('),s.indexOf('async function hvCheck('));
const T=vm.runInNewContext(code+';({svFind,svFav,svWann,setD:x=>{hvD=x}})',{Date,Math,String});
const now=new Date(2026,11,30,6).getTime(),ring=[[12.4,51.33],[12.4005,51.33],[12.4005,51.3301],[12.4,51.3301],[12.4,51.33]];
const it=(o={})=>({id:'1',k:'Vollsperrung',a:'Teststr. 4',b:'2027-01-04',e:'2027-01-15',p:[ring],...o}),durch=[[51.33005,12.39],[51.33005,12.41]],daneben=[[51.33020,12.39],[51.33020,12.41]],quer=[[51.32,12.4002],[51.34,12.4002]];
const f=(ll,d,i)=>T.svFind(ll,d,i,now);
ok(f(durch,null,[it()])[0].wo==='auf dieser Route','Route durch die Fläche (nur zwei weit entfernte Stützpunkte)');ok(f(quer,null,[it()]).length===1,'quer durch');
ok(!f(daneben,null,[it()]).length,'11 m daneben: kein Hinweis');ok(!f([[51.33005,12.39],[51.33005,12.40003]],null,[it()]).length,'nur 2 m gestreift: kein Hinweis');
ok(f(daneben,{lat:51.3304,lon:12.4002},[it()])[0].wo==='am Ziel','33 m neben dem Ziel');ok(!f(null,{lat:51.331,lon:12.4002},[it()]).length,'100 m neben dem Ziel: nichts');
ok(!f(durch,null,[it({k:'Umzug'})]).length,'Umzug zählt nicht');ok(!f(durch,null,[it({b:'2027-01-20'})]).length,'erst in über 14 Tagen: nichts');ok(!f(durch,null,[it({b:'2026-12-29'})]).length,'läuft schon: zeigt die Sperrungsebene');
ok(f(durch,null,[it({id:'b',b:'2027-01-09'}),it()])[0].x.id==='1','früheste zuerst');
ok(T.svWann(it(),now)==='ab 04.01.'&&T.svWann(it({b:'2026-12-31'}),now)==='ab morgen'&&T.svWann(it({b:'2026-12-30'}),now)==='ab heute','Datumstext über den Jahreswechsel');
const o={lat:51.33005,lon:12.4002};ok(T.svFav(o,now)==='','ohne Daten still');T.setD({items:[it()]});ok(T.svFav(o,now)==='Vollsperrung ab 04.01.: Teststr. 4'&&T.svFav({...o,car:1},now)==='','gespeicherter Ort, „Mein Auto“ hat eigene Warnung');
ok(/rbRender\(R\);svRender\(R\);/.test(s)&&/id="pvSv"/.test(s)&&/PREVIEW!==R/.test(s),'verdrahtet, alte Antwort überschreibt neue Route nicht');process.exitCode=bad?1:0;
