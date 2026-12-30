// Wertet das Abschnittsprotokoll (Ereignisse seg/segHalt, seit 25.12.2026) aus: TomTom-Verkehrsstufe gegen echtes Tempo.
// Aufruf: node tools/tomtom_abschnitte.mjs fahrt1.json [fahrt2.json …]   (Ausgabe: Markdown)
// seg: [ms,'seg',Abschnitt (100 m),'<Klasse><Stufe 0-9>',Sekunden in Fahrt,Sekunden im Stand]; Klasse 4 = von TomTom gesperrt, x = keine Daten.
// segHalt: [ms,'segHalt',Routenmeter,Sekunden]. Ein Halt zählt als „Ampel“, wenn ≤ 20 s nach seinem Ende ein ampel-Ereignis (halt) folgt.
import {readFileSync} from 'node:fs';
export const GRUPPEN=[['gesperrt',p=>p[0]==='4'],['keine Daten',p=>p[0]==='x'||p[1]==='x'],['frei (Stufe 9)',p=>p[1]==='9'],['leicht (7–8)',p=>+p[1]>=7],['mäßig (4–6)',p=>+p[1]>=4],['dicht (0–3)',p=>+p[1]<4]];
export function auswerten(list){
 const G=Object.fromEntries(GRUPPEN.map(([n])=>[n,{n:0,fahrt:0,stand:0}])),H={ampel:[],sonst:[]};let fahrten=0,km=0;const A=[];
 for(const d of list){const ev=d.ev||[];for(const e of ev)if(e[1]==='ankunft'&&e[2]>0&&e[3]>0)A.push({eta:e[2],ist:e[3],rr:e[4]||0,nf:e[5]||1,km:e[6]});const seg=ev.filter(e=>e[1]==='seg'),halt=ev.filter(e=>e[1]==='segHalt'),am=ev.filter(e=>e[1]==='ampel'&&/^halt/.test(e[4]||''));
  if(!seg.length)continue;fahrten++;km+=seg.length/10;
  for(const e of seg){const p=String(e[3]||'xx'),g=GRUPPEN.find(([,f])=>f(p));if(!g)continue;const s=G[g[0]];s.n++;s.fahrt+=e[4]||0;s.stand+=e[5]||0}
  for(const e of halt){const dauer=e[3]||0;if(dauer<4)continue;(am.some(a=>a[0]>=e[0]-1000&&a[0]-e[0]<=20000)?H.ampel:H.sonst).push(dauer)}}
 return{G,H,fahrten,km,A}}
const med=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
export function bericht(r){const L=[`Fahrten mit Abschnittsprotokoll: ${r.fahrten}, ${r.km.toFixed(1)} km`,'',
 '| TomTom-Stufe | Abschnitte (100 m) | Tempo in Fahrt | Stand je Abschnitt |','|---|---|---|---|'];
 for(const[n,s]of Object.entries(r.G)){const t=s.fahrt>0?Math.round(s.n*100/s.fahrt*3.6)+' km/h':'–';L.push(`| ${n} | ${s.n} | ${s.n?t:'–'} | ${s.n?(s.stand/s.n).toFixed(1)+' s':'–'} |`)}
 L.push('',`Halte ab 4 s: ${r.H.ampel.length} an Ampeln (Median ${med(r.H.ampel)??'–'} s), ${r.H.sonst.length} sonst, z. B. Rückstau (Median ${med(r.H.sonst)??'–'} s).`);
 const g=r.G['gesperrt'];if(g.n)L.push(`Durchfahrten durch laut TomTom gesperrte Abschnitte: ${g.n} Abschnitte, Tempo ${Math.round(g.n*100/Math.max(g.fahrt,1)*3.6)} km/h (zügig = Sperrung vermutlich nicht mehr da).`);
 if(r.A.length){L.push('','Fahrzeit: angezeigt beim Start gegen tatsächlich (nur Fahrten ohne Neuberechnung sind sauber vergleichbar):');for(const a of r.A)L.push(`- ${a.km??'?'} km: angezeigt ${Math.round(a.eta/60)} Min, gefahren ${Math.round(a.ist/60)} Min, Verhältnis ${(a.ist/a.eta).toFixed(2)}${a.rr?`, ${a.rr}× neu berechnet`:''}${a.nf<1?', Nachtfaktor '+a.nf:''}`)}
 return L.join('\n')}
if(process.argv[1]&&process.argv[1].endsWith('tomtom_abschnitte.mjs')){const f=process.argv.slice(2);if(!f.length){console.log('Aufruf: node tools/tomtom_abschnitte.mjs fahrt.json …');process.exit(1)}
 console.log(bericht(auswerten(f.map(x=>JSON.parse(readFileSync(x,'utf8'))))))}
