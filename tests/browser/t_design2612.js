// Ausarbeitung 26.12.2026: Querformat (nichts abgeschnitten), Kontrast der Bahnzeile, Knöpfe unter der Navi-Karte. Aufruf: node t_design2612.js <repo>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const R=process.argv[2]||process.cwd();
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
 for(const [name,w,h] of [['iPhone 15 quer',852,393],['iPhone SE quer',667,375],['iPhone SE hoch',375,667]])for(const theme of['day','night']){
  const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='gw.test')return r.abort();const f=path.join(R,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   let body=fs.readFileSync(f);if(f.endsWith('index.html'))body=body.toString().replace(/\}\s*<\/script><\/body>/,()=>'\nwindow.__E=s=>eval(s);}</script></body>');
   r.fulfill({body,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(f)]||'application/octet-stream'})});
  await p.addInitScript(t=>localStorage.setItem('gw_set',JSON.stringify({theme:t})),theme);
  await p.goto('https://gw.test/');await p.waitForTimeout(1200);const q=s=>p.evaluate(s=>window.__E(s),s),id=name+' '+theme;
  // Fahrtansicht mit Spurempfehlung, Bahnzeile und der längsten Rückfrage (drei Antworten)
  await q(`$('start').style.display='none';document.documentElement.dataset.ui='${theme}';$('app').classList.add('app-nav','nav-on');$('nav').classList.add('on','lanes-on');$('lanes').classList.add('on');
   $('laneBox').innerHTML='<div class="l rec"></div><div class="l rec"></div><div class="l"></div><div class="l"></div>';$('laneT').textContent='Auf linken Spuren bleiben';$('navD').textContent='140 m';$('navT').textContent='Links abbiegen in Grimmaischer Steinweg';
   $('navCurT').textContent='Augustusplatz';$('navCur').classList.add('on');$('cd').textContent='Rot · noch 15–40 s';$('hint').textContent='Du stehst an der Ampel';
   tramRow($('trH'),{L:['16','d9480f',''],h:'Lößnig über Connewitz, Kreuz',dt:70,live:1,d:180,plan:'01:32'},'Ampel in 240 m');
   FQ=null;frage('Bahn 16 → Lößnig über Connewitz, Kreuz gekommen?',[['kam','Kam','ja'],['spaeter','Kam später','spaeter'],['nicht','Kam nicht','nein']],()=>{},60000);1`);await p.waitForTimeout(700);
  await q(`document.documentElement.style.setProperty('--navh',$('nav').offsetHeight+'px')`);await p.waitForTimeout(200);
  const hit=await p.evaluate(()=>['#bQb button:nth-child(1)','#bQb button:nth-child(2)','#bQb button:nth-child(3)','#trH .tt','#trH .rtd','#cd'].filter(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();
   return![[r.left+3,r.top+3],[r.right-3,r.bottom-3]].every(([x,y])=>{const t=document.elementFromPoint(x,y);return t&&(e===t||e.contains(t)||t.contains(e)&&t.closest('.panel'))})||r.bottom>innerHeight||r.right>innerWidth}));
  ok(id+': Antworten, Bahnzeit und Ampelzeile vollständig sichtbar',!hit.length,hit.join(', '));
  const cr=await p.evaluate(()=>{const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});const mix=L=>{x.clearRect(0,0,1,1);for(const c of L){x.fillStyle=c;x.fillRect(0,0,1,1)}return[...x.getImageData(0,0,1,1).data]};
   const lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},bg=e=>getComputedStyle(e).backgroundColor,P=document.querySelector('.panel'),T=document.getElementById('trH');
   return['.tt','.rtd'].map(s=>{const e=T.querySelector(s),B=[bg(P),bg(T),bg(e)],a=lum(mix(B)),b=lum(mix([...B,getComputedStyle(e).color]));return+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)})});
  ok(id+': Abfahrtszeit und Verspätung mit Kontrast ab 4,5:1',cr.every(x=>x>=4.5),cr.join(' / '));
  await q(`$('nav').classList.add('open');1`);await p.waitForTimeout(200);
  const over=await p.evaluate(()=>[...document.querySelectorAll('#nav .acts button')].filter(e=>e.scrollWidth>e.clientWidth||e.getBoundingClientRect().height<43.5).map(e=>e.textContent));
  ok(id+': Text der vier Knöpfe unter der Navi-Karte passt hinein',!over.length,over.join(', '));
  await q(`closeSheets();renderSet();$('setSheet').classList.add('on');setTab('karte');1`);await p.waitForTimeout(400);
  const car=await p.evaluate(()=>{const B=[...document.querySelectorAll('#carIcoSel button')];return{n:B.length,sp:new Set(B.map(e=>Math.round(e.getBoundingClientRect().left))).size,zu:B.filter(e=>{const s=e.querySelector('span'),g=document.createRange();g.selectNodeContents(s);return g.getBoundingClientRect().width>e.clientWidth}).map(e=>e.textContent)}});
  ok(id+': Fahrzeugauswahl in mindestens 3 Spalten, Namen passen',car.n>0&&car.sp>=3&&!car.zu.length,car.sp+' Spalten '+car.zu.join(', '));
  ok(id+': keine Seitenfehler',!errs.length,errs.join('; '));await c.close()}
 await b.close()})();
