import test from "node:test";
import assert from "node:assert/strict";
import { aim, at, clearance, fly, HL, HW, R, serve, shot, TOP } from "../src/paleta/physics.js";
import { Game, HOME, judge, LEVELS, SPOT } from "../src/paleta/game.js";
import { fromAngles, heading, Pose, qmul, qrot } from "../src/paleta/pose.js";
globalThis.window = globalThis.window || {};
const { cleanCode, newCode, pack, unpack } = await import("../src/paleta/link.js");

let x = 7; const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ""} ${a} față de ${b}`);

test("mingea lăsată de la 30 cm sare la 23–26 cm, ca în regulament", () => {
  const f = fly([0, TOP + R + .3, .7, 0, 0, 0, 0, 0, 0], 1), t0 = f.E[0].t; let top = 0;
  for (let t = t0 + .02; t < f.end; t += .004) top = Math.max(top, at(f, t)[1] - TOP - R);
  assert.ok(top > .225 && top < .26, String(top));
});
test("o lovitură țintită cade unde trebuie și trece fileul, cu orice efect", () => {
  for (let i = 0; i < 200; i++) {
    const p = [rnd() - .5, .95 + rnd() * .3, 1.4 + rnd() * .3], to = [rnd() * 1.2 - .6, -.5 - rnd() * .8], w = [rnd() * 300 - 150, rnd() * 120 - 60, 0], s = shot(p, to, .3 + rnd() * .4, w), A = judge(fly([...p, ...s.v, ...w], 3), 1);
    assert.ok(A.ok, JSON.stringify(A)); near(A.x, to[0], .01); near(A.z, to[1], .01); assert.ok(clearance(p, s.v, w) >= .029);
  }
});
test("serviciul sare întâi pe masa mea, apoi pe a lui", () => {
  for (let i = 0; i < 40; i++) { const p = [-.24, .95 + rnd() * .2, 1.24], s = serve(p, [rnd() - .5, -.6 - rnd() * .5], .55 + rnd() * .2); assert.ok(s); const A = judge(fly([...p, ...s.v, 0, 0, 0], 3), 1, true); assert.ok(A.ok); assert.ok(A.z < 0 && A.z > -HL && Math.abs(A.x) < HW); }
});

// Un jucător care merge la minge; swing = cu câți m/s împinge paleta
function play(level, swing, points, seed = 3) {
  x = seed; const log = [], g = new Game({ random: rnd, on: (e, d) => { if (e === "point") log.push(d); } }); g.start(level); let p = HOME.slice();
  for (let i = 0; i < 60 * 900 && log.length < points && g.phase !== "over"; i++) {
    let to = HOME, v = 0;
    if (g.phase === "serve" && g.turn === 0) { const t = g.time - g.at; to = [SPOT[0], 1, t > .8 ? 1.2 : HOME[2]]; v = t > .8 ? 2 : 0; }
    else if (g.phase === "rally" && g.turn === 0 && g.meet) { to = [g.meet.p[0], g.meet.p[1], HOME[2] - .1]; if (g.meet.t - (g.time - g.t0) < .08) v = swing; }
    p = p.map((a, k) => a + (to[k] - a) * .25); g.setPad(p.slice(), [0, .1, -.995], [0, v * .15, -v], [0, 1, 0], [1, 0, 0]); g.update(1 / 60);
  }
  return { log, g };
}
test("cine lovește duce mingea peste fileu, cine doar ține paleta pierde", () => {
  for (const k of [0, 1, 2]) {
    const good = play(k, 2.4, 12), still = play(k, 0, 8); assert.ok(good.log.filter(d => d.rally > 3).length >= 6, LEVELS[k].name + ": schimburi prea scurte " + good.log.map(d => d.rally));
    assert.ok(still.log.every(d => d.rally < 8 && d.who === 1 || d.why !== "late"), LEVELS[k].name); assert.ok(still.log.filter(d => d.who === 1).length >= 7, LEVELS[k].name + ": paleta nemișcată nu trebuie să câștige");
  }
});
test("se joacă până la 11, la două puncte diferență, iar serviciul se schimbă la două puncte", () => {
  const g = new Game(); g.start(1); const s0 = g.server, seen = [s0];
  for (let i = 0; i < 20; i++) { g.point(i % 2, "out"); seen.push(g.server); }
  assert.deepEqual(g.score, [10, 10]); assert.equal(g.winner, null); assert.deepEqual(seen.slice(0, 8), [0, 0, 1, 1, 0, 0, 1, 1].map(v => (v + s0) % 2)); assert.notEqual(seen[19], undefined);
  const a = g.server; g.point(0, "out"); assert.equal(g.winner, null); assert.notEqual(g.server, a); g.point(1, "out"); assert.equal(g.winner, null); g.point(0, "out"); g.point(0, "out"); assert.equal(g.winner, 0); assert.deepEqual(g.score, [13, 11]);
});
test("Mediu se ține după jucător", () => { const g = new Game({ skill: .5 }); g.start(1); g.point(0, "out"); assert.ok(g.skill > .5); g.point(1, "out"); g.point(1, "out"); assert.ok(g.skill < .5); });

test("unghiurile telefonului devin rotația bună", () => {
  const up = fromAngles(0, 90, 0), flat = fromAngles(0, 0, 0); // drept în față; culcat, cu ecranul în sus
  qrot(up, [0, 1, 0]).forEach((v, i) => near(v, [0, 1, 0][i], 1e-6)); qrot(up, [0, 0, -1]).forEach((v, i) => near(v, [0, 0, -1][i], 1e-6)); qrot(flat, [0, 1, 0]).forEach((v, i) => near(v, [0, 0, -1][i], 1e-6));
  for (const a of [0, 40, 130, 250]) for (const b of [20, 60, 90, 110]) { const P = new Pose(); P.orient(fromAngles(a, b, 0), 1); P.center(); near(heading(P.q), 0, 1e-6, "direcția după recentrare"); }
});
test("mâna dusă la dreapta duce paleta la dreapta, iar mâna în repaus o lasă pe loc", () => {
  for (const sign of [1, -1]) {
    const P = new Pose(), q = fromAngles(70, 88, 0), dir = qrot(qmul([0, Math.sin(heading(q) / 2), 0, Math.cos(heading(q) / 2)], [0, 0, 0, 1]), [1, 0, 0]); P.orient(q, 0); P.center();
    const conj = [-q[0], -q[1], -q[2], q[3]], grav = qrot(conj, [0, 9.81, 0]); let t = 0;
    const run = (secs, acc) => { for (const end = t + secs; t < end; t += 1 / 60) { const a = acc(t), d = qrot(conj, dir.map(v => v * a)).map(v => v * sign); P.orient(q, t); P.move(d, d.map((v, i) => v + grav[i] * sign), t); } };
    run(.5, () => 0); const T = .4, s = t; run(T, u => .3 * 2 * Math.PI / T / T * Math.sin(2 * Math.PI * (u - s) / T)); // 30 cm în 0,4 s
    assert.ok(P.p[0] > .18 && P.p[0] < .36, `30 cm la dreapta au ieșit ${P.p[0].toFixed(2)} m`); near(P.p[1], 0, .03); near(P.p[2], 0, .03);
    P.relax = true; run(4, () => 0); near(P.p[0], 0, .06, "revine la mijloc"); near(Math.hypot(...P.v), 0, .05);
  }
});
test("pachetul cu poziția ajunge întreg", () => {
  const q = [.1, -.7, .2, .67], l = Math.hypot(...q), u = unpack(pack(70001, 12.345, q.map(v => v / l), [.123, -.4, 1.1], [3.2, -5, .01], [12, -30, 4]));
  assert.equal(u.n, 70001 & 65535); assert.equal(u.ms, 12345); q.forEach((v, i) => near(u.q[i], v / l, 1e-4)); [.123, -.4, 1.1].forEach((v, i) => near(u.p[i], v, 3e-4)); [3.2, -5, .01].forEach((v, i) => near(u.v[i], v, 1e-3)); [12, -30, 4].forEach((v, i) => near(u.w[i], v, 2e-3));
});
test("codul se poate scrie și cu litere mici și spații", () => { const c = newCode(); assert.equal(c.length, 8); assert.equal(cleanCode(` ${c.slice(0, 4).toLowerCase()} ${c.slice(4)} `), c); });
void aim;

const { find, flash, GLOWS, learn, tighten } = await import("../src/paleta/track.js"); const { Fuse } = await import("../src/paleta/fuse.js");
test("camera găsește telefonul care clipește și nu-l confundă cu restul camerei", () => {
  const W = 320, H = 240, draw = (cx, c) => { const p = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const v = X > 250 && y > 180 ? [200, 90, 40] : X < 60 ? [30, 90, 70] : [90, 75, 60], t = Math.abs(X - cx) < 9 && Math.abs(y - 120) < 16 ? c : v; for (let i = 0; i < 3; i++) p[(y * W + X) * 4 + i] = t[i] + (rnd() - .5) * 24; } return p; };
  const off = draw(150, [12, 12, 14]), on = draw(150, [250, 50, 210]), b = flash(off, on, 1, W, H); near(b.x, 150, 2); near(b.y, 120, 2);
  const M = learn(on, b.mask, b, W); assert.ok(tighten(off, M)); let last = find(on, W, H, M, null);
  for (let k = 0; k < 400; k++) { const x = 150 + 80 * Math.sin(k / 9), f = find(draw(x, [250, 50, 210]), W, H, M, last); near(f.x, x, 2); assert.ok(f.n < 900); last = f; }
  assert.equal(find(draw(150, [12, 12, 14]), W, H, M, last), null); void GLOWS;
});
test("senzorii duc paleta, camera o ține la loc", () => {
  const F = new Fuse(); F.lag = .08; const at = t => .25 * Math.sin(t * 5); let worst = 0;
  for (let i = 0; i < 1200; i++) { const t = 1 + i / 60; F.push(t, [1.25 * Math.cos(t * 5) + .15, 0, 0]); if (i % 2 === 0) F.measure(t, [at(t - .08), 0, 0], [1, 1, .2]); if (i > 300) worst = Math.max(worst, Math.abs(F.p[0] - at(t))); }
  assert.ok(worst < .05, String(worst));
});
