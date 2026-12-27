// RB-Heimspiel: Hinweis in der Routenvorschau (27.12.2026, F19)
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process'),os=require('os'),R=path.join(__dirname,'..'),s=fs.readFileSync(R+'/index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const RB_VOR='),j=s.indexOf('// Tankstellen: OSM (amenity=fuel) über Overpass,'),code=s.slice(i,j);
const dist=(a,b)=>Math.hypot((a.lat-b.lat)*111195,(a.lon-b.lon)*69540),T0=Date.parse('2027-01-30T14:30:00Z'),spiel={t:'2027-01-30T14:30:00Z',g:'SV Werder Bremen',w:'bl1'};
const T=vm.runInNewContext(code+';({rbGame,rbHit,rbText,rbPr,rbIn})',{Math,Date,dist});const h=36e5;
ok(!T.rbGame([spiel],T0-4*h,1200),'4 h vorher, Fahrt 20 Min: kein Hinweis');ok(T.rbGame([spiel],T0-3.2*h,1200),'Ankunft fällt in die Sperrzeit: Hinweis');
ok(T.rbGame([spiel],T0+2*h,600),'Abreise: Hinweis');ok(!T.rbGame([spiel],T0+3.1*h,600),'danach: keiner');ok(!T.rbGame([],T0,600)&&!T.rbGame(null,T0,600),'kein Spiel, keine Daten: keiner');
// echte Straßengeometrie (OSM, gekürzt)
const raus=[[51.34443,12.37111],[51.34414,12.36923],[51.34366,12.36682],[51.34312,12.36455],[51.3422,12.36031],[51.34209,12.3589]],rein=[[51.34158,12.3566],[51.34202,12.35892],[51.34305,12.36429],[51.34345,12.36644],[51.34413,12.3701],[51.34412,12.37083]];
ok(T.rbHit(raus).jahn&&!T.rbHit(raus).kreis,'Jahnallee stadtauswärts erkannt');ok(!T.rbHit(rein).jahn&&!T.rbHit(rein).kreis,'stadteinwärts: kein Treffer');
ok(T.rbHit([[51.3429,12.3606],[51.3446,12.3600],[51.3465,12.3593]]).kreis,'Waldstraße: Sperrkreis');
const quer=T.rbHit([[51.3400,12.3655],[51.3436,12.3650]]);ok(!quer.kreis&&!quer.jahn,'nur bis an die Jahnallee heran: kein Treffer');
ok(!T.rbHit([[51.3380,12.3700],[51.3375,12.3560]]).jahn,'Käthe-Kollwitz-Straße: kein Treffer');
const v=T.rbText(spiel,{jahn:1,kreis:1},T0-h);ok(/Anpfiff 15:30 Uhr \(SV Werder Bremen\)/.test(v.h)&&/12:30 bis 15:30/.test(v.p)&&/voraussichtlich/.test(v.p)&&/Schilder beachten/.test(v.p),'Text mit Zeiten');
ok(!/Waldstraßenviertel/.test(T.rbText(spiel,{jahn:1,kreis:1},T0+h).p),'nach Anpfiff kein Sperrkreis mehr');
const L=[{name:'Leipziger Messe',lat:51.3948,lon:12.385,free:470,cap:500,fresh:true},{name:'Schönauer Ring',lat:51.3238,lon:12.2842,free:2,cap:350,fresh:true},{name:'Knauthain',lat:51.277,lon:12.309,free:30,cap:60,fresh:true}];
ok(T.rbPr(L,{lat:51.33,lon:12.30}).name==='Leipziger Messe','volle und nicht empfohlene Anlagen ausgelassen');ok(T.rbPr([],{lat:51.3,lon:12.3})===null,'keine P+R-Daten');
// Vorschau
const mk=(set,ll,now)=>{const el={style:{},innerHTML:''},b={},cx={Math,Date:class extends Date{static now(){return now}},dist,set,cur:{lat:51.35,lon:12.4},PR:{list:L},$:x=>x==='pvRb'?el:b,esc:x=>x};vm.runInNewContext(code+`;RBD=[${JSON.stringify(spiel)}];rbRender({ll:${JSON.stringify(ll)},duration:900})`,cx);return el};
ok(/Jahnallee/.test(mk({rb:1},raus,T0-h).innerHTML),'Vorschau zeigt den Hinweis');ok(!mk({rb:0},raus,T0-h).innerHTML,'Schalter aus: nichts');ok(!mk({rb:1},rein,T0-24*h).innerHTML,'anderer Tag: nichts');
ok(/Lieber Park\+Ride Leipziger Messe \(470 frei\)/.test(mk({rb:1},[...rein.slice().reverse(),[51.3440,12.3500]],T0-h).innerHTML),'Ziel am Stadion: P+R angeboten');
// Datendatei
const f=path.join(os.tmpdir(),'oldb_'+process.pid+'.json'),o=f+'.out';fs.writeFileSync(f,JSON.stringify([{matchID:1,matchDateTimeUTC:'2027-01-30T14:30:00Z',leagueShortcut:'bl1',team1:{teamId:1635,teamName:'RB Leipzig'},team2:{teamId:134,teamName:'SV Werder Bremen'}},{matchID:2,matchDateTimeUTC:'2027-01-25T17:00:00Z',team1:{teamId:6069,teamName:'RB Leipzig Frauen'},team2:{teamId:1,teamName:'X'}},{matchID:3,matchDateTimeUTC:'2027-01-09T14:30:00Z',team1:{teamId:31,teamName:'Paderborn'},team2:{teamId:1635,teamName:'RB Leipzig'}}]));
cp.execFileSync('python3',[R+'/tools/build_spieltage.py',o],{env:{...process.env,GRUENWELLE_OLDB:f}});const J=JSON.parse(fs.readFileSync(o));fs.unlinkSync(f);fs.unlinkSync(o);
ok(J.items.length===1&&J.items[0].g==='SV Werder Bremen','nur Heimspiele der Männer');
ok(JSON.parse(fs.readFileSync(R+'/spieltage.json','utf8')).items.every(x=>Date.parse(x.t)>0&&x.g),'spieltage.json lesbar');process.exitCode=bad?1:0;
