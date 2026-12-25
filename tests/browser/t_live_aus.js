// Nur in der Testversion erlaubt (25.12.2026): Stimme „Ramona“ (Lizenz offen). Die Live-Adresse darf sie nicht zeigen oder laden. Aufruf: node t_live_aus.js <repo>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const R=process.argv[2]||process.cwd();
const ok=(n,c,x='')=>{console.log((c?'OK  ':'FAIL')+' '+n+(x?' ('+x+')':''));if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
 for(const [name,base,an] of [['Live','/',false],['Testversion','/test/',true]]){
  const c=await b.newContext({viewport:{width:375,height:667},serviceWorkers:'block'}),p=await c.newPage(),errs=[],req=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url());req.push(u.href);if(u.hostname!=='gw.test')return r.abort();
   const f=path.join(R,u.pathname.replace(/^\/test\//,'/').replace(/\/$/,'/index.html'));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   let body=fs.readFileSync(f);if(f.endsWith('index.html'))body=body.toString().replace(/\}\s*<\/script><\/body>/,()=>'\nwindow.__E=s=>eval(s);}</script></body>');
   r.fulfill({body,contentType:{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(f)]||'application/octet-stream'})});
  // auch mit eingeschalteter Einstellung (z. B. aus der Testversion importiert) darf Live nichts laden
  await p.addInitScript(()=>{for(const k of['gw_set','gwt:gw_set'])Storage.prototype.setItem.call(window.localStorage,k,JSON.stringify({audio:'sprache',piper:1}))});
  await p.goto('https://gw.test'+base);await p.waitForTimeout(4000);const q=s=>p.evaluate(s=>window.__E(s),s);
  ok(name+': Stimme Ramona '+(an?'wählbar':'nicht wählbar'),await q("renderVoices(),[...document.querySelectorAll('#voiceSel option')].some(o=>/Ramona/.test(o.textContent))")===an);
  ok(name+': Lizenzhinweis '+(an?'da':'weg'),await q("!!document.getElementById('licPiper')")===an);
  await q("piperStart()");await q("say('Probe')");await p.waitForTimeout(400);
  const n=req.filter(u=>/stimme/.test(u)).length;ok(name+': '+(an?'lädt':'lädt nie')+' Stimmdateien',an?n>0:n===0,n+' Abrufe');
  await q("bahnFrage({k:'x',L:['74','','b'],h:'Ziel',bus:true,dt:-20,live:true},1,'tipp')");
  const kn=await q("[...document.querySelectorAll('#bQb button')].map(x=>x.dataset.bq).join()");ok(name+': Antworten',kn==='kam,spaeter,nicht',kn);
  // Ein importierter Ort mit HTML in der Kennung wird nur als Text eingesetzt
  await q("FAV.push({id:'\"><img src=x onerror=window.__xss=1>',name:'Zuhause',lat:51.3,lon:12.4}),renderQuick(),1");await p.waitForTimeout(200);
  ok(name+': Ortskennung aus Import wird nicht als HTML ausgeführt',await p.evaluate(()=>!window.__xss&&!document.querySelector('#quick img')));
  ok(name+': keine Seitenfehler',errs.length===0,errs.join('; '));await c.close()}
 await b.close()})();
