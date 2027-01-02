// Unde e mâna, din toate deodată. Camera laptopului știe locul, dar cu întârziere și de cel mult 30 de ori pe secundă;
// senzorii telefonului știu imediat mișcarea, dar alunecă. Aici senzorii duc paleta, iar camera o ține la locul ei.
// Tot aici se află singure: în ce mână e telefonul, dacă imaginea vine în oglindă, cu cât întârzie camera și încotro e „înainte”.
// Axele: x spre dreapta jucătorului, y în sus, z dinspre ecran spre jucător. Metri și secunde.
import { qrot } from "./pose.js";
// GRIP: de la mâna care ține telefonul până la senzorii lui. WRIST: din punctele pe care le vede AI-ul (mai mult încheietura) până la aceiași senzori, pentru mâna dreaptă. TAU: cât de scurte sunt mișcările după care se compară camera cu senzorii; LONG: din ce strâng senzorii, ca alunecarea lor să nu conteze.
export const GRIP = [0, .07, 0];
const WRIST = [-.05, .12, .02], TAU = .15, LONG = .5, LAGS = 15, STEP = .015, ACC = .7, BIAS = .25, CAM = .028, DEEP = .45;
const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a)), list = () => new Float64Array(LAGS);
// Trei ecuații cu trei necunoscute, puțin ținute în loc, ca să nu sară când mișcarea e pe o singură direcție
function solve(a, b, c, d, e, f, x, y, z) { const r = (a + d + f) * .01 + 1e-9; a += 1e-9; d += r; f += r; const A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, D = a * A + b * B + c * C; return [(A * x + B * y + C * z) / D, (B * x + (a * f - c * c) * y + (b * c - a * e) * z) / D, (C * x + (b * c - a * e) * y + (a * d - b * b) * z) / D]; }

// Trece doar mișcările mai scurte decât tau. Camera și senzorii trec prin același filtru, la aceleași clipe, deci ies la fel și la 30, și la 8 imagini pe secundă.
const clean = () => ({ a: 0, b: 0, c: 0 }), quick = (s, v, dt, tau) => { const e = dt / tau / 2, g = 1 / (1 + e), was = s.b; s.b = ((1 - e) * was + v - s.a) * g; s.a = v; return s.c = ((1 - e) * s.c + s.b - was) * g; };
const sign = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;

export class Fuse {
  // mirror: 1 = imagine dreaptă, -1 = camera o dă deja în oglindă. Ce s-a aflat data trecută e doar punctul de pornire.
  constructor(mirror = 1) { this.mirror = mirror; this.forced = false; this.forget(); this.center(); }
  forget() {
    this.side = -1; this.sure = this.known = false; this.match = 0; this.lag = .07; this.gain = 1.05; this.yaw = 0; this.H = []; this.t = 0; this.seen = -9;
    this.E = [0, 1].map(() => ({ x: list(), y: list(), z: list(), xy: list(), xx: 0, yy: 0, n: 0, m: 0 })); for (const k of ["rx", "ry", "rz", "rxy", "rxz", "ryz"]) this[k] = list();
    this.R = Array.from({ length: LAGS }, () => [0, 0, 0]); this.S = this.R.map(() => [clean(), clean(), clean()]); this.camAt = -9; this.r1 = [0, 0, 0]; this.r2 = [0, 0, 0]; this.l0 = null; this.hp = [null, null]; this.d1 = 0; this.d2 = 0; this.last = null; this.loud = 0; this.still = 0; this.used = 1; this.q0 = [0, 0, 0, 1];
  }
  // Locul de acum devine mijlocul
  center() { this.X = [0, 0]; this.V = [0, 0]; this.B = [0, 0]; this.P = [1e-4, 0, 0, .01, 0, .09]; this.C0 = [null, null]; this.from = this.t; const o = this.H[this.H.length - 1]; this.q0 = o ? o.q : [0, 0, 0, 1]; this.L0 = qrot(this.q0, GRIP); this.odd = 0; this.still = 0; this.H.length = 0; this.d1 = this.d2 = 0; }
  flip() { this.mirror = -this.mirror; this.forced = true; }
  // Mâna cu telefonul e dreapta? În oglindă, AI-ul le numește pe dos.
  get right() { return (this.side < 0 ? this.used !== 0 : this.side === 1) === this.mirror > 0; }
  lever(q) { return qrot(q, this.right ? WRIST : [-WRIST[0], WRIST[1], WRIST[2]]); }
  get trust() { return this.sure ? clamp((this.match - .3) / .35, 0, 1) : .7; }
  // Camera a prins mâna și știe stânga de dreapta
  get ready() { return this.sure && (this.known || this.forced); }

  // ---- senzorii: clipa, accelerația fără gravitație (media de la citirea trecută) și rotația ----
  imu(t, acc, rot) {
    let dt = t - this.t; if (dt <= 0) return; if (!this.t || dt > .25) { dt = 1 / 60; this.r1 = [0, 0, 0]; this.r2 = [0, 0, 0]; this.l0 = null; } this.t = t;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), b = acc.map(v => clamp(v, -45, 45)), a = [b[0] * c - b[2] * s, b[1], b[2] * c + b[0] * s] /* o izbitură nu e o mișcare */, L = qrot(rot, GRIP);
    // drumul mâinii socotit din accelerații, fără alunecare: bun doar de comparat cu ce vede camera
    if (!this.l0) { this.l0 = L.slice(); this.l1 = [0, 0, 0]; this.l2 = [0, 0, 0]; } const e = dt / LONG / 2, f = 1 / (1 + e), g = 1 - e, h = [0, 0, 0];
    for (let i = 0; i < 3; i++) { const r = this.r1[i], n = (g * r + a[i] * dt) * f, l = this.l1[i], m = (g * l + L[i] - this.l0[i]) * f; this.r1[i] = n; this.r2[i] = (g * this.r2[i] + (n + r) / 2 * dt) * f; this.l1[i] = m; this.l2[i] = (g * this.l2[i] + m - l) * f; this.l0[i] = L[i]; h[i] = this.r2[i] - this.l2[i]; }
    // înainte și înapoi se simte doar din senzori: împingi, paleta iese în față și revine singură
    const k = dt / DEEP / 2, was = this.d1; this.d1 = ((1 - k) * was + a[2] * dt) / (1 + k); this.d2 = ((1 - k) * this.d2 + (this.d1 + was) / 2 * dt) / (1 + k);
    // telefonul stă pe loc: viteza se stinge, iar tremuratul camerei nu mai mișcă paleta
    const w = this.last ? Math.hypot(...[0, 1, 2].map(i => rot[i] - this.last[i])) * 2 / dt : 0; this.last = rot; this.loud = Math.max(Math.hypot(...a.map((v, i) => v - (i < 2 ? this.B[i] : 0))), (this.loud || 0) * Math.exp(-dt / .05)); this.still = this.loud < .6 && w < .5 ? this.still + dt : 0;
    const o = { t, dt, a, L, h, q: rot, calm: this.still > .12 }; this.step(o); this.H.push(o); while (t - this.H[0].t > .6) this.H.shift();
  }
  // Un pas de filtru Kalman: loc, viteză și abaterea accelerometrului
  step(o) {
    const k = this.trust, dt = o.dt, blind = o.t - this.seen, fade = blind > .35 ? Math.exp(-dt * 4) : 1, home = blind > 2.2 ? Math.exp(-dt * .7) : 1, stop = o.calm ? Math.exp(-dt * 14) : 1;
    for (let i = 0; i < 2; i++) { const a = o.a[i] * k - this.B[i]; this.X[i] = (this.X[i] + this.V[i] * dt + a * dt * dt / 2) * home; this.V[i] = (this.V[i] + a * dt) * fade * stop; }
    const [pp, pv, pb, vv, vb, bb] = this.P, h = dt * dt / 2, n = (ACC + (1 - k) * 7) ** 2 * dt * .05;
    this.P = [Math.min(.02, pp + 2 * dt * pv - 2 * h * pb + dt * dt * vv + n * dt * dt / 3), pv + dt * vv - h * vb - dt * (pb + dt * vb) + n * dt / 2, pb + dt * vb - h * bb, Math.min(2, vv - 2 * dt * vb + dt * dt * bb + n), vb - dt * bb, Math.min(.3, bb + BIAS * dt * .05)];
    o.S = [...this.X, ...this.V, ...this.B]; o.P = this.P;
  }
  old(t) { const H = this.H; let i = H.length - 1; while (i > 0 && H[i].t > t) i--; return i; }
  ref(t, out) { const H = this.H, i = this.old(t), a = H[i], b = H[i + 1], k = !b || t <= a.t ? 0 : (t - a.t) / (b.t - a.t); for (let j = 0; j < 3; j++) out[j] = a.h[j] + (k ? (b.h[j] - a.h[j]) * k : 0); }

  // ---- camera: clipa imaginii și cele două mâini, cum le numește AI-ul: { x, y, ok } în metri ----
  see(t, hands) {
    if (this.H.length < 4) return; const R = this.R, dt = t - this.camAt, gap = !(dt < .35); if (dt <= 0) return; this.camAt = t; let loud = 0;
    for (let k = 0; k < LAGS; k++) { const o = R[k]; this.ref(t - k * STEP, o); for (let j = 0; j < 3; j++) { const q = this.S[k][j]; if (gap) { q.a = o[j]; q.b = q.c = o[j] = 0; } else o[j] = quick(q, o[j], dt, TAU); } loud = Math.max(loud, Math.hypot(...o)); }
    const moving = loud > .008 && loud < .3 && !gap, keep = moving ? Math.exp(-dt / 4) : 1, W = Math.min(4, dt * 30); // W = cât cântărește imaginea, după cât timp acoperă
    if (moving) for (let k = 0; k < LAGS; k++) { const [a, b, c] = R[k], m = (n, v) => { this[n][k] = this[n][k] * keep + v * W; }; m("rx", a * a); m("ry", b * b); m("rz", c * c); m("rxy", a * b); m("rxz", a * c); m("ryz", b * c); }
    hands.forEach((h, i) => {
      const E = this.E[i]; if (!h.ok) { if (moving) { E.n *= .97; E.m *= .97; } return; }
      // locul mâinii la recentrare: media primelor imagini de după. Dacă mâna apare abia mai târziu, mijlocul e media fluturatului.
      const c = this.C0[i]; if (t - this.lag >= this.from) { if (!c) this.C0[i] = { x: h.x, y: h.y, n: 1, late: t - this.lag - this.from > .4 }; else if (c.n < (c.late ? 50 : 5)) { c.n++; c.x += (h.x - c.x) / c.n; c.y += (h.y - c.y) / c.n; } }
      const f = this.hp[i], d = f ? t - f.t : 9; if (!(d < .35)) { this.hp[i] = { t, n: 0, L: [h.x, h.y].map(a => ({ a, b: 0, c: 0 })), S: [clean(), clean()] }; return; }
      const o = [h.x, h.y].map((v, j) => quick(f.S[j], quick(f.L[j], v, d, LONG), d, TAU)); f.t = t; if (++f.n < 4 || !moving) return;
      E.m++; E.n += W; E.xx = E.xx * keep + o[0] * o[0] * W; E.yy = E.yy * keep + o[1] * o[1] * W; for (let k = 0; k < LAGS; k++) { const q = R[k]; E.x[k] = E.x[k] * keep + o[0] * q[0] * W; E.y[k] = E.y[k] * keep + o[1] * q[1] * W; E.z[k] = E.z[k] * keep + o[0] * q[2] * W; E.xy[k] = E.xy[k] * keep + o[0] * q[1] * W; }
    });
    if (moving) this.judge(W);
    // până se mișcă telefonul, pare să fie în mâna ridicată mai sus
    const i = this.used = this.side >= 0 ? this.side : hands[0].ok && (!hands[1].ok || hands[0].y > hands[1].y) ? 0 : 1, h = hands[i], c = this.C0[i]; if (!h.ok || !c) return;
    this.measure(t, [(h.x - c.x) * this.mirror / this.gain, (h.y - c.y) / this.gain], h.w || 1);
  }
  // Care mână, care parte și ce întârziere explică cel mai bine ce simte telefonul
  judge(W) {
    const S = this.E.map(E => { let best = { r: -1, k: 5 }; for (let k = 0; k < LAGS; k++) { const r = (Math.abs(E.x[k]) + E.y[k]) / (Math.sqrt((E.xx + E.yy) * (this.rx[k] + this.ry[k])) + 1e-9); if (r > best.r) best = { r, k }; } return best; });
    // mâna liberă se leagănă și ea odată cu corpul, dar mult mai puțin: contează și cât de mult se mișcă, nu doar când
    const fit = i => { const { r, k } = S[i], E = this.E[i], g = (Math.abs(E.x[k]) + E.y[k]) / (this.rx[k] + this.ry[k] + 1e-9); return r * Math.min(1, E.n / 12) * clamp(g / .5, 0, 1); };
    const now = this.side; let i = fit(0) > fit(1) ? 0 : 1; if (now >= 0 && i !== now && fit(i) < fit(now) + .2) i = now;
    const { r, k } = S[i], E = this.E[i]; if (this.rx[k] + this.ry[k] < .006 || E.n < 12 || E.m < 9 || r < .5 && now < 0) return; // încă nu s-a mișcat destul ca să fie sigur
    this.side = i; this.match += (r - this.match) * (this.sure ? .05 * W : 1); this.sure = true;
    const px = E.x[k] / Math.sqrt(E.xx * this.rx[k] + 1e-9); if (!this.forced && this.rx[k] > (this.known ? .015 : .004) && Math.abs(px) > (this.known ? .7 : .55)) { this.mirror = Math.sign(px); this.known = true; } if (r < .5) return;
    this.gain += (clamp((E.x[k] * this.mirror + E.y[k]) / (this.rx[k] + this.ry[k]), .6, 1.9) - this.gain) * .02 * W;
    if (k > 0 && k < LAGS - 1) { const f = j => E.x[j] * this.mirror + E.y[j], a = f(k - 1), d = f(k + 1), v = a - 2 * f(k) + d; this.lag += ((k + (v < 0 ? clamp((a - d) / 2 / v, -.5, .5) : 0)) * STEP - this.lag) * .04 * W; }
    // „înainte” al telefonului față de camera laptopului: dacă s-a prins strâmb, mișcarea se îndreaptă încet
    if (this.known && r > .6 && this.rz[k] > .01) { const w = solve(this.rx[k], this.rxy[k], this.rxz[k], this.ry[k], this.ryz[k], this.rz[k], E.x[k], E.xy[k], E.z[k]); if (w[0] * this.mirror > .2) { const off = Math.atan(w[2] / w[0]); this.yaw = clamp(this.yaw - Math.sign(off) * clamp(Math.abs(off) - .12, 0, .3) * .01 * W, -.5, .5); } }
  }
  measure(t, m, w) {
    const at = t - this.lag, i = this.old(at), s = this.H[i]; if (at < this.from || !s || !s.S) return;
    const k = clamp(at - s.t, 0, .03), n = this.H[i + 1], g = n ? clamp(k / (n.t - s.t), 0, 1) : 0, q = n ? s.q.map((v, j) => v + (n.q[j] * sign(s.q, n.q) - v) * g) : s.q, L = this.lever(q), L0 = this.lever(this.q0), e = [0, 1].map(j => (m[j] + L[j] - L0[j] - s.S[j] - s.S[j + 2] * k) * (j || this.known || this.forced ? 1 : .3)), d = Math.hypot(...e), back = t - this.seen > .35; this.seen = t;
    // o imagine în care AI-ul a încurcat mâinile nu mută paleta; dacă o vede tot acolo, atunci acolo e
    if (d > .16 && !back) { if (!this.odd) this.odd = t; if (t - this.odd < .15) return; } else this.odd = 0;
    let [pp, pv, pb, vv, vb, bb] = s.P; if (back || this.odd) { pp += .01; this.odd = 0; } const S = pp + (CAM / w * (s.calm ? 2 : 1)) ** 2, K = [pp / S, pv / S, pb / S];
    this.X = [0, 1].map(j => s.S[j] + K[0] * e[j]); this.V = [0, 1].map(j => s.S[j + 2] + K[1] * e[j]); this.B = [0, 1].map(j => clamp(s.S[j + 4] + K[2] * e[j], -1.5, 1.5)); this.P = [pp - K[0] * pp, pv - K[0] * pv, pb - K[0] * pb, vv - K[1] * pv, vb - K[1] * pb, bb - K[2] * pb];
    s.S = [...this.X, ...this.V, ...this.B]; s.P = this.P; for (let j = i + 1; j < this.H.length; j++) this.step(this.H[j]); // corecția se aplică la clipa imaginii și se duce până în prezent
  }
  // Mâna, la ultima citire a senzorilor
  get p() { const L = this.H.length ? this.H[this.H.length - 1].L : this.L0; return [this.X[0] - L[0] + this.L0[0], this.X[1] - L[1] + this.L0[1], clamp(this.d2, -.45, .45)]; }
  get v() { return [this.V[0], this.V[1], this.d1]; }
}

// Ultimul strat înainte de desen: paleta merge cu viteza simțită, iar corecțiile intră lin, fără să se vadă vreodată o săritură
export class Glide {
  constructor(pull = 16) { this.w = pull; this.p = null; this.c = [0, 0, 0]; }
  step(dt, to, v) {
    if (!this.p) { this.p = to.slice(); return this.p; } const n = Math.max(1, Math.ceil(dt / .006)), h = dt / n, w = this.w;
    for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const goal = to[i] - v[i] * (dt - h * (k + 1)); this.c[i] += (w * w * (goal - this.p[i]) - 2 * w * this.c[i]) * h; this.p[i] += (v[i] + this.c[i]) * h; } return this.p;
  }
}
