// Meciul: cine servește, cine a greșit, botul și paleta jucătorului. Fără desen și fără sunet, ca să poată fi testat singur.
import { at, clearance, collide, fly, serve, shot, stroke, HL, HW, NET, R, TOP } from "./physics.js";

// help, slack, wide, edge: vezi stroke() din physics.js. magnet = cât se întinde paleta singură spre minge, în metri.
const EASY = { rate: .84, push: 0, help: 1.2, slack: 1.1, wide: .55, edge: 9, magnet: .75, grip: .16, ring: 1, early: .3, late: .17,
  bot: { react: .26, speed: 1.45, T: [.66, .78], wide: .28, deep: [.74, 1], spin: 20, err: .09, stretch: .42, clever: 0 } };
const HARD = { rate: 1, push: 3.2, help: .22, slack: .48, wide: 1, edge: 1.6, magnet: .22, grip: .125, ring: 0, early: .15, late: .09,
  bot: { react: .16, speed: 2.8, T: [.37, .53], wide: .6, deep: [.62, 1.22], spin: 130, err: .022, stretch: .3, clever: .7 } };
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : typeof a === "object" ? Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n], k)])) : a + (b - a) * k;
// Mediu stă între cele două și se mută după fiecare punct, ca meciul să rămână strâns
export const LEVELS = [{ id: "usor", name: "Ușor", ...EASY }, { id: "mediu", name: "Mediu", adapts: true }, { id: "greu", name: "Greu", ...HARD }];
const fit = k => ({ ...LEVELS[1], ...mix(EASY, HARD, k), edge: 3.4 - 1.8 * k });
export const HOME = [0, TOP + .24, 1.62], BOT = [0, TOP + .25, -1.66], SPOT = [-.24, TOP + R, 1.24];
// mingea stă pe muchia de sus a paletei botului
const CROWN = .188, HOP = .4, BEAT = 2 * Math.sqrt(2 * HOP / 9.81), FRONT = [0, 0, 1];

const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Citește un drum după regulament. side = partea celui care a lovit (1 jucătorul, -1 botul)
export function judge(path, side, isServe) {
  const E = path.E; let i = 0, clip = false;
  const next = () => { while (E[i] && E[i].type === "clip") { clip = true; i++; } return E[i++]; };
  let e = next();
  if (isServe) { if (!e || e.type !== "table" || e.side !== side) return { ok: false, t: e ? e.t : path.end, why: e && e.type === "net" ? "net" : "out" }; e = next(); }
  if (!e) return { ok: false, t: path.end, why: "out" };
  if (e.type === "table" && e.side === -side) { const f = next(); return { ok: true, t: e.t, end: f ? f.t : path.end, x: e.x, z: e.z, clip }; }
  return { ok: false, t: e.t, why: e.type === "net" || clip ? "net" : e.type === "table" ? "net" : "out" };
}

export class Game {
  // skill: 0 = ca pe Ușor, 1 = ca pe Greu; contează doar pe Mediu
  constructor({ on = () => {}, random = Math.random, skill = .4 } = {}) {
    this.on = on; this.rnd = random; this.skill = skill;
    this.pad = { p: HOME.slice(), n: [0, 0, -1], v: [0, 0, 0], up: [0, 1, 0], side: [1, 0, 0] };
    this.pull = [0, 0, 0]; this.pullV = [0, 0, 0];
    this.bot = { p: BOT.slice(), n: FRONT.slice(), keys: null, mood: "calm", moodUntil: 0 };
    this.ball = { s: [BOT[0], BOT[1], BOT[2], 0, 0, 0, 0, 0, 0], show: true };
    this.fix = [0, 0, 0]; this.peak = [];
    this.setLevel(1); this.time = 0; this.freeze = 0; this.matches = 0; this.score = [0, 0]; this.rally = 0; this.best = 0; this.top = 0;
    this.phase = "idle"; this.at = 0;
  }
  setLevel(k) { const L = LEVELS[k] || LEVELS[1]; this.level = LEVELS.indexOf(L); this.L = L.adapts ? fit(this.skill) : L; }
  start(k) {
    if (k != null) this.setLevel(k);
    this.score = [0, 0]; this.best = 0; this.top = 0; this.first = this.matches++ % 2; this.winner = null;
    this.on("start"); this.setServe();
  }
  idle() { this.phase = "idle"; this.at = this.time; this.path = null; this.bot.keys = null; }
  // 0 = jucătorul, 1 = botul
  get server() { const [a, b] = this.score, n = a + b; return (this.first + (a >= 10 && b >= 10 ? n : n >> 1)) % 2; }
  setServe() {
    this.phase = "serve"; this.at = this.time; this.path = null; this.rally = 0; this.turn = this.server; this.beat = -1; this.peak = [];
    this.bot.keys = null; this.bot.toss = null; this.bot.from = null;
    this.on("serve", { who: this.turn });
  }
  mood(m, s) { this.bot.mood = m; this.bot.moodUntil = this.time + s; }

  // Paleta vine de la telefon: loc, normală, viteză, în lumea jocului
  setPad(p, n, v, up, side) { this.pad = { p, n, v, up, side }; }
  get reach() { const p = this.pad.p, m = this.pull; return [p[0] + m[0], p[1] + m[1], p[2] + m[2]]; }

  // Viteza cu care lovește: vârful din ultimele clipe, ca o lovitură dată puțin prea devreme să nu se piardă
  swing() {
    const now = this.real || 0, L = this.L; let best = this.pad.v, top = -1;
    for (const k of this.peak) { const w = Math.max(0, 1 - (now - k.t) / L.early), s = Math.hypot(...k.v) * w; if (s > top) { top = s; best = k.v.map(a => a * Math.min(1, w + .25)); } }
    return top > Math.hypot(...this.pad.v) ? best : this.pad.v;
  }

  launch(who, p, v, w, isServe) {
    this.path = fly([p[0], p[1], p[2], ...v, ...w], 6); this.t0 = this.time; this.seen = 0; this.turn = 1 - who;
    this.law = judge(this.path, who ? -1 : 1, isServe); this.hitter = who; this.phase = "rally"; this.caught = false;
    if (who === 0) this.plan(); else this.bot.plan = null;
  }

  update(dt) {
    dt = Math.min(dt, .05); this.real = (this.real || 0) + dt;
    this.peak.push({ t: this.real, v: this.pad.v }); while (this.peak.length && this.real - this.peak[0].t > this.L.early) this.peak.shift();
    let g = dt * this.L.rate;
    if (this.freeze > 0) { const f = Math.min(this.freeze, dt); this.freeze -= f; g *= 1 - .92 * f / dt; }
    for (let left = g; left > 1e-6;) { const h = Math.min(left, 1 / 120); left -= h; this.time += h; this.tick(h, dt * h / g); }
    for (let i = 0; i < 3; i++) this.fix[i] *= Math.exp(-dt / .035);
    if (this.bot.mood !== "calm" && this.time > this.bot.moodUntil) this.bot.mood = "calm";
  }

  tick(h, real) {
    const t = this.time - this.at;
    if (this.phase === "idle") { this.juggle(t); this.magnet(null, real); }
    else if (this.phase === "serve") this.turn ? this.botServe(t, real) : this.myServe(t, real);
    else if (this.phase === "rally") this.fly(real);
    else if (this.phase === "point" || this.phase === "over") {
      this.follow(); this.moveBot(); this.magnet(null, real);
      if (this.phase === "point" && t > 1.35) { if (this.winner != null) this.finish(); else this.setServe(); }
      else if (this.phase === "over" && t > 2.6 && !this.again) { this.again = true; this.on("again"); }
      if (this.again && this.phase === "over") this.myServe(t - 2.6, real);
    }
  }

  // Cât așteaptă, botul jonglează cu mingea pe muchia de sus
  juggle(t) {
    const H = .26, T = 2 * Math.sqrt(2 * H / 9.81), k = Math.floor(t / T), u = t / T - k, dip = Math.exp(-u * 10) + Math.exp(-(1 - u) * 14);
    if (k !== this.hop) { this.hop = k; if (k > 0) this.on("juggle"); }
    const x = .16 * Math.sin(t * .5), z = -1.5;
    this.bot.p = [x, BOT[1] - .012 + .022 * dip, z]; this.bot.n = norm([.16 * Math.sin(t * .8) - .22, .04, 1]);
    this.ball.s = [x, BOT[1] + CROWN + 4 * H * u * (1 - u), z, 0, 0, 0, 0, 0, 0];
  }

  // Jucătorul servește: mingea sare pe loc, în fața lui, până o lovește
  myServe(t, real) {
    if (t < 0) return;
    const k = Math.floor(t / BEAT + .5), u = t / BEAT + .5 - k, y = SPOT[1] + 4 * HOP * u * (1 - u), b = [SPOT[0], y, SPOT[2], 0, 4 * HOP * (1 - 2 * u) / BEAT, 0, 0, 0, 0];
    if (k !== this.beat) { if (this.beat >= 0) this.on("bounce", { x: b[0], z: b[2], v: 1.6, side: 1, serve: true }); this.beat = k; }
    this.ball.s = b; this.moveBot();
    const v = this.swing(), fast = smooth((-v[2] - .35) / 1.1), near = Math.max(fast, smooth(1 - (this.pad.p[2] - SPOT[2] - .06) / .34));
    this.magnet([b[0], Math.max(b[1], TOP + .1), b[2]], real, near, fast, 1);
    const c = this.reach, gap = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (t > .25 && c[2] - b[2] < .05 + Math.max(0, -v[2]) * .025 && c[2] - b[2] > -.5 && -v[2] > .45 && gap < this.L.grip + .12) {
      if (this.phase === "over") { this.again = false; this.start(); this.phase = "serve"; this.turn = 0; this.first = 0; }
      this.contact(b, v, true);
    }
  }

  botServe(t, real) {
    this.magnet(null, real);
    const B = this.bot, t1 = .7, t2 = t1 + .56, T = this.at;
    if (!B.toss) {
      const x = (this.rnd() - .5) * .5; B.toss = [x, TOP + .25, -1.5];
      B.keys = [{ t: this.time, p: B.p.slice(), n: B.n.slice() }, { t: T + .42, p: [x, TOP + .21, -1.58], n: FRONT }, { t: T + t1 - .1, p: [x, TOP + .18, -1.58], n: FRONT }, { t: T + t1 + .06, p: [x, TOP + .24, -1.6], n: FRONT }, { t: T + t2 - .14, p: [x - .04, TOP + .27, -1.76], n: norm([0, .25, 1]) }, { t: T + t2, p: [x, TOP + .25, -1.525], n: FRONT, v: [0, -.2, 2.2] }, { t: T + t2 + .2, p: [x + .03, TOP + .23, -1.34], n: norm([0, -.1, 1]) }, { t: T + t2 + .65, p: BOT.slice(), n: FRONT }];
    }
    this.moveBot();
    const c = B.toss, top = [B.p[0], B.p[1] + CROWN, B.p[2]], land = smooth(t / .42);
    if (t < t1) { if (!B.from) B.from = this.ball.s.slice(0, 3); this.ball.s = [...[0, 1, 2].map(i => lerp(B.from[i], top[i], land) + (i === 1 ? .5 * land * (1 - land) : 0)), 0, 0, 0, 0, 0, 0]; B.up = top; }
    else { const u = (t - t1) / (t2 - t1), a = B.up, up = 4.905 * (t2 - t1) ** 2; this.ball.s = [lerp(a[0], c[0], u), lerp(a[1], c[1], u) + up * u * (1 - u), lerp(a[2], c[2], u), 0, 0, 0, 0, 0, 0]; }
    if (t >= t2) {
      const b = this.L.bot, w = [(this.rnd() - .3) * b.spin * .5, (this.rnd() - .5) * b.spin * .6, 0];
      let s = null;
      for (let i = 0; i < 6 && !s; i++) s = serve(c, [(this.rnd() * 2 - 1) * b.wide * .8, lerp(.62, 1.02, this.rnd())], lerp(b.T[0], b.T[1], this.rnd()), w);
      this.hit(1, c, s ? s.v : shot(c, [0, .9], .6, w).v, w, { serve: true, power: .2 });
    }
  }

  fly(real) {
    const t = this.follow();
    this.moveBot();
    if (this.turn === 0) {
      const A = this.law;
      if (A.ok && !this.caught) {
        // unde întâlnește mingea planul paletei, după ce a sărit pe masă
        const from = A.t + .05, z = this.pad.p[2]; let when = null, b;
        for (let u = Math.max(t, from); u < A.end; u += 1 / 120) { b = at(this.path, u); if (b[2] >= z - .02 || u + 1 / 120 >= A.end) { when = u; break; } }
        this.meet = when == null ? null : { t: when, p: b.slice(0, 3) };
        if (when != null) {
          const left = (when - t) / this.L.rate;
          this.magnet(b, real, smooth(1 - (left - .03) / .42));
          const c = this.reach, s = this.ball.s, v = this.swing(), ahead = .03 + Math.max(0, -v[2]) * .022;
          if (t >= from && s[2] >= c[2] - ahead && s[2] < c[2] + .3) {
            const gap = Math.hypot(s[0] - c[0], s[1] - c[1]);
            if (gap < this.L.grip) return this.contact(s, v, false);
            if (s[2] > c[2] + .06) this.caught = true; // a trecut pe lângă
          }
        } else this.magnet(null, real);
      } else this.magnet(null, real);
    } else {
      this.magnet(null, real);
      // o lovitură care abia începe când mingea atinge paleta mai adună putere câteva clipe
      if (this.late && this.time - this.late.t < this.L.late) {
        const v = this.pad.v, gain = -v[2] + this.late.v[2];
        if (gain > (this.weak ? .3 : .9)) { const o = this.late; this.late = { ...o, v }; const s = at(this.path, t); this.fire([s[0], s[1], s[2], ...o.b.slice(3)], v, o.serve, true); return; }
      }
      const P = this.bot.plan;
      if (P && P.go && t >= P.t) { this.bot.plan = null; return this.botHit(P); }
    }
    this.referee(t);
  }

  referee(t) {
    const A = this.law, over = A.ok ? A.end : A.t;
    if (this.phase !== "rally" || t < over) return;
    const loser = A.ok ? this.turn : this.hitter;
    this.point(1 - loser, A.ok ? (this.turn === 0 ? "late" : "winner") : A.why);
  }

  // Mută mingea pe drumul ei și anunță săriturile
  follow() {
    const t = this.time - this.t0;
    if (!this.path) return t;
    this.ball.s = at(this.path, t, this.ball.s);
    while (this.path.E[this.seen] && this.path.E[this.seen].t <= t) { const e = this.path.E[this.seen++]; this.on(e.type === "table" ? "bounce" : e.type, e); }
    return t;
  }

  // Atinge mingea cu paleta jucătorului
  contact(b, v, isServe) {
    const c = this.reach, P = this.pad, d = [b[0] - c[0], b[1] - c[1], b[2] - c[2]];
    const mark = [d[0] * P.side[0] + d[1] * P.side[1] + d[2] * P.side[2], d[0] * P.up[0] + d[1] * P.up[1] + d[2] * P.up[2]];
    this.late = { t: this.time, v, b: b.slice(), serve: isServe };
    this.fire(b, v, isServe, false, mark);
  }
  fire(b, v, isServe, again, mark) {
    const s = b.slice(), lift = isServe ? Math.max(0, TOP + .17 - s[1]) : 0;
    s[1] += lift; this.fix = [0, -lift, 0];
    const r = stroke(s, this.pad.n, v, this.L, isServe);
    this.tilt = r.off; this.weak = !!r.weak; this.flat = Math.abs(this.pad.n[2]) < .5;
    if (!again) this.rally++;
    const kmh = Math.hypot(...r.v) * 3.6; this.top = Math.max(this.top, kmh);
    if (r.power > .72 && !again) this.freeze = .05;
    this.launch(0, s, r.v, r.w, r.serve);
    this.on("hit", { who: 0, power: r.power, kmh, p: b.slice(0, 3), mark, again, rally: this.rally });
  }

  hit(who, p, v, w, o = {}) {
    this.rally++;
    this.launch(who, p, v, w, o.serve);
    this.on("hit", { who, power: o.power || 0, kmh: Math.hypot(...v) * 3.6, p: p.slice(0, 3), rally: this.rally });
  }

  // Botul se uită la minge și hotărăște de unde o ia, dacă ajunge la ea
  plan() {
    const A = this.law, b = this.L.bot, B = this.bot, now = this.time, P = { go: false }; B.plan = P;
    const home = B.p.slice();
    if (!A.ok) { const s = at(this.path, Math.min(A.t, .5)); B.keys = [{ t: now, p: home, n: B.n.slice() }, { t: now + b.react, p: home, n: B.n.slice() }, { t: now + .6, p: [clamp(s[0], -.7, .7) * .5, BOT[1], BOT[2]], n: FRONT }]; return; }
    let best = null, near = null;
    for (let t = A.t + .07; t < Math.min(A.end - .02, A.t + .85); t += 1 / 60) {
      const s = at(this.path, t); if (s[2] < -3.1) break;
      const p = [s[0], s[1], s[2]], need = dist(p, home) / Math.max(.05, t - b.react), cost = Math.abs(s[1] - TOP - .25) * 2 + Math.max(0, s[2] + 1.4) * 1.3 + Math.max(0, -1.9 - s[2]) * .5 + Math.max(0, need / b.speed - .55) * 1.2;
      const o = { t, p, s, need, cost };
      if (!near || need < near.need) near = o;
      if (need <= b.speed && s[1] > TOP - .12 && (!best || cost < best.cost)) best = o;
    }
    const c = best || near;
    if (!c) return;
    const hard = clamp(.55 * (c.need / b.speed) ** 2 + .3 * clamp((Math.hypot(c.s[3], c.s[4], c.s[5]) - 4) / 6, 0, 1) + .25 * clamp(Math.hypot(c.s[6], c.s[7], c.s[8]) / 200, 0, 1), 0, 1);
    Object.assign(P, { go: !!best, t: c.t, p: c.p, s: c.s, hard });
    const T = this.t0 + c.t, go = Math.min(now + b.react * .7, T - .1);
    let to = c.p;
    if (!best) { const k = clamp(b.speed * Math.max(.05, c.t - b.react) / Math.max(.01, dist(c.p, home)), 0, .93); to = home.map((a, i) => lerp(a, c.p[i], k)); this.mood("wow", 1.2); }
    const face = norm([-c.p[0] * .3, .04, 1]), back = Math.max(go + .05, T - .15);
    B.keys = [{ t: now, p: home, n: B.n.slice() }, { t: go, p: home, n: B.n.slice() }, { t: back, p: [to[0] - face[0] * .2, to[1] - .03, to[2] - .2], n: norm([face[0], .25, 1]) }, { t: T, p: [to[0], to[1], to[2] - .025], n: face, v: [0, .5, 2.4] }, { t: T + .16, p: [to[0] * .96, to[1] + .06, to[2] + .2], n: norm([face[0], -.25, 1]) }, { t: T + .62, p: BOT.slice(), n: FRONT }];
    if (hard > .55) this.mood("focus", c.t + .2);
  }

  botHit(P) {
    const b = this.L.bot, r = this.rnd, p = P.p, high = p[1] - TOP > .34 && p[2] > -2.1;
    const wrong = r() < b.err + b.stretch * P.hard ** 1.6;
    // pe greu caută colțul liber
    const open = -Math.sign(this.pad.p[0] || r() - .5), x = r() < b.clever ? open * b.wide * (.55 + .45 * r()) : (r() * 2 - 1) * b.wide;
    let T = lerp(b.T[0], b.T[1], r()), power = 1 - (T - .36) / .42, out = null;
    if (high && r() < b.clever + .15) { T = Math.max(.3, b.T[0] * .68); power = .9; }
    const w = [(r() - .2) * b.spin, (r() - .5) * b.spin * .7, 0];
    if (wrong) {
      const k = r();
      if (k < .5) { const a = aimLow(p, [x, .8], Math.min(T, .5), w); if (a) out = a; }
      if (!out) { const far = k < .82, to = far ? [x, HL + .06 + .3 * r()] : [Math.sign(x || 1) * (HW + .05 + .18 * r()), 1]; out = shot(p, to, T, w).v; }
    } else {
      for (let i = 0; i < 8; i++) {
        const to = [clamp(x + (r() - .5) * .1, -.66, .66), lerp(b.deep[0], b.deep[1], r())], s = shot(p, to, T, w, .025);
        out = s.v;
        // să ajungă la jucător la o înălțime bună de lovit
        const f = fly([...p, ...s.v, ...w], 1.8), A = judge(f, -1); let y = null;
        for (let t = A.t; A.ok && t < A.end; t += 1 / 60) { const q = at(f, t); if (q[2] >= 1.5) { y = q[1] - TOP; break; } }
        if (A.ok && y != null && y > .07 && y < .62) break;
      }
    }
    this.hit(1, p, out, w, { power: clamp(power, 0, 1) });
  }

  // Paleta botului urmează câteva puncte în timp, cu viteză continuă
  moveBot() {
    const B = this.bot, K = B.keys, t = this.time;
    if (this.phase === "over" && !K) {
      const s = t - this.at, won = this.winner === 1, hop = Math.abs(Math.sin(s * 5.2)) * Math.max(0, 1 - s / 3.2) * .16, down = smooth(s / 1.1), to = won ? [.1 * Math.sin(s * 2.6), BOT[1] + hop, BOT[2]] : [0, BOT[1] - .07 * down, BOT[2]];
      B.p = B.p.map((a, i) => lerp(a, to[i], .12)); B.n = norm(won ? [.18 * Math.sin(s * 2.6), 0, 1] : [0, -.42 * down, 1]); B.lean = lerp(B.lean || 0, won ? .22 * Math.sin(s * 5.2) * Math.max(0, 1 - s / 3.2) : .3 * down, .12); return;
    }
    B.lean = (B.lean || 0) * .9;
    if (!K) { const k = 1 - Math.exp(-.06), s = this.time; B.p = B.p.map((a, i) => lerp(a, BOT[i] + (i === 1 ? .012 * Math.sin(s * 2.2) : i === 0 ? .03 * Math.sin(s * 1.1) : 0), k)); B.n = norm(B.n.map((a, i) => lerp(a, FRONT[i], k))); return; }
    let i = 0; while (i < K.length - 1 && t > K[i + 1].t) i++;
    if (i >= K.length - 1) { B.p = K[K.length - 1].p.slice(); B.n = K[K.length - 1].n.slice(); B.keys = null; return; }
    const a = K[i], b = K[i + 1], T = Math.max(1e-3, b.t - a.t), u = clamp((t - a.t) / T, 0, 1), u2 = u * u, u3 = u2 * u;
    const slope = (j, c) => { const k = K[j]; if (k.v) return k.v[c]; if (j === 0 || j === K.length - 1) return 0; const q = K[j - 1], r = K[j + 1]; return q.p[c] === k.p[c] ? 0 : (r.p[c] - q.p[c]) / Math.max(.05, r.t - q.t); };
    B.p = [0, 1, 2].map(c => (2 * u3 - 3 * u2 + 1) * a.p[c] + (u3 - 2 * u2 + u) * T * slope(i, c) + (-2 * u3 + 3 * u2) * b.p[c] + (u3 - u2) * T * slope(i + 1, c));
    B.n = norm(a.n.map((v, c) => lerp(v, b.n[c], smooth(u))));
  }

  // Paleta se întinde puțin spre minge. Resort amortizat critic, ca să nu se vadă.
  // slack = cât greșește urmărirea de acum: cu atât se întinde mai mult
  magnet(b, real, k = 0, lunge, far) {
    const p = this.pad.p, lim = far || this.L.magnet + (this.slack || 0); let to = [0, 0, 0];
    if (b && k > 0) {
      const d = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(d[0], d[1]), f = l > lim ? lim / l : 1;
      to = [d[0] * f * k, d[1] * f * k, lunge == null ? clamp(b[2] - p[2], 0, .35) * k : clamp(b[2] - p[2], -.42, 0) * lunge];
    }
    const w = b && k > 0 ? 34 : 9;
    for (let i = 0; i < 3; i++) { const a = w * w * (to[i] - this.pull[i]) - 2 * w * this.pullV[i]; this.pullV[i] += a * real; this.pull[i] += this.pullV[i] * real; }
  }

  point(who, why) {
    this.score[who]++; this.best = Math.max(this.best, this.rally); this.phase = "point"; this.at = this.time; this.late = null;
    const [a, b] = this.score, done = Math.max(a, b) >= 11 && Math.abs(a - b) >= 2;
    this.winner = done ? (a > b ? 0 : 1) : null;
    if (this.level === 1) { this.skill = clamp(this.skill + (who ? -.07 : .06), 0, .95); this.setLevel(1); }
    this.mood(who ? "happy" : this.rally > 7 ? "wow" : "sad", 1.5);
    this.on("point", { who, why, rally: this.rally, tilt: who ? this.tilt : 0, weak: !!who && this.weak && this.hitter === 0, flat: this.flat, last: done });
  }
  finish() { this.phase = "over"; this.at = this.time; this.again = false; this.beat = -1; this.mood(this.winner ? "happy" : "sad", 99); this.on("over", { who: this.winner }); }
}

// O minge care se oprește în fileu, la câțiva centimetri sub bandă
function aimLow(p, to, T, w) {
  for (let k = 0; k < 14; k++) { const s = shot(p, to, T, w, -9).v, c = clearance(p, s, w); if (c < -.015 && c > -.09) return s; T *= c >= -.015 ? .93 : 1.04; }
  return null;
}
export { NET, collide };
