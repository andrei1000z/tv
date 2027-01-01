import test from "node:test";
import assert from "node:assert/strict";
import { Game, bare, canPawn, mates, nextUp, ownedBy, price, supply } from "../src/bloc/game.js";
import { BAIL, CELL, DECKS, FACTS, GROUP, GROUPS, HOME, HOTELS, HOUSES, POT, RAILS, SETS, SIZE, START, TILES, TOP, UTILS, PARK } from "../src/bloc/board.js";
import { ICONS } from "../src/bloc/icons.js";
const CTRL = TILES.findIndex(T => T.t === "control");

const seeded = seed => { let s = seed * 7919 + 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r(); return r; };
// o masă cu ceas simulat; fiecare jucător „apasă” prin aceleași mesaje ca telefonul
function table(names, seed = 1, len = 0) {
  const c = { t: 1e6, z: 0 }, rnd = seeded(seed), told = [], m = { c, told, rnd }; m.g = new Game({ now: () => c.t, rnd, publish: () => {}, tell: (i, x) => told.push([i, x]) });
  m.say = (i, x) => m.g.msg({ ...x, i, z: ++c.z });
  names.forEach(n => m.g.msg({ t: "hi", i: n, n })); m.g.S.len = len;
  m.run = ms => { for (let k = 0; k < ms; k += 100) { c.t += 100; names.forEach(n => { const p = m.g.p(n); if (p && !c.away) p.seen = c.t; }); m.g.tick(); } };
  m.until = (f, max = 200000) => { for (let k = 0; k < max && !f(); k += 100) m.run(100); assert.ok(f(), "n-a ajuns: " + JSON.stringify(m.g.S.st)); };
  // pornește jocul cu Ana la rând și zaruri hotărâte dinainte
  m.go = () => { m.say(names[0], { t: "start" }); m.until(() => m.g.S.st.t === "roll"); m.g.S.turn = names[0]; m.g.X.first = names[0]; m.g.start(); };
  m.dice = (...v) => { const q = v.map(x => (x - .5) / 6); m.g.rnd = () => q.length ? q.shift() : m.rnd(); };
  m.put = (i, at, a, b) => { const g = m.g; g.S.turn = i; g.X.dbl = 0; g.X.cell = 0; g.X.dice = [a || 1, b || 2]; g.p(i).at = at; g.land(); };
  return m;
}
const sane = g => {
  const S = g.S, live = S.pl.filter(p => !p.out).map(p => p.i);
  S.pl.forEach(p => { assert.ok(Number.isInteger(p.m) && p.m >= 0, `${p.n} are ${p.m}`); assert.ok(p.at >= 0 && p.at < SIZE); assert.ok(p.c >= 0 && p.q >= 0 && p.q <= 3); });
  Object.keys(S.own).forEach(t => { const [o, l, a] = S.own[t]; assert.ok(live.includes(o)); assert.ok(l >= 0 && l <= TOP); assert.ok(!(a && l)); assert.ok(TILES[t].p); });
  // casele cresc uniform și doar în grupe întregi, neamanetate
  GROUP.forEach((ts, g) => { const l = ts.map(t => S.own[t] ? S.own[t][1] : 0), top = Math.max(...l); if (top) { assert.ok(ts.every(t => S.own[t] && S.own[t][0] === S.own[ts[0]][0]), "case fără grupă întreagă"); assert.ok(top - Math.min(...l) <= 1, "case neuniforme " + l); } });
  assert.ok(S.pot >= 0); const l = Object.values(S.own).map(o => o[1]); assert.ok(l.filter(x => x === TOP).length <= HOTELS, "prea multe hoteluri");
};

test("tabla: 40 de căsuțe, 22 de cartiere în opt grupe, legături, facturi, cărți", () => {
  assert.equal(SIZE, 40); assert.deepEqual(GROUP.map(g => g.length), [2, 3, 3, 3, 3, 3, 3, 2]); assert.equal(RAILS.length, 4); assert.equal(UTILS.length, 2); assert.equal(SETS.length, 10);
  assert.equal(TILES[CELL].t, "jail"); assert.equal(TILES[PARK].t, "park"); assert.equal(TILES[CTRL].t, "control");
  const buy = TILES.filter(T => T.p); assert.equal(buy.length, 28); assert.equal(new Set(buy.map(T => T.n)).size, 28); buy.forEach(T => { assert.equal(T.p % 2, 0); assert.ok(FACTS[T.id] && FACTS[T.id].length < 66, "fără poveste: " + T.n); }); assert.equal(Object.keys(FACTS).length, 28);
  TILES.filter(T => T.r).forEach(T => { assert.equal(T.r.length, TOP + 1); T.r.forEach((x, i) => assert.ok(!i || x > T.r[i - 1] * 1.1, T.n)); }); GROUPS.forEach(g => assert.equal(g.f % 2, 0));
  TILES.forEach(T => assert.ok(T.t === "hood" || ICONS[T.id], "fără pictogramă: " + T.n)); DECKS.forEach(d => { assert.ok(d.length >= 16); d.forEach(L => assert.ok(Object.keys(L).length >= 2, L.s)); }); assert.equal(new Set(DECKS.flat().map(L => L.s)).size, DECKS.flat().length);
});

test("cine începe: aruncă toți deodată, la egalitate mai aruncă doar cei din frunte", () => {
  const m = table(["Ana", "Dan", "Ema"]), { g } = m; m.say("Dan", { t: "start" }); m.until(() => g.S.st.t === "first"); assert.equal(g.S.turn, null); const T = (i, a, b) => { m.dice(a, b); m.say(i, { t: "roll", k: g.S.st.id }); };
  T("Ana", 6, 3); T("Ana", 6, 6); assert.deepEqual(g.S.st.r, { Ana: [6, 3] }, "o singură aruncare de fiecare"); T("Dan", 1, 1); T("Ema", 5, 4); m.until(() => g.S.st.n === 1); assert.deepEqual(g.S.st.in, ["Ana", "Ema"]); T("Dan", 6, 6); assert.deepEqual(g.S.st.r, {});
  T("Ema", 6, 2); T("Ana", 2, 2); m.until(() => g.S.st.t === "begins"); assert.equal(g.S.turn, "Ema"); m.until(() => g.S.st.t === "roll"); assert.equal(g.S.st.p, "Ema"); assert.equal(g.S.round, 1); g.X.dbl = 0; g.X.dice = [1, 2]; g.next(); assert.equal(g.S.turn, "Ana"); assert.equal(g.S.round, 1); g.next(); g.next(); assert.equal(g.S.turn, "Ema"); assert.equal(g.S.round, 2, "tura se numără de la cine a început");
  const n = table(["Ana", "Dan"]); n.say("Ana", { t: "start" }); n.until(() => n.g.S.st.t === "roll", 60000); // cine uită să arunce nu ține jocul pe loc
});

test("startul rapid: câte două proprietăți plătite, fără grupă întreagă din prima", () => {
  for (let seed = 1; seed < 60; seed++) {
    const names = ["Ana", "Dan", "Ema", "Ion", "Lia", "Gina", "Radu", "Vlad"].slice(0, 2 + seed % 7), m = table(names, seed), { g } = m; m.say("Ana", { t: "qk", x: 1 }); assert.equal(g.S.qk, 1); m.say("Ana", { t: "start" }); m.until(() => g.S.st.t === "gift"); assert.equal(Object.keys(g.S.own).length, names.length * 2);
    names.forEach(i => { const own = ownedBy(g.S, i); assert.equal(own.length, 2); assert.equal(g.p(i).m, START - own.reduce((s, t) => s + TILES[t].p, 0)); assert.ok(!own.some(t => mates(t).every(x => own.includes(x))), "grupă întreagă " + own); }); m.until(() => g.S.st.t === "roll", 90000); sane(g);
  }
  const m = table(["Ana", "Dan"]); m.g.S.qk = 1; m.go(); m.g.finish(); m.say("Ana", { t: "again" }); assert.equal(m.g.S.qk, 1, "regula rămâne pentru jocul următor");
});

test("banca are 32 de case și 12 hoteluri: când se termină, aștepți", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); const S = g.S, B = (i, t) => m.say(i, { t: "build", x: t }); g.p("Ana").m = g.p("Dan").m = 20000; assert.deepEqual(supply(S), [HOUSES, HOTELS]);
  [0, 1, 2, 3].forEach(k => GROUP[k].forEach(t => { S.own[t] = ["Ana", 0, 0]; })); [4, 5].forEach(k => GROUP[k].forEach(t => { S.own[t] = ["Dan", 0, 0]; })); for (let k = 0; k < 4; k++) [1, 2].forEach(x => m.say("Ana", { t: "raise", x })); assert.deepEqual(supply(S), [8, 12]);
  m.say("Dan", { t: "raise", x: 4 }); m.say("Dan", { t: "raise", x: 4 }); assert.deepEqual(supply(S), [2, 12]); assert.ok(S.news.some(n => n.t === "few")); assert.equal(nextUp(S, 5).length, 2); m.say("Dan", { t: "raise", x: 5 }); assert.deepEqual(GROUP[5].map(t => S.own[t][1]), [1, 1, 0], "atâtea câte au mai rămas"); assert.deepEqual(supply(S), [0, 12]); assert.ok(S.news.some(n => n.t === "dry"));
  const d = g.p("Dan").m; B("Dan", GROUP[5][2]); B("Ana", GROUP[3][0]); assert.equal(g.p("Dan").m, d); assert.equal(S.own[GROUP[3][0]][1], 0); B("Ana", GROUP[1][0]); assert.equal(S.own[GROUP[1][0]][1], TOP, "hotelul se poate, și eliberează patru case"); assert.deepEqual(supply(S), [4, 11]); assert.ok(g.S.news.some(n => n.t === "wet"));
  B("Dan", GROUP[5][2]); assert.equal(S.own[GROUP[5][2]][1], 1); for (let k = 0; k < 3; k++) m.say("Dan", { t: "raise", x: 5 }); assert.deepEqual(supply(S), [0, 11]); m.say("Ana", { t: "sell", x: GROUP[1][0] }); assert.equal(S.own[GROUP[1][0]][1], 4, "de vândut se poate oricând"); sane(g);
});

test("când n-ai ce sau cu ce mai ridica, jocul merge singur mai departe", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); const S = g.S; S.own[1] = ["Ana", 0, 0]; S.own[3] = ["Ana", 0, 0]; g.p("Ana").m = 130; g.p("Ana").at = 0; g.X.dice = [1, 2]; g.X.dbl = 0; g.done(); assert.equal(g.S.st.t, "more"); m.run(4000); assert.equal(g.S.st.t, "more", "cât are bani, așteaptă"); m.say("Ana", { t: "raise", x: 0 }); assert.equal(g.p("Ana").m, 30); m.run(2000); assert.notEqual(g.S.st.t, "more");
});

test("o tură: zaruri, cumpărat, dublă, chirie plătită de pe telefon, bani de la Start", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); m.say("Dan", { t: "roll" }); assert.equal(g.S.st.t, "roll"); g.p("Ana").at = 35; m.dice(4, 4); m.say("Ana", { t: "roll" }); assert.deepEqual([g.S.st.a, g.S.st.b], [4, 4]);
  m.until(() => g.S.st.t === "buy"); assert.equal(g.p("Ana").at, 3); assert.equal(g.p("Ana").m, START + HOME); m.say("Ana", { t: "buy", x: 1, k: g.S.st.id }); assert.deepEqual(g.S.own[3], ["Ana", 0, 0]);
  m.until(() => g.S.st.t === "roll"); assert.equal(g.S.turn, "Ana", "dublă: mai dă o dată"); assert.equal(g.S.st.again, 1);
  const a = g.p("Ana").m; m.put("Dan", 3); assert.equal(g.S.st.t, "bill"); assert.equal(g.S.st.sum, 5);
  m.say("Ana", { t: "pay", k: g.S.st.id }); assert.equal(g.S.st.t, "bill", "nu plătește altcineva"); m.say("Dan", { t: "pay", k: g.S.st.id }); assert.equal(g.S.st.t, "paid"); assert.equal(g.p("Ana").m, a + 5); assert.equal(g.p("Dan").m, START - 5);
  m.put("Dan", 3); m.until(() => g.S.st.t === "paid", 9000); // dacă uită, se plătește singur
});

test("chiria: grupă întreagă dublează, casele, legăturile, facturile, amanetul", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); const S = g.S; S.own[1] = ["Ana", 0, 0]; assert.equal(price(S, 1), 4); S.own[3] = ["Ana", 0, 0]; assert.equal(price(S, 1), 8); S.own[1][1] = 2; assert.equal(price(S, 1), TILES[1].r[2]); assert.equal(price(S, 3), 10);
  S.own[5] = ["Ana", 0, 0]; assert.equal(price(S, 5), 25); S.own[15] = ["Ana", 0, 0]; S.own[25] = ["Ana", 0, 0]; assert.equal(price(S, 5), 100); S.own[35] = ["Ana", 0, 0]; assert.equal(price(S, 35), 200);
  S.own[11] = ["Ana", 0, 0]; m.put("Dan", 11, 3, 4); assert.equal(g.S.st.sum, 28); S.own[28] = ["Ana", 0, 0]; m.put("Dan", 28, 3, 4); assert.equal(g.S.st.sum, 70);
  S.own[5][2] = 1; m.put("Dan", 5); assert.equal(g.S.st.t, "idle"); m.put("Ana", 15); assert.equal(g.S.st.t, "mine");
});

test("casele: doar cu toată grupa, pe rând, cu tot cu hotel; vinzi tot pe rând", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); const S = g.S, B = t => m.say("Ana", { t: "build", x: t }); g.p("Ana").m = 9000;
  S.own[6] = ["Ana", 0, 0]; S.own[8] = ["Ana", 0, 0]; B(6); assert.equal(S.own[6][1], 0); S.own[9] = ["Dan", 0, 0]; B(6); assert.equal(S.own[6][1], 0); S.own[9] = ["Ana", 0, 1]; B(6); assert.equal(S.own[6][1], 0, "grupă cu amanet");
  S.own[9][2] = 0; B(6); B(6); assert.equal(S.own[6][1], 1, "pe rând"); B(8); B(9); B(6); assert.equal(S.own[6][1], 2); assert.ok(!canPawn(S, "Ana", 8)); assert.ok(!bare(S, 9));
  m.say("Ana", { t: "sell", x: 8 }); assert.equal(S.own[8][1], 1, "se vinde întâi cel mai înalt"); m.say("Ana", { t: "sell", x: 6 }); assert.equal(S.own[6][1], 1);
  for (let k = 0; k < 9; k++) m.say("Ana", { t: "raise", x: 1 }); assert.deepEqual([6, 8, 9].map(t => S.own[t][1]), [5, 5, 5]); assert.equal(price(S, 9), 640); const spent = 9000 - g.p("Ana").m; assert.equal(spent, 15 * 60 + 30, "15 case plus jumătatea pierdută la vânzare"); sane(g);
});

test("închisoarea: trei duble, plată, carte, dublă și trei încercări", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); g.X.dbl = 2; m.dice(3, 3); m.say("Ana", { t: "roll" }); m.until(() => g.S.st.t === "sent"); assert.equal(g.p("Ana").at, CELL); assert.equal(g.p("Ana").q, 3); const money = g.p("Ana").m;
  m.until(() => g.S.st.t === "roll" && g.S.turn === "Dan"); const jail = () => { g.S.turn = "Ana"; g.p("Ana").at = CELL; g.p("Ana").q = 3; g.start(); assert.equal(g.S.st.t, "jail"); };
  jail(); m.say("Ana", { t: "bail", x: "card" }); assert.equal(g.S.st.t, "jail", "n-are carte"); m.say("Ana", { t: "bail", x: "pay" }); assert.equal(g.p("Ana").m, money - BAIL); m.until(() => g.S.st.t === "roll"); assert.equal(g.p("Ana").q, 0);
  jail(); g.p("Ana").c = 1; m.say("Ana", { t: "bail", x: "card" }); assert.equal(g.p("Ana").c, 0); m.until(() => g.S.st.t === "roll");
  jail(); m.dice(1, 1); m.say("Ana", { t: "bail", x: "dice" }); m.until(() => g.S.st.t === "move"); assert.equal(g.p("Ana").at, CELL + 2); assert.equal(g.p("Ana").q, 0); m.until(() => g.S.st.t === "buy"); m.say("Ana", { t: "buy", x: 1 }); m.until(() => g.S.st.t === "roll"); assert.equal(g.S.turn, "Dan", "dubla din închisoare nu mai dă o tură");
  jail(); const q = g.p("Ana").m; for (let k = 2; k >= 1; k--) { m.dice(1, 2); m.say("Ana", { t: "bail", x: "dice" }); m.until(() => g.S.st.t === "stay"); assert.equal(g.p("Ana").q, k); g.S.turn = "Ana"; g.start(); }
  m.dice(1, 2); m.say("Ana", { t: "bail", x: "dice" }); m.until(() => g.S.st.t === "move"); assert.equal(g.p("Ana").m, q - BAIL, "a treia oară plătește și pleacă"); assert.equal(g.p("Ana").at, CELL + 3);
  m.put("Ana", CTRL); m.until(() => g.S.st.t === "sent"); assert.equal(g.p("Ana").q, 3);
});

test("parcarea strânge taxele; fără regula asta, nu", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); m.put("Ana", 4); m.say("Ana", { t: "pay" }); assert.equal(g.S.pot, POT + 200); m.put("Dan", PARK); assert.equal(g.p("Dan").m, START + POT + 200); assert.equal(g.S.pot, POT);
  g.S.pk = 0; m.put("Ana", 38); m.say("Ana", { t: "pay" }); assert.equal(g.S.pot, POT); const d = g.p("Dan").m; m.put("Dan", PARK); assert.equal(g.p("Dan").m, d); assert.equal(g.S.st.sum, 0);
});

test("aceeași apăsare sosită de mai multe ori contează o dată", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); g.S.own[1] = ["Ana", 0, 0]; g.S.own[3] = ["Ana", 0, 0];
  const x = { t: "raise", x: 0, i: "Ana", z: 9e9 }; g.msg(x); g.msg(x); g.msg(x); assert.equal(g.S.own[1][1], 1); assert.equal(g.p("Ana").z, 9e9);
});

test("licitația: câștigă cine dă mai mult, cine se lasă nu mai poate, grupa întregită se anunță", () => {
  const m = table(["Ana", "Dan", "Ema"]), { g } = m; m.go(); g.S.own[37] = ["Ema", 0, 0]; m.put("Ana", 39);
  m.say("Ana", { t: "buy", x: 0 }); assert.equal(g.S.st.t, "bid"); m.say("Dan", { t: "bid", x: 50 }); m.say("Ema", { t: "bid", x: 55 }); assert.equal(g.S.st.top, 50); m.say("Ema", { t: "bid", x: 90 }); m.say("Ana", { t: "fold" }); m.say("Ana", { t: "bid", x: 300 }); m.say("Dan", { t: "bid", x: 99999 });
  assert.equal(g.S.st.top, 90); m.until(() => g.S.st.t === "sold"); assert.deepEqual(g.S.own[39], ["Ema", 0, 0]); assert.equal(g.p("Ema").m, START - 90); assert.ok(g.S.news.some(n => n.t === "set" && n.p === "Ema" && n.g === 7));
  m.put("Ana", 1); m.say("Ana", { t: "buy", x: 0 }); ["Ana", "Dan", "Ema"].forEach(i => m.say(i, { t: "fold" })); m.until(() => g.S.st.t === "nobody"); assert.ok(!g.S.own[1]);
});

test("schimbul: cu acordul celuilalt, doar cu ce are fiecare, nu din grupe cu case", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); const S = g.S; S.own[1] = ["Ana", 0, 0]; S.own[3] = ["Dan", 0, 0]; S.own[5] = ["Dan", 0, 1]; g.p("Dan").c = 1;
  m.say("Ana", { t: "offer", to: "Dan", dm: 99999, dt: [], cm: 0, ct: [3] }); assert.equal(S.offers.length, 0); m.say("Ana", { t: "offer", to: "Dan", dm: 10, dt: [5], cm: 0, ct: [3] }); assert.equal(S.offers.length, 0); m.say("Ana", { t: "offer", to: "Dan", dm: 10, dc: 1, dt: [], cm: 0, ct: [3] }); assert.equal(S.offers.length, 0);
  m.say("Ana", { t: "offer", to: "Dan", dm: 300, dt: [], cm: 0, ct: [3, 5], cc: 1 }); assert.equal(g.S.offers.length, 1); const o = g.S.offers[0]; m.say("Ana", { t: "deal", x: o.id, yes: 1 }); assert.equal(g.S.offers.length, 1, "nu-și acceptă singur oferta");
  m.say("Dan", { t: "deal", x: o.id, yes: 1 }); assert.deepEqual([S.own[3][0], S.own[5]], ["Ana", ["Ana", 0, 1]]); assert.equal(g.p("Ana").m, START - 300); assert.equal(g.p("Dan").m, START + 300); assert.deepEqual([g.p("Ana").c, g.p("Dan").c], [1, 0]); assert.ok(g.S.news.some(n => n.t === "set" && n.p === "Ana"));
  m.say("Ana", { t: "raise", x: 0 }); m.say("Dan", { t: "offer", to: "Ana", dm: 900, dt: [], cm: 0, ct: [1] }); assert.equal(g.S.offers.length, 0, "grupa are case");
  m.say("Ana", { t: "offer", to: "Dan", dm: 20, dt: [5], cm: 0, ct: [] }); assert.equal(g.S.offers.length, 1); m.run(95000); assert.equal(g.S.offers.length, 0, "oferta fără răspuns expiră");
});

test("datoria: vinde și amanetează până ajunge; altfel dă faliment și celălalt ia tot", () => {
  const m = table(["Ana", "Dan", "Ema"]), { g } = m; m.go(); const S = g.S; S.own[39] = ["Ana", 0, 0]; S.own[37] = ["Ana", 0, 0]; S.own[39][1] = S.own[37][1] = 1; S.own[1] = ["Dan", 0, 0]; S.own[5] = ["Dan", 0, 0]; g.p("Dan").m = 120; g.p("Dan").c = 1;
  m.put("Dan", 39); assert.equal(S.st.sum, 210); m.say("Dan", { t: "pay" }); assert.equal(g.S.st.t, "debt"); assert.equal(g.S.st.can, 1); m.say("Dan", { t: "pawn", x: 5 }); assert.equal(g.S.st.t, "paid"); assert.equal(g.p("Dan").m, 10); assert.equal(g.p("Ana").m, START + 210);
  S.own[39][1] = 5; S.own[37][1] = 4; m.put("Dan", 39); m.say("Dan", { t: "pay" }); assert.equal(g.S.st.can, 0); m.say("Dan", { t: "bust" }); assert.equal(g.S.st.t, "bust"); assert.equal(g.p("Dan").out, 1); assert.deepEqual(S.own[5], ["Ana", 0, 1]); assert.deepEqual(S.own[1], ["Ana", 0, 0]); assert.equal(g.p("Ana").c, 1); assert.equal(g.p("Ana").m, START + 220);
  m.until(() => g.S.st.t === "roll"); assert.notEqual(g.S.turn, "Dan"); S.own[3] = ["Ema", 0, 0]; g.p("Ema").m = 5; m.put("Ema", 4); m.say("Ema", { t: "pay" }); m.say("Ema", { t: "bust" }); assert.ok(!S.own[3], "ce datorai băncii se întoarce la vânzare"); m.until(() => g.S.ph === "final"); assert.equal(g.S.rank[0].i, "Ana"); assert.equal(g.S.rank[1].i, "Ema");
});

test("toate cărțile au efect și nu strică jocul", () => {
  for (const d of [0, 1]) DECKS[d].forEach((L, c) => {
    const m = table(["Ana", "Dan", "Ema"], c + 1), { g } = m; m.go(); const S = g.S; [1, 3, 5, 11].forEach(t => { S.own[t] = ["Ana", 0, 0]; }); S.own[1][1] = 1; S.own[3][1] = 1; S.own[21] = ["Dan", 0, 0];
    g.X.deck[d] = [c]; m.put("Ana", d ? 7 : 2); assert.equal(g.S.st.t, "card"); assert.equal(g.S.st.c, c); const before = JSON.stringify([S.pl.map(p => [p.m, p.at, p.c]), S.own]); m.until(() => g.S.st.t !== "card"); m.until(() => ["roll", "more", "buy", "pick", "jail", "bill"].includes(g.S.st.t));
    if (g.S.st.t === "pick") m.say("Ana", { t: "pick", x: "Dan" }); assert.notEqual(JSON.stringify([S.pl.map(p => [p.m, p.at, p.c]), S.own]), before, L.s); m.run(60000); sane(g);
  });
});

test("timpul: la final de timp mai e o tură întreagă, apoi averile; oricine poate cere finalul", () => {
  const m = table(["Ana", "Dan"], 5, 30), { g } = m; g.S.pl.forEach(p => { p.bot = 1; }); g.S.pl.push({ i: "x", n: "X", k: 7, m: 0, at: 0, q: 0, out: 0, c: 0, on: 1, z: 0 }); g.begin(); m.say("x", { t: "roll" });
  let last = 0; for (let k = 0; k < 90 * 600 && g.S.ph === "play"; k++) { m.c.t += 100; g.p("x") && (g.p("x").seen = m.c.t); g.tick(); if (g.S.last && !last) last = m.c.t; } assert.equal(g.S.ph, "final"); assert.equal(g.S.rank.length, 3); assert.equal(g.S.line.length, 3); g.S.line.forEach(l => assert.ok(l.length > 1 && l.length <= 50)); const b = g.S.best; assert.ok(b.hot[1] > 1 && b.cash[1] >= b.peak[1] && TILES[b.cash[0]].p && b.peak[2] !== b.peak[3]);
  const n = table(["Ana", "Dan"]); n.go(); n.say("Dan", { t: "pause" }); const t = n.g.S.st.id; n.run(90000); assert.equal(n.g.S.st.id, t, "pauza ține timpul pe loc"); n.say("Dan", { t: "stop" }); assert.equal(n.g.S.last, 1); assert.equal(n.g.S.pause, null); n.until(() => n.g.S.ph === "final", 600000);
});

test("cine pleacă e jucat singur și nu cumpără; cine vine târziu află", () => {
  const m = table(["Ana", "Dan"]), { g } = m; m.go(); m.c.away = 1; g.p("Ana").seen = 0; for (let k = 0; k < 2600; k++) { m.c.t += 100; g.p("Dan").seen = m.c.t; if (g.S.st.p === "Dan" && g.S.st.t === "roll") m.say("Dan", { t: "roll" }); g.tick(); } assert.equal(g.p("Ana").on, 0); assert.equal(ownedBy(g.S, "Ana").length, 0); assert.ok(g.S.round >= 2);
  g.msg({ t: "hi", i: "nou", n: "Ema" }); assert.equal(g.S.pl.length, 3); g.S.round = 9; g.msg({ t: "hi", i: "tarziu", n: "Ion" }); assert.equal(g.S.pl.length, 3); assert.equal(m.told.pop()[1].t, "late");
});

test("roboții joacă partide întregi, până la capăt, și fac schimburi cinstite", () => {
  let deals = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const n = 2 + seed % 7, c = { t: 1e6 }, g = new Game({ now: () => c.t, rnd: seeded(seed), publish: () => {}, tell: () => {} }); for (let i = 0; i < n; i++) g.S.pl.push({ i: "r" + i, n: "R" + i, k: i, m: 0, at: 0, q: 0, out: 0, c: 0, on: 1, bot: 1, z: 0 });
    g.S.len = seed % 3 ? 0 : 60; g.S.pk = seed % 2; g.S.qk = seed % 5 ? 0 : 1; g.begin(); let id = 0, nid = 0; for (let k = 0; k < 4e5 && g.S.ph === "play"; k++) { c.t += 100; g.tick(); if (g.S.st.id !== id) { id = g.S.st.id; sane(g); } g.S.news.forEach(x => { if (x.id > nid) { nid = x.id; if (x.t === "deal") deals++; } }); }
    assert.equal(g.S.ph, "final", "partida " + seed + " nu se termină"); assert.equal(g.S.rank.length, n); if (!g.S.len) assert.equal(g.S.pl.filter(p => !p.out).length, 1);
  }
  assert.ok(deals > 60, "schimburi " + deals);
});

test("apăsări la întâmplare, mesaje stricate și reîncărcări: regulile rezistă", () => {
  for (let seed = 1; seed <= 14; seed++) {
    const names = ["Ana", "Dan", "Ema", "Ion"].slice(0, 2 + seed % 3), m = table(names, seed), rnd = seeded(seed + 100), r = n => Math.floor(rnd() * n); let g = m.g; m.say("Ana", { t: "start" });
    for (let k = 0; k < 6000 && g.S.ph === "play"; k++) {
      m.run(200); const i = names[r(names.length)], S = g.S, own = ownedBy(S, i), any = a => a.length ? a[r(a.length)] : r(50) - 5, o = names[r(names.length)];
      const acts = [{ t: "roll" }, { t: "pay" }, { t: "buy", x: r(4) ? 1 : 0 }, { t: "bid", x: (S.st.top || 0) + 10 * r(9) }, { t: "fold" }, { t: "end" }, { t: "bail", x: ["pay", "card", "dice", 7][r(4)] }, { t: "pick", x: o }, { t: "build", x: any(own) }, { t: "raise", x: r(10) }, { t: "sell", x: any(own) }, { t: "pawn", x: any(own) }, { t: "redeem", x: any(own) }, { t: "offer", to: o, dm: r(400), dt: [any(own)], cm: r(200), ct: [any(ownedBy(S, o))], dc: r(2), cc: r(2) }, { t: "deal", x: S.offers.length ? S.offers[0].id : r(99), yes: r(3) ? 1 : 0 }, { t: "noise", x: r(6) }, { t: "nudge" }, { t: "build", x: "x" }, { t: "offer", to: 5, dt: "a", ct: null }, { t: "bid", x: NaN }, { t: "raise", x: -1 }, { t: "sell", x: 1e9 }, null, { t: "hi", n: 5 }];
      const a = acts[r(acts.length)]; if (a) m.say(i, a); if (S.st.t === "debt" && r(3) === 0) m.say(S.st.p, { t: r(2) ? "pawn" : "sell", x: any(ownedBy(S, S.st.p)) }); if (S.st.t === "debt" && !S.st.can && r(4) === 0) m.say(S.st.p, { t: "bust" });
      if (k % 40 === 0) { const keep = JSON.parse(JSON.stringify({ S: g.S, X: g.X, at: m.c.t })); m.c.t += 3000; m.g = g = new Game(g.io, keep); }
      if (k % 5 === 0) sane(g);
    }
    sane(g);
  }
});

test("starea trimisă la telefoane e destul de mică pentru un mesaj", () => {
  const c = { t: 1e6 }; let max = 0; const g = new Game({ now: () => c.t, rnd: seeded(4), publish: v => { max = Math.max(max, JSON.stringify(v).length); }, tell: () => {} }); for (let i = 0; i < 8; i++) g.S.pl.push({ i: "robot123456" + i, n: "Jucătorul " + i, k: i, m: 0, at: 0, q: 0, out: 0, c: 0, on: 1, bot: 1, z: 1767280000000 });
  g.S.len = 0; g.begin(); for (let k = 0; k < 2e5 && g.S.ph === "play"; k++) { c.t += 100; g.tick(); } assert.ok(max < 7000, "stare de " + max);
});
