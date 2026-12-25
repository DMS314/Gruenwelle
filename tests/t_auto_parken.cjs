// Parkplatz merken (24.12.2026): Beim Fahrtende wird „Mein Auto“ als gespeicherter Ort abgelegt.
const fs=require('fs'),path=require('path'),vm=require('vm');const s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');let bad=0;
const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const CAR_MIN_KM'),j=s.indexOf('function tripEnd()');if(i<0||j<0)throw new Error('carSave nicht gefunden');
const code=s.slice(i,j)+';carSave';
function run(o){const cx={set:{carpos:1},SIM:{on:false},TRIP:{km:1.2},cur:{lat:51.3,lon:12.4},FAV:[{id:5,name:'Büro'},{id:'car',name:'Mein Auto',sub:'alt'}],saved:0,saveFav(){this.saved++},nowTxt:()=>'24.12., 10:00',revGeo:async()=>({name:'Teststr. 4'}),...o};
 const f=vm.runInNewContext(code,cx);f();return cx}
let c=run({});ok(c.FAV.length===2&&c.FAV[0].id==='car'&&c.FAV[0].lat===51.3,'ein Eintrag „Mein Auto“, ersetzt den alten, steht oben');
ok(c.FAV[1].id===5,'andere Orte bleiben');
c=run({TRIP:{km:0.1}});ok(c.FAV.find(x=>x.id==='car').sub==='alt'&&c.saved===0,'Fahrt unter 300 m ändert nichts');
c=run({set:{carpos:0}});ok(c.FAV.find(x=>x.id==='car').sub==='alt'&&c.saved===0,'Schalter aus: nichts');
c=run({SIM:{on:true}});ok(c.FAV.find(x=>x.id==='car').sub==='alt'&&c.saved===0,'Simulation: nichts');
c=run({TRIP:null});ok(c.FAV.find(x=>x.id==='car').sub==='alt'&&c.saved===0,'ohne Fahrt: nichts');
c=run({cur:null});ok(c.FAV.find(x=>x.id==='car').sub==='alt'&&c.saved===0,'ohne Position: nichts');
ok(/\$\{f\.car\?'🚗':'★'\}/.test(s),'Auto-Symbol in der Liste');ok(/data-carpos="1"/.test(s)&&/set\.carpos=\+cp\.dataset\.carpos/.test(s),'Schalter in den Einstellungen');
ok(/function tripEnd\(\)\{carSave\(\)/.test(s),'tripEnd ruft carSave');
setTimeout(()=>{process.exitCode=bad?1:0},20);
