// Vorschau (nur Arbeitszweig): Haltestellen-Symbole vorher (Fahrplan-Zweig) und nachher (neue Kacheln, je Steig) mit echter Karte.
// Aufruf: node tools/preview_stops.js <neuer-fahrplan-ordner> <ausgabeordner>
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const [,,NEU,OUT]=process.argv;const repo=process.cwd();
const SCENES=[['kolmstr',51.32010,12.42600],['rathaus_stoetteritz',51.31930,12.41950],['richard_lehmann_zwickauer',51.31430,12.39445]];
(async()=>{fs.mkdirSync(OUT,{recursive:true});
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 for(const[name,lat,lon]of SCENES)for(const mode of['vorher','nachher']){
  const ctx=await b.newContext({...devices['iPhone 15 Pro'],locale:'de-DE',timezoneId:'Europe/Berlin',geolocation:{latitude:lat-0.0012,longitude:lon,accuracy:6},permissions:['geolocation']});
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());
   if(u.hostname==='gw.test'){const f=path.join(repo,u.pathname==='/'?'index.html':u.pathname);return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':'application/json'}):r.fulfill({status:404,body:''})}
   if(mode==='nachher'&&u.hostname==='raw.githubusercontent.com'&&u.pathname.includes('/fahrplan/')){const f=path.join(NEU,u.pathname.replace(/.*\/fahrplan\//,''));
    return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:'application/json',headers:{'access-control-allow-origin':'*'}}):r.fulfill({status:404,body:''})}
   if(/supabase\.co$/.test(u.hostname))return r.fulfill({status:503,body:''});
   return r.continue()});
  const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',name,mode,e.message.slice(0,200)));
  await p.addInitScript(()=>{let v;Object.defineProperty(window,'maplibregl',{configurable:true,get:()=>v,set:x=>{const M=x.Map;x.Map=class extends M{constructor(o){super(o);window.__M=this}};v=x}})});
  await p.goto('https://gw.test/');await p.waitForTimeout(7000);
  await p.click('#go').catch(()=>console.log('kein Start-Knopf'));await p.waitForTimeout(2500);
  // wie ein Wischen auf der Karte: die App folgt dann 15 s nicht dem GPS
  const go=()=>p.evaluate(([la,lo])=>{const m=window.__M;m.fire('dragstart',{originalEvent:{}});m.jumpTo({center:[lo,la],zoom:18,pitch:0,bearing:0})},[lat,lon]);
  await go();await p.waitForTimeout(2500);await go();
  await p.evaluate(()=>new Promise(r=>{const m=window.__M;if(m.loaded())return setTimeout(r,1500);m.once('idle',()=>setTimeout(r,800));setTimeout(r,15000)}));
  const info=await p.evaluate(()=>{const s=[...__gw.oepnv.get().stops.values()];const c=window.__M.getCenter();return s.filter(x=>Math.abs(x.lat-c.lat)<0.0012&&Math.abs(x.lon-c.lng)<0.002).map(x=>[x.n,x.p||'',x.lat,x.lon,x.l.map(l=>l[0]).join(' ')])});
  console.log(name,mode,JSON.stringify(info));
  await p.screenshot({path:path.join(OUT,`${name}_${mode}.png`)});await ctx.close()}
 await b.close()})().catch(e=>{console.error(e);process.exit(1)});
