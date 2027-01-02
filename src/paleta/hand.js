// De la ce simte telefonul și ce vede camera până la paleta de pe ecran: loc, rotație, viteză, la clipa în care se desenează cadrul.
import { gain } from "./link.js";
import { qmul, qrot } from "./pose.js";
import { Fuse, Glide, GRIP } from "./fuse.js";
import { HOME } from "./game.js";
// Mâna ține de mâner, iar lama e cu atât mai sus: o mișcare din încheietură o duce în arc, ca la o paletă adevărată
const STEM = .13, PUSH = 1.25, clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
// De câte ori e mai mare mișcarea paletei decât a mâinii, după cine o vede: camera telefonului, camera laptopului, doar senzorii
export const SCALE = { lens: [1.7, 1.7, 1.4], eye: [2, 1.9, 1.35], none: [1.8, 1.8, 1.35] };
const soft = (x, lim) => Math.abs(x) < lim * .7 ? x : Math.sign(x) * lim * (.7 + .3 * Math.tanh((Math.abs(x) / lim - .7) / .3));
const toward = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, o = a.map((x, i) => x + (b[i] * s - x) * k), l = Math.hypot(...o) || 1; return o.map(x => x / l); };

export class Hand {
  constructor(mirror) { this.fuse = new Fuse(mirror); this.delay = 4; this.pings = []; this.leave(); }
  // Cât face un mesaj dus-întors (ms); jumătate din cel mai scurt e întârzierea pe un singur drum
  ping(ms) { this.pings.push(ms); if (this.pings.length > 12) this.pings.shift(); this.delay = Math.min(90, Math.min(...this.pings) / 2); }
  // O clipă de la noi, pe ceasul telefonului, în secunde
  when(t) { return (t - this.ahead + this.delay) / 1000; }
  leave() { this.P = null; this.turn = 0; this.ahead = Infinity; this.q = null; this.glide = new Glide(); this.fuse.forget(); this.fuse.center(); }
  // Un pachet de la telefon, sosit la clipa t (ms). Ceasul telefonului față de al nostru: cel mai rapid pachet arată întârzierea minimă; restul e tremurat al rețelei.
  packet(d, t) {
    const P = this.P; if (P && ((d.n - P.n) & 65535) > 32768) return; let dt = 0;
    if (P) { dt = d.ms - P.ms; if (dt < -32768) dt += 65536; if (dt < 0) return; this.turn += dt; } else { this.leave(); this.turn = d.ms; }
    const off = t - this.turn; if (Math.abs(off - this.ahead) > 1500) this.ahead = off; this.ahead = Math.min(this.ahead + .02, off);
    this.fuse.imu(this.turn / 1000, dt > 0 && dt < 250 ? gain(P.u, d.u).map(x => x / dt * 1000) : [0, 0, 0], d.q); if (P && (P.f ^ d.f) & 15) this.fuse.center();
    this.P = { ...d, at: this.turn + this.ahead };
  }
  // Camera telefonului își vede singură mișcarea chiar acum
  get lens() { return !!this.P && !!(this.P.f & 16); }
  // T = clipa cadrului, dt = cât a trecut de la cel dinainte, eye = camera laptopului e pornită
  pose(T, dt, eye) {
    const P = this.P; if (!P || T - P.at > 1500) return null;
    // puțin în viitor, cât întârzie drumul și desenul
    const s = clamp((T - P.at + this.delay) / 1000 + .008, 0, .065), w = P.w, W = Math.hypot(...w), k = W > .01 ? Math.sin(W * s / 2) / W : 0, q = qmul([w[0] * k, w[1] * k, w[2] * k, Math.cos(W * s / 2)], P.q), f = this.fuse;
    const by = this.lens ? "lens" : eye && f.seen > 0 ? "eye" : "none", K = SCALE[by], L = qrot(P.q, GRIP), at = by === "eye" ? f.p : P.p.map((x, i) => x - L[i] + GRIP[i]), v = by === "eye" ? f.v : P.v, d = this.glide.step(dt, at.map((x, i) => x + v[i] * s), v);
    this.by = by; this.q = this.q ? toward(this.q, q, 1 - Math.exp(-dt / .009)) : q; const up = qrot(this.q, [0, STEM, 0]);
    return { q: this.q, p: [HOME[0] + soft(d[0] * K[0], 1) + up[0], HOME[1] + soft(d[1] * K[1], d[1] < 0 ? .2 : .7) + up[1] - STEM, HOME[2] + soft(d[2] * K[2], d[2] < 0 ? .7 : .28) + up[2]], v: [v[0] * PUSH + w[1] * up[2] - w[2] * up[1], v[1] * PUSH + w[2] * up[0] - w[0] * up[2], v[2] * PUSH + w[0] * up[1] - w[1] * up[0]] };
  }
}
