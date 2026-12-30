// F20 Ladesäulen + F21 Bewohnerparken am Ziel (30.12.2026)
const fs=require('fs'),vm=require('vm'),cp=require('child_process'),os=require('os'),path=require('path'),R=__dirname+'/../',s=fs.readFileSync(R+'index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error('fehlt '+a);return s.slice(i,j)};
const T=vm.runInNewContext('const SVGH="",esc=x=>x;'+cut('const evFast=','function showEv(')+cut('const BW_M=','function bwRender(')+';({evText,evFast,bwZone})',{Math});
const L=JSON.parse(fs.readFileSync(R+'ladesaeulen.json','utf8')).items,Z=JSON.parse(fs.readFileSync(R+'parkzonen.json','utf8')).z;
ok(L.length>300&&L.every(x=>x.la>51.2&&x.la<51.5&&x.lo>12.1&&x.lo<12.6&&x.n>0&&x.kw>0),L.length+' Ladestandorte in Leipzig, alle mit Leistung und Ladepunkten');
ok(L.every(x=>!/[<>#]|undefined|null/.test(evT(x)))&&L.every(x=>!(x.s>x.n)),'Texte sauber');function evT(x){return T.evText(x)}
ok(T.evText({a:'Teststr. 1',o:'Stadtwerke Leipzig',kw:3.7,n:1,st:['Typ 2'],k:1})==='Teststr. 1 · Stadtwerke Leipzig · bis 3,7 kW · 1 Ladepunkt · Typ 2 · nur für Kunden · ob frei, ist nicht bekannt','Einzeltext');
ok(/12 Ladepunkte, davon 4 schnell/.test(T.evText({kw:400,n:12,s:4})),'gemischter Standort');ok(T.evFast({kw:50})&&!T.evFast({kw:44}),'schnell ab 50 kW');
ok(Object.keys(Z).join('')==='ABCDEFGH','Bereiche A bis H');const[a,o]=Z.E[40],P={lat:a/1e4,lon:o/1e4};ok(T.bwZone(P,Z)==='E','Adresse im Bereich E');
ok(T.bwZone({lat:P.lat,lon:P.lon},{X:[[a+2,o]]})==='X'&&T.bwZone(P,{X:[[a+4,o]]})===null,'22 m daneben ja, 44 m nein');ok(T.bwZone({lat:51.31,lon:12.49},Z)===null&&T.bwZone(P,null)===null,'Stadtrand und fehlende Daten: nichts');
// Generator: Zusammenfassen, Personennamen, Zonen
const d=fs.mkdtempSync(path.join(os.tmpdir(),'sd')),f=(c,p)=>({geometry:{coordinates:c},properties:p}),ls=[],bw=[];
for(let i=0;i<120;i++)ls.push(f([12.3+i*.002,51.3],{status:'In Betrieb',betreiber:i===0?'Erika Beispiel':'Muster GmbH',str:'Weg',hnr:String(i),anzahl_ladepunkte:2,steckertypen1:'AC Typ 2 Steckdose',nennleistung_stecker1:'22'}));
ls.push(f([12.302,51.3001],{status:'In Betrieb',betreiber:'Muster GmbH',str:'Weg',hnr:'1',anzahl_ladepunkte:1,steckertypen1:'DC Fahrzeugkupplung Typ Combo 2 (CCS)',nennleistung_stecker1:'150'}),f([12.9,51.3],{status:'Außer Betrieb',betreiber:'Muster GmbH'}));
for(const k of'ABC')bw.push(f([12.37,51.34],{parken:'ja',pzone:'Bewohnerparken Bereich '+k}));bw.push(f([12.4,51.3],{parken:'nein',pzone:null}));
fs.writeFileSync(d+'/l',JSON.stringify({features:ls}));fs.writeFileSync(d+'/b',JSON.stringify({features:bw}));cp.execFileSync('python3',[R+'tools/build_stadtdaten.py',d+'/lo',d+'/bo'],{env:{...process.env,GRUENWELLE_LS:d+'/l',GRUENWELLE_BW:d+'/b'}});
const O=JSON.parse(fs.readFileSync(d+'/lo','utf8')).items;ok(O.length===120&&O[0].kw===150&&O[0].n===3&&O[0].s===1&&O[0].st.join()==='CCS,Typ 2','zwei Säulen nebeneinander = ein Standort, außer Betrieb weg');
ok(!JSON.stringify(O).includes('Erika')&&O.some(x=>x.o==='Muster'),'Privatpersonen nicht namentlich');fs.rmSync(d,{recursive:true});
ok(/ev:0,bwp:1/.test(s)&&/data-ev="2"/.test(s)&&/'pr','fuel','ev'/.test(s)&&/bwRender\(\);drawAlts/.test(s)&&/ladesaeulen\.json.*parkzonen\.json/.test(fs.readFileSync(R+'tools/build_test.sh','utf8')),'Schalter (Säulen Standard aus), Karte und Testversion verdrahtet');process.exitCode=bad?1:0;
