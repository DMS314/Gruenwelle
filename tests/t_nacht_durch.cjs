// Test Nachtmodus 20.12.2026: Durchfahrt nachts ohne Halt nur bei Stadt-Grün als Grün, sonst „aus“ oder „unbekannt“
const fs=require('fs'),src=fs.readFileSync(__dirname+'/../index.html','utf8');
const grab=re=>{const m=src.match(re);if(!m)throw new Error('nicht gefunden: '+re);return m[0]};
const code=grab(/const cP=\(g,t\)=>\{[^\n]*/)+'\n'+grab(/function nachtDurch\(a,t\)\{[\s\S]*?\n return fit\(a\.key,t\)\.offN\?'aus':'unbekannt'\}/);
let OFFN=false;const fit=()=>({offN:OFFN});
const nachtDurch=new Function('fit',code+'\nreturn nachtDurch')(fit);
let ok=0,bad=0;const T=(name,got,want)=>{if(got===want){ok++;console.log('ok  '+name)}else{bad++;console.log('FAIL '+name+': '+got+' statt '+want)}};
const G=(v,fz)=>({b:1000,e:1200,v,fz});
const S=(g)=>[{pub:990,G:{A:g}}];
T('Stadt meldet Grün',nachtDurch({cs:S(G([0,0,20,1])),cg:'A',key:'k'},1030),'gruen');
T('Stadt meldet Rot',nachtDurch({cs:S(G([0,0,100,1])),cg:'A',key:'k'},1030),'unbekannt');
T('unscharf 60 % reicht nicht',nachtDurch({cs:S(G([0,.6],true)),cg:'A',key:'k'},1030),'unbekannt');
T('unscharf 80 % ist Grün',nachtDurch({cs:S(G([0,.8],true)),cg:'A',key:'k'},1030),'gruen');
T('Stadt-Gruppe ohne Prognose jetzt',nachtDurch({cs:S(G([0,1])),cg:'A',key:'k'},1500),'aus');
OFFN=true;T('ohne Stadt, gelernt nachts aus',nachtDurch({key:'k'},1030),'aus');
OFFN=false;T('ohne Stadt, nichts bekannt',nachtDurch({key:'k'},1030),'unbekannt');
T('Stand erst nach Durchfahrt',nachtDurch({cs:[{pub:1040,G:{A:G([0,1])}}],cg:'A',key:'k'},1030),'unbekannt');
console.log(`${ok} ok, ${bad} Fehler`);process.exit(bad?1:0)
