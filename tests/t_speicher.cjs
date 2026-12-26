// Browserspeicher voll: Fahrtprotokolle weichen zuerst, laufende Fahrt bleibt, Fehlschlag wird gezählt (node tests/t_speicher.cjs)
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const a=s.indexOf('const LSX='),b=s.indexOf('\n',s.indexOf('function lsUsage()'));const code=s.slice(a,b);
function mk(limit){const st={};const size=()=>Object.entries(st).reduce((n,[k,v])=>n+k.length+v.length,0);
 const ls={setItem(k,v){const old=st[k]?k.length+st[k].length:0;if(size()-old+k.length+v.length>limit){const e=new Error('q');e.name='QuotaExceededError';throw e}st[k]=v},getItem:k=>k in st?st[k]:null,removeItem:k=>{delete st[k]},key:i=>Object.keys(st)[i]??null,get length(){return Object.keys(st).length}};
 const toasts=[];const c={localStorage:ls,toast:m=>toasts.push(m),TRIP:null,TRIPS:null,tripKey:t=>'gw_trip_'+t.start,JSON,Object,Date};vm.createContext(c);vm.runInContext(code+';this.LS=LS;this.LSX=LSX;this.lsUsage=lsUsage',c);return{c,st,toasts}}
let t=mk(1000);const t1={start:1},t2={start:2},t3={start:3};t.c.TRIPS=[t1,t2,t3];t.c.TRIP=t3;
for(const x of t.c.TRIPS)t.st['gw_trip_'+x.start]='x'.repeat(300);
ok('passt: wird gespeichert',t.c.LS.set('gw_sig',[1,2])===true&&t.st.gw_sig==='[1,2]');
ok('voll: ältestes Protokoll weicht, Wert wird gespeichert',t.c.LS.set('gw_obs','y'.repeat(250))===true&&!('gw_trip_1' in t.st)&&t.c.TRIPS.length===2);
ok('laufende Fahrt bleibt erhalten',('gw_trip_3' in t.st)&&t.c.TRIPS.includes(t3));
t.c.LS.set('gw_obs2','z'.repeat(250));ok('weicht weiter, aber nie die laufende Fahrt',('gw_trip_3' in t.st)&&t.c.TRIPS.length===1);
ok('hoffnungslos: false, gezählt, einmal gemeldet',t.c.LS.set('gw_big','q'.repeat(5000))===false&&t.c.LSX.fail===1&&t.c.LSX.key==='gw_big'&&t.toasts.length===1);
t.c.LS.set('gw_big','q'.repeat(5000));ok('Meldung nur einmal',t.toasts.length===1&&t.c.LSX.fail===2);
const u=t.c.lsUsage();ok('Nutzung: Summe und größte Schlüssel',u.tot>0&&u.top.length===3&&u.top[0][1]>=u.top[1][1]);
let p=mk(1000);ok('Protokoll selbst verdrängt keine anderen Protokolle',(p.c.TRIPS=[{start:1},{start:2}],p.c.TRIP=p.c.TRIPS[1],p.st.gw_trip_1='a'.repeat(600),p.c.LS.set('gw_trip_2','b'.repeat(600))===false&&'gw_trip_1' in p.st));
