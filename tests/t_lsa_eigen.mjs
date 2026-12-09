// Test Option B (07.12.2026): eigenes Ampelmodell auf synthetischen Grünbeginnen. Lauf: node tests/t_lsa_eigen.mjs
import assert from "node:assert/strict";
import { modell, umlauf, abstaende, classOf, fensterVorhersage, abstandStadt, naechster } from "../supabase/functions/lsa-eigen/model.mjs";

let seed = 42;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const jitter = (a) => (rnd() - 0.5) * 2 * a;

// Festzeit-Ampel: Umlauf C, Grünbeginn alle C s ab t0 ± Jitter
function festzeit(t0, C, n, jit) {
  const out = [];
  for (let k = 0; k < n; k++) out.push(Math.round(t0 + k * C + jitter(jit)));
  return out.sort((a, b) => a - b);
}
// verkehrsabhängig: zufällige Abstände
function zufall(t0, n) {
  const out = []; let t = t0;
  for (let k = 0; k < n; k++) { t += 20 + Math.floor(rnd() * 120); out.push(t); }
  return out;
}

const NOW = 1796000000; // fester Zeitpunkt (s)
let fails = 0;
function test(name, fn) { try { fn(); console.log("ok   " + name); } catch (e) { fails++; console.log("FEHLER " + name + ": " + e.message); } }

test("Festzeit 90 s mit ±2 s Jitter: Umlauf ~90, sicher, Vorhersage nach dem letzten Start", () => {
  const hist = festzeit(NOW - 7 * 3600, 90, 280, 2);
  const live = hist.filter((t) => t > NOW - 3600);
  const m = modell(live, hist, NOW);
  assert.equal(m.status, "ok");
  assert.ok(Math.abs(m.cyc - 90) <= 1, "cyc " + m.cyc);
  assert.ok(m.conf >= 0.7, "conf " + m.conf);
  assert.equal(m.sicher, true);
  assert.ok(m.next > NOW && m.next - NOW <= 90, "next " + m.next);
});

test("Verkehrsabhängig (Zufallsabstände): unsicher", () => {
  const hist = zufall(NOW - 7 * 3600, 300);
  const live = hist.filter((t) => t > NOW - 3600);
  const m = modell(live, hist, NOW);
  assert.equal(m.status, "ok");
  assert.equal(m.sicher, false, "conf " + m.conf);
});

test("Keine Daten in der letzten Stunde: keine Vorhersage", () => {
  const hist = festzeit(NOW - 7 * 3600, 90, 280, 2);
  assert.equal(modell([], hist, NOW).status, "keine_daten");
});

test("Letzter Start länger als 200 s her (Ampel aus oder Lücke): still", () => {
  const hist = festzeit(NOW - 7 * 3600, 90, 280, 2).filter((t) => t < NOW - 600);
  const m = modell(hist.slice(-5), hist, NOW);
  assert.equal(m.status, "still");
  assert.ok(Math.abs(m.cyc - 90) <= 1 && m.sicher === true, "Umlauf für Rückfall erhalten");
  assert.equal(fensterVorhersage(m, NOW), null, "still: keine Vorhersage für den Vergleich");
});

test("Halber Umlauf wird nicht als Takt gewählt (Abstand = Umlauf)", () => {
  const d = abstaende(festzeit(NOW, 90, 100, 1));
  assert.ok(Math.abs(umlauf(d).cyc - 90) <= 1);
});

test("Tagestyp: Werktag 12 Uhr = tag, Werktag 2 Uhr = nacht, Sonntag 12 Uhr = we", () => {
  // 2026-12-09 (Mi) 12:00 Berlin = 11:00 UTC
  assert.equal(classOf(Date.UTC(2026, 11, 9, 11) / 1000), "tag");
  // 2026-12-09 02:00 Berlin = 01:00 UTC
  assert.equal(classOf(Date.UTC(2026, 11, 9, 1) / 1000), "nacht");
  // 2026-12-06 (So) 12:00 Berlin
  assert.equal(classOf(Date.UTC(2026, 11, 6, 11) / 1000), "we");
});

test("Vorhersagefenster 90–240 s voraus", () => {
  const m = { status: "ok", cyc: 90, next: NOW + 30 };
  const t = fensterVorhersage(m, NOW);
  assert.ok(t >= NOW + 90 && t <= NOW + 240, "t " + (t - NOW));
  assert.equal(fensterVorhersage({ status: "ok", cyc: 40, next: NOW + 30 }, NOW) === null, false);
});

test("Vergleich mit Stadt-Grünbeginnen: ±60 s, sonst keiner", () => {
  assert.equal(abstandStadt(NOW + 100, [NOW + 103, NOW + 300]), 3);
  assert.equal(abstandStadt(NOW + 100, [NOW + 300]), Infinity);
});

test("Naechster Start liegt nach now", () => {
  assert.ok(naechster(NOW - 10, 90, NOW) > NOW);
});

test("Vorhersagegüte Festzeit gegen eigene Zukunft (300 Vorhersagen, 1 s Jitter, 90 s Umlauf)", () => {
  let ok3 = 0, n = 0;
  const all = festzeit(NOW - 7 * 3600, 90, 400, 1);
  for (let T = NOW; T < NOW + 3600 * 4; T += 60) {
    const hist = all.filter((t) => t > T - 7 * 3600 && t <= T);
    const live = hist.filter((t) => t > T - 3600);
    const m = modell(live, hist, T);
    const p = fensterVorhersage(m, T);
    if (p === null) continue;
    const stadt = all.filter((t) => t >= T - 60 && t <= T + 300);
    n++;
    if (abstandStadt(p, stadt) <= 3) ok3++;
  }
  console.log("     Festzeit-Güte: " + ok3 + " von " + n + " auf ±3 s");
  assert.ok(n > 100 && ok3 / n >= 0.95, ok3 + "/" + n);
});

test("Laufzeit 1000 Gruppen (je 40 Abstände Live, 280 Starts Verlauf) unter 1 s", () => {
  const t0 = Date.now();
  for (let g = 0; g < 1000; g++) {
    const hist = festzeit(NOW - 7 * 3600, 60 + (g % 90), 280, 2);
    modell(hist.filter((t) => t > NOW - 3600), hist, NOW);
  }
  const ms = Date.now() - t0;
  console.log("     1000 Gruppen: " + ms + " ms");
  assert.ok(ms < 1000, ms + " ms");
});

if (fails) { console.log(fails + " Test(s) fehlgeschlagen"); process.exit(1); }
console.log("alle Tests ok");
