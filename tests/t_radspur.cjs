// Radstreifen/Busspuren aus der Spuranzeige im Automodus (nonCarLanes, laneFilter): node tests/t_radspur.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const a=s.indexOf('const MINOR='),b=s.indexOf('async function fetchLaneProfile');const c=s.indexOf('function rightStraight('),d=s.indexOf('function laneAdvice(R)');
if(a<0||b<0||c<0||d<0){console.log('FAIL Code fehlt');process.exit(1)}
let set={mode:'auto'};
eval(s.slice(a,b)+s.slice(c,d)+';globalThis.T={lanesFor,nonCarLanes,laneFilter}');
const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
// Prager Straße: drei Spuren, dritte = Radstreifen (so ist es nach OSM-Regeln getaggt), Gegenrichtung ohne Angaben
const tg={highway:'secondary','lanes:forward':'3','turn:lanes:forward':'through|through;right|through','vehicle:lanes:forward':'yes|yes|no','bicycle:lanes:forward':'no|no|designated'};
ok('Radstreifen rechts: dritte Spur kein Auto',eq(T.lanesFor(tg,true).nc,[false,false,true]));
ok('Gegenrichtung (ohne Angaben): nichts markiert',T.lanesFor(tg,false).nc==null);
ok('nur bicycle:lanes=designated ohne Autoangabe: Radstreifen',eq(T.nonCarLanes({'bicycle:lanes:forward':'|designated'},false,true,2),[false,true]));
ok('Busspur (bus:lanes=designated)',eq(T.nonCarLanes({'bus:lanes:forward':'||designated'},false,true,3),[false,false,true]));
ok('Spur für Fahrrad UND Auto (motor_vehicle=yes) bleibt',T.nonCarLanes({'bicycle:lanes:forward':'designated|designated','motor_vehicle:lanes:forward':'yes|yes'},false,true,2)==null);
ok('falsche Listenlänge: ignorieren',T.nonCarLanes({'vehicle:lanes:forward':'yes|no'},false,true,3)==null);
ok('Einbahnstraße: Angaben ohne :forward',eq(T.nonCarLanes({oneway:'yes','vehicle:lanes':'yes|no'},true,true,2),[false,true]));
ok('alle Spuren „no“: nichts ausblenden (unplausibel)',T.nonCarLanes({'vehicle:lanes:forward':'no|no'},false,true,2)==null);
// laneFilter: Router-Spuren mit den Tags verknüpfen
const L3=()=>({s:1000,lanes:[{ind:['straight'],ok:true},{ind:['straight','right'],ok:true},{ind:['straight'],ok:true}]});
const prof=[{s:950,n:3,nc:[false,false,true]},{s:1020,n:2}];
let R={lanes:[L3()],lp:prof};T.laneFilter(R);
ok('Router-Spur 3 (Radstreifen) fällt weg, zwei Autospuren bleiben',R.lanes[0].lanes.length===2&&R.lanes[0].lanes[1].ind.join()==='straight,right'&&R.lanes[0].hid==='--x',R.lanes[0].hid);
R={lanes:[{s:1000,lanes:L3().lanes.slice(0,2)}],lp:prof};T.laneFilter(R);ok('andere Spurzahl als in OSM: unverändert',R.lanes[0].lanes.length===2&&!R.lanes[0].hid);
R={lanes:[{s:1000,lanes:[{ind:['straight'],ok:true},{ind:['straight'],ok:true},{ind:['straight','right'],ok:true}]}],lp:[{s:300,n:3,nc:[false,false,true]}]};T.laneFilter(R);ok('Tags zu weit weg (>80 m): unverändert',R.lanes[0].lanes.length===3);
set.mode='rad';R={lanes:[L3()],lp:prof};T.laneFilter(R);ok('Radmodus: Radstreifen bleibt',R.lanes[0].lanes.length===3);
set.mode='auto';R={lanes:[L3()],lp:prof};T.laneFilter(R);T.laneFilter(R);ok('zweimal aufgerufen: nicht doppelt gekürzt',R.lanes[0].lanes.length===2);
// Ohne OSM-Kennzeichnung: äußerste reine Geradeaus-Spur rechts neben Spur mit Rechtspfeil fällt weg
set.mode='auto';R={lanes:[L3()],lp:[{s:950,n:3,nc:[false,false,false]}]};T.laneFilter(R);
ok('ohne Kennzeichnung: Geradeaus-Spur rechts neben Rechtspfeil fällt weg',R.lanes[0].lanes.length===2&&R.lanes[0].hid==='--x',R.lanes[0].hid);
R={lanes:[{s:1000,lanes:[{ind:['straight'],ok:true},{ind:['straight'],ok:true},{ind:['right'],ok:true}]}],lp:[{s:950,n:3,nc:[false,false,false]}]};T.laneFilter(R);
ok('Rechtsabbiegerspur ganz rechts: unverändert',R.lanes[0].lanes.length===3);
R={lanes:[{s:1000,lanes:L3().lanes.slice(1)}],lp:[{s:950,n:2,nc:[false,false]}]};T.laneFilter(R);
ok('nur zwei Spuren: unverändert',R.lanes[0].lanes.length===2);
set.mode='rad';R={lanes:[L3()],lp:[{s:950,n:3,nc:[false,false,false]}]};T.laneFilter(R);ok('Radmodus: unverändert',R.lanes[0].lanes.length===3);
// Auch ohne passende OSM-Daten (keine Spurzahl-Übereinstimmung / Profil fehlt) greift die Regel auf den Router-Spuren
const L4=()=>({s:1000,lanes:[{ind:['left','straight'],ok:true},{ind:['straight','right'],ok:true},{ind:['straight'],ok:true}]});
set.mode='auto';R={lanes:[L4()],lp:[{s:950,n:2,nc:[false,false]}]};T.laneFilter(R);ok('OSM-Spurzahl passt nicht: Regel greift trotzdem',R.lanes[0].lanes.length===2&&R.lanes[0].hid==='--x',R.lanes[0].hid);
R={lanes:[L4()]};T.laneFilter(R);ok('ohne Spurprofil: Regel greift trotzdem',R.lanes[0].lanes.length===2);
