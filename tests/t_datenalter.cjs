// Test für tools/datenalter.mjs: erkennt alte, fehlende und kaputte Dateien.
(async()=>{const {pruefe,parseStand,REGELN}=await import('../tools/datenalter.mjs');let bad=0;const t=(n,c)=>{if(!c){bad++;console.log('FAIL '+n)}else console.log('ok '+n)};
const jetzt=Date.UTC(2026,11,24,8,0);
const frisch=f=>JSON.stringify(f==='lsa_status.json'?{stand:'23.12.2026'}:{updated:'2026-12-24 06:00 UTC'});
t('alles frisch',pruefe(frisch,jetzt).every(x=>x.ok));
t('Datumsformate',parseStand('2026-12-23')===Date.UTC(2026,11,23,12)&&parseStand('19.12.2026')===Date.UTC(2026,11,19,12)&&parseStand('2026-12-24 00:47 UTC')===Date.UTC(2026,11,24,0,47)&&isNaN(parseStand('gestern')));
const alt=pruefe(f=>f==='closures.json'?JSON.stringify({updated:'2026-12-23 07:00 UTC'}):frisch(f),jetzt);
t('closures 25 h alt = rot, Rest ok',alt.filter(x=>!x.ok).map(x=>x.datei).join()==='closures.json');
t('fehlende Datei = rot',pruefe(f=>{if(f==='signals.json')throw new Error('weg');return frisch(f)},jetzt).filter(x=>!x.ok)[0].datei==='signals.json');
t('kaputtes JSON = rot',!pruefe(f=>'{x',jetzt)[0].ok);
t('Zeitangabe fehlt = rot',!pruefe(f=>'{}',jetzt)[0].ok);
t('alle Regeldateien geprüft',REGELN.length===5&&!REGELN.some(r=>r[0]==='lsa_status.json'));
process.exitCode=bad?1:0})();
