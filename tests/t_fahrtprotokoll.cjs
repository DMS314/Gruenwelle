const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('var TRIP=null,TRIPS=null'),b=s.indexOf("addEventListener('visibilitychange',()=>{if(document.hidden){tripEv");
const code=s.slice(a,b);
const store={};const localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
let NAV=null,v=0,heading=0,set={},APP_VERSION='t',camState='',SIM={on:false},VL={},now0=1e12;
const navigator={userAgent:'t'},dist=()=>5,camAhead=()=>null,$=()=>({classList:{contains:()=>false},textContent:''});
const RealNow=Date.now;let clock=1e12;Date.now=()=>clock;
eval("var NQ=[],NQOPEN=false,NQ_H=12;"+code+`;globalThis.T={get TRIP(){return TRIP},get TRIPS(){return TRIPS},set TRIPS(x){TRIPS=x},get hold(){return tripHold},tripLoad,tripNew,tripSave,tripEnd,tripRec,tripEv}`);
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};const p={lat:51,lon:12,acc:5};
const fix=(sp,dt=1000)=>{clock+=dt;v=sp;T.tripRec(p,null)};
// Übernahme alter Daten
store.gw_trips=JSON.stringify([{start:1,end:2,km:0,fx:new Array(12).fill([0]),ev:[]},{start:5,end:6,km:0,fx:new Array(12).fill([0]),ev:[]},{bad:1}]);
T.tripLoad();ok('Übernahme: 2 Fahrten, alter Schlüssel weg',T.TRIPS.length===2&&!('gw_trips'in store)&&'gw_trip_1'in store&&'gw_trip_5'in store&&store.gw_tripix==='[1,5]');
// Fahrt aufzeichnen
for(let i=0;i<30;i++)fix(10);ok('Fahrt läuft, 30 Punkte',T.TRIP&&T.TRIP.fx.length===30);
T.tripSave();const k='gw_trip_'+T.TRIP.start;ok('nur eigene Datei + Index',k in store&&JSON.parse(store.gw_tripix).length===3);
const before1=store.gw_trip_1;for(let i=0;i<25;i++)fix(10);ok('alte Fahrt unverändert im Speicher',store.gw_trip_1===before1);
// Ende und Sperre
T.tripEnd();ok('Ende: gesperrt, done gespeichert',T.hold&&!T.TRIP&&JSON.parse(store[k]).done===1);
for(let i=0;i<20;i++)fix(10);ok('Weiterrollen: keine neue Fahrt',!T.TRIP);
fix(0.2);for(let i=0;i<60;i++)fix(0.2);fix(10);ok('1 Min Stand: weiter gesperrt',!T.TRIP&&T.hold);
fix(0.2);for(let i=0;i<125;i++)fix(0.2);ok('im Stand keine neue Fahrt',!T.TRIP);fix(10);ok('2 Min Stand, dann Fahrt: neue Fahrt',!!T.TRIP&&!T.hold);
// Begrenzung auf 3, älteste Datei gelöscht
for(let i=0;i<12;i++)fix(10);T.tripSave();ok('höchstens 3 Fahrten, Datei der ältesten gelöscht',JSON.parse(store.gw_tripix).length===3&&!('gw_trip_1'in store));
// Neu laden
const n=T.TRIPS.length;T.TRIPS=null;T.tripLoad();ok('Neu laden aus Speicher',T.TRIPS.length===n);
// Ende, dann neue Route hebt Sperre sofort auf
T.tripEnd();NAV={s:0,offN:0,ll:[],steps:[],total:0};fix(0);ok('neue Route: Aufzeichnung sofort',!!T.TRIP);
// voller Speicher
NAV=null;const real=localStorage.setItem;let fail=2;localStorage.setItem=(k,v)=>{if(fail-->0)throw new Error('quota');real(k,v)};T.tripSave();ok('voller Speicher: älteste verworfen, gespeichert',JSON.parse(store.gw_tripix).length>=1&&('gw_trip_'+T.TRIP.start)in store);
console.log(Object.keys(store).join(','));
