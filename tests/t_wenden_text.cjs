// Ansagetext beim Wenden: nicht „wenden abbiegen“. node tests/t_wenden_text.cjs
const fs=require('fs'),h=fs.readFileSync('index.html','utf8');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const i=h.indexOf('const MODS={'),j=h.indexOf('// Abbiegepfeile',i);
const A=new Function(h.slice(i,j)+';return{stepText}')();
ok('Am Ende der Straße wenden (kein „abbiegen“)',A.stepText({maneuver:{type:'end of road',modifier:'uturn'},name:'Teststraße'})==='Am Ende der Straße wenden');
ok('Wenden als Abbiegen bleibt „Wenden“',A.stepText({maneuver:{type:'turn',modifier:'uturn'},name:'X'})==='Wenden');
ok('Am Ende der Straße rechts bleibt unverändert',A.stepText({maneuver:{type:'end of road',modifier:'right'},name:'Teststraße'})==='Am Ende der Straße rechts abbiegen in Teststraße');
for(const t of['turn','end of road','new name','continue','fork'])ok(t+' + uturn ohne „wenden abbiegen/halten“',!/wenden (abbiegen|halten)/.test(A.stepText({maneuver:{type:t,modifier:'uturn'},name:'X'})));
