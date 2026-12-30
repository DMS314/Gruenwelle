// Browser-Tests (Playwright): node tests/browser/alle.mjs   (Voraussetzung: npm i playwright, Chromium vorhanden)
// Jeder Test bekommt den Repo-Ordner als Argument. Gescheitert = Fehlercode, FEHL/FAIL-Zeile oder > 90 s.
import {spawn} from 'node:child_process';import {readdirSync} from 'node:fs';import {fileURLToPath} from 'node:url';
const D=fileURLToPath(new URL('.',import.meta.url)),ROOT=fileURLToPath(new URL('../..',import.meta.url)).replace(/\/$/,''),tests=readdirSync(D).filter(f=>/^t_.*\.js$/.test(f)).sort(),bad=[];
// Hilfspakete für die Stau-Tests (geojson-vt, vt-pbf): fehlen sie, einmal ins Repo-node_modules installieren (kein Git-Inhalt, siehe .gitignore)
import {createRequire} from 'node:module';import {spawnSync} from 'node:child_process';
{const rq=createRequire(ROOT+'/x.js'),have=()=>['geojson-vt','vt-pbf'].every(n=>{for(const b of [process.env.GW_NM,ROOT+'/node_modules'].filter(Boolean)){try{rq(b+'/'+n);return true}catch(e){}}try{rq(n);return true}catch(e){return false}});
 if(!have()){console.log('Installiere geojson-vt@3 und vt-pbf@3 …');const r=spawnSync('npm',['install','--no-save','--no-package-lock','geojson-vt@3','vt-pbf@3'],{cwd:ROOT,stdio:'inherit'});if(r.status!==0)console.log('UMGEBUNG: Installation fehlgeschlagen, die Stau-Tests melden dann „Paket fehlt“.')}}
const run=f=>new Promise(done=>{let out='',late=false;const p=spawn(process.execPath,[f,ROOT,process.env.GW_NM||ROOT+'/node_modules'],{cwd:D,env:{...process.env,NODE_OPTIONS:((process.env.NODE_OPTIONS||'')+' --require '+D+'_zeit.cjs').trim()}});p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);
 const to=setTimeout(()=>{late=true;p.kill('SIGKILL')},90000);
 p.on('close',code=>{clearTimeout(to);const why=late?'länger als 90 s':code!==0?'Fehlercode '+code:/^(FEHL|FAIL)/m.test(out)?'FEHL in der Ausgabe':!/^OK/m.test(out)?'keine OK-Zeile':'';
  console.log(`${why?'ROT ':'OK  '} ${f}${why?' – '+why:''}`);if(why){bad.push(f);console.log(out.trimEnd().split('\n').slice(-25).map(l=>'      '+l.slice(0,300)).join('\n'))}done()})});
const q=[...tests];await Promise.all(Array.from({length:3},async()=>{while(q.length)await run(q.shift())}));
console.log(bad.length?`\n${bad.length} gescheitert: ${bad.join(', ')}`:`\nAlles in Ordnung: ${tests.length} Browser-Tests.`);process.exitCode=bad.length?1:0;
