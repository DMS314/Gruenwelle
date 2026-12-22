// Test unsichere Echtzeit (22.12.2026): Verspätung nur von einem Halt ≥ RT_WEIT davor → „+4?“ / „Plan?“
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw new Error(a);return s.slice(i,j)};
const code=cut('const RT_WEIT=','// Straßenbahn an der Ampel voraus')+cut('const trDm=','const trWhen=');
let n=0,f=0;const ok=(t,c)=>{console.log((c?'ok  ':'FEHLER ')+t);c?n++:f++};
const M=new Function('RT','set','SIM',code+';return{rtApply,trDl,trDlT}')({map:new Map()},{rt:1},{on:false});
const RT=M;const x={tid:'T',day:'D',t:1e12,seq:5};
const mk=(v,seq)=>{const R={map:new Map([['T|D',v]])};return new Function('RT','set','SIM',code+';return rtApply')(R,{rt:1},{on:false})({...x,seq})};
const a=mk([[1,null,227,false]],5);ok('Meldung 4 Halte zurück → weit',a.weit&&a.d===227);
const b=mk([[4,null,60,false]],5);ok('Meldung 1 Halt zurück → nicht weit',!b.weit);
const c=mk([[0,0,0,0],[31,0,0,0]],9);ok('nur Platzhalter „Halt 0, 0 s“ → keine Echtzeit, Rohmeldung bleibt fürs Protokoll',c.d===null&&!c.weit&&c.rt===x.t&&c.rraw[1]===0);
const c2=mk([[0,0,68,0],[13,0,68,0]],2);ok('echte Verspätung am Starthalt zählt',c2.d===68);
const c3=mk([[0,0,0,0],[4,0,0,0],[9,0,0,0]],5);ok('gemeldet pünktlich an Halt 4 → Echtzeit',c3.d===0);
const B=(d,weit)=>({live:true,d,weit});
ok('Anzeige „+4?“',/\+4\?/.test(M.trDl(B(227,true))));ok('Anzeige „+4“ ohne ? bei naher Meldung',/\+4</.test(M.trDl(B(227,false))));
ok('pünktlich vom Start → „Plan?“',/Plan\?/.test(M.trDl(B(0,true))));ok('pünktlich nah → nichts',M.trDl(B(0,false))==='');
ok('Vorlesetext nennt Start der Fahrt',/Start der Fahrt/.test(M.trDlT(B(227,true))));
console.log(`${n} ok, ${f} Fehler`);if(f)process.exitCode=1;
