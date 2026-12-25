#!/usr/bin/env python3
"""Baut stimme/aussprache.json: fertige Lautschrift für alles, was die natürliche Stimme („Ramona“) sagen kann. Die App enthält dadurch kein eSpeak NG (GPL-3) mehr,
nur dessen Ausgabe. eSpeak läuft ausschließlich hier beim Bauen (Piper-Phonemisierer, WebAssembly, gestartet mit node).
Aufruf: python3 tools/aussprache_bauen.py <Ordner mit piper_phonemize.js/.wasm/.data> [stimme/aussprache.json]
Eingaben: Texte in index.html, tools/ansage_woerter.txt (Zusatzwörter), tools/strassennamen.txt (Leipzig und Umgebung, © OpenStreetMap-Mitwirkende, ODbL, über Overture Maps).
Neue Ansagetexte: neu bauen, sonst spricht bei unbekannten Wörtern die Systemstimme. t_aussprache_liste.cjs meldet fehlende Wörter der Ansagen."""
import json, os, re, subprocess, sys, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.abspath(sys.argv[1]); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(R, 'stimme/aussprache.json')
NODE = r'''
const fs=require('fs'),D=process.argv[2]+'/';const F=require(D+'piper_phonemize.js');
const run=t=>new Promise((ok,no)=>{const o=[];F({print:s=>{try{o.push(JSON.parse(s).phonemes.join(''))}catch(e){}},printErr:s=>{if(/error|abort/i.test(s))no(new Error(s))},locateFile:u=>D+u.split('/').pop()})
 .then(m=>{m.callMain(['-l','de','--input',JSON.stringify(t.map(text=>({text}))),'--espeak_data','/espeak-ng-data']);ok(o)}).catch(no)});
(async()=>{const T=JSON.parse(fs.readFileSync(process.argv[3])),O=[];for(let i=0;i<T.length;i+=400){const t=T.slice(i,i+400),r=await run(t);if(r.length!==t.length)throw new Error('Anzahl stimmt nicht');O.push(...r)}
fs.writeFileSync(process.argv[4],JSON.stringify(O));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});'''
def phon(texts):
    with tempfile.TemporaryDirectory() as d:
        for n, c in (('p.cjs', NODE), ('a.json', json.dumps(texts))): open(f'{d}/{n}', 'w').write(c)
        subprocess.run(['node', f'{d}/p.cjs', P, f'{d}/a.json', f'{d}/b.json'], check=True); return json.load(open(f'{d}/b.json'))
norm = lambda s: re.sub(r'\s+', ' ', re.sub(r"[^\w\s\-ßäöüé']", ' ', s.lower())).strip()
read = lambda f: [l.strip() for l in open(os.path.join(R, f), encoding='utf8') if l.strip() and not l.startswith('#')]
html = open(os.path.join(R, 'index.html'), encoding='utf8').read(); js = html[html.index('const LS='):]
words = {w.lower() for w in re.findall(r'(?<![\w./#$-])[A-ZÄÖÜ]?[a-zäöüß]{2,}(?![\w(=:\[-]|\.\w)', js)}
LET = re.search(r'const LETTER=\{(.*?)\}', js).group(1); words |= {x.lower() for x in re.findall(r"'([^']+)'", LET)}
raw = lambda s: re.sub(r'\s+', ' ', re.sub(r"[^\w\s\-ßäöüé']", ' ', s)).strip()
CASE = {}   # Schreibweise zählt: „Weg“ (vˈeːk) und „weg“ (vˈɛk) spricht eSpeak verschieden
extra = read('tools/ansage_woerter.txt'); roh = [raw(n) for n in read('tools/strassennamen.txt')]
for l in [raw(e) for e in extra] + roh:
    for w in [l] + l.split() + re.split(r'[\s-]+', l): CASE.setdefault(w.lower(), w)
names = [n.lower() for n in roh if re.search(r'[a-zäöüß]{2}', n)]
for l in extra + names: words |= set(norm(l).split()) | {t for w in norm(l).split() for t in w.split('-') if len(t) > 1}
words |= {str(i) for i in range(0, 1001)}
words = sorted(w for w in words if re.fullmatch(r"[\wäöüßé'\-]+", w) and not w.startswith('-')); multi = sorted({n for n in names + [norm(e) for e in extra] if ' ' in n})
A, B = phon(['Haus'])[0] + ' ', ' ' + phon(['Haus'])[0]   # Rahmensatz, damit Wörter wie mitten im Satz klingen („in“, „die“ unbetont)
# Zwei Fehler des Phonemisierers werden dabei behoben: Er buchstabiert „Schk…“ (Schkeuditz) → ohne „Sch“ berechnen und ʃ davorsetzen; für „ur“ vor Konsonant (durch, Burg) schreibt er „??“ → ʊɾ.
def cut(texts):
    texts = [t for t in texts if not re.search(r'.\bschk', t)]   # „Alte Schkeuditzer Straße“ setzt die App aus den Einzelwörtern zusammen
    out = {}
    for t, p in zip(texts, phon([f'Haus {re.sub('^[Ss]ch(?=k)', '', CASE.get(t, t))} Haus' for t in texts])):
        if p.startswith(A) and p.endswith(B) and len(p) > len(A) + len(B): out[t] = ('ʃ' if t.startswith('schk') else '') + p[len(A):-len(B)].replace('??', 'ʊɾ')
    return out
D = cut(words); M = cut(multi); n = 0
for k, p in M.items():
    if ' '.join(D.get(w, '?') for w in k.split()) != p: D[k] = p; n += 1   # nur Namen, die als Ganzes anders klingen als ihre Wörter
for k in list(D):   # „Allee“ betont eSpeak vorn; richtig ist hinten
    if re.search(r'(^|[ -])allee$', k): D[k] = re.sub(r'ˈaleː$', 'alˈeː', D[k])
D['komma'] = 'kɔmɑː'   # in Dezimalzahlen unbetont
D = {k: v for k, v in D.items() if '(' not in v}   # eSpeak wechselt bei Fremdwörtern die Sprache und schreibt (en)…(de): solche Einträge weglassen
json.dump({'quelle': 'Straßennamen: © OpenStreetMap-Mitwirkende (ODbL) über Overture Maps. Lautschrift vorab berechnet, siehe tools/aussprache_bauen.py', 'w': D}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(words), 'Wörter,', len(multi), 'mehrteilige Namen, davon eigene Einträge', n, '; gesamt', len(D), ';', os.path.getsize(OUT) // 1024, 'kB; fehlend', len([w for w in words if w not in D]), [w for w in words if w not in D][:40])
