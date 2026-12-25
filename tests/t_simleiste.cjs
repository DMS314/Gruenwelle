// Simulationsleiste darf nicht vom Tachofeld verdeckt werden (simFit): node tests/t_simleiste.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const a=s.indexOf('function simFit()'),b=s.indexOf('setInterval(simFit',a);if(a<0||b<0){console.log('FAIL simFit fehlt');process.exit(1)}
const mk=(r,on=true)=>({style:{},classList:{contains:()=>on},getBoundingClientRect:()=>({left:r[0],top:r[1],right:r[2],bottom:r[3],width:r[2]-r[0]})});
const run=(bar,sp,nav)=>{const E={simBar:bar,spdC:sp,nav};const $=id=>E[id];eval(s.slice(a,b)+';simFit()');return bar.style};
let st=run(mk([100,409,390,446]),mk([257,437,375,500]),mk([0,0,393,352]));
ok('Überlappung, Platz darüber: Leiste rückt nach oben',/translateY\(-\d+px\)/.test(st.transform),st.transform);
const m=+st.transform.match(/-(\d+)/)[1];ok('…bis knapp über das Tachofeld',409-m+37<=437-5,(409-m+37)+' ≤ 432');
st=run(mk([100,409,390,446]),mk([257,420,375,500]),mk([0,0,393,405]));ok('kein Platz unter der Navi-Karte: Leiste kommt vor das Tachofeld',!st.transform&&st.zIndex==='700');
st=run(mk([100,300,390,337]),mk([257,437,375,500]),mk([0,0,393,250]));ok('keine Überlappung: nichts verändert',!st.transform&&!st.zIndex);
ok('Leiste in der Navigation unten links (frei von Fahrzeug und Ampel in Kartenmitte)',/\.nav-on #simBar\{top:auto;right:auto;left:10px;bottom:calc\(var\(--panh,0px\) \+ 10px\)\}/.test(s));
