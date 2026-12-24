// Park+Ride-Belegung und Tankstellen (24.12.2026): Auswertung der echten Stadt-Antwort (tests/daten/), Frische-Regel, Farbstufen, Overpass-Antwort.
const fs=require('fs'),path=require('path'),vm=require('vm');const s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const PR_URL'),j=s.indexOf('let PR={'),k=s.indexOf('const FUEL='),l=s.indexOf('function showFuel');if(i<0||j<0||k<0||l<0)throw new Error('fehlt');
const f=vm.runInNewContext(s.slice(i,j)+s.slice(k,l)+';({prParse,prLevel,prDate,fuelParse,fuelCell})');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'daten','pr_belegung_2026-12-24.json'),'utf8'));
const now=new Date(2026,11,24,13,35).getTime();const L=f.prParse(data,now);
ok(L.length===7,'7 Anlagen gelesen');const by=n=>L.find(p=>p.name===n);
ok(by('Plovdiver Straße').fresh&&by('Plovdiver Straße').free===207&&by('Plovdiver Straße').cap===300,'Plovdiver Straße: 207 von 300 frei, aktuell');
ok(!by('Knauthain').fresh&&!by('Völkerschlachtdenkmal 1').fresh,'Meldungen vom 09.03.2026 sind nicht aktuell');ok(!by('Krakauer Straße').fresh,'Meldung 8 h alt: nicht aktuell');
ok(f.prLevel(by('Leipziger Messe'))==='g'&&f.prLevel(by('Knauthain'))==='x','Farben: Grün bei vielen freien, Grau ohne Daten');
ok(f.prLevel({fresh:true,free:10,cap:100})==='y'&&f.prLevel({fresh:true,free:2,cap:100})==='r'&&f.prLevel({fresh:true,free:0,cap:100})==='r','Gelb ab <20 %, Rot ab <5 % und bei 0');
ok(f.prDate('24.12.2026 13:20:00')===new Date(2026,11,24,13,20,0).getTime()&&f.prDate('kaputt')===0,'Datum der Stadt gelesen');ok(f.prParse(null,now).length===0&&f.prParse({features:[{properties:{}}]},now).length===0,'leere/kaputte Antwort: keine Anlagen, kein Absturz');
const T=f.fuelParse({elements:[{type:'node',id:1,lat:51.3,lon:12.4,tags:{brand:'Aral',name:'Aral Tankstelle','addr:street':'Teststr.','addr:housenumber':'5',opening_hours:'24/7','fuel:lpg':'yes'}},{type:'way',id:2,center:{lat:51.31,lon:12.41},tags:{}},{type:'node',id:3}]});
ok(T.length===2&&T[0].name==='Aral'&&T[0].sub==='Aral Tankstelle · Teststr. 5'&&T[0].lpg&&T[1].name==='Tankstelle'&&T[1].lat===51.31,'Tankstellen: Marke, Adresse, Mittelpunkt von Flächen, Name ersetzt');
ok(f.fuelCell(51.34,12.37)==='513_123','Kartenfeld 0,1°');
ok(/data-pr="1"/.test(s)&&/data-fuel="1"/.test(s)&&/pr:1,fuel:1/.test(s)&&/prLoad\(true\);fuelUpdate\(\)/.test(s),'Schalter und Start verdrahtet');process.exitCode=bad?1:0;
