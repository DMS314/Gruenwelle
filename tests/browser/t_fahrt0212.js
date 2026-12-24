// Test Korrekturen nach Testfahrt 02.12.2026: Grünpfeil ohne Halt, strenge Gruppenwahl, unscharfe Stadt-Prognose. Aufruf: node t_fahrt0212.js <repo>
const {chromium}=require('playwright');const fs=require('fs');const repo=process.argv[2];
const ok=(c,m)=>{console.log((c?'OK   ':'FEHL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
 await pg.addInitScript(()=>{const mk=()=>{const f=function(){return P};const P=new Proxy(f,{get:(t,k)=>k==='then'?undefined:k===Symbol.toPrimitive?(()=>0):P,apply:()=>P,construct:()=>P});return P};window.maplibregl=mk()});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.hostname==='gw.test'){if(/(closures|roadworks|mobile|cameras)\.json/.test(u.pathname))return r.fulfill({json:{items:[]}});const f=repo+(u.pathname==='/'?'/index.html':u.pathname);if(fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'});return r.fulfill({status:404,body:''})}
  if(/unpkg/.test(u.hostname))return r.fulfill({body:'',contentType:'text/javascript'});return r.fulfill({status:503,body:''})});
 await pg.goto('http://gw.test/');await pg.waitForTimeout(2500);
 const R=await pg.evaluate(()=>{const G=__gw,o={},x=1796184580;
  const sharp={b:x-10,e:x+200,v:[0,0,30,1,50,0]},fuzzy={b:x-10,e:x+200,v:[0,0.1,20,0.4,60,0.7,90,0.3,150,0.2]};
  // Gruppenwahl (Riesaer Str.): nur Linksabbieger-Gruppe da, geradeaus gefahren
  const GL={L:{tu:'l',n:1,d:2}};o.pickStrict=G.cityPick(GL,'s',1);o.pickAlt=G.cityPick(GL,'s');o.pickNoTurns=G.cityPick({A:{tu:'',n:1,d:2}},'s',1);
  o.pickHit=G.cityPick({L:{tu:'l',n:1,d:2},S:{tu:'sr',n:2,d:2}},'s',1);
  o.fz=[G.cFuzzy(sharp),G.cFuzzy(fuzzy)];
  // Grünpfeil ohne Halt (Am Schenkberg): rechts, Stadt rot
  const A=(g,ex)=>({turn:'r',cs:[{pub:x-20,G:{B:{...g,fz:G.cFuzzy(g)?1:0,anl:'158',name:'Test'}}}],cg:'B',...ex});
  o.gpfRot=G.gpfCheck(A(sharp),x);o.gpfGruen=G.gpfCheck(A(sharp),x+25);o.gpfFuzzy=G.gpfCheck(A(fuzzy),x);o.gpfSchild=G.gpfCheck(A(fuzzy,{rtr:1}),x);
  o.gpfGerade=G.gpfCheck({...A(sharp),turn:'s'},x);
  // unscharf: nicht werten, nicht lernen
  const u0=G.cst().unscharf||0;o.evF=G.cityEval(A(fuzzy),'durch',x);o.unsch=(G.cst().unscharf||0)-u0;
  const ob={};o.learnF=G.cityLearn(A(fuzzy),ob);o.learnS=G.cityLearn(A(sharp),{});o.rep=/unscharf/.test(G.cityRep());
  return o});
 console.log(JSON.stringify(R));
 ok(R.pickStrict===null&&R.pickAlt==='L','Keine passende Gruppe → keine Gruppe statt Linksabbieger');
 ok(R.pickNoTurns==='A'&&R.pickHit==='S','Ohne Richtungsdaten weiter Rückfall; passende Gruppe gewählt');
 ok(R.fz[0]===false&&R.fz[1]===true,'Unscharfe Prognose erkannt');
 ok(/rot, ohne Halt/.test(R.gpfRot||'')&&R.gpfGruen===null,'Rechts ohne Halt bei Stadt-Rot = Grünpfeil, bei Grün nicht');
 ok(R.gpfFuzzy===null&&/Schild/.test(R.gpfSchild||'')&&R.gpfGerade===null,'Unscharf: nur OSM-Schild zählt; geradeaus nie');
 ok(R.evF&&R.evF.unscharf===1&&R.unsch===1,'Unscharfer Vergleich getrennt gezählt');
 ok(R.learnF===0&&R.learnS>0&&R.rep,'Unscharfe Stadtdaten nicht gelernt, scharfe schon; Bericht nennt unscharf');
 ok(errs.length===0,'Keine JS-Fehler '+errs.slice(0,3).join(' | '));await b.close()})();
