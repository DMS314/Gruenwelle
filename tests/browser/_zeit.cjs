// Browser-Tests laufen immer „tagsüber“: setzt die Uhr der Seiten auf Mittag (Berlin), wenn es gerade Abend/Nacht/früh ist. Viele Tests prüfen Tagesverhalten
// (Nacht schaltet Ampeln ab, 19–9 Uhr). Wird von alle.mjs per NODE_OPTIONS=--require geladen; Tests mit eigener Uhr (Date.now=…) bleiben unberührt.
const {chromium}=require('playwright');
const SHIFT=()=>{const RD=Date,b=new RD(new RD().toLocaleString('en-US',{timeZone:'Europe/Berlin'})),h=b.getHours()+b.getMinutes()/60,off=h>=9&&h<19?0:(12-h)*3600e3;
 if(off)window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}};
const L=chromium.launch.bind(chromium);
chromium.launch=async(...a)=>{const b=await L(...a),np=b.newPage.bind(b),nc=b.newContext.bind(b);
 b.newContext=async(...x)=>{const c=await nc(...x);await c.addInitScript(SHIFT);return c};
 b.newPage=async(...x)=>{const p=await np(...x);await p.context().addInitScript(SHIFT);return p};return b};
