// Test 23.12.2026 · 1: Nachtfragen als Liste am Ziel, Halt weit vor der Ampel, „Grün“ trotz Halt, Rückstau nachts, Bahnzeile ohne Flackern
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('fehlt: '+a);return s.slice(i,j)};
const line=a=>cut(a,'\n');
let n=0,f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);c?n++:f++};
const mk=(store={})=>{const els={},calls=[],evs=[],toasts=[];
 const M=new Function('store','els','calls','evs','toasts',`
const LS={get:(k,d)=>store[k]!==undefined?JSON.parse(JSON.stringify(store[k])):d,set:(k,x)=>{store[k]=JSON.parse(JSON.stringify(x))}};
const $=id=>els[id]||(els[id]={textContent:'',innerHTML:'',classList:{s:new Set(),add(c){this.s.add(c)},remove(c){this.s.delete(c)},contains(c){return this.s.has(c)}}});
const carSave=()=>{},histAdd=()=>{},esc=x=>String(x??''),say=()=>{},toast=t=>toasts.push(t),tripSave=()=>{},tripKey=t=>'gw_trip_'+t.start,rpc=(fn,p)=>{calls.push([fn,p]);return Promise.resolve()};
const set={share:1},SIM={on:false},drive={aus:9,green:0},HITS={n:0,ok:0,an:0,aok:0,d:[]},closeSheets=()=>{},setTimeout=()=>{},setInterval=()=>{},tfetch=()=>Promise.reject(new Error('aus'));
let v=0,NAV=null,watch=1,PEND=[],OBS={},TRIP=null,TRIPS=[],tripHold=false,tripStill=0;const SIG=new Map();let AMPQ=null;
const dist=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lon-b.lon)*69560);
const tripEv=(...x)=>evs.push(x),saveObs=()=>{},renderStats=()=>{},renderLearn=()=>{},hitInfo=()=>{},toSrv=x=>x;
${cut('// Rückfrage-Leiste allgemein','const BQ_NACH=')}
${cut('// ---------- Ampel-Rückfragen','function finalizeAppr(a,t){')}
${cut('function tripEnd()','// Speicher (15.12.2026)')}
return{merk:ampFrageMerk,tick:ampFrageTick,nqTick,wahl:nqWahl,alle:nqAlle,fertig:nqFertig,name:nqName,antwort:frageAntwort,bek:nachtAusBek,end:tripEnd,NQ:()=>NQ,OBS:()=>OBS,alt:ms=>{AQP.at-=ms},
 setV:x=>{v=x},setNAV:x=>{NAV=x},trip:t=>{TRIP=t;TRIPS=[t]},trips:()=>TRIPS,karte:(id,la,lo,a)=>{SIG.set(id,{id,lat:la,lon:lo});AMPQ={a}}};`)(store,els,calls,evs,toasts);return{M,els,calls,evs,toasts,store}};
const auf=x=>!!x.els.nqSheet&&x.els.nqSheet.classList.contains('on');
const A=(id,x)=>({id,key:id+'_0',nacht:'unbekannt',stopT:0,str:'Straße '+id,...x}),O=()=>({g:[],p:[],r:[]});
// Liste
{const x=mk(),{M}=x;M.trip({start:Date.now()-6e5,ev:[],fx:[]});for(let i=1;i<=4;i++)M.merk(A(i),O(),1000+i);
 ok('vier Ampeln hintereinander: alle gemerkt',M.NQ().length===4&&x.store.gw_nq.length===4);
 M.merk(A(9,{stopT:5}),O(),1);M.merk(A(8,{nacht:null}),O(),1);ok('Halt und sicheres Grün kommen nicht in die Liste',M.NQ().length===4);
 M.nqTick();ok('während der Fahrt keine Liste',!auf(x));
 M.alt(20000);M.tick();M.antwort('aus');ok('unterwegs beantwortet → aus der Liste',M.NQ().map(e=>e.id).join()==='1,2,3'&&M.bek('4_0'));
 M.merk(A(4,{nacht:'aus'}),O(),5);ok('als aus bestätigt → keine neue Frage',M.NQ().length===3);
 M.setV(4);M.end();M.nqTick();ok('rollt noch → keine Liste',!auf(x));
 M.setV(0);M.nqTick();ok('steht am Ziel → Liste mit 3 Zeilen',auf(x)&&(x.els.nqL.innerHTML.match(/class="nq"/g)||[]).length===3&&/3 Ampeln/.test(x.els.nqS.textContent));
 ok('ohne Auswahl „Überspringen“',x.els.nqOk.textContent==='Überspringen');
 M.wahl(1,'an');M.wahl(0,'an');M.wahl(0,'an');ok('nochmal tippen nimmt zurück',M.NQ()[0].x===null&&M.NQ()[1].x==='an');
 M.alle();ok('„Alle aus“ füllt nur offene',M.NQ().map(e=>e.x).join()==='aus,an,aus'&&x.els.nqOk.textContent==='Speichern (3)');
 const c0=x.calls.length;M.fertig();ok('drei Antworten gesendet, Liste leer und zu',x.calls.length===c0+3&&M.NQ().length===0&&x.store.gw_nq.length===0&&!auf(x));
 ok('An → als Durchfahrt gelernt, Aus → 14 Tage aus',M.OBS()['2_0'].p[0]===1002&&!M.OBS()['1_0'].p.length&&M.bek('1_0')&&!M.bek('2_0')&&M.bek('3_0'));
 ok('Antworten stehen im Protokoll der beendeten Fahrt',M.trips()[0].ev.filter(e=>e[1]==='ampelAntwort').length===3&&x.store['gw_trip_'+M.trips()[0].start].ev.length>=3);
 M.nqTick();ok('kommt nicht noch einmal',!auf(x))}
{const x=mk(),{M}=x;M.trip({start:Date.now(),ev:[],fx:[]});M.merk(A(1),O(),1);M.merk(A(2),O(),2);M.end();M.nqTick();M.wahl(0,'aus');M.fertig();
 ok('offen gelassen → nichts gesendet, nur vermerkt',x.calls.length===1&&M.trips()[0].ev.some(e=>e[1]==='ampelFrage'&&e[5]==='offen'))}
{const x=mk({gw_nq:[{id:1,key:'1_0',at:Date.now()-36e5,t:1,n:'A'},{id:2,key:'2_0',at:Date.now()-13*36e5,t:1,n:'B'}]});ok('Neustart: gemerkt bleibt, älter als 12 h fällt weg',x.M.NQ().map(e=>e.id).join()==='1')}
{const x=mk(),{M}=x;M.trip({start:1,ev:[],fx:[]});M.end();M.nqTick();ok('nichts offen → keine Liste',!auf(x))}
{const x=mk(),{M}=x;M.karte(1,51,12,[{lat:51.0002,lon:12,n:'01371 Engelsdorfer Str./Sommerfelder Str./Paunsdor'.padEnd(50,'x')},{lat:51.01,lon:12,n:'fern'}]);M.karte(3,51.01,12,[{lat:51.01,lon:12,n:'S-01137 Dübener Landstr./Regensburger Str. (SBA) ('}]);
 ok('Name aus Stadtliste ohne Nummer und Klammer',M.name({id:3})==='Dübener Landstr. / Regensburger Str.');
 M.karte(1,51,12,[{lat:51.0002,lon:12,n:'01371 Engelsdorfer Str./Sommerfelder Str./Paunsdor'}]);ok('abgeschnittener Teil fällt weg',M.name({id:1})==='Engelsdorfer Str. / Sommerfelder Str.');
 ok('ohne Stadtliste die Straße',M.name({id:77,n:'Holzhäuser Straße'})==='Holzhäuser Straße')}
 {const{M}=mk();M.karte(1,51,12,[{lat:51,lon:12,n:''}]);ok('Anlage ohne Namen → Straße',M.name({id:1,n:'Rostocker Straße'})==='Rostocker Straße')}
// Halt weit vor der Ampel
{const src=cut(' // Nachts (23.12.2026, Fahrt 00:51','\n // Schlüssel nach');const F=(a,nacht)=>new Function('a','t','SIM','sigNight','tripEv',src)(a,1,{on:false},()=>nacht,()=>{});
 let a={stopT:5,stopD:67,departT:9};F(a,true);ok('nachts Halt 67 m davor → Durchfahrt',a.stopT===0&&a.departT===0);
 a={stopT:5,stopD:67,departT:9};F(a,false);ok('tagsüber unverändert',a.stopT===5);a={stopT:5,stopD:20,departT:9};F(a,true);ok('nachts Halt an der Ampel bleibt Halt',a.stopT===5)}
// Grün trotz Halt
{const G=new Function(cut('const GW_S=5;','// Ampelanzeige ins Fahrtprotokoll (Ereignis')+'return gruenFalsch')();
 G(1,5,true,100);ok('Grün beginnt im Stand: 4 s Anfahrzeit',!G(1,5,true,104));ok('nach 5 s an der Haltelinie gilt es nicht',G(1,5,true,105));
 ok('Stadt meldet Rot → neu',!G(1,5,false,106)&&!G(1,5,true,107));G(2,40,true,200);ok('vier Autos davor: 8 s nach Grün noch gültig',!G(2,40,true,208)&&G(2,40,true,213.1))}
// Rückstau
{const Q=nacht=>{let T=0;const g=new Function('sigNight','Date','qT',cut('const Q_MAX_M=','function qTurnBetween')+line('function queueAt(s,d,waiting){').replace(/^/,'let v=0;const qTurnBetween=()=>false;')+s.slice(s.indexOf('\n',s.indexOf('function queueAt(')),s.indexOf('// In welcher Grünphase kommt man durch?'))+'return{q:queueAt,v:x=>{v=x}}')(()=>nacht,{now:()=>T});
  return d=>{T+=1e5;g.v(10);g.q({id:1},d,false);g.v(0);let r=null;for(let i=0;i<8;i++){T+=1000;r=g.q({id:1},d,false)||r}return r}};
 ok('nachts kein Rückstau',Q(true)(66)===null&&Q(true)(406)===null);const t=Q(false);ok('tagsüber 112 m → 14 Autos',t(112)&&t(112).n===14);ok('tagsüber 406 m → keine Schätzung',Q(false)(406)===null)}
// Bahnzeile
{const c=line('const TRAM_AB=')+'\n'+'const TRAM_SHOW_FAHRT=10,TRAM_SHOW_WARTEN=30,PLAN_WEG=90;let v=15;'+cut('const TRAM_SHOW=(b','// Bahn an den nächsten Ampeln');
 const R=halt=>new Function('halt',c+`let on=false,w=0;for(let t=0;t<9;t+=.5){const b={live:true,dt:35-t},eta=54.6-Math.floor(t);const x=TRAM_SHOW(b,eta,null,on&&halt?TRAM_HALT:0);if(x!==on)w++;on=x}return w`)(halt);
 ok('Fahrt 00:45 nachgestellt: vorher '+R(false)+' Wechsel, jetzt 1',R(false)>=10&&R(true)===1)}
console.log(`${n} ok, ${f} Fehler`);if(f)process.exitCode=1;
