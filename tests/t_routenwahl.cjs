// Routenwahl: „über …“-Zeile je Route, kompaktes Auswahlfenster: node tests/t_routenwahl.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const a=s.indexOf('function viaTxt('),b=s.indexOf('let PVN=0',a);const viaTxt=eval('('+s.slice(a,b).trim().replace(/^function viaTxt/,'function')+')');
const st=(n,d)=>({st:{name:n,distance:d}});
ok('zwei längste Straßen in Fahrtreihenfolge',viaTxt({steps:[st('A-Weg',300),st('Torgauer Straße',4000),st('Kleine Gasse',200),st('Rostocker Straße',3000)]})==='über Torgauer Straße, Rostocker Straße');
ok('Straße mit mehreren Teilstücken wird addiert',viaTxt({steps:[st('X',500),st('Y',600),st('X',500)]})==='über X');
ok('nur Kurzstrecken: keine Zeile',viaTxt({steps:[st('A',300),st('B',200)]})==='');
ok('ohne Schritte: keine Zeile',viaTxt({})==='');
ok('Auswahlfenster: Liste höchstens 30 % der Höhe, Karte bekommt höchstens die Hälfte nicht verdeckt',/#prevSheet \.rlist\{max-height:30vh/.test(s)&&/sh=Math\.min\(H\*\.65,/.test(s));
ok('Zwischenstopp und Abbrechen in einer Zeile',/<div class="row" style="margin-top:8px"><button class="btn big" id="pvVia"[^>]*>[^<]*<\/button><button class="btn big" id="pvCancel"/.test(s));
ok('Nachttext statt „0 von N gelernt“ (ab 22 Uhr)',/n===0&&sigNight\(Date\.now\(\)\/1000\)\?`Nachts \(ab 22 Uhr\)/.test(s));
ok('Routenposition: kein Sprung über 250 m voraus bei nur knapper Abweichung',/g\.d<q\.d&&\(g\.s-R\.s<250\|\|q\.d>80\)/.test(s));
ok('Planungsereignisse (Routen, Sperrung) werden bis zum Fahrtbeginn vorgemerkt',/PRE_ART=\/\^\(routes\|routesVerkehr\|sperrung/.test(s)&&/TRIP_PRE\.splice\(0\)/.test(s));
ok('Sperrhinweis zeigt die Stelle: Marke, Zoom, Fahrtrichtung, Straße, nächste Querstraße',/function showSperr\(R,kind\)/.test(s)&&/data-sp="u0"/.test(s)&&/data-sp="c0"/.test(s)&&/Fahrtrichtung \$\{dir\}/.test(s)&&/Danach: \$\{stepText/.test(s));
ok('Marke verschwindet beim Schließen der Fenster',/closeSheets=\(\)=>\{VIAPICK=null;if\(typeof hideSperr==='function'\)hideSperr\(\)/.test(s));
ok('Navigation/Simulation: Verkehrsfluss-Ebene zeigt nur gesperrte Abschnitte (Filter road_closure), sonst alles',/FR\.fl!==fl/.test(s)&&/map\.setFilter\('flow',R\?\['has','road_closure'\]:null\)/.test(s));
