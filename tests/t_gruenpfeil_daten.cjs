// F18 Grünpfeilschilder der Stadt (30.12.2026): Datei und Generator. Die App nutzt sie noch nicht.
const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path'),R=__dirname+'/../';let bad=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)bad++};
const G=JSON.parse(fs.readFileSync(R+'gruenpfeil.json','utf8')).items,N=JSON.parse(fs.readFileSync(R+'signals.json','utf8')).nodes,d=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*69500);
ok(G.length>100&&G.every(g=>g.length===3&&g[2]>=0&&g[2]<360),G.length+' Schilder mit Richtung');ok(G.filter(g=>N.some(n=>d(g,[n[1],n[2]])<40)).length>=G.length*.95,'fast alle höchstens 40 m neben einer Ampel der App');
const at=(la,lo)=>G.find(g=>d(g,[la,lo])<5);ok(at(51.34311,12.35839)[2]===70&&at(51.34326,12.35866)[2]===250,'Gustav-Adolf-/Waldstraße: Schild rechts der jeweiligen Fahrtrichtung, Gegenrichtung 180° gedreht');
const f=(o,c=[12.4,51.3])=>({geometry:{coordinates:c},properties:{vz_kat_nr:'720',vz_rtg_id:'B',so_sym_wk:90,...o}}),L=Array.from({length:120},(_,i)=>f({},[12.3+i/1000,51.3]));
L.push(f({vz_kat_nr:'720-1010-52'},[12.6,51.3]),f({vz_zus_tx:'Grünpfeil Radverkehr'},[12.6,51.3]),f({vz_rtg_id:'D'},[12.6,51.3]),f({so_end:'2020-01-01'},[12.6,51.3]),f({vz_rtg_id:'A'},[12.7,51.3]));
const t=fs.mkdtempSync(path.join(os.tmpdir(),'gp'));fs.writeFileSync(t+'/i',JSON.stringify({features:L}));cp.execFileSync('python3',[R+'tools/build_gruenpfeil.py',t+'/o'],{env:{...process.env,GRUENWELLE_GP:t+'/i'}});
const O=JSON.parse(fs.readFileSync(t+'/o','utf8')).items;ok(O.length===121&&!O.some(x=>x[1]===12.6),'Radverkehr, quer und abgebaute Schilder weg');ok(O.find(x=>x[1]===12.3)[2]===270&&O.find(x=>x[1]===12.7)[2]===90,'Richtung Seite B und A');fs.rmSync(t,{recursive:true});process.exitCode=bad?1:0;
