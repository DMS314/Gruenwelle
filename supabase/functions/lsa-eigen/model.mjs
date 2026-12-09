// Eigenes Ampelmodell je Signalgruppe (Option B, 07.12.2026). Reine Funktionen ohne Datenbank, damit der Test offline läuft.
// Eingabe: Grünbeginne der Stadt-Prognose als Sekunden seit 1970 (aus lsa_green_h, sortiert, ohne Doppelte).
// Idee: Der Umlauf ist der typische Abstand zwischen aufeinanderfolgenden Grünbeginnen (Median), die Phase kommt vom
// letzten gesehenen Grünbeginn. Sicherheit = Anteil der Abstände, die höchstens TOL s vom Median abweichen.
// Der Tagestyp (Tag / Nacht / Wochenende) bestimmt, welche früheren Tage den Umlauf schätzen.

export const ZYK_MIN = 40;    // kleinster plausibler Umlauf (s)
export const ZYK_MAX = 150;   // größter plausibler Umlauf (s)
export const TOL = 3;         // Abweichung vom Median, die noch als „passt zum Takt“ zählt (s)
export const SICHER = 0.7;    // Anteil passender Abstände, ab dem eine Vorhersage als sicher gilt
export const STILL = 200;     // letzter Grünbeginn älter als das (s) → keine Vorhersage (Ampel läuft nicht)
export const FENSTER = [90, 240]; // Vorhersagefenster für den Qualitätsvergleich (s voraus)
export const TREFFER = 3;     // ±s für „richtig“
export const NAHE = 60;       // ±s, in denen ein Stadt-Grünbeginn als Vergleich zählt

const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", hourCycle: "h23" });

// Lokale Stunde und Wochenende in Berlin
export function berlin(sec) {
  const p = fmt.formatToParts(new Date(sec * 1000));
  const hour = Number(p.find((x) => x.type === "hour").value) % 24;
  const wd = p.find((x) => x.type === "weekday").value;
  return { hour, we: wd === "Sat" || wd === "Sun" };
}

// Tagestyp: tag (Mo–Fr 5–22 Uhr), we (Sa/So 8–22 Uhr), nacht (sonst)
export function classOf(sec) {
  const { hour, we } = berlin(sec);
  if (we) return hour >= 8 && hour < 22 ? "we" : "nacht";
  return hour >= 5 && hour < 22 ? "tag" : "nacht";
}

// Abstände zwischen aufeinanderfolgenden Grünbeginnen, nur plausible Umläufe
export function abstaende(ts) {
  const d = [];
  for (let i = 1; i < ts.length; i++) {
    const x = ts[i] - ts[i - 1];
    if (x >= ZYK_MIN && x <= ZYK_MAX) d.push(x);
  }
  return d;
}

// Umlauf (Median der Abstände) und Sicherheit (Anteil innerhalb TOL)
export function umlauf(d) {
  if (d.length < 10) return null;
  const s = [...d].sort((a, b) => a - b);
  const cyc = s[Math.floor(s.length / 2)];
  const conf = d.filter((x) => Math.abs(x - cyc) <= TOL).length / d.length;
  return { cyc, conf, n: d.length };
}

// Vorhersage: letzter Grünbeginn plus Umläufe, nächster nach `now`
export function naechster(last, cyc, now) {
  let t = last;
  while (t <= now) t += cyc;
  return t;
}

// Modell je Gruppe. live: Grünbeginne der letzten Stunde, hist: Grünbeginne gleichen Tagestyps und
// ähnlicher Tageszeit (letzte 7 Tage), now: Zeit in s. Liefert Status und Werte.
export function modell(live, hist, now) {
  const L = live.filter((t) => t <= now).sort((a, b) => a - b);
  if (!L.length) return { status: "keine_daten" };
  const last = L[L.length - 1];
  const u = umlauf(abstaende([...hist].sort((a, b) => a - b)));
  // still: keine neuen Grünbeginne (Ampel aus oder Stadt-Prognose fällt aus). Umlauf bleibt für den Rückfall in der App erhalten (09.12.).
  if (now - last > STILL) return u ? { status: "still", last, cyc: u.cyc, conf: u.conf, n: u.n, sicher: u.conf >= SICHER } : { status: "still", last };
  if (!u) return { status: "zu_wenig", last };
  return { status: "ok", last, cyc: u.cyc, conf: u.conf, n: u.n, next: naechster(last, u.cyc, now), sicher: u.conf >= SICHER };
}

// Vorhersage für den Vergleich: der nächste Grünbeginn im Fenster FENSTER voraus (oder null)
export function fensterVorhersage(m, now) {
  if (m.status !== "ok") return null;
  let t = m.next;
  while (t < now + FENSTER[0]) t += m.cyc;
  return t <= now + FENSTER[1] ? t : null;
}

// Abstand zur nächsten Stadt-Grünbeginn (s); Infinity, wenn keiner in ±NAHE liegt
export function abstandStadt(pred, stadt) {
  let best = Infinity;
  for (const c of stadt) {
    const e = Math.abs(c - pred);
    if (e < best) best = e;
  }
  return best <= NAHE ? best : Infinity;
}
