// Ansagetext beim Wenden: nicht „wenden abbiegen“. node tests/t_wenden_text.cjs
const fs=require('fs'),h=fs.readFileSync('index.html','utf8');
const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)process.exitCode=1};
const i=h.indexOf('const MODS={'),j=h.indexOf('// Abbiegepfeile',i);
const A=new Function(h.slice(i,j)+';return{stepText}')();
ok('Am Ende der Straße wenden (kein „abbiegen“)',A.stepText({maneuver:{type:'end of road',modifier:'uturn'},name:'Teststraße'})==='Am Ende der Straße wenden');
ok('Wenden als Abbiegen bleibt „Wenden“',A.stepText({maneuver:{type:'turn',modifier:'uturn'},name:'X'})==='Wenden');
ok('Am Ende der Straße rechts bleibt unverändert',A.stepText({maneuver:{type:'end of road',modifier:'right'},name:'Teststraße'})==='Am Ende der Straße rechts abbiegen in Teststraße');
for(const t of['turn','end of road','new name','continue','fork'])ok(t+' + uturn ohne „wenden abbiegen/halten“',!/wenden (abbiegen|halten)/.test(A.stepText({maneuver:{type:t,modifier:'uturn'},name:'X'})));
ok('Wenden bei „weiter/Namenswechsel“: „Wenden“ statt „Wenden halten auf …“',A.stepText({maneuver:{type:'new name',modifier:'uturn'},name:'X'})==='Wenden'&&A.stepText({maneuver:{type:'continue',modifier:'uturn'},name:'X'})==='Wenden');
ok('Kleiner Kreisverkehr geradeaus: „Im Kreisverkehr geradeaus weiter auf X“',A.stepText({maneuver:{type:'roundabout turn',modifier:'straight'},name:'X'})==='Im Kreisverkehr geradeaus weiter auf X');
ok('Kleiner Kreisverkehr links bleibt „Im Kreisverkehr links abbiegen in X“',A.stepText({maneuver:{type:'roundabout turn',modifier:'left'},name:'X'})==='Im Kreisverkehr links abbiegen in X');
ok('Kleiner Kreisverkehr wenden: „Im Kreisverkehr wenden“',A.stepText({maneuver:{type:'roundabout turn',modifier:'uturn'},name:'X'})==='Im Kreisverkehr wenden');
