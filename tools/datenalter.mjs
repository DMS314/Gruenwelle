// Prüft, ob die täglichen Datendateien der App noch frisch sind (A6). Aufruf: node tools/datenalter.mjs [Ordner]
// Endet mit Fehlercode 1, wenn eine Datei älter als erlaubt ist; Workflow „Datenalter“ meldet das dann rot (E-Mail von GitHub).
import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
const H=3600e3,D=24*H;
// Datei, Feld, höchstes Alter. mobile.json ist absichtlich abgeschaltet (keine Quelle) und fehlt hier.
// lsa_status.json fehlt ebenfalls: Momentaufnahme von Hand, kein täglicher Job, das Alter sagt nichts über einen Fehler (Alarm 28.12.).
export const REGELN=[['signals.json','updated',3*D],['cameras.json','updated',3*D],['parking.json','updated',3*D],['roadworks.json','updated',2*D],['closures.json','updated',12*H]];
export function parseStand(s){s=String(s||'').trim();let m;
 if(m=s.match(/^(\d{4})-(\d\d)-(\d\d)(?: (\d\d):(\d\d))?/))return Date.UTC(+m[1],m[2]-1,+m[3],+(m[4]||12),+(m[5]||0));
 if(m=s.match(/^(\d\d)\.(\d\d)\.(\d{4})/))return Date.UTC(+m[3],m[2]-1,+m[1],12);
 return NaN}
export function pruefe(lies,jetzt=Date.now()){return REGELN.map(([f,k,max])=>{let t=NaN,err='';try{t=parseStand(JSON.parse(lies(f))[k])}catch(e){err=e.message}
 const alter=jetzt-t;const ok=isFinite(alter)&&alter<=max;return {datei:f,feld:k,alterStunden:isFinite(alter)?Math.round(alter/H):null,maxStunden:max/H,ok,grund:ok?'':err||(isFinite(alter)?'zu alt':'Zeitangabe nicht lesbar')}})}
if(process.argv[1]===fileURLToPath(import.meta.url)){const root=process.argv[2]||fileURLToPath(new URL('..',import.meta.url));
 const r=pruefe(f=>readFileSync(root+'/'+f,'utf8'));for(const x of r)console.log(`${x.ok?'OK  ':'ALT '} ${x.datei}: ${x.alterStunden} h alt (erlaubt ${x.maxStunden} h)${x.grund?' – '+x.grund:''}`);
 process.exitCode=r.some(x=>!x.ok)?1:0}
