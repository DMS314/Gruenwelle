// Fahrzeugsymbol (24.12.2026): eigenes Positionssymbol wählbar (Pfeil + 6 Comic-Fahrzeuge) und in 3 Größen.
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../index.html','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const ids=eval(s.match(/const CAR_ICOS=(\[\[.*?\]\]),CAR_SZ/)[1]).map(x=>x[0]);
ok(ids.length===14&&ids[0]==='pfeil','Pfeil + 13 Fahrzeuge');
const szs=eval(s.match(/CAR_SZ=(\[\[.*?\]\]);/)[1]);
ok(szs.length===3&&szs.some(x=>x[0]===1),'drei Größen inkl. Mittel');
ok(/carIco:'pfeil',carSz:1/.test(s),'Standard bleibt der gelbe Pfeil, Größe Mittel');
const LOOK={car:'#fc0',carK:'#111'};
const lines=s.split('\n');const i0=lines.findIndex(l=>l.startsWith('function carSvg('));let j=i0;while(!lines[j+1].startsWith('const carSz')&&j<i0+40)j++;
const carSvg=eval('('+lines.slice(i0,j+1).join('\n')+')');
for(const i of ids.concat(['unbekannt'])){let v='';try{v=carSvg(i,'#fc0','#111')}catch(e){}ok(/^\s*<svg[^]*<\/svg>\s*$/.test(v),'carSvg('+i+') liefert SVG')}
ok(/data-carico/.test(s)&&/data-carsz/.test(s)&&/applyCar\(\)/.test(s),'Einstellung verdrahtet');
process.exitCode=bad?1:0;
// Comic-Stil: je Fahrzeug eigene Farbe, Farbwahl vorhanden
{const d=eval('('+s.match(/const CAR_DEF=(\{[^}]*\})/)[1]+')');const vals=Object.values(d);ok(new Set(vals).size===vals.length&&vals.length===14,'jedes Symbol hat eigene Standardfarbe');ok(/data-carcol/.test(s)&&/carCol:''/.test(s),'Farbwahl vorhanden, Standard = je Fahrzeug')}
