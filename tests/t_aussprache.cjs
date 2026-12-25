// Aussprache-Aufbereitung der Sprachausgabe: node tests/t_aussprache.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const a=s.indexOf('const LETTER='),b=s.indexOf('function say(text)');if(a<0||b<0){console.log('FAIL Codestelle fehlt');process.exit(1)}
const T=new Function(s.slice(a,b)+';return speakText')();
const eq=(i,o)=>ok(JSON.stringify(i)+' → '+o,T(i)===o,T(i));
eq('Leicht rechts abbiegen in BMW-Allee','Leicht rechts abbiegen in Be Em We-Allee');
eq('Auffahrt auf A 14','Auffahrt auf A 14');
eq('Ausfahrt auf B 2 nehmen','Ausfahrt auf Be 2 nehmen');
eq('In 300 Metern auf S 38 bleiben','In 300 Metern auf Es 38 bleiben');
eq('Links in die Karl-Liebknecht-Str. abbiegen','Links in die Karl-Liebknechtstraße abbiegen');
eq('Rechts in die Torgauer Str.','Rechts in die Torgauer Straße');
eq('Am ADAC-Zentrum links','Am A De A Ze-Zentrum links');
eq('Richtung LVB Depot','Richtung El Fau Be Depot');
eq('Am TÜV vorbei','Am TÜV vorbei');
eq('In 400 Metern Hauptbahnhof','In 400 Metern Hauptbahnhof');
eq('Danach 2 Spuren','Danach 2 Spuren');
ok('zweimal angewandt ändert nichts mehr',T(T('Rechts in die BMW-Allee, A 14, Str.'))===T('Rechts in die BMW-Allee, A 14, Str.'));
ok('Leere Eingabe',T('')===''&&T(null)==='');
ok('say() und piperWarm() nutzen die Aufbereitung',/function say\(text\)\{text=speakText\(text\)/.test(s)&&/function piperWarm\(text\)\{text=speakText\(text\)/.test(s));
