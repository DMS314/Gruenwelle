// Tempo 30 mit Uhrzeit aus den amtlichen Schildern (27.12.2026, F18)
const fs=require('fs'),vm=require('vm'),R=__dirname+'/../',s=fs.readFileSync(R+'index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('const tzJetzt='),j=s.indexOf('function updateVL(p){');const line=n=>{const k=s.search(n);if(k<0)throw new Error('fehlt '+n);return s.slice(k,s.indexOf('\n',k))};
const pj=s.indexOf('function projSeg('),ps=s.slice(pj,s.indexOf('\n',s.indexOf('}',pj)));
const T=vm.runInNewContext(line(/const adiff=|function adiff\(/)+'\n'+ps+'\n'+s.slice(i,j)+';({tzJetzt,tzLimit})',{Math,RAD:Math.PI/180});
const mo=(h,m=0,t=4)=>new Date(2027,0,t,h,m),x={n:'Teststraße',v:30,d:'Mo-Fr',h:[6,18],l:[[51.33,12.40],[51.33,12.402]]},p={lat:51.33004,lon:12.401};
ok(T.tzJetzt(x,mo(6))&&T.tzJetzt(x,mo(17,59))&&!T.tzJetzt(x,mo(18))&&!T.tzJetzt(x,mo(5,59)),'Mo 6 bis 18 Uhr');ok(!T.tzJetzt(x,mo(10,0,9)),'Samstag: nein');
ok(T.tzJetzt({d:'',h:[22,6]},mo(23,0,9))&&T.tzJetzt({d:'',h:[22,6]},mo(3))&&!T.tzJetzt({d:'',h:[22,6]},mo(12)),'über Mitternacht');
ok((T.tzLimit([x],p,90,'Teststraße',mo(10))||{}).v===30,'auf der Strecke: 30');ok(!T.tzLimit([x],p,270,'Teststraße',mo(10)),'Gegenrichtung: nein');
ok(!T.tzLimit([x],p,90,'Querstraße',mo(10)),'andere Straße: nein');ok(!T.tzLimit([x],{lat:51.33,lon:12.4045},90,'Teststraße',mo(10)),'hinter dem Ende: nein');
ok(!T.tzLimit([x],p,null,'Teststraße',mo(10))&&!T.tzLimit(null,p,90,'Teststraße',mo(10)),'ohne Richtung oder Daten: nein');
// updateVL: senkt nur, hebt nie
const u=s.slice(j,s.indexOf('// Limit für Empfehlungen',j)),run=(osm,d)=>{const cx={Math,Date:class extends Date{constructor(...a){a.length?super(...a):super(d)}static now(){return+d}},NAV:null,heading:90,v:10,cur:p,TZ:[x],tzLoad(){},VL:{c:p},dist:()=>0,offsetPt:q=>q,loadVL(){},matchVL:()=>({id:1,fwd:true,tg:{name:'Teststraße',highway:'secondary'}}),wayLimit:()=>osm,defLim:()=>({v:50,imp:2}),renderVL(){},updStreet(){},tzLimit:T.tzLimit};vm.runInNewContext(u+';updateVL(cur)',cx);return cx.VL.cur};
ok(run({v:50},mo(10)).v===30&&run({v:50},mo(20)).v===50,'50 → 30 nur in der Zeit');ok(run(null,mo(10)).v===30,'ohne Kartenlimit: 30');ok(run({v:20},mo(10)).v===20,'20 bleibt 20');
const y={n:'Teststraße',v:70,d:'',h:[0,24],l:x.l},T70=T.tzLimit([y],p,90,'Teststraße',mo(23,30,9));ok(T70.v===70&&!T70.cond,'Dauerlimit gilt immer, ohne „zeitlich“');
ok(T.tzLimit([y,x],p,90,'Teststraße',mo(10)).v===30&&T.tzLimit([x,y],p,90,'Teststraße',mo(20)).v===70,'bei zwei Limits das niedrigere');
const D=JSON.parse(fs.readFileSync(R+'tempo_zeit.json','utf8'));ok(D.items.length>50&&D.items.every(q=>q.n&&q.v===(q.h[1]===24?q.v:30)&&q.h.length===2&&q.l.length>1),'Datendatei lesbar');
ok(D.items.every(q=>{let m=0;for(let k=1;k<q.l.length;k++)m+=Math.hypot((q.l[k][0]-q.l[k-1][0])*111195,(q.l[k][1]-q.l[k-1][1])*69540);return m<(q.h[1]===24?1020:420)}),'keine Strecke zu lang');
const kh=D.items.find(q=>q.n==='Karl-Heine-Straße'&&q.l[0][1]>q.l[q.l.length-1][1]);const a=kh.l[0],b=kh.l[1];ok(T.tzLimit(D.items,{lat:(a[0]+b[0])/2,lon:(a[1]+b[1])/2},272,'Karl-Heine-Straße',mo(10)).v===30,'Karl-Heine-Straße westwärts (in Street View bestätigt)');
ok(D.items.filter(q=>q.h[1]===24).length===27&&!D.items.some(q=>q.h[1]===24&&/Torgauer|Bornaische/.test(q.n)),'27 bestätigte Dauerlimits, widerlegte fehlen');
ok(/tempo_zeit\.json/.test(fs.readFileSync(R+'tools/build_test.sh','utf8')),'Testversion bekommt die Datei');process.exitCode=bad?1:0;
