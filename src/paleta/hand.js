// Motorul paletei: pune cap la cap tot ce știe cineva despre telefon și scoate locul, rotația și viteza la clipa în care se desenează cadrul.
// Cine vede mâna chiar acum o duce: întâi camera telefonului, apoi camera laptopului. Dacă nu vede niciuna, paleta merge unde îndrepți telefonul:
// același unghi dă mereu același loc, deci nu alunecă. Când se schimbă sursa, paleta pornește de unde era și ajunge lin la locul nou.
import { gain } from "./link.js";
import { heading, qmul, qrot } from "./pose.js";
import { Fuse, Glide, GRIP } from "./fuse.js";
import { HOME } from "./game.js";
const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a)), mix = (a, b, k) => a + (b - a) * k;
// Mâna ține de mâner, iar lama e cu atât mai sus: o mișcare din încheietură o duce în arc, ca la o paletă adevărată
const STEM = .13, PUSH = 1.25;
// De câte ori e mai mare mișcarea paletei decât a mâinii, după cine o vede
export const SCALE = { lens: [1.7, 1.7, 1.4], eye: [2, 1.9, 1.35] };
// Fără nicio cameră: cât se mută paleta la o întoarcere în lateral, respectiv în sus, și cât iese în față când împingi.
// LEVEL = cât din unghi e socotit țintire, nu înclinarea paletei; altfel, orice minge luată din margine ar zbura afară.
export const WIDE = 1.55, HIGH = .95; const DEEP = 1.35, LEVEL = .7;
// Cât de repede trece paleta la sursa nouă, în secunde
const SHIFT = { lens: .25, eye: .3, none: .7 };
const soft = (x, lim) => Math.abs(x) < lim * .7 ? x : Math.sign(x) * lim * (.7 + .3 * Math.tanh((Math.abs(x) / lim - .7) / .3)), tall = y => soft(y, y < 0 ? .2 : .7);
const toward = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, o = a.map((x, i) => x + (b[i] * s - x) * k), l = Math.hypot(...o) || 1; return o.map(x => x / l); };
// Încotro arată telefonul: dreapta (din răsucire sau din înclinare) și sus, ca unghiuri
export const point = q => [-heading(q), Math.asin(clamp(qrot(q, [0, 0, -1])[1], -1, 1))];

export class Hand {
  // future = cu cât înainte se calculează, în secunde, fiindcă și ecranul are nevoie de timp până arată cadrul
  constructor(mirror, future = .016) { this.fuse = new Fuse(mirror); this.future = future; this.delay = 4; this.pings = []; this.leave(); }
  // Cât face un mesaj dus-întors (ms); jumătate din cel mai scurt e întârzierea pe un singur drum
  ping(ms) { this.pings.push(ms); if (this.pings.length > 12) this.pings.shift(); this.delay = Math.min(90, Math.min(...this.pings) / 2); }
  // O clipă de la noi, pe ceasul telefonului, în secunde
  when(t) { return (t - this.ahead + this.delay) / 1000; }
  leave() { this.P = null; this.turn = 0; this.ahead = Infinity; this.q = null; this.glide = new Glide(); this.by = "none"; this.at = null; this.since = 0; this.off = [0, 0, 0]; this.aimed = [0, 0]; this.lensAt = -9e9; this.seen = 0; this.lean = 0; this.y = this.z = 0; this.fuse.forget(); this.fuse.center(); }
  // Un pachet de la telefon, sosit la clipa t (ms). Ceasul telefonului față de al nostru: cel mai rapid pachet arată întârzierea minimă; restul e tremurat al rețelei.
  packet(d, t) {
    const P = this.P; if (P && ((d.n - P.n) & 65535) > 32768) return; let dt = 0;
    if (P) { dt = d.ms - P.ms; if (dt < -32768) dt += 65536; if (dt < 0) return; this.turn += dt; } else { this.leave(); this.turn = d.ms; }
    const off = t - this.turn; if (Math.abs(off - this.ahead) > 1500) this.ahead = off; this.ahead = Math.min(this.ahead + .02, off);
    this.fuse.imu(this.turn / 1000, dt > 0 && dt < 250 ? gain(P.u, d.u).map(x => x / dt * 1000) : [0, 0, 0], d.q);
    // recentrare: cum e ținut acum telefonul înseamnă „drept”, chiar dacă nu e chiar vertical
    if (!P || (P.f ^ d.f) & 15) { this.lean = clamp(point(d.q)[1], -.7, .7); if (P) this.fuse.center(); }
    if (d.f & 16) this.lensAt = t; this.P = { ...d, at: this.turn + this.ahead };
  }
  // Camera telefonului își vede singură mișcarea; o clipă de orbire o acoperă senzorii
  get lens() { return !!this.P && this.P.at - this.lensAt < 1200; }
  // Cine duce paleta acum. Camera laptopului pierde mâna abia după două secunde: poate a ieșit doar o clipă din cadru.
  // După ce paleta a mers mai mult timp după unghi, nu se întoarce la mână în mijlocul unui schimb, ci când e liniște (calm).
  who(T, eye, calm) {
    const by = this.lens ? "lens" : eye && this.fuse.ready && this.when(T) - this.fuse.seen < (this.by === "eye" ? 2 : .3) ? "eye" : "none";
    return this.by === "none" && !calm && this.at && T - this.since > 4000 ? "none" : by;
  }
  // T = clipa cadrului, dt = cât a trecut de la cel dinainte, eye = camera laptopului e pornită
  pose(T, dt, eye, calm = true) {
    const P = this.P; if (!P || T - P.at > 1500) return null;
    // puțin în viitor, cât întârzie drumul și desenul
    const s = clamp((T - P.at + this.delay) / 1000 + this.future, 0, .08), w = P.w, W = Math.hypot(...w), k = W > .01 ? Math.sin(W * s / 2) / W : 0, q = qmul([w[0] * k, w[1] * k, w[2] * k, Math.cos(W * s / 2)], P.q), f = this.fuse, first = !this.q;
    this.q = first ? q : toward(this.q, q, 1 - Math.exp(-dt / .009)); const up = qrot(this.q, [0, STEM, 0]), [x, high] = this.aimed = point(this.q), y = high - this.lean;
    // cât dai din încheietură, vârful coboară repede; înălțimea rămâne unde ai țintit
    this.y = first ? y : mix(this.y, y, 1 - Math.exp(-dt / (w[0] < -2.5 ? .3 : .02))); this.z = mix(this.z, P.p[2] + P.v[2] * s, 1 - Math.exp(-dt / .025));
    const by = this.who(T, eye, calm), other = by !== this.by; let at, v = P.v;
    if (by === "none") at = [soft(Math.sin(x) * WIDE, 1), tall(Math.sin(this.y) * HIGH), this.z * DEEP];
    else {
      const K = SCALE[by], L = qrot(P.q, GRIP), real = by === "eye" ? f.p : P.p.map((a, i) => a - L[i] + GRIP[i]); if (by === "eye") v = f.v; if (other) this.glide = new Glide();
      const d = this.glide.step(dt, real.map((a, i) => a + v[i] * s), v); at = [soft(d[0] * K[0], 1), tall(d[1] * K[1]), d[2] * K[2]];
    }
    if (other) { this.by = by; this.since = T; if (this.at) this.off = this.at.map((a, i) => a - at[i]); } const fade = Math.exp(-dt / SHIFT[by]); this.off = this.off.map(o => o * fade); this.at = at = at.map((a, i) => a + this.off[i]);
    // paleta se vede exact cum ții telefonul; la lovitură, când merge după unghi, nu se pun la socoteală poziția de „drept” și unghiul de țintire
    const r = this.seen = first ? +(by !== "none") : mix(this.seen, by === "none" ? 0 : 1, 1 - Math.exp(-dt / .3)), side = x * LEVEL * (1 - r), tip = (this.lean + clamp(this.y, -.7, .7) * LEVEL) * (1 - r), aim = qmul([Math.sin(-tip / 2), 0, 0, Math.cos(tip / 2)], qmul([0, Math.sin(side / 2), 0, Math.cos(side / 2)], this.q));
    return { q: this.q, aim, p: [HOME[0] + at[0] + up[0], HOME[1] + at[1] + up[1] - STEM, HOME[2] + soft(at[2], at[2] < 0 ? .7 : .28) + up[2]], v: [v[0] * PUSH + w[1] * up[2] - w[2] * up[1], v[1] * PUSH + w[2] * up[0] - w[0] * up[2], v[2] * PUSH + w[0] * up[1] - w[1] * up[0]] };
  }
}
