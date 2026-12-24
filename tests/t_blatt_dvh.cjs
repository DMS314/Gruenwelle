// Blätter (Legende, Suche, Routen …) dürfen nie höher sein als der sichtbare Teil in Safari (24.12.2026, Bild von Marco):
// 88vh meint auf dem iPhone die Höhe OHNE eingefahrene Leisten, das Blatt ragte oben unter die Adressleiste (Reiter/Titel abgeschnitten).
// Jede vh-Höhe braucht eine dvh-Entsprechung direkt dahinter (node tests/t_blatt_dvh.cjs)
const s=require('fs').readFileSync('index.html','utf8');let bad=0;const ok=(n,c)=>{console.log((c?'OK  ':'FAIL')+' '+n);if(!c)bad++};
let list=[];
for(const x of s.matchAll(/(max-)?height:(?:min\()?(\d+)vh[^;}]*[;}]/g)){const nxt=s.slice(x.index+x[0].length,x.index+x[0].length+60);const dv=new RegExp('^\\s*(max-)?height:(?:min\\()?'+x[2]+'dvh').test(nxt);if(!dv)list.push(x[0])}
ok('jede vh-Höhe hat eine dvh-Entsprechung direkt danach'+(list.length?' (fehlt: '+list.join(' | ')+')':''),list.length===0);
ok('.sheet nutzt dvh',/\.sheet\{[^}]*max-height:88dvh/.test(s));
process.exitCode=bad?1:0;
