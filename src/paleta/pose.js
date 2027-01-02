// Unde e telefonul și cum e întors. Rulează pe telefon, la fiecare citire a senzorilor.
// Rotația vine direct de la giroscop. Locul se calculează: accelerația, adunată de două ori, dă mișcările iuți,
// iar poziția brațului, dedusă din rotație, ține paleta să nu plutească. Când există și camera, ea corectează totul.
// Axele: x spre dreapta, y în sus, z spre jucător. Cuaternioni [x, y, z, w].
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qinv = q => [-q[0], -q[1], -q[2], q[3]];
export const qrot = (q, v) => {
  const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
};
const yawq = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
const H = Math.SQRT1_2, UPRIGHT = [-H, 0, 0, H], rad = Math.PI / 180;

// Unghiurile din „deviceorientation” (alpha, beta, gamma, în grade) ca rotație, cu axa y în sus
export function fromAngles(a, b, c) {
  const x = b * rad / 2, y = c * rad / 2, z = a * rad / 2, cx = Math.cos(x), cy = Math.cos(y), cz = Math.cos(z), sx = Math.sin(x), sy = Math.sin(y), sz = Math.sin(z);
  return qmul(UPRIGHT, [sx * cy * cz - cx * sy * sz, cx * sy * cz + sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz]);
}
export const fromEarth = q => qmul(UPRIGHT, q);
// Încotro e îndreptat: spatele telefonului dacă stă drept, vârful lui dacă stă culcat, și orice între ele
export function heading(q) { const f = qrot(q, [0, 1, -1]); return Math.atan2(-f[0], -f[2]); }

// Cât se mută mâna când se întoarce brațul: cot fix, telefonul la capătul antebrațului (metri)
const ARM = { turn: .42, sway: .3, lift: .18 };
// Cât de mult crede filtrul fiecare sursă: accelerometrul, brațul, „mâna stă pe loc”, „mâna se oprește curând”
export const TUNE = { acc: .6, wander: .4, memory: 1.5, arm: 5, rest: .05, slow: 10, quiet: .5, turn: .8, hold: .08, lean: .3, calm: .45, busy: 1, near: .5, speed: 5, fix: 2 };

export class Pose {
  constructor(tune = TUNE) { this.T = tune; this.yaw = 0; this.lag = .05; this.lags = new Float64Array(13); this.turns = []; this.q = [0, 0, 0, 1]; this.raw = null; this.w = [0, 0, 0]; this.sign = 0; this.signs = 0; this.u = [0, 0, 0]; this.a = [0, 0, 0]; this.mid = 0; this.zero(); }
  zero() {
    this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.b = [0, 0, 0]; this.quietFor = 0; this.last = 0; this.past = []; this.cam = null; this.zeroCam = null; this.camN = 0;
    this.C = [1e-4, 0, 0, 1e-3, 0, this.T.wander ** 2]; // incertitudinea: pp, pv, pb, vv, vb, bb
  }
  // Direcția de acum devine „înainte”, iar locul de acum devine mijlocul
  center() {
    if (this.raw) { this.yaw = heading(this.raw); this.q = qmul(yawq(-this.yaw), this.raw); }
    this.north0 = null; this.midAt = this.tq || 0; const { cam, camN } = this; this.zero(); this.cam = cam; this.camN = camN; this.mid = (this.mid + 1) & 15;
  }
  // Busola: giroscopul alunecă cu un grad-două pe minut, nordul nu. Contează doar cât s-a schimbat diferența dintre ele de la recentrare.
  // Lângă boxe și laptop acul mai și minte, deci corecția intră foarte încet (cel mult 4 grade pe minut), iar o săritură a acului nu se ia în seamă.
  north(abs, t) {
    if (!this.raw || Math.abs(t - this.tq) > .1 || Math.hypot(...this.w) > 1.5) return; const r = qmul(abs, qinv(this.raw)), off = 2 * Math.atan2(r[1], r[3]), dt = Math.min(.5, Math.max(0, t - (this.northAt || t))); this.northAt = t;
    if (this.north0 == null || this.sees) { this.north0 = off; this.slip = this.jump = 0; return; }
    const gap = off - this.north0 - this.slip, d = Math.atan2(Math.sin(gap), Math.cos(gap)); this.jump = Math.abs(d) > .2 ? this.jump + dt : 0;
    if (this.jump) { if (this.jump > 3) { this.north0 = off - this.slip; this.jump = 0; } return; }
    this.slip += d * (1 - Math.exp(-dt / 12)); const k = Math.max(-.0012 * dt, Math.min(.0012 * dt, this.slip)); this.yaw -= k; this.north0 += k; this.slip -= k;
  }
  // Camera telefonului vede bine chiar acum
  get sees() { return this.camN > 6 && this.cam && this.tq - this.cam < .3 && (this.odd || 0) < .09; }
  // Ce pleacă spre ecran: rotația, mișcarea simțită, locul socotit aici și semnele (numărul recentrării; 16 = camera telefonului vede)
  get state() { return { q: this.q, w: this.w, u: this.u, p: this.p, v: this.v, f: this.mid | (this.sees ? 16 : 0) }; }
  orient(raw, t, own = true) {
    if (own) this.tg = t; // rotația vine de la giroscop, nu de la cameră
    const q = qmul(yawq(-this.yaw), raw);
    if (this.raw && t > this.tq) {
      const dt = Math.min(.1, t - this.tq), d = qmul(q, qinv(this.q)), s = d[3] < 0 ? -2 : 2, k = Math.min(1, dt / .02);
      this.w = this.w.map((w, i) => w + (d[i] * s / dt - w) * k);
    }
    this.raw = raw; this.q = q; this.tq = t;
    this.turns.push([t, raw]); while (t - this.turns[0][0] > .4) this.turns.shift();
  }
  // Telefon fără busolă: când stă drept și liniștit între lovituri, direcția lui nu poate fi foarte departe de „înainte”.
  settle(dt) {
    if (!this.raw || this.tq - (this.northAt ?? -9) < 2 || this.cam && this.last - this.cam < .4 || Math.hypot(...this.w) > .6 || qrot(this.q, [0, 1, 0])[1] < .5) return;
    const off = heading(this.q), over = Math.abs(off) - .35; if (over > 0 && over < .6) this.yaw += Math.sign(off) * over * Math.min(1, dt / 4);
  }
  get anchor() { const back = qrot(this.q, [0, 0, -1]), top = qrot(this.q, [0, 1, 0]); return [ARM.turn * back[0] + ARM.sway * top[0], ARM.lift * back[1], 0]; }

  // Un pas de filtru Kalman: loc, viteză și eroarea accelerometrului, pe fiecare axă
  predict(a, dt) {
    const T = this.T, f = Math.exp(-dt / T.memory), h = dt * dt / 2;
    for (let i = 0; i < 3; i++) { const c = a[i] - this.b[i]; this.p[i] += this.v[i] * dt + c * h; this.v[i] += c * dt; this.b[i] *= f; }
    let [pp, pv, pb, vv, vb, bb] = this.C; const qa = T.acc ** 2 * dt * .0167, qb = T.wander ** 2 * (1 - f * f);
    const npp = pp + 2 * dt * pv - 2 * h * pb + dt * dt * vv - 2 * dt * h * vb + h * h * bb, npv = pv + dt * vv - h * vb - dt * (pb + dt * vb - h * bb), npb = (pb + dt * vb - h * bb) * f;
    const nvv = vv - 2 * dt * vb + dt * dt * bb, nvb = (vb - dt * bb) * f;
    this.C = [npp + qa * dt * dt / 3, npv + qa * dt / 2, npb, nvv + qa, nvb, bb * f * f + qb];
  }
  // Corecție: locul (which = 0) sau viteza (which = 1) ar trebui să fie z, cu abaterea s
  correct(which, err, s) {
    const C = this.C, [pp, pv, pb, vv, vb, bb] = C, h = which ? [pv, vv, vb] : [pp, pv, pb], S = h[which] + s * s, k = h.map(c => c / S);
    for (let i = 0; i < 3; i++) { const e = err[i]; this.p[i] += k[0] * e; this.v[i] += k[1] * e; this.b[i] += k[2] * e; }
    this.C = [pp - k[0] * h[0], pv - k[0] * h[1], pb - k[0] * h[2], vv - k[1] * h[1], vb - k[1] * h[2], bb - k[2] * h[2]];
  }
  // acc = accelerația fără gravitație, full = cu gravitație, în axele telefonului
  move(acc, full, t) {
    if (!this.raw) return;
    // Android și iOS dau semne opuse; direcția gravitației spune care e cazul
    if (full && this.signs < 30) { const up = qrot(qinv(this.q), [0, 1, 0]), g = (full[0] - acc[0]) * up[0] + (full[1] - acc[1]) * up[1] + (full[2] - acc[2]) * up[2]; this.sign += Math.sign(g); this.signs++; }
    const sg = this.sign < 0 ? -1 : 1, T = this.T, dt = this.last ? Math.max(0, Math.min(.05, t - this.last)) : 0;
    this.last = t; if (!dt) return;
    const a = qrot(this.q, acc).map(c => c * sg), mag = Math.hypot(...a), turn = Math.hypot(...this.w);
    for (let i = 0; i < 3; i++) this.u[i] += (a[i] + this.a[i]) / 2 * dt; this.a = a;
    this.quietFor = mag < T.quiet && turn < T.turn ? this.quietFor + dt : 0;
    this.predict(a, dt);
    const back = this.v.map(v => -v), home = this.anchor, seen = this.cam && t - this.cam < 1.2;
    this.correct(1, back, this.quietFor > T.hold ? T.rest : T.slow);
    if (!seen) {
      // cât mingea e la bot, mâna se întoarce la mijloc; când se oprește acolo, se șterg și erorile adunate
      if (this.relax && this.quietFor > T.hold) {
        const k = 1 - Math.exp(-dt / T.calm); for (let i = 0; i < 3; i++) this.p[i] += (home[i] * T.lean - this.p[i]) * k;
        this.C[0] = 1e-4; this.C[1] = this.C[2] = 0; // de aici, lovitura care urmează se măsoară curat
      } else this.correct(0, home.map((h, i) => h * (this.relax ? T.lean : 1) - this.p[i]), this.relax ? T.busy : T.arm);
    }
    this.past.push([t, this.p.slice()]); while (this.past.length > 2 && t - this.past[0][0] > .4) this.past.shift();
  }

  // Locul văzut de camera telefonului (WebXR). Vine cu întârziere, deci se compară cu locul de atunci, nu cu cel de acum.
  camera(p, q, t) {
    if (!this.raw || !this.turns.length || t - (this.tg ?? -9) > .25) this.orient(q, t, false);
    // întârzierea camerei se află singură: cea la care rotația văzută seamănă cel mai bine cu giroscopul
    if (this.turnCam != null && Math.hypot(...this.w) > .8) {
      const L = this.lags, c = qmul(yawq(-this.turnCam), q); let k = 1;
      for (let i = 0; i < 13; i++) { const d = qmul(qinv(c), past(this.turns, t - i * .01)); L[i] = L[i] * .97 + Math.hypot(d[0], d[1], d[2]); if (i && i < 12 && L[i] < L[k]) k = i; }
      const bend = L[k - 1] - 2 * L[k] + L[k + 1], fine = bend > 1e-9 ? Math.max(-1, Math.min(1, (L[k - 1] - L[k + 1]) / 2 / bend)) : 0;
      this.lag += ((k + fine) * .01 - this.lag) * .05;
    }
    const r = qmul(q, qinv(past(this.turns, t - this.lag))), off = 2 * Math.atan2(r[1], r[3]), turn = this.turnCam;
    this.turnCam = turn == null ? off : turn + Math.atan2(Math.sin(off - turn), Math.cos(off - turn)) * .06;
    if (turn != null) this.yaw -= this.turnCam - turn; // camera știe direcția sigur; giroscopul alunecă încet
    // camera e în colțul de sus al telefonului, nu la mijloc, unde sunt senzorii
    const eye = qmul(yawq(-this.turnCam - this.yaw), q), lens = qrot(eye, [.02, .035, 0]), w = qrot(yawq(-this.turnCam - this.yaw), p).map((c, i) => c - lens[i]), old = this.past.length ? past(this.past, t - this.lag) : this.p;
    // Mijlocul: locul de la recentrare. Dacă vede abia mai târziu, nu se mai știe unde era mâna atunci; mijlocul e media primelor două secunde.
    if (!this.zeroCam || t - this.cam > 3 && Math.hypot(...w.map((c, i) => c - this.zeroCam[i] - old[i])) > .8) { const late = t - (this.midAt || 0) > .6; this.zeroCam = w.map((c, i) => late ? c : c - old[i]); this.zeroN = late ? 1 : 99; }
    if (this.zeroN < 60) { this.zeroN++; this.zeroCam = this.zeroCam.map((c, i) => c + (w[i] - c) / this.zeroN); }
    const T = this.T; let move = w.map((c, i) => c - this.zeroCam[i] - old[i]); const gap = Math.min(.3, Math.hypot(...move));
    // senzorii tac cât merge camera: rămâne numai ce vede ea
    if (t - (this.last || -9) > .25) { const dt = Math.max(.01, Math.min(.1, t - (this.cam || t - .033))); this.camN = t - this.cam < .3 ? this.camN + 1 : 0; this.cam = t; if (Math.hypot(...move) > .3) { this.zeroCam = this.zeroCam.map((c, i) => c + move[i]); return; } for (let i = 0; i < 3; i++) { this.v[i] += (move[i] / dt - this.v[i]) * .5; this.p[i] += move[i]; } return; }
    // telefonul și-a regăsit locul în cameră și sare cu totul: salt în hartă, nu în mână
    if (t - this.cam < .2 && Math.hypot(...move) > .14) { this.zeroCam = this.zeroCam.map((c, i) => c + move[i]); move = [0, 0, 0]; }
    this.camN = t - this.cam < .3 ? this.camN + 1 : 0; this.cam = t;
    // dacă ce vede nu se potrivește cu ce simt senzorii, nu e de crezut (e întuneric sau camera e acoperită)
    this.odd = (this.odd || 0) * .95 + gap * .05;
    // corecția se aplică la momentul imaginii și se duce până în prezent
    for (const o of this.past) { const d = Math.max(0, o[0] - t + this.lag); for (let i = 0; i < 3; i++) o[1][i] += move[i] * (T.near + T.speed * d); }
    for (let i = 0; i < 3; i++) { this.p[i] += move[i] * (T.near + T.speed * this.lag); this.v[i] += move[i] * T.speed; this.b[i] -= move[i] * T.fix; }
    this.C = [1e-4, 0, 0, .01, 0, T.wander ** 2];
  }
}
// Valoarea de la momentul t dintr-un istoric [[timp, valori], ...], interpolată
function past(A, t) {
  let i = A.length - 1; while (i > 0 && A[i][0] > t) i--;
  const a = A[i], b = A[i + 1]; if (!b || t <= a[0]) return a[1];
  const k = (t - a[0]) / (b[0] - a[0]), s = a[1].length === 4 && a[1].reduce((n, c, j) => n + c * b[1][j], 0) < 0 ? -1 : 1, o = a[1].map((c, j) => c + (b[1][j] * s - c) * k);
  if (o.length < 4) return o;
  const l = Math.hypot(...o) || 1; return o.map(c => c / l);
}
