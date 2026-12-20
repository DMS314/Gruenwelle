// Test Bahn-Rückfrage (20.12.2026 · 3): Logik aus index.html mit Attrappen
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf('// ---------- Bahn-Rückfrage'),b=s.indexOf('const TRAMNEAR=new Map();');
const code=s.slice(a,b);let n=0,f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);c?n++:f++};
const store={},els={},calls=[],evs=[],said=[];let timers=[];
const ctx=`
const LS={get:(k,d)=>store[k]??d,set:(k,x)=>{store[k]=x}};
const $=id=>els[id]||(els[id]={textContent:'',_k:'x',classList:{s:new Set(),add(c){this.s.add(c)},remove(c){this.s.delete(c)},contains(c){return this.s.has(c)}}});
const esc=x=>String(x??''),say=t=>said.push(t),tripEv=(...x)=>evs.push(x),rpc=(fn,p)=>{calls.push([fn,p]);return Promise.resolve()};
const set={share:1},SIM={on:false};let appr=null,v=0;const tramHint=()=>{};
const setTimeout=(fn,ms)=>timers.push(fn);
${code}
return {frageAntwort,bahnKey,bahnNein,bahnFrage,bahnAntwort,bahnPruef,setV:x=>{v=x},setAppr:x=>{appr=x},getAppr:()=>appr,getBq:()=>bq,BQ_NACH};`;
const M=new Function('store','els','calls','evs','said','timers',ctx)(store,els,calls,evs,said,timers);
const st={n:'Lindenauer Markt',p:'2'};
const kF=M.bahnKey(st,{tid:'T1',day:'20261220',L:['3'],t:1}),kP=M.bahnKey(st,{L:['3'],t:1000});
ok('Schlüssel mit Fahrt-ID',kF==='f|T1|20261220');ok('Schlüssel ohne Fahrt-ID über Steig/Linie/Planzeit',kP==='p|Lindenauer Markt|2|3|1000');
const B=(dt,k='K1')=>({k,dt,L:['3','#f00'],h:'Knautkleeberg',bus:false,live:true,d:60,stop:'Lindenauer Markt',plan:'17:30',rtAlter:20,tid:'T1'});
M.setV(0);M.bahnPruef(B(-20),false,20,77);ok('nicht gezeigt → keine Frage',!M.getBq());
M.bahnPruef(B(5),true,20,77);ok('gezeigt, noch nicht fällig → keine Frage',!M.getBq());
M.setV(5);M.bahnPruef(B(-15),false,20,77);ok('fahrend → keine Frage',!M.getBq());
M.setV(0);M.bahnPruef(B(-15),false,80,77);ok('zu weit weg → keine Frage',!M.getBq());
M.bahnPruef(B(-M.BQ_NACH),false,20,77);ok('wartend, überfällig → Frage',M.getBq()&&els.bQ.classList.contains('on')&&/Bahn 3 → Knautkleeberg gekommen\?/.test(els.bQt.textContent));
ok('Fahrtprotokoll bahnFrage',evs.some(e=>e[0]==='bahnFrage'&&e[4]==='auto'));
M.setAppr({id:77,tram:{L:'3'}});M.frageAntwort('nicht');
ok('Kam nicht → Fahrt ausgeblendet',M.bahnNein('K1')&&!els.bQ.classList.contains('on'));
ok('Kam nicht → Bahn-Sperre der Annäherung weg',M.getAppr().tram===null);
ok('Kam nicht → gespeichert (lokal + Server)',store.gw_bahn_nein.length===1&&calls[0][0]==='add_bahn_rueck'&&calls[0][1].p.antwort==='nicht'&&calls[0][1].p.linie==='3'&&calls[0][1].p.sig===77);
M.bahnPruef(B(-20),true,20,77);ok('dieselbe Fahrt nicht nochmal fragen',!M.getBq());
ok('manuell (Tipp) für andere Fahrt',M.bahnFrage(B(30,'K2'),78,'tipp')&&M.getBq().grund==='tipp');
M.frageAntwort('kam');ok('Kam → nicht ausgeblendet, gespeichert',!M.bahnNein('K2')&&calls.length===2&&calls[1][1].p.antwort==='kam');
M.bahnFrage(B(-12,'K3'),79,'auto');timers[timers.length-1]();ok('keine Antwort → verschwindet, nichts gesendet',!M.getBq()&&calls.length===2&&evs.some(e=>e[0]==='bahnAntwort'&&e[4]===null));
console.log(`${n} ok, ${f} Fehler`);if(f)process.exitCode=1;
