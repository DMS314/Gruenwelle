// F26 Frost-Hinweis nach dem Parken (30.12.2026)
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const i=s.indexOf('function frBis('),j=s.indexOf('function carSave()',i),code=s.slice(i,j),T=vm.runInNewContext(code+';({frBis,frText})',{Date,Math,isFinite});
const now=new Date(2026,11,30,16,10).getTime(),W=(f,n=30)=>Array.from({length:n},(_,h)=>({timestamp:new Date(now-6e5+h*36e5).toISOString(),temperature:6,dew_point:1,cloud_cover:90,condition:'dry',precipitation:0,...f(h)}));
ok(T.frText(W(h=>({temperature:h===13?-3.6:4})),now)==='Bis morgen früh: Frost bis −4 °C. Scheibe abdecken lohnt sich.','Frost in der Nacht');
ok(T.frText(W(()=>({})),now)===''&&T.frText(W(h=>({temperature:h===25?-5:6})),now)==='','mild oder Frost erst nach 10 Uhr: nichts');
ok(T.frText(W(h=>({temperature:2.4,dew_point:1,cloud_cover:10})),now)==='Bis morgen früh: Reif möglich (2 °C). Scheibe abdecken lohnt sich.'&&T.frText(W(()=>({temperature:2.4,dew_point:1,cloud_cover:100})),now)==='','klare Nacht: Reif, bedeckt: nichts');
ok(/Schnee, Frost bis −1 °C/.test(T.frText(W(()=>({temperature:-1,condition:'snow',precipitation:.4})),now))&&/Hagel möglich.*unter ein Dach/.test(T.frText(W(h=>h===4?{condition:'hail'}:{}),now)),'Schnee und Hagel');
ok(T.frBis(new Date(2026,11,30,5,30).getTime())===0&&T.frText(W(()=>({temperature:-9})),new Date(2026,11,30,5,30).getTime())==='','morgens geparkt: kein Hinweis');
ok(T.frText(W(()=>({temperature:null})),now)===''&&T.frText(null,now)===''&&T.frText(W(()=>({temperature:-5}),5),now)==='','fehlende oder zu wenige Werte: keine Aussage');
(async()=>{const mk=o=>{const el={textContent:''},c={Date:class extends Date{constructor(...a){a.length?super(...a):super(now)}static now(){return now}},Math,isFinite,set:{frost:1},SIM:{on:false},NAV:null,FAV:[],u:[],n:0,t:[],saveFav(){c.n++},toast:m=>c.t.push(m),$:k=>k==='arrW'?el:{classList:{contains:()=>o.arr}},tfetch:async u=>{c.u.push(u);return{ok:true,json:async()=>({weather:W(()=>({temperature:-4}))})}},el};return c};
 const f={id:'car',lat:51.34567,lon:12.37654};let c=mk({arr:true});c.FAV=[f];const go=x=>vm.runInNewContext(code+';frCheck',x);await go(c)(f);
 ok(/lat=51\.35&lon=12\.38&date=2026-12-\d\dT\d\d:00Z&last_date=/.test(c.u[0])&&!/51\.3456/.test(c.u[0]),'Ort nur gerundet: '+c.u[0]);ok(/Frost bis −4/.test(c.el.textContent)&&f.fr.t&&!c.t.length,'steht auf der Ankunftskarte und am Eintrag');
 c=mk({arr:false});c.FAV=[f];await go(c)(f);ok(c.t.length===1,'ohne Ankunftskarte kurze Meldung');c=mk({arr:true});c.set.frost=0;await go(c)(f);ok(!c.u.length,'aus: kein Abruf');c=mk({});c.SIM.on=true;await go(c)(f);ok(!c.u.length,'Simulation: kein Abruf');
 ok(/bwp:1,frost:1/.test(s)&&/data-frost="0"/.test(s)&&/hvCheck\(\);frCheck\(f\)/.test(s)&&/id="arrW"/.test(s),'verdrahtet');process.exitCode=bad?1:0})();
