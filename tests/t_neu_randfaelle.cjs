// Gegenprüfung der neuen Funktionen (30.12.2026): fremde/kaputte Links, kein Standort, volle Trefferliste, gerundete Orte
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('fehlt '+a);return s.slice(i,j)};
const L=vm.runInNewContext(cut('const zlNum=','// Name fürs Senden')+';({zielLink,zielParse})',{URL,Math,isFinite,decodeURIComponent,encodeURIComponent});
const u=L.zielLink({lat:51.34,lon:12.37,name:'Bad (Nord)'},'https://x.test/');ok(/%28Nord%29$/.test(u)&&L.zielParse(u).name==='Bad (Nord)','Klammern im Namen überstehen Nachrichten-Apps');
const g=L.zielParse('https://www.google.com/maps/@51.3400,12.3700,15z');ok(g&&g.lat===51.34&&g.lon===12.37,'Google-Kartenausschnitt ohne Ort: Kartenmitte');
(async()=>{
 const mk=()=>{const el={},calls=[];const $=k=>el[k]||(el[k]={style:{},textContent:'',innerHTML:''});return{el,calls,$}};
 {const{el,calls,$}=mk(),f=vm.runInNewContext('let qn=0,RES=[],cur=null,map=null;'+cut('async function search(q)',"$('res').onclick=")+';search',{$,zielParse:L.zielParse,tfetch:async x=>{calls.push(x);throw 0},Promise,Math,Set,encodeURIComponent,FAV:[]});
  for(const t of['https://example.com/geheim?token=1','https://x.test/#ziel=999,12','https://www.openstreetmap.org/user/test'])await f(t);ok(!calls.length&&/kein lesbares Ziel/.test(el.resInfo.textContent),'fremde und kaputte Links gehen nicht an die Suche');
  await f('Augustusplatz 5');ok(calls.length===2,'normale Suche läuft weiter')}
 {const{el,$}=mk();let tick,rec=[],pv=[],to=[];const c={$,LS:{},watch:1,SIM:{on:false},NAV:null,cur:null,zlRecent:d=>rec.push(d.name),preview:d=>pv.push(d.name),toast:t=>to.push(t),setInterval:fn=>{tick=fn;return 1},clearInterval:()=>{tick=()=>{}}};$('start').style.display='none';
  const run=vm.runInNewContext(cut('let zlIv=null;','function zlOpen()')+';zlStart',c);tick=()=>{};run({name:'Z'});ok(rec[0]==='Z','Ziel sofort gemerkt');for(let i=0;i<95;i++)tick();ok(!pv.length&&/Noch kein Standort/.test(to[0]),'ohne Standort: Hinweis statt Stille');
  run({name:'Z2'});c.cur={};tick();ok(pv[0]==='Z2','mit Standort: Vorschau');run({name:'Z3'});c.NAV={};tick();ok(pv.length===1,'laufende Navigation bleibt')}
 {const{$}=mk(),Q=[];const f=vm.runInNewContext('const catC=new Map(),CAT_OFF=1500,CAT_NEAR=[3000,9000];'+cut('async function catLoad(','async function catGo(')+';catLoad',{overpass:async q=>{Q.push(q);return{}},catParse:()=>[1,2,3],Date,Map});
  await f(['fuel','x','nwr[amenity=fuel]'],{lat:51.33971,lon:12.37314},null);ok(/around:3000,51\.340,12\.373\)/.test(Q[0]),'Standort nur auf rund 100 m gerundet');ok(/tags 1500;/.test(Q[0]),'Innenstadt: Trefferliste nicht bei 200 abgeschnitten')}
 {const K=vm.runInNewContext(cut('function catRank(','let CATON=')+';catRank',{dist:(a,b)=>Math.abs(a.lat-b.lat)*111195,fmt:m=>m+' m'})([{name:'Kunden',lat:51.301,lon:12,oh:'',nk:1},{name:'frei',lat:51.304,lon:12,oh:''}],{lat:51.3,lon:12},null,0);ok(K[0].name==='frei'&&K.length===2,'Kundenparkplätze stehen unter den allgemeinen')}
 ok(/Overpass\), bei „Parken“ und „Laden“ nicht\. Wetterwarnungen und Frost-Hinweis/.test(s),'Dienste in den Quellen genannt');
 process.exit(bad?1:0)})();
