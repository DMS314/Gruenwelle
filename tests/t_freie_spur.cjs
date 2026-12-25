// Freie Rechtsabbiegespur Prager → Naunhofer (24.12.2026): Ampel 2756398146 erscheint nicht, wenn die Route dort rechts abbiegt
const s=require('fs').readFileSync('index.html','utf8').replace(/\r\n/g,'\n');let f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);if(!c)f++};
const a=s.indexOf('const FREIE_SPUR='),b=s.indexOf('function findTarget(p){');
const adiff=(x,y)=>{let d=(x-y)%360;if(d>180)d-=360;if(d<-180)d+=360;return d};
const {freieSpur}=new Function('adiff',s.slice(a,b)+';return{freieSpur}')(adiff);
const o=(id,brg,turn)=>({sig:{id},brg,turn});
ok('Route rechts über die Spur (Anfahrt 325°): ausgeblendet',freieSpur(o(2756398146,325,'r'))&&freieSpur(o(2756398146,331,'r')));
ok('geradeaus auf der Prager: bleibt sichtbar',!freieSpur(o(2756398146,325,'s')));
ok('links: bleibt sichtbar',!freieSpur(o(2756398146,325,'l')));
ok('andere Zufahrt (Naunhofer, 60°): bleibt sichtbar',!freieSpur(o(2756398146,60,'r')));
ok('andere Ampel mit Rechtsabbieger: bleibt sichtbar',!freieSpur(o(7881858511,325,'r')));
ok('ohne Abbiegerichtung: bleibt sichtbar',!freieSpur(o(2756398146,325,undefined)));
ok('findTarget überspringt die Stelle',s.includes('o.s-NAV.s<500&&!freieSpur(o))'));
if(f)console.log('FAIL');process.exitCode=f?1:0;
