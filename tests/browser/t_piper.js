// Natürliche Stimme (Piper): App-Seite mit Attrappen-Worker, ohne die 92 MB: Laden, Ein/Aus, Sprechen, Zwischenspeicher, Rückfall auf die Systemstimme. Aufruf: node t_piper.js <repo>
const {chromium}=require('playwright');
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:375,height:667}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
 await p.addInitScript(()=>{
  window.__sys=[];window.__play=[];window.__says=[];window.__fail=false;
  const V=[{name:'Anna',lang:'de-DE',voiceURI:'a',localService:true}];
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:function(t){this.text=t}});
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speaking:false,pending:false,paused:false,getVoices:()=>V,addEventListener(){},cancel(){},resume(){},speak(u){if(u.text.trim())window.__sys.push(u.text)}}});
  const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){window.__play.push(this.buffer&&this.buffer.length);return o.apply(this,arguments)};
  const RW=window.Worker;class Fake{constructor(u){this.u=u;window.__worker=u}
   postMessage(m){setTimeout(()=>{if(m.cmd==='init'){this.onmessage({data:{type:'progress',pct:40}});setTimeout(()=>this.onmessage({data:{type:'ready',sampleRate:16000}}),400)}
    else if(m.cmd==='say'){window.__says.push(m.text);setTimeout(()=>this.onmessage({data:window.__fail?{type:'error',id:m.id,msg:'Attrappe'}:{type:'audio',id:m.id,samples:new Float32Array(1600).fill(0.1),sampleRate:16000}}),20)}},10)}
   terminate(){}}
  window.Worker=function(u,o){return /stimme\/worker/.test(u)?new Fake(u):new RW(u,o)};
  localStorage.setItem('gw_set',JSON.stringify({audio:'sprache'}))});
 await p.goto('file://'+(process.argv[2]||process.cwd())+'/index.html');await p.waitForTimeout(1200);
 const q=f=>p.evaluate(f),btn=()=>q(()=>document.getElementById('piperBtn').textContent);
 ok('Vorher: Knopf bietet das Laden an',/laden \(\d+ MB\)/.test(await btn()),await btn());
 await q(()=>document.getElementById('piperBtn').click());await p.waitForTimeout(100);
 ok('Beim Laden: Fortschritt sichtbar, Stimme startet aus stimme/worker.js',/lädt .* 40 %/.test(await btn())&&await q(()=>window.__worker)==='stimme/worker.js',await btn());
 await q(()=>document.getElementById('voiceTry').click());await p.waitForTimeout(150);
 ok('Solange sie lädt, spricht die Systemstimme',(await q(()=>window.__sys.length))>=1&&(await q(()=>window.__play.length))===0);
 await p.waitForTimeout(700);ok('Danach bereit und eingeschaltet',/\(Ramona\): an$/.test(await btn()),await btn());
 const sys0=await q(()=>window.__sys.length);
 await q(()=>document.getElementById('voiceTry').click());await p.waitForTimeout(300);
 ok('Bereit: Ansage kommt aus der natürlichen Stimme, Systemstimme schweigt',(await q(()=>window.__play.length))===1&&(await q(()=>window.__sys.length))===sys0);
 await q(()=>document.getElementById('voiceTry').click());await p.waitForTimeout(300);
 ok('Gleicher Satz noch einmal: aus dem Zwischenspeicher (kein neuer Auftrag)',(await q(()=>window.__play.length))===2&&(await q(()=>window.__says.length))===1);
 await q(()=>document.getElementById('piperBtn').click());await p.waitForTimeout(100);
 ok('Ausschalten: Systemstimme wieder aktiv',/aus$/.test(await btn()));
 const n=await q(()=>window.__sys.length);await q(()=>document.getElementById('voiceTry').click());await p.waitForTimeout(200);
 ok('…und spricht dann selbst',(await q(()=>window.__sys.length))>n);
 await q(()=>document.getElementById('piperBtn').click());await p.waitForTimeout(100);await q(()=>{window.__fail=true});
 const n2=await q(()=>window.__sys.length);await q(()=>{document.getElementById('voiceSel').value='';document.getElementById('voiceTry').click()});await p.waitForTimeout(300);
 ok('Fehler beim Erzeugen: Rückfall auf die Systemstimme statt Stille',(await q(()=>window.__sys.length))>n2);
 await q(()=>{const e=document.getElementById('voiceSel');e.value='';e.dispatchEvent(new Event('change'))});await p.waitForTimeout(100);
 ok('Andere Stimme gewählt: Ramona aus, Feld zeigt die andere',await q(()=>JSON.parse(localStorage.getItem('gw_set')).piper===0&&document.getElementById('voiceSel').value===''));
 await q(()=>{const e=document.getElementById('voiceSel');e.value='__piper';e.dispatchEvent(new Event('change'))});await p.waitForTimeout(100);
 ok('Ramona im Feld wieder gewählt: an, Feld zeigt Ramona',await q(()=>{const e=document.getElementById('voiceSel');return JSON.parse(localStorage.getItem('gw_set')).piper===1&&e.value==='__piper'&&/Ramona/.test(e.selectedOptions[0].textContent)}));
 const set=await q(()=>JSON.parse(localStorage.getItem('gw_set')).piper);ok('Einstellung gespeichert',set===1);
 ok('keine Seitenfehler',errs.length===0,errs.join('; '));
 await b.close()})();
