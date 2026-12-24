// Zeitpunkte der Abbiege-Ansagen (Block „// Ansagen“ in updateNav), erfundene Strecke: node tests/t_ansagen.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const a=s.indexOf(' // Ansagen\n'),b=s.indexOf(' renderNav()}',a);
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
if(a<0||b<0){console.log('FAIL Codestellen nicht gefunden');process.exit(1)}
const block=s.slice(a,b);
let v=0,said=[];
const announce=(k,t)=>said.push([k,t,cur]),panOf=()=>0,lf=t=>t,inDist=d=>'In '+Math.round(d)+' m',farText=st=>st.text;let cur=0;
const mkStep=(s0,text,type='turn')=>({s:s0,text,st:{maneuver:{type,modifier:'right'}},said:{}});
const drive=(steps,kmh,total)=>{said=[];const R={s:0,steps:[{s:0,text:'Start',st:{maneuver:{type:'depart'}},said:{}},...steps,mkStep(total,'Ziel','arrive')]};v=kmh/3.6;
 const f=new Function('R','v','announce','panOf','lf','inDist','farText','renderNav','piperWarm',block+';return R');
 for(let t=0;t<total/v+5;t++){R.s=Math.min(total,t*v);cur=R.s;f(R,v,announce,panOf,lf,inDist,farText,()=>{},()=>{})}return said};
for(const kmh of [10,30,50,90,130]){
 const S=[mkStep(1000,'rechts'),mkStep(2500,'links')],r=drive(S,kmh,3500);
 const near=r.filter(x=>x[0]==='near'),far=r.filter(x=>x[0]==='far');
 const dn=near.map(x=>Math.round(S.find(q=>'Jetzt '+q.text===x[1]).s-x[2]));
 ok(`${kmh} km/h: je Abbiegung genau eine „Jetzt“-Ansage`,near.filter(x=>x[1]!=='Jetzt Ziel').length===2,'Abstand '+dn.join('/')+' m');
 ok(`${kmh} km/h: „Jetzt“ mindestens 3 s vor der Abbiegung`,dn.every(d=>d/(kmh/3.6)>=3));
 ok(`${kmh} km/h: Vorankündigung höchstens einmal je Abbiegung, vor „Jetzt“`,far.length<=3&&far.every(x=>{const i=r.indexOf(x);return !r.slice(0,i).some(y=>y[1]===x[1].replace(/^In \d+ m /,'Jetzt '))}))}
const r=drive([mkStep(1000,'rechts'),mkStep(1120,'links')],50,2000);
ok('zwei Abbiegungen 120 m hintereinander bei 50 km/h: beide bekommen „Jetzt“',r.filter(x=>x[0]==='near').length>=2);
const r2=drive([mkStep(1000,'rechts')],50,1500);ok('Ziel wird nicht mit „Jetzt“ angesagt',!r2.some(x=>x[1]==='Jetzt Ziel'));
