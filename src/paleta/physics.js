// Mingea: gravitație, aer, efect, masă, fileu, podea. Metri și secunde.
// Axele: x spre dreapta, y în sus, z spre jucător. Masa are mijlocul în origine.
export const TOP = .76, HW = .7625, HL = 1.37, NET = .1525, R = .02, G = 9.81, WALL = -3.3;
export const DT = 1 / 240;
const DRAG = .11, LIFT = .0042, N = 9;
// starea mingii: [x, y, z, vx, vy, vz, wx, wy, wz]

function push(s, h) {
  const v = Math.hypot(s[3], s[4], s[5]);
  const ax = -DRAG * v * s[3] + LIFT * (s[7] * s[5] - s[8] * s[4]);
  const ay = -DRAG * v * s[4] + LIFT * (s[8] * s[3] - s[6] * s[5]) - G;
  const az = -DRAG * v * s[5] + LIFT * (s[6] * s[4] - s[7] * s[3]);
  s[0] += s[3] * h + ax * h * h / 2; s[1] += s[4] * h + ay * h * h / 2; s[2] += s[5] * h + az * h * h / 2;
  s[3] += ax * h; s[4] += ay * h; s[5] += az * h;
}

// Săritura pe o suprafață orizontală: frecarea schimbă viteză pe efect și invers
function bounce(s, e, mu) {
  const vn = Math.abs(s[4]), ux = s[3] + R * s[8], uz = s[5] - R * s[6], u = Math.hypot(ux, uz);
  if (u > 1e-6) {
    const j = Math.min(mu * (1 + e) * vn, .4 * u), jx = -j * ux / u, jz = -j * uz / u;
    s[3] += jx; s[5] += jz; s[6] -= 1.5 / R * jz; s[8] += 1.5 / R * jx;
  }
  s[4] = vn * e;
}

// Zborul întreg, de la starea dată: drumul la fiecare 1/240 s și ce a atins pe parcurs
export function fly(from, max = 4, stop) {
  const n = Math.ceil(max / DT), P = new Float32Array((n + 1) * N), E = [], s = Array.from(from), q = new Array(N);
  P.set(s, 0);
  let i = 1;
  for (; i <= n; i++) {
    for (let k = 0; k < N; k++) q[k] = s[k];
    push(s, DT);
    // fileul
    if (q[2] * s[2] < 0) {
      const f = q[2] / (q[2] - s[2]), y = q[1] + (s[1] - q[1]) * f, x = q[0] + (s[0] - q[0]) * f, top = TOP + NET;
      if (Math.abs(x) < HW + .15 && y < top + R * .8 && y > TOP - .05) {
        const side = Math.sign(q[2]);
        if (y > top - R * .5) { s[3] *= .8; s[4] = Math.abs(s[4]) * .25 + .75; s[5] *= .5; s[6] *= .3; E.push({ t: (i - 1 + f) * DT, type: "clip", x, z: 0 }); }
        else { s[0] = x; s[1] = y; s[2] = side * (R + .004); s[3] *= .25; s[4] *= .25; s[5] *= -.1; s[6] = s[7] = s[8] = 0; E.push({ t: (i - 1 + f) * DT, type: "net", x, z: 0 }); }
      }
    }
    // masa
    const h = TOP + R;
    if (s[1] < h && q[1] >= h && s[4] < 0) {
      const f = (q[1] - h) / (q[1] - s[1]), x = q[0] + (s[0] - q[0]) * f, z = q[2] + (s[2] - q[2]) * f;
      if (Math.abs(x) <= HW + .012 && Math.abs(z) <= HL + .012) {
        const hit = -s[4];
        bounce(s, .93 - Math.min(.1, hit * .012), .22);
        const r = (1 - f) * DT;
        s[0] = x + s[3] * r; s[1] = h + s[4] * r; s[2] = z + s[5] * r;
        E.push({ t: (i - 1 + f) * DT, type: "table", x, z, side: Math.sign(z) || 1, v: hit });
      }
    }
    // podeaua și peretele
    if (s[1] < R && s[4] < 0) {
      const hit = -s[4];
      if (hit > .25) { bounce(s, .72, .3); E.push({ t: i * DT, type: "floor", x: s[0], z: s[2], v: hit }); }
      else { s[4] = 0; s[3] *= .996; s[5] *= .996; }
      s[1] = R;
    }
    if (s[2] < WALL + R && s[5] < 0) { s[5] *= -.55; s[2] = WALL + R; }
    P.set(s, i * N);
    if (stop && stop(s, E)) { i++; break; }
  }
  return { P, E, n: Math.min(i, n + 1), end: (Math.min(i, n + 1) - 1) * DT };
}

// Starea mingii la momentul t de pe un drum
export function at(path, t, out = new Array(N)) {
  const u = Math.max(0, Math.min(path.n - 1, t / DT)), i = Math.min(path.n - 2, Math.floor(u)), f = u - i, a = i * N, P = path.P;
  for (let k = 0; k < N; k++) out[k] = P[a + k] + (P[a + N + k] - P[a + k]) * f;
  return out;
}

// Unde ajunge după T secunde, fără să atingă nimic
function free(s, T) {
  const n = Math.max(1, Math.round(T / DT)), h = T / n;
  for (let i = 0; i < n; i++) push(s, h);
  return s;
}

// Viteza de plecare ca mingea să fie în punctul dat după T secunde
export function aim(p, to, T, w) {
  let vx = (to[0] - p[0]) / T, vy = (to[1] - p[1]) / T + G * T / 2, vz = (to[2] - p[2]) / T;
  for (let k = 0; k < 8; k++) {
    const q = free([p[0], p[1], p[2], vx, vy, vz, w[0], w[1], w[2]], T), a = to[0] - q[0], b = to[1] - q[1], c = to[2] - q[2];
    vx += a / T; vy += b / T; vz += c / T;
    if (Math.abs(a) + Math.abs(b) + Math.abs(c) < 5e-4) break;
  }
  return [vx, vy, vz];
}

// Cu cât trece peste fileu (marginea de jos a mingii față de bandă)
export function clearance(p, v, w) {
  const s = [p[0], p[1], p[2], v[0], v[1], v[2], w[0], w[1], w[2]], side = Math.sign(p[2]);
  for (let i = 0; i < 400; i++) { if (s[2] * side <= 0) return s[1] - R - TOP - NET; push(s, DT); }
  return -1;
}

// Lovitură care cade în țintă și trece peste fileu cu cel puțin gap; dacă nu se poate atât de repede, zboară mai lung
export function shot(p, to, T, w, gap = .03) {
  let v = aim(p, [to[0], TOP + R, to[1]], T, w);
  for (let k = 0; k < 24 && clearance(p, v, w) < gap; k++) { T *= 1.05; v = aim(p, [to[0], TOP + R, to[1]], T, w); }
  return { v, T };
}

// Serviciul: întâi pe masa celui care servește, apoi dincolo de fileu, în țintă
export function serve(p, to, speed, w = [0, 0, 0]) {
  const side = Math.sign(p[2]), h = TOP + R;
  let best = null;
  const attempt = (z1, t1) => {
    const k = (p[2] - side * z1) / (p[2] - to[1]), x1 = p[0] + (to[0] - p[0]) * k, v = aim(p, [x1, h, side * z1], t1, w);
    const f = fly([p[0], p[1], p[2], ...v, ...w], 1.6, (s, E) => E.length > 1 || s[1] < .5), a = f.E[0], b = f.E[1];
    if (!a || !b || a.type !== "table" || a.side !== side || b.type !== "table" || b.side === side) return;
    let gap = 1;
    for (let i = 1; i < f.n; i++) if (f.P[i * N + 2] * side <= 0) { gap = f.P[i * N + 1] - R - TOP - NET; break; }
    if (gap < .015) return;
    const cost = Math.abs(b.z - to[1]) * 3 + Math.abs(b.x - to[0]) + Math.abs(b.t - speed) * 1.6 + Math.max(0, .05 - gap) * 4;
    if (!best || cost < best.cost) best = { cost, v, z1, t1, x: b.x, z: b.z, t: b.t };
  };
  for (let z1 = .35; z1 <= 1.16; z1 += .1) for (let t1 = .045; t1 <= .36; t1 += .025) attempt(z1, t1);
  if (!best) return null;
  for (let r = .05; r > .004; r /= 2) { const { z1, t1 } = best; for (const [a, b] of [[r, 0], [-r, 0], [0, r / 3], [0, -r / 3], [r, r / 3], [-r, -r / 3]]) if (t1 + b > .03) attempt(z1 + a, t1 + b); }
  return best;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Ciocnirea curată dintre minge și paletă: cauciucul împinge și prinde mingea, de aici efectul
export function collide(b, n, v) {
  const rel = [b[3] - v[0], b[4] - v[1], b[5] - v[2]], w = [b[6], b[7], b[8]];
  if (dot(rel, n) > 0) n = [-n[0], -n[1], -n[2]];
  const vn = dot(rel, n), c = cross(w, [-R * n[0], -R * n[1], -R * n[2]]);
  const u = [0, 1, 2].map(i => rel[i] - vn * n[i] + c[i]), J = u.map(a => -.52 * a), t = cross(n, J);
  return { n, v: [0, 1, 2].map(i => b[3 + i] - 1.78 * vn * n[i] + J[i]), w: [0, 1, 2].map(i => w[i] - 1.5 / R * t[i]) };
}

const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
// Trece prin zero neschimbat și se așază lin la limită
const soft = (a, lim) => lim * Math.tanh(a / lim);

// Ce iese din lovitura jucătorului. Pornește de la ciocnirea adevărată, apoi o aduce spre masă cât permite nivelul.
// L: help = cât îndreaptă paleta, slack = cât poți greși unghiul fără să pierzi mingea, wide = cât de tare contează direcția,
// push = cât de repede trebuie să plece mingea ca să treacă fileul; cu 0, și o paletă doar ținută în drum o trimite înapoi, încet
export function stroke(b, n, v, L, isServe) {
  const hx = unit([n[0], n[1], n[2]]);
  let m = dot([b[3] - v[0], b[4] - v[1], b[5] - v[2]], hx) > 0 ? hx.map(a => -a) : hx;
  m = unit([m[0], m[1] + L.help * .12, m[2] - L.help]);
  const raw = collide(b, m, v), p = [b[0], b[1], b[2]];
  const ahead = Math.max(.6, -raw.v[2]), flat = Math.hypot(raw.v[0], raw.v[2]);
  const w = raw.w.map(a => soft(a, 200));
  if (!isServe && ahead < L.push) return { v: [raw.v[0] * .6, Math.min(raw.v[1], 1.1), -Math.min(ahead, 1.8)], w, power: 0, T: 1, off: 0, weak: true };
  // direcția: unde ar duce-o linia dreaptă până în adâncimea mesei
  const deep = .74 + .4 * clamp((ahead - 3) / 7, 0, 1), to = [0, -deep];
  const line = p[0] * .35 + raw.v[0] / Math.max(ahead, 2.6) * (p[2] + deep) * L.wide;
  to[0] = soft(line, HW * .86);
  const lost = Math.abs(line) - HW * L.edge;
  if (lost > 0) to[0] = Math.sign(line) * Math.min(HW + lost * .6, 1.6);
  const power = clamp((Math.max(ahead, flat * .9) - 2.6) / 8.4, 0, 1);
  if (isServe) {
    const s = serve(p, [clamp(to[0], -.62, .62), -(.62 + .5 * power)], .78 - .22 * power, w.map(a => a * .35));
    if (s) return { v: s.v, w: w.map(a => a * .35), power, T: s.t, serve: true };
  }
  const dist = Math.hypot(p[2] + deep, p[0] - to[0]), lift = Math.atan2(raw.v[1], Math.max(.5, flat));
  let T = dist / (3.7 + 7.3 * power);
  T *= 1 + .3 * clamp(lift - .35, 0, 1);
  const r = shot(p, to, clamp(T, .22, .8), w, .035 + .05 * (1 - power));
  // unghi greșit peste îngăduință: mingea pleacă prea sus sau prea jos
  const want = Math.atan2(r.v[1], Math.hypot(r.v[0], r.v[2])), off = lift - want, over = Math.sign(off) * Math.max(0, Math.abs(off) - L.slack);
  if (over) {
    const a = clamp(want + over * .55, -1.2, 1.35), s = Math.hypot(...r.v), h = Math.hypot(r.v[0], r.v[2]) || 1, c = Math.cos(a) * s;
    r.v = [r.v[0] / h * c, Math.sin(a) * s, r.v[2] / h * c];
  }
  return { v: r.v, w, power, T: r.T, off: over };
}
