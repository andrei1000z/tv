import test from "node:test";
import assert from "node:assert/strict";
import { aim, at, clearance, fly, HL, HW, R, serve, shot, TOP } from "../src/paleta/physics.js";
import { Game, HOME, judge, LEVELS, SPOT } from "../src/paleta/game.js";
import { fromAngles, heading, Pose, qmul, qrot } from "../src/paleta/pose.js";
globalThis.window = globalThis.window || {};
const { cleanCode, gain, newCode, pack, unpack } = await import("../src/paleta/link.js"), { Fuse, Glide } = await import("../src/paleta/fuse.js"), { Body } = await import("../src/paleta/body.js"), { Hand } = await import("../src/paleta/hand.js");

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
test("cine lovește duce mingea peste fileu; cine doar ține paleta se descurcă, dar nu pe Greu", () => {
  for (const k of [0, 1, 2]) {
    const good = play(k, 2.4, 12), still = play(k, 0, 10), mine = L => L.filter(d => d.rally > 3).length; assert.ok(mine(good.log) >= 6, LEVELS[k].name + ": schimburi prea scurte " + good.log.map(d => d.rally));
    if (k < 2) assert.ok(mine(still.log) >= 5, LEVELS[k].name + ": mingea trebuie să se întoarcă și dintr-o paletă doar ținută în drum " + still.log.map(d => d.rally)); else assert.ok(still.log.filter(d => d.who === 1).length >= 8, "pe Greu, paleta nemișcată nu trebuie să câștige");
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
test("pachetul cu mișcarea ajunge întreg, iar viteza adunată rezistă la pachete pierdute", () => {
  const q = [.1, -.7, .2, .67], l = Math.hypot(...q), o = { q: q.map(v => v / l), w: [12, -30, 4], u: [-70.5, 3.25, 200.001], p: [.123, -.4, 1.1], v: [3.2, -5, .01], f: 21 }, u = unpack(pack(70001, 12.345, o));
  assert.equal(u.n, 70001 & 65535); assert.equal(u.ms, 12345); assert.equal(u.f, 21); q.forEach((v, i) => near(u.q[i], v / l, 1e-4)); o.p.forEach((v, i) => near(u.p[i], v, 3e-4)); o.v.forEach((v, i) => near(u.v[i], v, 1e-3)); o.w.forEach((v, i) => near(u.w[i], v, 2e-3));
  const d = gain(u.u, unpack(pack(70005, 12.4, { ...o, u: [-68, 3, 197.5] })).u); [2.5, -.25, -2.501].forEach((v, i) => near(d[i], v, 2e-3));
});
test("codul se poate scrie și cu litere mici și spații", () => { const c = newCode(); assert.equal(c.length, 8); assert.equal(cleanCode(` ${c.slice(0, 4).toLowerCase()} ${c.slice(4)} `), c); });
void aim;

// O mână care se mișcă, telefonul din ea și camera din fața ei. mirror = -1: camera dă imaginea în oglindă
function film({ mirror = 1, guess = 1, left = false, lag = .05, fps = 30, move, secs = 8, noise = .006 }) {
  x = 11; const F = new Fuse(guess), out = [], at = t => move(t), h = 1e-3, other = t => [(left ? .25 : -.25) + at(t)[0] * .08, -.35]; let cam = 0, ready = 0;
  for (let i = 0; i < secs * 60; i++) {
    const t = 1 + i / 60, a = at(t - h), b = at(t), c = at(t + h); F.imu(t, [0, 1, 2].map(j => (a[j] - 2 * b[j] + c[j]) / h / h + (rnd() - .5) * .2), [0, 0, 0, 1]); if (i === 5) F.center();
    if (t >= cam) { cam = t + 1 / fps; const m = at(t - lag), o = other(t - lag), see = p => ({ x: mirror * p[0] + (rnd() - .5) * noise, y: p[1] + (rnd() - .5) * noise, ok: true, w: 1 }), right = see(m), rest = see(o), swap = left !== (mirror < 0); F.see(t, swap ? [right, rest] : [rest, right]); if (!ready && F.ready) ready = t - 1; }
    out.push([t, F.p, b]);
  }
  return { F, out, ready };
}
const wave = t => { const u = Math.max(0, Math.min(1, (t - 2) / .5)), k = u * u * u * (10 - 15 * u + 6 * u * u); return [.18 * k * Math.sin((t - 2) * 6), .03 * k * Math.sin((t - 2) * 4), 0]; };
test("camera află singură dacă imaginea e în oglindă și în ce mână e telefonul", () => {
  for (const mirror of [1, -1]) for (const guess of [1, -1]) for (const left of [false, true]) {
    const { F, out, ready } = film({ mirror, guess, left, move: wave }), what = JSON.stringify({ mirror, guess, left }); assert.ok(F.ready, what); assert.equal(F.mirror, mirror, what); assert.equal(F.right, !left, what); assert.ok(ready < 2.6, what + " a durat " + ready);
    const end = out.filter(o => o[0] > 5), worst = Math.max(...end.map(o => Math.abs(o[1][0] - o[2][0]))); assert.ok(worst < .05, what + " greșește " + worst);
  }
});
test("camera prinde mâna și pe un calculator lent, la 7 imagini pe secundă", () => {
  for (const fps of [15, 10, 7]) for (const mirror of [1, -1]) { const { F, out, ready } = film({ mirror, fps, move: wave, secs: 10 }), what = `${fps} pe secundă, oglindă ${mirror}`; assert.ok(F.ready, what); assert.equal(F.mirror, mirror, what); assert.ok(ready < 4, what + " a durat " + ready); const end = out.filter(o => o[0] > 7), worst = Math.max(...end.map(o => Math.abs(o[1][0] - o[2][0]))); assert.ok(worst < .09, what + " greșește " + worst); }
});
test("o mișcare înceată, pe care senzorii n-o simt, se vede din cameră", () => {
  const J = u => { u = Math.max(0, Math.min(1, u)); return u * u * u * (10 - 15 * u + 6 * u * u); }, slow = t => { const k = 1 - J((t - 4) / .5); return [wave(t)[0] * k + .3 * J((t - 5) / 2.5), wave(t)[1] * k, 0]; }, { out } = film({ move: slow, secs: 9 }), e = out[out.length - 1]; near(e[1][0], e[2][0], .03);
});
test("un cadru în care AI-ul încurcă mâinile nu aruncă paleta", () => {
  const { F } = film({ move: wave, secs: 5 }), t = F.t, was = F.p[0], i = F.side, bad = [{ x: .6, y: .5, ok: true, w: 1 }, { x: .6, y: .5, ok: true, w: 1 }]; F.see(t, bad); near(F.p[0], was, .01); void i;
});
test("paleta stă nemișcată când mâna stă, deși camera tremură", () => {
  const { out } = film({ move: t => { const u = Math.max(0, Math.min(1, (t - 4) / .5)), k = 1 - u * u * u * (10 - 15 * u + 6 * u * u); return wave(t).map(v => v * k); }, secs: 9, noise: .02 }), rest = out.filter(o => o[0] > 7).map(o => o[1][0]); assert.ok(Math.max(...rest) - Math.min(...rest) < .015, String(Math.max(...rest) - Math.min(...rest)));
});
test("corecțiile intră lin în paletă, fără salturi", () => {
  const g = new Glide(); g.step(1 / 60, [0, 0, 0], [0, 0, 0]); let was = 0, v = 0, top = 0; for (let i = 0; i < 60; i++) { const p = g.step(1 / 60, [.2, 0, 0], [0, 0, 0])[0], n = (p - was) * 60; top = Math.max(top, Math.abs(n - v)); v = n; was = p; } near(was, .2, .002); assert.ok(top < .75, String(top));
});
test("mâinile ies în metri, oricât de departe stă omul", () => {
  for (const far of [.8, 1.5, 2.5]) {
    const W = 640, H = 360, f = .77 * W / far, l = new Float32Array(132), w = new Float32Array(99), put = (i, X, Y) => { l.set([.5 - X * f / W, .5 - Y * f / H, 0, 1], i * 4); w.set([-X, -Y, 0], i * 3); };
    put(11, -.18, .3); put(12, .18, .3); put(13, -.2, 0); put(14, .25, .05); put(23, -.12, -.2); put(24, .12, -.2); for (const i of [15, 17, 19, 21]) put(i, -.22, -.1); for (const i of [16, 18, 20, 22]) put(i, .3, .2);
    const [a, b] = new Body().read(l, w, W, H); near(b.x, .3, .01); near(b.y, .2, .01); near(a.x, -.22, .01); assert.ok(b.ok);
  }
});
// Un telefon ținut nemișcat: n pachete, apoi unde e paleta. see(i) = camera lui vede
const still = { w: [0, 0, 0], u: [0, 0, 0], p: [0, 0, 0], v: [0, 0, 0], f: 0 }, turned = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
function run(H, n, at, each = () => {}) { let h; for (let i = 0; i < n; i++) { const t = 1000 + i * 16; H.packet(unpack(pack(i, t / 1000, { ...still, q: [0, 0, 0, 1], ...at(i) })), t + 5); h = H.pose(t + 6, .016, false); each(h, i); } return h; }
// primul pachet e ținut drept: așa se face recentrarea
const hold = (q, n = 60) => run(new Hand(1), n, i => ({ q: i ? q : [0, 0, 0, 1] }));
test("când camera telefonului nu mai vede, paleta trece lin la unghi și înapoi, fără salt", () => {
  const H = new Hand(1), q = turned(0, 1, 0, -.4); let was = null, top = 0; const by = new Set(), places = [];
  run(H, 560, i => ({ q, p: [-.2, 0, 0], f: i < 90 || i > 400 ? 16 : 0 }), (h, i) => { by.add(H.by); if (i > 60 && was != null) top = Math.max(top, Math.abs(h.p[0] - was)); was = h.p[0]; if (i === 85 || i === 395 || i === 555) places.push(was); });
  assert.deepEqual([...by], ["lens", "none"]); assert.ok(top < .06, "cel mai mare pas între două cadre: " + top); near(places[0], -.34, .02, "după cameră"); assert.ok(places[1] > .5, "după unghi " + places[1]); near(places[2], -.34, .03, "iar după cameră");
});
test("o clipă de orbire a camerei telefonului nu mută paleta", () => { const H = new Hand(1), xs = []; run(H, 200, i => ({ q: turned(0, 1, 0, -.4), p: [-.2, 0, 0], f: i > 100 && i < 125 ? 0 : 16 }), h => xs.push(h.p[0])); near(Math.max(...xs.slice(80)), Math.min(...xs.slice(80)), .002); assert.equal(H.by, "lens"); });
test("fără nicio cameră, paleta merge unde îndrepți telefonul", () => {
  const mid = hold([0, 0, 0, 1]).p; near(mid[0], 0, 1e-3); near(mid[1], HOME[1], 1e-3);
  assert.ok(hold(turned(0, 1, 0, -.5)).p[0] > .6, "întors la dreapta"); assert.ok(hold(turned(0, 1, 0, .5)).p[0] < -.6, "întors la stânga"); assert.ok(hold(turned(0, 0, 1, -.6)).p[0] > .5, "aplecat la dreapta");
  assert.ok(hold(turned(1, 0, 0, .4)).p[1] > HOME[1] + .2, "ridicat"); assert.ok(hold(turned(1, 0, 0, -.4)).p[1] < HOME[1] - .1, "coborât");
});
test("ținut puțin pe spate la recentrare, telefonul ține paleta tot la mijloc și cu fața dreaptă", () => { const q = turned(1, 0, 0, .35), H = new Hand(1), h = run(H, 60, () => ({ q })), a = qrot(h.aim, [0, 0, -1]); near(h.p[1], HOME[1], .02); near(a[1], 0, .01); });
test("aceeași poziție dă același loc oricât ai ține-o, fără să alunece", () => { const q = turned(0, 1, 0, -.4), a = hold(q, 80).p, b = hold(q, 4000).p; a.forEach((v, i) => near(v, b[i], 1e-3)); });
test("o rotație completă nu face paleta să sară", () => {
  for (const ax of [[0, 1, 0], [0, 0, 1], [1, 0, 0]]) { let was = null, top = 0; run(new Hand(1), 400, i => ({ q: turned(...ax, i * .0314) }), h => { if (was) top = Math.max(top, Math.hypot(...h.p.map((v, k) => v - was[k]))); was = h.p; }); assert.ok(top < .09, ax + " " + top); }
});
test("în margine, paleta trimite mingea spre masă, nu afară", () => { const a = qrot(hold(turned(0, 1, 0, -.6)).aim, [0, 0, -1]); assert.ok(Math.abs(Math.atan2(a[0], -a[2])) < .25); });
test("busola ține giroscopul pe direcție și nu se sperie de o săritură a acului", () => {
  const Y = a => turned(0, 1, 0, a), go = (north, drift, jump) => { const P = new Pose(); let e = 0; for (let i = 0; i < 60 * 300; i++) { const t = 1 + i / 60, real = .4 * Math.sin(t * .8); P.orient(Y(real + t * drift), t); if (!i) P.center(); if (north && i % 6 === 0) P.north(Y(real + 1 + (jump && t > 90 ? .5 : 0)), t); e = Math.abs(heading(P.q) - real + .4 * Math.sin(.8)) * 57.3; } return e; };
  assert.ok(go(false, .0006) > 9); assert.ok(go(true, .0006) < 2, "cu busolă " + go(true, .0006)); assert.ok(go(true, .0006, true) < 3, "cu săritură " + go(true, .0006, true));
});
test("camera telefonului care prinde abia mai târziu ia mijlocul din primele secunde", () => {
  const P = new Pose(), q = fromAngles(30, 88, 0); let t = 5; for (let i = 0; i < 200; i++) { t += 1 / 60; P.orient(q, t); if (i === 20) P.center(); } for (let i = 0; i < 300; i++) { t += 1 / 30; P.camera([1.5 + .25 * Math.sin(i / 6), 1, 0], q, t); } assert.ok(P.sees); let m = 0; for (let i = 300; i < 338; i++) { t += 1 / 30; P.camera([1.5 + .25 * Math.sin(i / 6), 1, 0], q, t); m = Math.max(m, Math.hypot(...P.p)); } assert.ok(m > .2 && m < .32, "cât se depărtează de mijloc: " + m);
});
test("camera telefonului ține singură paleta și dacă senzorii tac", () => {
  const P = new Pose(), q = fromAngles(30, 88, 0); for (let i = 0; i < 80; i++) { if (i === 20) P.center(); P.camera([.2 * Math.sin(i / 12), 1, 0], q, 5 + i / 30); } assert.ok(P.sees); const s = P.state; assert.equal(s.f & 16, 16); near(Math.hypot(...s.p), .2 * Math.abs(Math.sin(79 / 12) - Math.sin(20 / 12)), .02); assert.ok(Math.hypot(...s.v) < .6);
});
