import test from "node:test";
import assert from "node:assert/strict";
import { Game, canBuild, inGroup, ownedBy, price, roof, wealth } from "../src/bloc/game.js";
import { GROUP, HOME, LUCK, SIZE, START, TILES } from "../src/bloc/board.js";

const seeded = seed => { let s = seed * 7919 + 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r(); return r; };
// o masă cu ceas simulat; fiecare jucător „apasă” prin aceleași mesaje ca telefonul
function table(names, seed = 1, len = 0) {
  const c = { t: 1e6, z: 0 }, rnd = seeded(seed), told = [], m = { c, told, rnd }; m.g = new Game({ now: () => c.t, rnd, publish: () => {}, tell: (i, x) => told.push([i, x]) });
  m.say = (i, x) => m.g.msg({ ...x, i, z: ++c.z });
  names.forEach(n => m.g.msg({ t: "hi", i: n, n })); m.g.S.len = len;
  m.run = ms => { for (let k = 0; k < ms; k += 100) { c.t += 100; names.forEach(n => { const p = m.g.p(n); if (p && !c.away) p.seen = c.t; }); m.g.tick(); } };
  m.until = (f, max = 200000) => { for (let k = 0; k < max && !f(); k += 100) m.run(100); assert.ok(f(), "n-a ajuns: " + JSON.stringify(m.g.S.st)); };
  return m;
}
const sane = g => {
  const S = g.S, live = S.pl.filter(p => !p.out).map(p => p.i);
  S.pl.forEach(p => { assert.ok(Number.isInteger(p.m) && p.m >= 0, `${p.n} are ${p.m}`); assert.ok(p.at >= 0 && p.at < SIZE); });
  Object.keys(S.own).forEach(t => { const [o, l, a] = S.own[t]; assert.ok(live.includes(o)); assert.ok(l >= 0 && l <= 3); assert.ok(!(a && l)); assert.ok(TILES[t].p); });
  assert.ok(S.pot >= 0);
};

test("tabla: 30 de căsuțe, șase grupe de câte trei, pățaniile au efect", () => {
  assert.equal(SIZE, 30); assert.equal(GROUP.length, 6); GROUP.forEach(g => assert.equal(g.length, 3));
  const names = TILES.filter(T => T.p).map(T => T.n); assert.equal(new Set(names).size, 21);
  TILES.filter(T => T.p).forEach(T => assert.equal(T.items.length, 3));
  LUCK.forEach(L => assert.ok(Object.keys(L).length >= 2, L.s));
});

test("o tură: zaruri, cumpărat, chirie, bani de la mama", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); const a = g.S.turn, b = a === "Ana" ? "Dan" : "Ana";
  m.say(b, { t: "roll" }); assert.equal(g.S.st.t, "roll"); g.p(a).at = 25; g.rnd = () => .5; m.say(a, { t: "roll" }); assert.equal(g.S.st.t, "dice"); assert.deepEqual([g.S.st.a, g.S.st.b], [4, 4]);
  m.until(() => g.S.st.t === "buy"); assert.equal(g.p(a).at, 3); assert.equal(g.p(a).m, START + HOME);
  const k = g.S.st.id; m.say(a, { t: "buy", x: 1, k }); assert.deepEqual(g.S.own[3], [a, 0, 0]); assert.equal(g.p(a).m, START + HOME - TILES[3].p);
  m.until(() => g.S.st.t === "roll"); assert.equal(g.S.turn, a, "dublă: mai dă o dată"); g.rnd = seeded(3); g.X.dice = [1, 2];
  g.S.turn = b; g.p(b).at = 3; g.X.dbl = 0; g.land(); assert.equal(g.S.st.t, "bill"); const sum = g.S.st.sum; assert.equal(g.S.st.rows.reduce((n, r) => n + r[1], 0), sum);
  const before = g.p(a).m; m.until(() => g.S.st.t === "paid"); assert.equal(g.p(a).m, before + sum); assert.equal(g.p(b).m, START - sum);
});

test("etajele: două din grupă dau două etaje, toată grupa dă trei", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); const S = g.S; g.p("Ana").m = 5000;
  S.own[1] = ["Ana", 0, 0]; assert.equal(roof(S, "Ana", 1), 0); m.say("Ana", { t: "build", x: 1 }); assert.equal(S.own[1][1], 0);
  S.own[2] = ["Ana", 0, 0]; for (let i = 0; i < 4; i++) m.say("Ana", { t: "build", x: 1 }); assert.equal(S.own[1][1], 2);
  S.own[3] = ["Ana", 0, 0]; m.say("Ana", { t: "build", x: 1 }); assert.equal(S.own[1][1], 3); assert.ok(!canBuild(S, "Ana", 1)); assert.ok(price(S, 1) > TILES[1].r * 10);
  m.say("Dan", { t: "sell", x: 1 }); assert.equal(S.own[1][1], 3); m.say("Ana", { t: "pawn", x: 1 }); assert.equal(S.own[1][2], 0); m.say("Ana", { t: "pawn", x: 2 }); assert.equal(S.own[2][2], 1);
});

test("aceeași apăsare sosită de mai multe ori contează o dată", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); g.S.own[1] = ["Ana", 0, 0]; g.S.own[2] = ["Ana", 0, 0];
  const x = { t: "build", x: 1, i: "Ana", z: 9e9 }; g.msg(x); g.msg(x); g.msg(x); assert.equal(g.S.own[1][1], 1); assert.equal(g.p("Ana").z, 9e9);
});

test("licitația: câștigă cine dă mai mult, cine se lasă nu mai poate", () => {
  const m = table(["Ana", "Dan", "Ema"]), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); g.S.turn = "Ana"; g.p("Ana").at = 24; g.X.dice = [1, 2]; g.land();
  m.say("Ana", { t: "buy", x: 0 }); assert.equal(g.S.st.t, "bid"); m.say("Dan", { t: "bid", x: 50 }); m.say("Ema", { t: "bid", x: 55 }); assert.equal(g.S.st.top, 50); m.say("Ema", { t: "bid", x: 90 }); m.say("Ana", { t: "fold" }); m.say("Ana", { t: "bid", x: 300 }); m.say("Dan", { t: "bid", x: 99999 });
  assert.equal(g.S.st.top, 90); m.until(() => g.S.st.t === "sold"); assert.deepEqual(g.S.own[24], ["Ema", 0, 0]); assert.equal(g.p("Ema").m, START - 90);
});

test("schimbul: doar cu acordul celuilalt, doar cu ce are fiecare", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); const S = g.S; S.own[1] = ["Ana", 0, 0]; S.own[7] = ["Dan", 1, 0];
  m.say("Ana", { t: "offer", to: "Dan", dm: 100, dt: [1], cm: 0, ct: [8] }); assert.equal(S.offers.length, 0);
  m.say("Ana", { t: "offer", to: "Dan", dm: 100, dt: [1], cm: 0, ct: [7] }); assert.equal(g.S.offers.length, 1); m.say("Ana", { t: "deal", x: g.S.offers[0].id, yes: 1 }); assert.equal(S.own[7][0], "Dan");
  m.say("Dan", { t: "deal", x: g.S.offers[0].id, yes: 1 }); assert.deepEqual([S.own[1][0], S.own[7][0], S.own[7][1]], ["Dan", "Ana", 1]); assert.deepEqual([g.p("Ana").m, g.p("Dan").m], [START - 100, START + 100]); assert.equal(g.S.offers.length, 0);
});

test("datoria: strânge bani și plătește singură; fără scăpare, faliment", () => {
  const m = table(["Ana", "Dan", "Ema"]), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); const S = g.S; S.turn = "Ana"; S.own[7] = ["Ana", 0, 0]; S.own[24] = ["Dan", 2, 0]; g.p("Ana").m = 340; g.p("Ana").at = 24; g.X.dice = [1, 2]; g.land();
  const sum = g.S.st.sum; assert.ok(sum > 340); m.until(() => g.S.st.t === "debt"); m.say("Ana", { t: "pawn", x: 7 }); if (g.S.st.t === "debt") g.p("Ana").m = sum, g.after(); assert.equal(g.S.st.t, "paid");
  m.until(() => g.S.st.t === "roll"); S.turn = "Ana"; g.p("Ana").m = 5; g.p("Ana").at = 24; g.land(); m.until(() => g.S.st.t === "debt"); assert.equal(g.S.st.can, 0); m.say("Ana", { t: "bust" }); assert.equal(g.p("Ana").out, 1); assert.equal(ownedBy(g.S, "Ana").length, 0); sane(g);
  m.until(() => g.S.turn !== "Ana"); assert.equal(g.S.ph, "play");
});

test("roboții termină orice partidă, la orice mărime de masă", () => {
  for (const [n, len, seeds] of [[2, 0, 12], [3, 0, 8], [4, 45, 8], [5, 30, 6], [8, 30, 4], [6, 0, 4]]) for (let seed = 1; seed <= seeds; seed++) {
    const m = table([], seed * 13 + n, len), { g, c } = m; g.mute = true; for (let i = 0; i < n; i++) g.S.pl.push({ i: "r" + i, n: "R" + i, k: i, m: 0, at: 0, q: 0, out: 0, free: 0, on: 1, bot: 1, z: 0 });
    g.begin(); let last = 0; for (let k = 0; k < 5e5 && g.S.ph === "play"; k++) { c.t += 100; g.tick(); if (g.S.st.id !== last) { last = g.S.st.id; sane(g); } }
    assert.equal(g.S.ph, "final", `${n} roboți, ${len} min, sămânța ${seed}`); assert.equal(g.S.rank.length, n); assert.equal(Object.keys(g.S.ti).length, n); assert.equal(new Set(Object.values(g.S.ti)).size, n);
  }
});

test("oameni care apasă la întâmplare: nimic nu se strică și nimic nu se blochează", () => {
  for (let seed = 1; seed <= 14; seed++) {
    const names = ["Ana", "Dan", "Ema", "Ion", "Lia"].slice(0, 2 + seed % 4), m = table(names, seed, seed % 3 ? 30 : 0), { rnd } = m; let { g } = m;
    m.say(names[0], { t: "start" }); const R = n => Math.floor(rnd() * n); let last = 0, since = m.c.t;
    for (let k = 0; k < 42000 && g.S.ph === "play"; k++) {
      m.run(100);
      if (rnd() < .3) { const i = names[R(names.length)], kinds = ["roll", "buy", "buy", "bid", "bid", "fold", "end", "ride", "pick", "skip", "build", "build", "build", "sell", "pawn", "redeem", "offer", "deal", "nudge", "bust", "tok", "start", "again", "drop"], t = kinds[R(kinds.length)], o = { t, x: t === "bid" ? (g.S.st.top || 0) + 10 * R(8) : t === "pick" ? names[R(names.length)] : t === "buy" || t === "skip" ? R(3) > 0 ? 1 : 0 : R(32) - 1 };
        if (t === "offer") Object.assign(o, { to: names[R(names.length)], dm: R(200), cm: R(200), dt: ownedBy(g.S, i).filter(() => rnd() < .3), ct: ownedBy(g.S, names[R(names.length)]).filter(() => rnd() < .3) });
        if (t === "deal" && g.S.offers.length) { o.x = g.S.offers[0].id; o.yes = R(2); }
        if (t !== "bust" || rnd() < .2) m.say(i, o); sane(g); }
      if (rnd() < .0006) { const j = JSON.parse(JSON.stringify({ S: g.S, X: g.X, at: m.c.t })); g = m.g = new Game(g.io, j); } // televizorul s-a reîncărcat
      if (g.S.st.id !== last) { last = g.S.st.id; since = m.c.t; } assert.ok(m.c.t - since < 240000 || g.S.st.t === "bid", "blocat la " + JSON.stringify(g.S.st));
    }
    sane(g);
  }
});

test("plecații: robotul joacă în locul lor, iar dacă pleacă toți, timpul stă", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); const id = g.S.st.id; m.c.away = true; m.run(60000); assert.equal(g.S.st.id, id);
  m.c.away = false; g.S.turn = "Ana"; g.start(); const only = () => { m.c.t += 100; g.p("Dan").seen = m.c.t; g.tick(); }; for (let k = 0; k < 700 && g.S.st.t === "roll"; k++) only(); assert.notEqual(g.S.st.t, "roll");
});

test("timpul: după expirare se mai joacă o tură întreagă, apoi se numără averile", () => {
  const m = table(["Ana", "Dan"], 5, 30), { g } = m; m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "roll"); g.X.end = m.c.t; let saw = 0; for (let k = 0; k < 20000 && g.S.ph === "play"; k++) { m.run(100); if (g.S.last) saw = 1; const p = g.S.st.p; if (g.S.st.t === "roll") m.say(p, { t: "roll" }); else if (g.S.st.t === "buy") m.say(p, { t: "buy", x: 1 }); }
  assert.equal(g.S.ph, "final"); assert.equal(saw, 1); assert.equal(g.S.rank[0].w, wealth(g.S, g.S.rank[0].i)); m.say("Dan", { t: "again" }); assert.equal(g.S.ph, "lobby"); assert.equal(g.S.pl.length, 2); assert.deepEqual(g.S.own, {});
});
