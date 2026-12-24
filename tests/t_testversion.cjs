// Testversion (Pfad …/test/) bleibt von der Live-App getrennt: Speicher, geteilte Daten, tägliche Dateien, Service Worker (24.12.2026)
const fs=require('fs'),vm=require('vm'),s=fs.readFileSync(__dirname+'/../index.html','utf8').replace(/\r\n/g,'\n'),sw=fs.readFileSync(__dirname+'/../sw.js','utf8');
let n=0,f=0;const ok=(t,c)=>{console.log((c?'OK  ':'FAIL')+' '+t);c?n++:f++};
const kopf=[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('const GW_TEST='));
const start=path=>{const m=new Map([['gw_places','"live"']]),geladen=[];const real={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v))},removeItem:k=>{m.delete(k)},key:i=>[...m.keys()][i]??null,get length(){return m.size}};
 const w={localStorage:real,fetch:u=>{geladen.push(u)}};const c=vm.createContext({window:w,location:{pathname:path},document:{addEventListener(){}},Object});
 vm.runInContext(kopf+';globalThis.T=GW_TEST',c);return{T:c.T,ls:w.localStorage,m,fetch:u=>{w.fetch(u);return geladen.at(-1)}}};
for(const p of['/Gruenwelle/','/Gruenwelle/index.html','/']){const a=start(p);ok('live erkannt: '+p,a.T===false&&a.ls.getItem('gw_places')==='"live"'&&a.fetch('signals.json')==='signals.json')}
for(const p of['/Gruenwelle/test/','/Gruenwelle/test/index.html']){const a=start(p);ok('Testversion erkannt: '+p,a.T===true);
 ok('sieht Live-Daten nicht',a.ls.getItem('gw_places')===null&&a.ls.length===0);
 a.ls.setItem('gw_places','"test"');ok('schreibt neben die Live-Daten',a.m.get('gw_places')==='"live"'&&a.ls.getItem('gw_places')==='"test"'&&a.ls.length===1&&a.ls.key(0)==='gw_places');
 a.ls.removeItem('gw_places');ok('löscht nur eigene Daten',a.m.get('gw_places')==='"live"'&&a.ls.length===0);
 ok('tägliche Daten aus dem Hauptordner',a.fetch('closures.json')==='../closures.json'&&a.fetch('https://x.de/signals.json')==='https://x.de/signals.json')}
// Jede schreibende Serverfunktion, die irgendwo in der App aufgerufen wird, muss in der Testversion gesperrt sein
const a=s.indexOf('async function rpc('),kopfRpc=s.slice(a,s.indexOf('const r=await',a))+'return "gesendet"}';
const rpc=(test,sim)=>vm.runInNewContext('('+kopfRpc+')',{SIM:{on:sim},GW_TEST:test});
const alle=[...new Set([...s.matchAll(/rpc2?\('([a-z_]+)'/g)].map(m=>m[1]))],lesend=/^(get_|lsa_)/;
(async()=>{const geht=async(fn,t)=>{try{return await rpc(t,false)(fn)==='gesendet'}catch(e){return false}};
 ok('Serverfunktionen gefunden ('+alle.length+')',alle.length>=8);
 for(const fn of alle){ok(fn+(lesend.test(fn)?' in der Testversion erlaubt':' in der Testversion gesperrt'),await geht(fn,true)===lesend.test(fn));if(!await geht(fn,false))ok(fn+' live erlaubt',false)}
 const swTest=sc=>{const c=vm.createContext({URL,self:{location:sc+'sw.js',registration:{scope:sc},addEventListener(){}}});vm.runInContext(sw+';globalThis.C=CACHE',c);return c.C};
 ok('Service Worker: getrennte Zwischenspeicher',/^gw-shell-/.test(swTest('https://x.de/Gruenwelle/'))&&/^gwt-shell-/.test(swTest('https://x.de/Gruenwelle/test/')));
 console.log(`${n} ok, ${f} Fehler`);process.exitCode=f?1:0})();
