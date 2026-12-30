import test from "node:test";
import assert from "node:assert/strict";
import { ANIMALS, ASK, Game, MIN, VOTE, chaosTimes, introTimes, revealTimes, turnTime } from "../src/game.js";
import { PAIRS, draw, keyOf, several } from "../src/questions.js";

// O masă de probă: televizor cu ceas fals și telefoane care țin minte ce au primit
function table(names, seed = 1) {
  let t = 1e6, x = seed;
  const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647, got = {}, states = [];
  const g = new Game({ now: () => t, rnd, publish: s => states.push(JSON.parse(JSON.stringify(s))), tell: (id, m) => (got[id] = got[id] || []).push(JSON.parse(JSON.stringify(m))) });
  const ids = names.map((n, i) => "telefon" + "abcdefghijklmnop"[i]);
  const hi = (i, extra) => g.msg({ t: "hi", i: ids[i], n: names[i], v: g.S.v, k: g.S.k, ...extra });
  names.forEach((n, i) => hi(i));
  const run = (ms, alive = ids) => { for (let d = 0; d < ms; d += 250) { t += 250; if (d % 3000 === 0) alive.forEach(id => { if (g.p(id)) g.msg({ t: "hi", i: id, n: names[ids.indexOf(id)], v: g.S.v, k: g.S.k }); }); g.tick(); } };
  const q = i => got[ids[i]].filter(m => m.t === "q").pop();
  const reply = i => { const m = q(i); g.msg({ t: "a", i: ids[i], k: m.k, x: m.y === "n" ? Math.min(m.m, 5 + i) : m.y === "o" ? ids[(i + 1) % ids.length] : "răspuns " + i }); };
  const start = calm => { g.msg({ t: "go", i: ids[0], ph: "lobby", k: g.S.k }); if (calm !== false) g.X.chaos = 0; };
  // fiecare își explică răspunsul și apasă „Gata”
  const explain = () => { run(introTimes(Object.keys(g.S.a).length).open); while (g.S.turn < g.S.order.length) g.msg({ t: "ok", i: g.S.order[g.S.turn], k: g.S.k, n: g.S.turn }); };
  return { g, ids, got, states, hi, run, q, reply, start, explain, now: () => t, jump: ms => { t += ms; } };
}
const last = a => a[a.length - 1];

test("un joc întreg, până la clasament", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const m = table(["Ana", "Dan", "Maria", "Radu"], seed), { g, ids } = m;
    g.msg({ t: "opt", i: ids[1], R: 5 });
    m.start();
    for (let r = 1; r <= 5; r++) {
      assert.equal(g.S.ph, "ask"); assert.equal(g.S.r, r);
      const texts = ids.map((_, i) => m.q(i).x), imp = ids.indexOf(g.X.imp), others = texts.filter((_, i) => i !== imp);
      assert.equal(new Set(others).size, 1); assert.notEqual(texts[imp], others[0]);
      ids.forEach((_, i) => m.reply(i));
      m.run(1000);
      assert.equal(g.S.ph, "talk"); assert.equal(g.S.q, others[0]);
      m.run(introTimes(4).open);
      const before = g.S.pl.map(p => p.s), x2 = r === 5 ? 2 : 1;
      assert.equal(!!g.S.x2, r === 5);
      ids.forEach((id, i) => g.msg({ t: "v", i: id, k: g.S.k, x: i === imp ? ids[(imp + 1) % 4] : i === (imp + 1) % 4 ? ids[(imp + 2) % 4] : ids[imp], z: 1 }));
      m.run(3000);
      assert.equal(g.S.ph, "talk", "au votat toți, dar încă nu s-au explicat");
      m.explain(); m.run(1000); assert.equal(g.S.ph, "talk"); m.run(2000);
      assert.equal(g.S.ph, "reveal"); assert.equal(g.S.imp, ids[imp]);
      g.S.pl.forEach((p, i) => assert.equal(p.s - before[i], x2 * (i === imp ? 1 : i === (imp + 1) % 4 ? 0 : 2)));
      g.msg({ t: "go", i: ids[2], ph: "reveal", k: g.S.k });
      assert.equal(g.S.ph, "reveal", "nu se poate sări peste dezvăluire");
      m.run(revealTimes(4).open);
      g.msg({ t: "go", i: ids[2], ph: "reveal", k: g.S.k });
      g.msg({ t: "go", i: ids[3], ph: "reveal", k: g.S.k - 1 });
    }
    assert.equal(g.S.ph, "final");
    assert.equal(g.S.pl.reduce((n, p) => n + p.s, 0), 6 * 5);
    assert.deepEqual(Object.keys(g.S.ti).sort(), [...ids].sort()); assert.equal(new Set(Object.values(g.S.ti)).size, 4);
    g.msg({ t: "go", i: ids[0], ph: "final", k: g.S.k });
    assert.equal(g.S.ph, "lobby"); assert.ok(g.S.pl.every(p => p.s === 0));
  }
});

test("nimic secret nu pleacă spre toată lumea înainte de vreme", () => {
  const m = table(["Ana", "Dan", "Maria"]), { g, ids } = m;
  m.start(); ids.forEach((_, i) => m.reply(i));
  const ask = JSON.stringify(last(m.states));
  assert.ok(!ask.includes(g.X.pair.a.x) && !ask.includes(g.X.pair.b.x) && !/"(imp|a|q|q2)"/.test(ask));
  m.run(1000);
  const talk = JSON.stringify(last(m.states));
  assert.ok(talk.includes(JSON.stringify(g.X.pair.a.x)) && !talk.includes(JSON.stringify(g.X.pair.b.x)) && !talk.includes('"imp"') && !talk.includes('"votes"'));
});

test("sub trei jucători nu pornește; roboții completează masa", () => {
  const m = table(["Ana"]), { g, ids } = m;
  m.start(); assert.equal(g.S.ph, "lobby");
  g.msg({ t: "bot", i: ids[0], on: true }); g.msg({ t: "bot", i: ids[0], on: true });
  assert.equal(g.S.pl.length, MIN);
  m.start(); assert.equal(g.S.ph, "ask");
  m.reply(0); m.run(8000); assert.equal(g.S.ph, "talk");
  m.run(introTimes(3).open + 6500 * 2 + turnTime(3) + 7500);
  g.msg({ t: "v", i: ids[0], k: g.S.k, x: "robot1", z: 1 });
  m.run(1500); assert.equal(g.S.ph, "reveal");
});

test("roboții răspund cu ceva valid la orice întrebare", () => {
  for (let seed = 1; seed < 400; seed++) {
    const m = table(["Ana"], seed), { g, ids } = m;
    g.msg({ t: "bot", i: ids[0], on: true }); g.msg({ t: "bot", i: ids[0], on: true });
    m.start(); m.run(7500);
    assert.equal(g.S.done.length, 2, JSON.stringify(g.X.pair));
  }
});

test("cine nu răspunde nu blochează masa", () => {
  for (let seed = 1; seed < 30; seed++) {
    const m = table(["Ana", "Dan", "Maria", "Radu"], seed), { g, ids } = m;
    m.start();
    const k = g.S.k, imp = ids.indexOf(g.X.imp), lazy = (imp + 1) % 4;
    ids.forEach((_, i) => { if (i !== lazy) m.reply(i); });
    m.run(ASK + 500);
    assert.equal(g.S.ph, "talk"); assert.equal(g.S.k, k); assert.equal(g.S.a[ids[lazy]], undefined);
    g.msg({ t: "v", i: ids[imp], k, x: ids[lazy], z: 1 });
    m.run(introTimes(3).open + 3 * turnTime(3) + VOTE + 1500);
    assert.equal(g.S.ph, "reveal"); assert.equal(g.S.gain[ids[imp]], 3);
  }
});

test("impostorul n-a răspuns: se dă altă întrebare, aceeași rundă", () => {
  const m = table(["Ana", "Dan", "Maria", "Radu"], 5), { g, ids } = m;
  m.start();
  const k = g.S.k, imp = ids.indexOf(g.X.imp);
  ids.forEach((_, i) => { if (i !== imp) m.reply(i); });
  m.run(ASK + 500);
  assert.equal(g.S.ph, "ask"); assert.equal(g.S.k, k + 1); assert.equal(g.S.r, 1); assert.equal(g.S.redo, 1);
});

test("poți schimba răspunsul și votul", () => {
  const m = table(["Ana", "Dan", "Maria"], 3), { g, ids } = m;
  m.start(); m.reply(0); m.reply(1);
  g.msg({ t: "a", i: ids[0], k: g.S.k, x: null });
  assert.deepEqual(g.S.done, [ids[1]]);
  m.reply(2); m.run(2000); assert.equal(g.S.ph, "ask");
  m.reply(0); m.run(1000); assert.equal(g.S.ph, "talk");
  m.run(introTimes(3).open);
  g.msg({ t: "v", i: ids[0], k: g.S.k, x: ids[1], z: 1 }); g.msg({ t: "v", i: ids[0], k: g.S.k, x: ids[2], z: 2 });
  g.msg({ t: "v", i: ids[0], k: g.S.k, x: ids[0], z: 3 }); g.msg({ t: "v", i: ids[0], k: g.S.k, x: "constructor", z: 4 });
  assert.equal(g.X.votes[ids[0]], ids[2]);
});

test("telefonul pierdut revine de pe alt browser cu punctele lui", () => {
  const m = table(["Ana", "Dan", "Maria", "Radu"], 9), { g, ids } = m;
  m.start(); ids.forEach((_, i) => m.reply(i));
  g.p(ids[1]).s = 7;
  m.run(16000, [ids[0], ids[2], ids[3]]);
  assert.equal(g.p(ids[1]).on, false);
  g.msg({ t: "hi", i: "altbrowser", n: "dan", v: 0, k: 0 });
  assert.equal(g.p("altbrowser").s, 7); assert.equal(g.S.pl.length, 4); assert.ok("altbrowser" in g.S.a);
  assert.equal(last(m.got.altbrowser).t, "q");
});

test("runda-surpriză: toți au întrebări diferite, pe TV apare una pe care n-a avut-o nimeni", () => {
  let seen = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const m = table(["Ana", "Dan", "Maria", "Radu", "Ioana"], seed), { g, ids } = m;
    m.start(false);
    const c = g.X.chaos; if (!c) continue;
    seen++; assert.ok(c >= 3 && c < 8);
    g.X.chaos = 1; g.deal();
    const texts = ids.map((_, i) => m.q(i).x);
    assert.equal(new Set(texts).size, 5);
    ids.forEach((_, i) => m.reply(i)); m.run(1000);
    assert.equal(g.S.ph, "talk"); assert.ok(!texts.includes(g.S.q)); assert.ok(!JSON.stringify(last(m.states)).includes('"all"'));
    m.explain();
    [1, 0, 0, 0, 1].forEach((v, i) => g.msg({ t: "v", i: ids[i], k: g.S.k, x: ids[v], z: 1 }));
    m.run(3000);
    assert.equal(g.S.ph, "reveal"); assert.equal(g.S.imp, undefined); assert.deepEqual(ids.map(id => g.S.all[id]), texts);
    assert.deepEqual(ids.map(id => g.S.gain[id]), [1, 2, 4, 4, 4]);
    m.run(chaosTimes(5).open); g.msg({ t: "go", i: ids[0], ph: "reveal", k: g.S.k }); assert.equal(g.S.r, 2);
  }
  assert.ok(seen > 25 && seen < 55, String(seen));
  for (let n = 4; n <= 13; n++) for (let i = 1; i < 30; i++) { let x = i * 991; const d = several(n, [], () => (x = (x * 16807) % 2147483647) / 2147483647); assert.equal(new Set(d.list.map(q => q.x)).size, n); }
});

test("prezentatorul: fiecare la rândul lui, doar cel chemat poate zice gata", () => {
  const m = table(["Ana", "Dan", "Maria"], 6), { g, ids } = m;
  m.start(); ids.forEach((_, i) => m.reply(i)); m.run(1000); m.run(introTimes(3).open);
  assert.deepEqual([...g.S.order].sort(), [...ids].sort()); assert.equal(g.S.turn, 0);
  const other = ids.find(id => id !== g.S.order[0]);
  g.msg({ t: "ok", i: other, k: g.S.k, n: 0 }); assert.equal(g.S.turn, 0);
  g.msg({ t: "ok", i: g.S.order[0], k: g.S.k, n: 0 }); g.msg({ t: "ok", i: g.S.order[0], k: g.S.k, n: 0 }); assert.equal(g.S.turn, 1);
  m.run(turnTime(3) + 500); assert.equal(g.S.turn, 2);
  m.run(16000, ids.filter(id => id !== g.S.order[2])); assert.equal(g.S.turn, 3);
});

test("animale unice, reacții cu măsură", () => {
  const m = table(["Ana", "Dan", "Maria", "Radu"]), { g, ids } = m, fx = [];
  assert.equal(new Set(g.S.pl.map(p => p.av)).size, 4); assert.ok(g.S.pl.every(p => ANIMALS.includes(p.av)));
  for (let i = 0; i < 40; i++) { const a = g.p(ids[0]).av; g.msg({ t: "av", i: ids[0], a }); assert.notEqual(g.p(ids[0]).av, a); assert.equal(new Set(g.S.pl.map(p => p.av)).size, 4); }
  g.react = (id, e) => fx.push([id, e]);
  for (let i = 0; i < 5; i++) g.msg({ t: "fx", i: ids[1], e: 2 });
  g.msg({ t: "fx", i: ids[2], e: 99 }); g.msg({ t: "fx", i: ids[2], e: "a" });
  assert.deepEqual(fx, [[ids[1], 2]]);
});

test("dacă pleacă toată masa, pot începe alții", () => {
  const m = table(["Ana", "Dan", "Maria"], 4), { g } = m;
  m.start(); m.run(20000, []);
  assert.equal(g.online.length, 0); assert.equal(g.S.ph, "ask");
  for (let i = 0; i < 80; i++) { if (i % 10 === 0) g.msg({ t: "hi", i: "altcineva", n: "Nelu", v: g.S.v, k: 0 }); m.jump(250); g.tick(); }
  assert.equal(g.S.ph, "lobby"); assert.deepEqual(g.S.pl.map(p => p.n), ["Nelu"]);
});

test("nume dublate, masă plină, intrare în timpul jocului", () => {
  const m = table(["Ana", "Ana", "ana"]), { g, ids } = m;
  assert.deepEqual(g.S.pl.map(p => p.n), ["Ana", "Ana 2", "ana 3"]);
  m.start();
  g.msg({ t: "hi", i: "intarziat", n: "Nelu", v: 0, k: 0 });
  assert.equal(g.S.pl.length, 4); assert.equal(g.S.in.length, 3);
  assert.ok(!(m.got.intarziat || []).some(x => x.t === "q"));
  for (let i = 0; i < 12; i++) g.msg({ t: "hi", i: "altul" + "abcdefghijkl"[i], n: "N" + i, v: 0, k: 0 });
  assert.equal(g.online.length, 12); assert.equal(last(m.got.altull).t, "full");
});

test("televizorul care pierde netul sau doarme nu fură din timp", () => {
  const m = table(["Ana", "Dan", "Maria"], 2), { g, ids } = m;
  m.start();
  const left = g.view().left;
  for (let i = 0; i < 200; i++) { m.jump(250); g.tick(false); }
  assert.equal(g.view().left, left); assert.ok(g.S.pl.every(p => p.on));
  m.jump(600000); g.tick(true);
  assert.equal(g.view().left, left); assert.ok(g.S.pl.every(p => p.on));
  const saved = JSON.parse(JSON.stringify({ S: g.S, X: g.X, at: m.now() }));
  const again = new Game({ saved, now: () => m.now() + 50000, publish() {}, tell() {} });
  assert.equal(again.view().left, left); assert.equal(again.S.in.length, 3); assert.equal(ids.length, 3);
});

test("impostorul se schimbă des, dar nu e niciodată previzibil", () => {
  const count = {}; let twice = 0, before = "";
  for (let seed = 1; seed <= 300; seed++) {
    const m = table(["Ana", "Dan", "Maria", "Radu"], seed * 77), { g, ids } = m;
    m.start(); before = "";
    for (let r = 1; r < 8; r++) {
      count[g.X.imp] = (count[g.X.imp] || 0) + 1; if (g.X.imp === before) twice++; before = g.X.imp;
      ids.forEach((_, i) => m.reply(i)); m.run(1000); m.explain();
      ids.forEach((id, i) => g.msg({ t: "v", i: id, k: g.S.k, x: ids[(i + 1) % 4], z: 1 })); m.run(3000); m.run(revealTimes(4).open);
      g.msg({ t: "go", i: ids[0], ph: "reveal", k: g.S.k });
    }
  }
  const all = Object.values(count), total = all.reduce((a, b) => a + b);
  all.forEach(n => assert.ok(Math.abs(n / total - .25) < .03, String(n / total)));
  assert.ok(twice > 50 && twice < 400, String(twice));
});

test("întrebările sunt curate", () => {
  const seen = new Set();
  for (const p of PAIRS) for (const s of [p.a, p.b]) {
    assert.ok(/[?.]$/.test(s.x), s.x); assert.ok(s.x.length <= 72, s.x.length + " " + s.x);
    assert.ok(!/[şţŞŢ]|  /.test(s.x), s.x); assert.ok(!seen.has(s.x), "dublată: " + s.x); seen.add(s.x);
    if (p.y === "n") assert.ok(s.r[0] < s.r[1] && s.r[1] <= p.m, s.x);
    if (p.y === "c") { assert.ok(s.w.length >= 3, s.x); s.w.forEach(w => assert.ok(w.length <= 30 && w.trim() === w, w)); }
  }
  assert.equal(new Set(PAIRS.map(keyOf)).size, PAIRS.length);
});

test("pachetul nu repetă până nu se termină", () => {
  let used = [], recent = [], x = 7;
  const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647, seen = { n: [], o: [], c: [] };
  for (let i = 0; i < 90; i++) {
    const d = draw(used, recent, rnd), k = last(d.used);
    assert.ok(!seen[d.pair.y].includes(k)); seen[d.pair.y].push(k);
    if (d.pair.y !== "n") assert.notEqual(d.pair.y, last(recent));
    used = d.used; recent = [...recent, d.pair.y].slice(-2);
  }
  for (let i = 0; i < 600; i++) used = draw(used, [], rnd).used;
  assert.ok(used.length <= PAIRS.length);
});
