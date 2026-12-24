// Führt alle Tests aus: node tests/alle.mjs (aus jedem Ordner). Endet mit Fehlercode 1, sobald einer scheitert.
// Als gescheitert gilt: Fehlercode, eine Zeile, die mit FAIL beginnt, gar keine Ausgabe oder mehr als 60 s Laufzeit.
import {spawn} from 'node:child_process';import {readdirSync,readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {availableParallelism} from 'node:os';import vm from 'node:vm';
const ROOT=fileURLToPath(new URL('..',import.meta.url)),tests=readdirSync(ROOT+'tests').filter(f=>/^t_.*\.(cjs|mjs|js)$/.test(f)).sort(),bad=[];
const run=f=>new Promise(done=>{const t0=Date.now(),p=spawn(process.execPath,['tests/'+f],{cwd:ROOT});let out='',late=false;const add=d=>out+=d;p.stdout.on('data',add);p.stderr.on('data',add);
 const to=setTimeout(()=>{late=true;p.kill('SIGKILL')},60000);
 p.on('close',code=>{clearTimeout(to);const why=late?'länger als 60 s':code!==0?'Fehlercode '+code:/^FAIL/m.test(out)?'FAIL in der Ausgabe':!out.trim()?'keine Ausgabe':'';
  console.log(`${why?'ROT ':'OK  '} ${f} (${((Date.now()-t0)/1000).toFixed(1)} s)${why?' – '+why:''}`);if(why){bad.push(f);console.log(out.trimEnd().split('\n').slice(-40).map(l=>'      '+l.slice(0,400)).join('\n'))}done()})});
const check=(n,fn)=>{try{fn();console.log('OK   '+n)}catch(e){bad.push(n);console.log('ROT  '+n+' – '+e.message)}};
const html=readFileSync(ROOT+'index.html','utf8');
check('index.html: alle Skripte ohne Syntaxfehler',()=>{let n=0;for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)){new vm.Script(m[1],{filename:'index.html, Skript '+(++n)})}if(n<2)throw new Error('nur '+n+' Skript(e) gefunden')});
check('APP_VERSION steht in den ersten 600 Bytes (Update-Prüfung)',()=>{if(!/APP_VERSION='\d\d\.\d\d\.\d{4} · \d+'/.test(readFileSync(ROOT+'index.html').subarray(0,600).toString()))throw new Error('nicht gefunden')});
if(!tests.length)bad.push('keine Tests gefunden');
const q=[...tests];await Promise.all(Array.from({length:Math.min(4,availableParallelism())},async()=>{while(q.length)await run(q.shift())}));
console.log(bad.length?`\n${bad.length} gescheitert: ${bad.join(', ')}`:`\nAlles in Ordnung: ${tests.length} Tests und 2 Grundprüfungen.`);process.exitCode=bad.length?1:0;
