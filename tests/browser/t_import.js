// Test: Import der Ampeldatei in leere App (Homebildschirm) – früher „Datei nicht lesbar“, weil o.q fehlte.
// Aufruf: node t_import.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
const DATA={version:2,app:'01.12.2026 · 7',exported:'2026-12-01T14:00:00Z',favs:[{id:'f1',lat:51.33,lon:12.37,name:'Heim'}],recent:[{name:'Hauptbahnhof',sub:'Leipzig',lat:51.345,lon:12.381},{name:'Zoo',lat:51.349,lon:12.369}],set:{},reports:[],
 obs:{'123_0':{g:[1795840000,1795840090],p:[1795840200],r:[[1795840300,1795840340]],q:[1795840400.5],c:[1795840500],cr:[[1795840600,1]],cgrp:'K1',sd:[5,6]},'456_2':{g:[1795841000],p:[],r:[]}}};
(async()=>{const b=await chromium.launch();
 const run=async(label,content,name)=>{const pg=await b.newPage();
  await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk();localStorage.clear()});
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*',r=>{const u=new URL(r.request().url());
   if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
   if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
  await pg.goto('http://gw.test/');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{window.__t=[];const o=window.toast;window.toast=(m)=>{__t.push(String(m));try{o(m)}catch(e){}}}).catch(()=>{});
  await pg.setInputFiles('#imp',{name,mimeType:'',buffer:Buffer.from(content)});await pg.waitForTimeout(400);
  const res=await pg.evaluate(()=>({t:document.getElementById('toast')?document.getElementById('toast').textContent:'',o:JSON.parse(localStorage.getItem('gw_obs')||'{}'),rec:JSON.parse(localStorage.getItem('gw_recent')||'[]')}));
  res.exp=await pg.evaluate(async()=>{let c=null;try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{c=t}},configurable:true})}catch(e){}document.getElementById('copy').click();await new Promise(r=>setTimeout(r,100));return c&&JSON.parse(c).recent});
  await pg.close();return {...res,errs}};
 let r=await run('json',JSON.stringify(DATA),'gruenwelle-daten-2026-12-01.json');
 console.log('     Meldung:',r.t);
 ok(r.o['123_0']&&r.o['123_0'].q.length===1&&r.o['123_0'].c.length===1&&r.o['123_0'].cgrp==='K1','Import in leere App übernimmt g/p/r/q/c/cr');
 ok(/importiert/.test(r.t)&&/2 Ziele/.test(r.t),'Erfolgsmeldung mit Zielen');
 ok(r.rec.length===2&&r.rec[0].name==='Hauptbahnhof','Zuletzt gesuchte Ziele übernommen');ok(Array.isArray(r.exp)&&r.exp.length===2,'Export enthält Ziele');
 r=await run('bom','﻿'+JSON.stringify(DATA),'gruenwelle-daten.json.txt');ok(r.o['123_0'],'Mit BOM und .txt-Endung');
 r=await run('kaputt','{"obs":{"a":',"x.json");console.log('     Meldung:',r.t);ok(!r.o.a&&/beschädigt|abgeschnitten|fehlgeschlagen/.test(r.t),'Kaputte Datei: genaue Fehlermeldung');
 r=await run('fremd','{"hallo":1}',"x.json");console.log('     Meldung:',r.t);ok(/Keine Grünwelle/.test(r.t),'Fremde Datei erkannt');
 ok(r.errs.length===0,'Keine JS-Fehler '+r.errs.join('|'));await b.close()})();
