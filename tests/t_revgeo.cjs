// Umkehrsuche: Treffer weit vom angetippten Punkt werden verworfen: node tests/t_revgeo.cjs
const fs=require('fs'),s=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
const a=s.indexOf('const REV_MAX_M'),b=s.indexOf('async function addFav');if(a<0||b<0){console.log('FAIL Codestelle fehlt');process.exit(1)}
const ev=[];let resp=null;const tripEv=(...x)=>ev.push(x),tfetch=async()=>({json:async()=>resp});
const dist=(p,q)=>Math.hypot((p.lat-q.lat)*111000,(p.lon-q.lon)*69000);
const revGeo=new Function('tripEv','tfetch','dist',s.slice(a,b)+';return revGeo')(tripEv,tfetch,dist);
(async()=>{
 resp={features:[{geometry:{coordinates:[12.4001,51.3001]},properties:{street:'Teststraße',housenumber:'5',postcode:'04109',city:'Leipzig'}}]};
 let g=await revGeo(51.3,12.4);ok('Treffer in der Nähe: Adresse',g.name==='Teststraße 5'&&/04109 Leipzig/.test(g.sub),JSON.stringify(g));
 resp={features:[{geometry:{coordinates:[11.95,51.4]},properties:{street:'Rübsener Weg',name:'Denkmal',postcode:'06258',city:'Schkopau'}}]};
 g=await revGeo(51.3,12.4);ok('Treffer 30 km entfernt: verworfen',g.name===''&&g.sub==='',JSON.stringify(g));
 ok('…und im Fahrtprotokoll vermerkt',ev.length===1&&ev[0][0]==='revGeoFern');
 resp={features:[]};g=await revGeo(51.3,12.4);ok('kein Treffer: leer',g.name==='');
 resp={features:[{properties:{street:'Ohne Geometrie'}}]};g=await revGeo(51.3,12.4);ok('Treffer ohne Koordinate: wie bisher',g.name==='Ohne Geometrie')
})();
