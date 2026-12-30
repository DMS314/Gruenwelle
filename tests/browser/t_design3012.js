// Durchsicht 30.12.2026: Fußleisten (Routenvorschau, Diagnoseblatt) immer sichtbar, Meldung unter der Navi-Karte, Diagnose-Schild frei, Kontraste. Aufruf: node t_design3012.js <repo>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const R=process.argv[2]||process.cwd();
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
 for(const [name,w,h] of [['iPhone SE hoch',375,667],['iPhone 15 hoch',393,852],['iPhone SE quer',667,375],['iPhone 15 quer',852,393]])for(const theme of['day','night']){
  const c=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block'}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='gw.test')return r.abort();const f=path.join(R,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   let body=fs.readFileSync(f);if(f.endsWith('index.html'))body=body.toString().replace(/\}\s*<\/script><\/body>/,()=>'\nwindow.__E=s=>eval(s);}</script></body>');
   r.fulfill({body,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(f)]||'application/octet-stream'})});
  await p.addInitScript(t=>localStorage.setItem('gw_set',JSON.stringify({theme:t})),theme);
  await p.goto('https://gw.test/');await p.waitForTimeout(1200);const q=s=>p.evaluate(s=>window.__E(s),s),id=name+' '+theme;
  // Element liegt ganz im Bild und wird von nichts verdeckt
  const frei=L=>p.evaluate(L=>L.filter(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return r.width<1||r.top<0||r.left<0||r.bottom>innerHeight||r.right>innerWidth||![[r.left+8,r.top+8],[r.right-8,r.bottom-8],[(r.left+r.right)/2,(r.top+r.bottom)/2]].every(([x,y])=>{const t=document.elementFromPoint(x,y);return t&&(e===t||e.contains(t))})}),L);
  const kontrast=L=>p.evaluate(L=>{const cv=document.createElement('canvas');cv.width=cv.height=1;const x=cv.getContext('2d',{willReadFrequently:true});const mix=L=>{x.clearRect(0,0,1,1);for(const c of L){x.fillStyle=c;x.fillRect(0,0,1,1)}return[...x.getImageData(0,0,1,1).data]};
   const lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
   return L.map(s=>{const e=document.querySelector(s),B=[];for(let y=e;y;y=y.parentElement)B.unshift(getComputedStyle(y).backgroundColor);const a=lum(mix(B)),b=lum(mix([...B,getComputedStyle(e).color]));return[s,+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)]}).filter(x=>!(x[1]>=4.5)).map(x=>x.join(' '))},L);
  let k=await kontrast(['.start summary']);ok(id+': „Mehr zur App“ lesbar',!k.length,k.join());
  // Routenvorschau mit langem Spieltag-Hinweis
  await q(`$('start').style.display='none';closeSheets();$('pvName').textContent='Völkerschlachtdenkmal';$('pvAddr').innerHTML='Ziel: P+R · <button class="lnk" id="pvBldg">lieber direkt zum Gebäude</button>';
   {const e=$('pvRb');e.className='rbbox';e.innerHTML='<b>⚽ RB-Heimspiel, Anpfiff 15:30 Uhr (Borussia Mönchengladbach)</b><span>'+'Ranstädter Steinweg und Jahnallee sind stadtauswärts bis zum Waldplatz voraussichtlich gesperrt. '.repeat(3)+'</span><button class="btn" id="pvRbPr">Lieber Park+Ride Völkerschlachtdenkmal (112 frei)</button>';e.style.display=''}
   $('pvRoutes').innerHTML='<div style="height:200px"></div>';$('prevSheet').classList.add('on');1`);await p.waitForTimeout(450);
  const V=['#pvGo','#pvSim','#pvVia','#pvCancel'];let f=await frei(V);ok(id+': Los, Simulieren, Zwischenstopp, Abbrechen ohne Scrollen sichtbar',!f.length,f.join());
  await p.evaluate(()=>{const e=document.getElementById('prevSheet');e.scrollTop=e.scrollHeight});f=await frei(V);ok(id+': auch am Ende des Blatts',!f.length,f.join());
  k=await kontrast(['#pvBldg']);ok(id+': Textlink lesbar',!k.length,k.join());
  // Diagnoseblatt
  await q(`closeSheets();cur={lat:51.3242,lon:12.4097};DIAG.acc=6;dgCands=()=>[{id:1,lat:51.3242,lon:12.4097}];cityFetch=()=>{};dgArmeNow=()=>[{nm:'Philipp-Rosenthal-Straße',arm:0,fahrt:180},{nm:'Prager Straße',arm:90,fahrt:270}];$('go').onclick=()=>{};dgStart();dgTap('gruen');1`);await p.waitForTimeout(450);
  f=await frei(['#dgUndo','#dgEnd','.dgfoot [data-close]','#dgLast']);ok(id+': Diagnose, Fußleiste ohne Scrollen sichtbar',!f.length,f.join());
  ok(id+': letzter Tipp steht in der Fußleiste',/1 Tipp · zuletzt Grün/.test(await p.textContent('#dgLast')),await p.textContent('#dgLast'));
  if(h>w){f=await frei(['[data-dg=gruen]','[data-dg=gelb]','[data-dg=rot]']);ok(id+': Grün, Gelb, Rot ohne Scrollen sichtbar',!f.length,f.join())}
  k=await kontrast(['#dgSheet .dgk .dg-r','#dgSheet .dgr .dg-r','#dgZuf','#dgAmp span']);ok(id+': Diagnose-Texte lesbar',!k.length,k.join());
  const kl=await p.evaluate(()=>[...document.querySelectorAll('#dgSheet button,#dgSheet select')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.id||e.textContent));ok(id+': Tippflächen ab 44 px',!kl.length,kl.join());
  await q(`closeSheets();dgRender();1`);await p.waitForTimeout(450);f=await frei(['#searchBtn','#dgPill',...(h>w?['#setBtn']:[])]);ok(id+': Diagnose-Schild verdeckt „Wohin?“ und Einstellungen nicht',!f.length,f.join());
  // Meldung während der Navigation
  await q(`dgEnd();closeSheets();$('app').classList.add('app-nav');document.body.classList.add('nav-on');$('nav').classList.add('on');$('navD').textContent='140 m';$('navT').textContent='Links abbiegen in Grimmaischer Steinweg';$('navCurT').textContent='Augustusplatz';$('navCur').classList.add('on');setNavh();toast('Du fährst seit 2 Stunden. Zeit für eine Pause? Nächste Tankstelle: TotalEnergies, 1,2 km entfernt.',9000);1`);await p.waitForTimeout(500);
  const T=await p.evaluate(()=>[document.getElementById('nav').getBoundingClientRect().bottom,document.getElementById('toast').getBoundingClientRect().top,document.getElementById('toast').getBoundingClientRect().bottom,innerHeight].map(Math.round));
  const N=await p.evaluate(()=>[document.getElementById('nav').getBoundingClientRect().right,document.getElementById('toast').getBoundingClientRect().left,document.getElementById('toast').getBoundingClientRect().right,innerWidth].map(Math.round));
  ok(id+(h>w?': Meldung liegt unter der Navi-Karte':': Meldung liegt neben der Navi-Karte'),h>w?T[1]>=T[0]&&T[2]<T[3]:N[1]>=N[0]&&N[2]<=N[3]-60,T.join('/')+' '+N.join('/'));
  if(h>w){await q(`$('alert').classList.add('on');$('aT').textContent='Baustelle gemeldet';1`);await p.waitForTimeout(100);const z=await p.evaluate(()=>[document.getElementById('alert').getBoundingClientRect().bottom,document.getElementById('toast').getBoundingClientRect().top]);ok(id+': Meldung verdeckt keine offene Frage',z[1]>=z[0],z.map(Math.round).join('/'));await q(`$('alert').classList.remove('on');1`);
   // Pfeil unter der Navi-Karte sichtbar, auch wenn die Karte klein ist; Mitte = (Rand oben + Höhe)/2
   const P=JSON.parse(await q(`JSON.stringify([[289,176],[404,176],[430,198],[642,130],[497,0]].map(([H,nb])=>{const y=(padTop(H,.5,nb)+H)/2;return[H,nb,y,y>=nb+20&&y<=H-20,padTop(H,.5,0)===H*.5]}))`));ok(id+': Pfeil bleibt neben Navi-Karte und Feld sichtbar',P.every(x=>x[3]&&x[4]),JSON.stringify(P))}
  // Feld unten wächst im Stand: Kartenausschnitt wird neu gesetzt
  const nA=await q(`new Promise(r=>{let n=0;const alt=applyView;applyView=()=>{n++};follow=true;v=0;SM.on=true;SM.lat=cur.lat;SM.lon=cur.lon;setTimeout(()=>{const n0=n;document.querySelector('.panel').style.paddingTop='90px';document.getElementById('map').style.height='200px';setTimeout(()=>{document.querySelector('.panel').style.paddingTop='';document.getElementById('map').style.height='';applyView=alt;r([n0,n])},600)},500)})`);ok(id+': Ausschnitt folgt dem wachsenden Feld auch im Stand',nA[1]>nA[0],nA.join('/'));
  k=await p.evaluate(()=>{const d=document.createElement('div');d.className='fv';d.innerHTML='<small class="hv" id="tHv">x</small>';document.getElementById('searchSheet').appendChild(d)});k=await kontrast(['#tHv']);ok(id+': Haltverbot-Hinweis lesbar',!k.length,k.join());
  // Schnellsuche: Treffer direkt unter den Knöpfen, Schließen immer oben; Ortsblatt des Autos nennt die Warnungen
  await q(`document.body.classList.remove('nav-on');$('app').classList.remove('app-nav');$('nav').classList.remove('on');catReset();$('searchSheet').classList.add('on');$('res').innerHTML='<div style="height:900px"><small class="oh on" id="tOh">geöffnet</small></div>';document.querySelector('#res').className='res';1`);await p.waitForTimeout(400);
  await q(`document.querySelector('[data-cat]').setAttribute('aria-pressed','true');$('searchSheet').scrollTop=500;1`);await p.waitForTimeout(100);f=await frei(['#searchSheet .shx [data-close]']);ok(id+': Suche auch gescrollt schließbar',!f.length,f.join());
  ok(id+': bei aktiver Schnellsuche kein „Standort speichern“ dazwischen',await q(`$('saveHere').offsetParent===null`));k=await kontrast(['#tOh']);ok(id+': „geöffnet“ lesbar',!k.length,k.join());
  await p.click('#searchSheet .shx [data-close]');ok(id+': ✕ schließt die Suche',await q(`!$('searchSheet').classList.contains('on')`));
  await q(`FAV.push({id:'car',car:1,name:'Mein Auto',sub:'geparkt',lat:51.33,lon:12.4,hv:'Umzug, Haltverbot möglich',fr:{t:'Frost',bis:Date.now()+9e6}});showFav('car');1`);await p.waitForTimeout(400);const wt=await p.textContent('#ptWarn');ok(id+': Auto-Blatt zeigt Haltverbot und Frost',/Haltverbot/.test(wt)&&/Frost/.test(wt),wt);k=await kontrast(['#ptWarn .hv','#ptDel']);ok(id+': Auto-Blatt lesbar',!k.length,k.join());
  await q(`showEv({la:51.33,lo:12.4,kw:50,n:2,a:'x'});1`);await p.waitForTimeout(100);ok(id+': andere Orte ohne Auto-Hinweise',(await p.textContent('#ptWarn'))==='');
  // Einstellungen: jede ausgeblendete Erklärung hat ein „i“, Reiter ohne waagerechtes Überlaufen
  await q(`document.body.classList.remove('nav-on');closeSheets();renderSet();$('setSheet').classList.add('on');1`);
  const ohne=await p.evaluate(()=>[...document.querySelectorAll('#setSheet .sr')].filter(r=>r.querySelector(':scope>.sx')&&!r.querySelector('.si')).map(r=>r.querySelector('.sl').textContent));ok(id+': jede Erklärung in den Einstellungen erreichbar',!ohne.length,ohne.join());
  for(const t of['fahrt','karte','warn']){await q(`setTab('${t}');1`);await p.waitForTimeout(80);const z=await p.evaluate(()=>[...document.querySelectorAll('#setSheet .sr')].filter(e=>e.offsetParent&&(e.scrollWidth>e.clientWidth+1||[...e.querySelectorAll('.chip')].some(c=>c.scrollWidth>c.clientWidth+1))).map(e=>e.querySelector('.sl').textContent));ok(id+': Reiter '+t+' passt in die Breite',!z.length,z.join())}
  ok(id+': keine Seitenfehler',!errs.length,errs.join('; '));await c.close()}
 await b.close()})();
