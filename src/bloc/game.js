// Regulile. Rulează pe televizor; telefoanele trimit doar ce apasă fiecare. Fiecare moment al jocului e un „pas” (S.st):
// unii pași țin un timp fix, cât durează animația, apoi trec singuri mai departe; alții așteaptă pe cineva.
import { CELL, EXTRA, FLATS, FLOORS, GROUP, GROUPS, HOME, KIOSK, KIOSKS, LINE, LUCK, LUNCH, POT, RIDE, SIZE, SKIP, START, TILES } from "./board.js";

export const MIN = 2, MAX = 8, VER = 1, LENGTHS = [30, 45, 60, 0];
export const HOP = 230;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const clean = (x, n) => typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\ufeff]/g, "").replace(/\s+/g, " ").trim().slice(0, n) : "";
const int = x => typeof x === "number" && isFinite(x) ? Math.floor(x) : NaN;
const BOTS = ["Robotel", "Tanti Tuța", "Nea Gigi", "Domnul Popa", "Doamna Ionescu", "Vecinul", "Administratorul"];
export const cash = (S, id) => { const p = S.pl.find(q => q.i === id); return p ? p.m : 0; };
export const ownedBy = (S, id) => Object.keys(S.own).map(Number).filter(t => S.own[t][0] === id);
// Câte din grupa căsuței t are jucătorul id
// Chioșcurile n-au grupă de culoare: pentru ele se numără câte chioșcuri ai
export const inGroup = (S, id, g) => (GROUP[g] || KIOSKS).filter(t => S.own[t] && S.own[t][0] === id).length;
export const price = (S, t, extra) => {
  const T = TILES[t], o = S.own[t]; if (!o) return 0;
  const l = extra == null ? o[1] : extra;
  if (T.t === "kiosk") return KIOSK[KIOSKS.filter(k => S.own[k] && S.own[k][0] === o[0] && !S.own[k][2]).length];
  const x = T.r * FLOORS[l] * (1 + (S.up || 0) * .35);
  return x < 20 ? Math.round(x) : Math.round(x / 5) * 5;
};
// Câte etaje poate avea aici: niciunul cu o singură căsuță din grupă, două cu două din grupă, trei cu toată grupa
export const roof = (S, id, t) => TILES[t].t === "hood" ? [0, 0, 2, 3][inGroup(S, id, TILES[t].g)] : 0;
export const canBuild = (S, id, t) => { const o = S.own[t]; return !!o && o[0] === id && !o[2] && o[1] < roof(S, id, t); };
export const floorCost = t => GROUPS[TILES[t].g].f;
export const pawnSum = t => TILES[t].p / 2, redeemSum = t => Math.round(TILES[t].p * .6);
export const wealth = (S, id) => { const own = ownedBy(S, id); return cash(S, id) + own.reduce((n, t) => n + (S.own[t][2] ? TILES[t].p / 2 : TILES[t].p) + (S.own[t][1] ? S.own[t][1] * floorCost(t) : 0), 0); };
// Cât ar putea strânge dacă vinde și amanetează tot
export const worthNow = (S, id) => cash(S, id) + ownedBy(S, id).reduce((n, t) => n + (S.own[t][1] ? S.own[t][1] * floorCost(t) / 2 : 0) + (S.own[t][2] ? 0 : pawnSum(t)), 0);

export class Game {
  constructor(io, saved) {
    this.io = io; this.rnd = io.rnd || Math.random;
    if (saved && saved.X && saved.X.ver === VER) { this.S = saved.S; this.X = saved.X; this.X.shift = this.now() - (saved.at || this.now()); this.slide(this.X.shift); }
    else this.fresh();
  }
  now() { return this.io.now ? this.io.now() : Date.now(); }
  fresh(pl, len) {
    this.S = { h: this.S ? this.S.h : Math.random().toString(36).slice(2, 10), v: (this.S ? this.S.v : 0) + 1, ph: "lobby", len: len == null ? 45 : len, pl: pl || [], own: {}, pot: POT, turn: null, round: 0, st: { id: 0, t: "lobby" }, news: [], offers: [] };
    this.X = { ver: VER, sid: 0, nid: 0, then: null, at: 0, due: 0, dbl: 0, deck: [], st: {}, z: {}, bot: 0 };
  }
  p(id) { return this.S.pl.find(p => p.i === id); }
  get me() { return this.p(this.S.turn); }
  live() { return this.S.pl.filter(p => !p.out); }
  stat(id) { const x = this.X.st; return x[id] || (x[id] = { paid: 0, got: 0, buy: 0, bid: 0, floor: 0, lap: 0, line: 0, pot: 0, deal: 0, luck: 0, top: 0, fine: 0 }); }
  change() { this.S.v++; if (!this.mute) this.io.publish(this.view()); }
  // Starea trimisă telefoanelor, cu timpii rămași (ceasurile lor pot fi diferite)
  view() {
    const S = this.S, X = this.X, t = this.now(), W = { ...S };
    if (S.ph === "play") {
      W.wait = Math.max(0, (X.open || 0) - t);
      if (S.st.t === "bid") W.left = Math.max(0, X.at - t);
      W.time = X.end ? Math.max(0, X.end - t) : 0;
    }
    return W;
  }
  slide(ms) { const X = this.X; ["at", "due", "open", "end", "bot"].forEach(k => { if (X[k]) X[k] += ms; }); }

  // ---------- pașii ----------
  step(t, data, ms, then) {
    const X = this.X, n = this.now();
    this.S.st = { id: ++X.sid, t, ...data };
    X.then = then || null; X.at = then ? n + ms : 0; X.open = then ? 0 : n + (ms || 0);
    X.due = then ? 0 : n + (ms || 0) + ({ bid: 1e9, more: 20000, debt: 120000 }[t] || 50000); X.bot = 0;
    this.change();
  }
  tell(t, data) { const S = this.S; S.news = [...S.news, { id: ++this.X.nid, t, ...data }].slice(-6); }
  begin() {
    const S = this.S, X = this.X;
    X.deck = []; X.st = {}; X.end = S.len ? this.now() + S.len * 60000 : 0;
    S.ph = "play"; S.own = {}; S.pot = POT; S.round = 1; S.last = 0; S.up = S.dry = 0; S.offers = []; S.news = []; S.rank = S.ti = null; X.over = 0;
    S.pl.forEach(p => { p.m = START; p.at = 0; p.q = 0; p.out = 0; p.free = 0; });
    S.turn = S.pl[Math.floor(this.rnd() * S.pl.length)].i; X.first = S.turn;
    this.step("open", { p: S.turn }, 3600, "start");
  }
  start() { const p = this.me; this.X.dbl = 0; if (p.q > 0) this.step("queue", { p: p.i }, 300); else this.step("roll", { p: p.i }, 300); }
  roll() {
    const d = () => 1 + Math.floor(this.rnd() * 6), a = d(), b = d();
    this.X.dice = [a, b];
    this.step("dice", { p: this.S.turn, a, b }, 2000, "go");
  }
  go() { this.walk(this.X.dice[0] + this.X.dice[1]); }
  // n căsuțe înainte (sau înapoi); la trecerea pe acasă, mama dă bani
  walk(n, then) {
    const S = this.S, p = this.me, from = p.at, to = (from + n + SIZE) % SIZE, home = n > 0 && from + n >= SIZE && !p.out;
    p.at = to;
    const gift = home && !S.dry ? HOME : 0;
    p.m += gift; if (home) this.stat(p.i).lap++;
    this.step("move", { p: p.i, from, n, home: gift }, Math.abs(n) * HOP + 500, then || "land");
  }
  land() {
    const S = this.S, p = this.me, t = p.at, T = TILES[t], o = S.own[t];
    if (p.out) { // cine a dat faliment umblă ca inspector: amendează proprietarii, iar banii merg la Tombolă
      if (!o || o[2]) return this.done();
      const q = this.p(o[0]), sum = Math.min(q.m, 15 + 15 * o[1]);
      q.m -= sum; S.pot += sum; this.stat(p.i).fine += sum;
      return this.step("fine", { p: p.i, o: q.i, tile: t, sum }, 2200, "done");
    }
    if (T.t === "home") { const sum = S.dry ? 0 : LUNCH; p.m += sum; return this.step("lunch", { p: p.i, sum }, 1900, "done"); }
    if (T.t === "queue") return this.step("visit", { p: p.i }, 1000, "done");
    if (T.t === "pot") { const sum = S.pot; p.m += sum; S.pot = POT; this.stat(p.i).pot += sum; return this.step("pot", { p: p.i, sum }, 3400, "done"); }
    if (T.t === "check") return this.step("check", { p: p.i }, 2600, "jail");
    if (T.t === "metro") return this.step("metro", { p: p.i }, 300);
    if (T.t === "luck") return this.luck();
    if (!o) return this.step("buy", { p: p.i, tile: t }, 400);
    if (o[0] === p.i) return this.step("mine", { p: p.i, tile: t }, 1000, "done");
    if (o[2]) return this.step("idle", { p: p.i, tile: t }, 1500, "done");
    if (p.free) { p.free = 0; return this.step("gratis", { p: p.i, o: o[0], tile: t }, 2200, "done"); }
    this.bill(t);
  }
  jail() { const p = this.me; p.at = CELL; p.q = LINE; this.stat(p.i).line++; this.X.dbl = 9; this.step("sent", { p: p.i }, 1500, "done"); }
  // Chitanța: chiria împărțită pe rânduri, să se vadă pentru ce plătești
  bill(t) {
    const S = this.S, T = TILES[t], o = S.own[t], sum = price(S, t), pick = a => a[Math.floor(this.rnd() * a.length)];
    let names = T.t === "kiosk" ? T.items.slice() : [FLATS[o[1]], pick(T.items), pick(EXTRA)];
    if (sum < 9) names = names.slice(0, 2);
    const parts = names.map((_, i) => i ? Math.max(1, Math.round(sum * (.08 + this.rnd() * .2))) : 0);
    parts[0] = sum - parts.reduce((a, b) => a + b, 0);
    this.X.owe = { p: S.turn, o: o[0], sum, tile: t, why: "rent" };
    this.step("bill", { p: S.turn, o: o[0], tile: t, sum, l: o[1], rows: names.map((n, i) => [n, parts[i]]) }, 3600, "settle");
  }
  // Plătește ce datorează; dacă n-are destul, jocul așteaptă să strângă banii
  settle() {
    const S = this.S, X = this.X, w = X.owe, p = this.p(w.p), q = w.o ? this.p(w.o) : null;
    if (p.m < w.sum) return this.step("debt", { p: p.i, o: w.o || null, sum: w.sum, can: worthNow(S, p.i) >= w.sum ? 1 : 0 }, 300);
    p.m -= w.sum; this.stat(p.i).paid += w.sum;
    if (q) { q.m += w.sum; const s = this.stat(q.i); s.got += w.sum; s.top = Math.max(s.top, w.sum); } else if (w.pot) S.pot += w.sum;
    X.owe = null;
    this.step("paid", { p: p.i, o: w.o || null, sum: w.sum, pot: w.pot ? 1 : 0 }, 1500, "done");
  }
  owe(sum, pot) { this.X.owe = { p: this.S.turn, o: null, sum, pot, why: "luck" }; this.settle(); }
  bust() {
    const S = this.S, X = this.X, w = X.owe, p = this.p(w.p), q = w.o ? this.p(w.o) : null, rest = p.m;
    if (q) { q.m += rest; this.stat(q.i).got += rest; }
    ownedBy(S, p.i).forEach(t => { delete S.own[t]; });
    p.m = 0; p.out = S.pl.filter(x => x.out).length + 1; p.q = 0; X.owe = null; X.dbl = 9;
    S.offers = S.offers.filter(o => o.a !== p.i && o.b !== p.i);
    this.step("bust", { p: p.i, o: w.o || null, sum: rest }, 4200, "done");
  }
  done() {
    const S = this.S, X = this.X, p = this.me, d = X.dice || [1, 2];
    if (this.live().length < 2) return this.finish();
    if (X.dbl < 2 && d[0] === d[1] && !p.q && !p.out) { X.dbl++; return this.step("roll", { p: p.i, again: 1 }, 300); }
    if (!p.out && !p.bot && ownedBy(S, p.i).some(t => canBuild(S, p.i, t) && p.m >= floorCost(t))) return this.step("more", { p: p.i }, 300);
    this.next();
  }
  next() {
    const S = this.S, X = this.X, n = S.pl.length;
    let k = S.pl.findIndex(p => p.i === S.turn);
    for (let j = 0; j < n; j++) {
      k = (k + 1) % n;
      if (S.pl[k].i === X.first) { // s-a încheiat o tură de masă
        if (S.last) return this.finish();
        S.round++;
        if (X.end && this.now() >= X.end) { S.last = 1; this.tell("last", {}); }
        else if (!S.len && S.round > 24 && (S.round - 25) % 6 === 0) { S.up = (S.up || 0) + 1; if (S.up === 4) S.dry = 1; this.tell(S.up === 4 ? "dry" : "up", { n: S.up }); } // partida fără ceas trebuie să se termine cândva
      }
      // inspectorii se plimbă doar cât timp mai sunt destui jucători adevărați
      if (!S.pl[k].out || this.live().length > 1) break;
    }
    S.turn = S.pl[k].i;
    this.start();
  }
  finish() {
    const S = this.S;
    S.rank = S.pl.map(p => { const own = ownedBy(S, p.i); return { i: p.i, m: p.m, h: own.length, f: own.reduce((n, t) => n + S.own[t][1], 0), w: p.out ? 0 : wealth(S, p.i), out: p.out || 0, fine: this.stat(p.i).fine }; }).sort((a, b) => b.w - a.w || b.out - a.out);
    S.ti = this.titles(); S.ph = "final"; S.offers = []; this.X.then = null; this.X.owe = null;
    this.step("final", {}, 0);
  }
  // Fiecare primește titlul la care e cel mai bun; câștigătorul e mereu primarul
  titles() {
    const S = this.S, st = id => this.stat(id), ti = {}, used = {}, W = S.rank[0].i;
    ti[W] = "Șeful Bucureștiului";
    const T = [["Regele schimburilor", "deal", 2], ["Constructor cu acte", "floor", 3], ["As la licitații", "bid", 2], ["Norocos la Tombolă", "pot", 200], ["Chiriașul anului", "paid", 400], ["Proprietar temut", "top", 150], ["Stâlp de coadă", "line", 2], ["Inspector de temut", "fine", 60], ["Colecționar de cartiere", "buy", 3], ["Plimbăreț", "lap", 4], ["Pățitul scării", "luck", 3]];
    const left = S.pl.map(p => p.i).filter(i => i !== W);
    T.forEach(([name, k, min]) => {
      const c = left.filter(i => !ti[i] && st(i)[k] >= min).sort((a, b) => st(b)[k] - st(a)[k]);
      if (c.length && !used[name]) { ti[c[0]] = name; used[name] = 1; }
    });
    const rest = ["Vecin de treabă", "Suflet bun", "Om de încredere", "Optimistul blocului", "Cu picioarele pe pământ", "Filozoful scării", "Rezervă de nădejde"];
    left.forEach(i => { if (!ti[i]) ti[i] = rest.shift(); });
    return ti;
  }

  // ---------- pățaniile ----------
  luck() {
    const X = this.X;
    if (!X.deck.length) X.deck = LUCK.map((_, i) => [this.rnd(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const c = X.deck.pop(); this.stat(this.S.turn).luck++;
    this.step("luck", { p: this.S.turn, c }, 3000 + LUCK[c].s.length * 22, "fate");
  }
  fate() {
    const S = this.S, p = this.me, L = LUCK[S.st.c], own = ownedBy(S, p.i), others = this.live().filter(q => q !== p);
    const gain = (x, from) => { p.m += x; this.step("gain", { p: p.i, sum: x, from: from || null }, 1500, "done"); };
    if (L.get) return gain(L.get);
    if (L.lose) return this.owe(L.lose, 1);
    if (L.each > 0) { let n = 0; others.forEach(q => { const x = Math.min(q.m, L.each); q.m -= x; n += x; }); return gain(n, "all"); }
    if (L.each < 0) { const x = Math.min(-L.each, Math.floor(p.m / others.length)); others.forEach(q => { q.m += x; }); p.m -= x * others.length; return this.step("paid", { p: p.i, o: null, sum: x * others.length, all: 1 }, 1600, "done"); }
    if (L.bill) { const x = own.reduce((n, t) => n + L.bill[0] + S.own[t][1] * L.bill[1], 0); return x ? this.owe(x, 1) : this.step("phew", { p: p.i }, 1600, "done"); }
    if (L.bonus) return own.length ? gain(L.bonus * own.length) : this.step("phew", { p: p.i }, 1600, "done");
    if (L.free) { p.free = 1; return this.step("keep", { p: p.i }, 1500, "done"); }
    if (has(L, "to")) return this.walk((L.to - p.at + SIZE) % SIZE || SIZE);
    if (L.hop) return this.walk(L.hop);
    if (L.jail) return this.jail();
    if (L.pick) return this.step("pick", { p: p.i, k: L.pick, sum: L.sum || 0 }, 300);
    if (L.chip) { let n = 0; this.live().forEach(q => { const x = Math.min(q.m, L.chip); q.m -= x; n += x; }); S.pot += n; return this.step("chip", { sum: n }, 2000, "done"); }
    if (L.rich || L.poor) {
      const r = this.live().sort((a, b) => b.m - a.m), q = L.rich ? r[0] : r[r.length - 1];
      if (L.poor) { q.m += L.poor; return this.step("gain", { p: q.i, sum: L.poor, from: null }, 1900, "done"); }
      const x = Math.min(L.rich, Math.floor(q.m / (r.length - 1))); r.forEach(z => { if (z !== q) z.m += x; }); q.m -= x * (r.length - 1);
      return this.step("paid", { p: q.i, o: null, sum: x * (r.length - 1), all: 1 }, 1900, "done");
    }
    if (L.drop) {
      const t = own.filter(x => S.own[x][1]).sort((a, b) => floorCost(a) - floorCost(b))[0];
      if (t == null) return this.step("phew", { p: p.i }, 1600, "done");
      S.own[t][1]--; return this.step("drop", { p: p.i, tile: t }, 2000, "done");
    }
    if (L.grow) {
      const t = own.filter(x => canBuild(S, p.i, x)).sort((a, b) => floorCost(b) - floorCost(a))[0];
      if (t == null) return gain(L.grow);
      S.own[t][1]++; this.stat(p.i).floor++; return this.step("grow", { p: p.i, tile: t }, 2000, "done");
    }
    this.done();
  }

  // ---------- licitația ----------
  auction(t) {
    const S = this.S, all = this.live().map(p => p.i);
    this.step("bid", { tile: t, top: 0, by: null, in: all }, 0);
    this.X.at = this.now() + 9000; this.X.open = this.now() + 700; this.X.think = {};
    this.change();
  }
  bid(p, sum) {
    const st = this.S.st, X = this.X;
    if (st.t !== "bid" || p.out || st.in.indexOf(p.i) < 0 || !(sum >= st.top + 10) || sum > p.m || st.by === p.i && st.in.length < 2) return;
    st.top = sum; st.by = p.i; X.at = Math.max(Math.min(X.at, this.now() + 9000), this.now() + 5200);
    if (st.in.length < 2) X.at = this.now() + 500;
    this.change();
  }
  fold(p) {
    const st = this.S.st;
    if (st.t !== "bid" || st.by === p.i || st.in.indexOf(p.i) < 0) return;
    st.in = st.in.filter(i => i !== p.i);
    if (!st.in.length || st.in.length === 1 && st.by) this.X.at = Math.min(this.X.at, this.now() + 500);
    this.change();
  }
  sold() {
    const S = this.S, st = S.st, p = st.by && this.p(st.by);
    if (!p) return this.step("nobody", { tile: st.tile }, 1600, "done");
    p.m -= st.top; S.own[st.tile] = [p.i, 0, 0]; const s = this.stat(p.i); s.bid++; s.buy++;
    this.step("sold", { p: p.i, tile: st.tile, sum: st.top, bid: 1 }, 2300, "done");
  }

  // ---------- ce apasă jucătorii ----------
  msg(m) {
    if (!m || typeof m !== "object" || typeof m.i !== "string" || m.i.length > 24) return;
    const S = this.S, X = this.X; let p = this.p(m.i);
    if (m.t === "hi") return this.hi(m, p);
    if (!p || p.bot) return;
    p.seen = this.now(); if (!p.on) { p.on = 1; this.change(); }
    if (m.t === "bye") { if (S.ph === "lobby") { S.pl = S.pl.filter(q => q !== p); this.change(); } return; }
    // aceeași apăsare poate sosi de mai multe ori; o luăm în seamă o singură dată
    if (!(m.z > (X.z[p.i] || 0))) return;
    X.z[p.i] = m.z; p.z = m.z;
    this.act(p, m); this.change();
  }
  hi(m, p) {
    const S = this.S, n = clean(m.n, 12) || "Jucător";
    if (!p) {
      if (S.pl.length >= MAX || S.ph === "play" && S.round > 5 || S.ph === "final") return this.io.tell && this.io.tell(m.i, { t: S.ph === "lobby" ? "full" : "late" });
      const k = this.look(m.k); p = { i: m.i, n: this.unique(n, m.i), k, m: START, at: 0, q: 0, out: 0, free: 0, on: 1, z: 0 };
      S.pl.push(p); if (S.ph === "play") this.tell("join", { p: p.i });
      p.seen = this.now(); return this.change();
    }
    p.seen = this.now(); let ch = !p.on; p.on = 1;
    if (m.n && p.n !== n && this.unique(n, m.i) !== p.n) { p.n = this.unique(n, m.i); ch = true; }
    if (ch || m.v !== S.v) this.change();
  }
  unique(n, id) { let x = n, k = 2; while (this.S.pl.some(p => p.i !== id && p.n.toLowerCase() === x.toLowerCase())) x = n.slice(0, 10) + " " + k++; return x; }
  look(k) { const t = this.S.pl.map(p => p.k); k = int(k); if (k >= 0 && k < 8 && t.indexOf(k) < 0) return k; for (k = 0; t.indexOf(k) >= 0; k++); return k; }
  // jocul e în mijlocul unei mișcări: nu se construiește și nu se schimbă nimic atunci
  get busy() { return ["dice", "move", "bill", "check", "luck"].indexOf(this.S.st.t) >= 0; }
  act(p, m) {
    const S = this.S, X = this.X, st = S.st, mine = st.p === p.i, ok = m.k == null || m.k === st.id;
    if (S.ph === "lobby") {
      if (m.t === "len" && LENGTHS.indexOf(m.x) >= 0) S.len = m.x;
      else if (m.t === "tok") { const k = int(m.x); if (k >= 0 && k < 8 && !S.pl.some(q => q.k === k)) p.k = k; }
      else if (m.t === "bot" && S.pl.length < MAX) { const n = BOTS.filter(b => !S.pl.some(q => q.n === b))[0]; S.pl.push({ i: "robot" + this.now().toString(36) + S.pl.length, n, k: this.look(), m: START, at: 0, q: 0, out: 0, free: 0, on: 1, bot: 1, z: 0 }); }
      else if (m.t === "nobot") S.pl = S.pl.filter(q => !q.bot);
      else if (m.t === "start" && S.pl.length >= MIN) this.begin();
      return;
    }
    if (S.ph === "final") { if (m.t === "again") { const len = S.len; this.fresh(S.pl.filter(q => q.on).map(q => ({ ...q, m: START, at: 0, q: 0, out: 0, free: 0 })), len); this.X.z = X.z; } return; }
    if (m.t === "pause") { S.pause = S.pause ? null : p.i; X.held = S.pause ? this.now() : 0; return; }
    if (S.pause) return;
    if (m.t === "roll" && mine && ok && st.t === "roll") return this.roll();
    if (m.t === "skip" && mine && ok && st.t === "queue") { if (m.x && p.m >= SKIP) { p.m -= SKIP; S.pot += SKIP; p.q = 0; return this.step("roll", { p: p.i, skip: 1 }, 300); } p.q--; return this.step("stand", { p: p.i, q: p.q }, 1500, "next"); }
    if (m.t === "buy" && mine && ok && st.t === "buy") {
      if (m.x && p.m >= TILES[st.tile].p) { p.m -= TILES[st.tile].p; S.own[st.tile] = [p.i, 0, 0]; this.stat(p.i).buy++; return this.step("sold", { p: p.i, tile: st.tile, sum: TILES[st.tile].p }, 2100, "done"); }
      if (!m.x) return this.auction(st.tile);
      return;
    }
    if (m.t === "bid") return this.bid(p, int(m.x));
    if (m.t === "fold") return this.fold(p);
    if (m.t === "end" && mine && ok && st.t === "more") return this.next();
    if (m.t === "ride" && mine && ok && st.t === "metro") {
      const to = int(m.x);
      if (!(to >= 0 && to < SIZE) || to === p.at || p.m < RIDE) return this.done();
      p.m -= RIDE; S.pot += RIDE; const n = (to - p.at + SIZE) % SIZE, home = p.at + n >= SIZE;
      const from = p.at, gift = home && !S.dry ? HOME : 0; p.at = to; p.m += gift; if (home) this.stat(p.i).lap++;
      return this.step("ride", { p: p.i, from, to, home: gift }, 2400, "land");
    }
    if (m.t === "pick" && mine && ok && st.t === "pick") {
      const q = this.p(m.x); if (!q || q === p || q.out) return;
      if (st.k === "swap") { const a = p.at; p.at = q.at; q.at = a; return this.step("swap", { p: p.i, o: q.i }, 2000, "done"); }
      const x = Math.min(q.m, st.sum); q.m -= x; p.m += x; return this.step("gain", { p: p.i, sum: x, from: q.i }, 1700, "done");
    }
    if (m.t === "nudge" && !mine && st.p && !X.then && this.now() - (X.nudge || 0) > 6000) { X.nudge = this.now(); return this.tell("nudge", { p: st.p, by: p.i }); }
    if (m.t === "bust" && mine && st.t === "debt") return this.bust();
    if (p.out || this.busy) return;
    if (m.t === "build") { const t = int(m.x); if (canBuild(S, p.i, t) && p.m >= floorCost(t) && !(st.t === "debt" && mine)) { p.m -= floorCost(t); S.own[t][1]++; this.stat(p.i).floor++; this.tell("build", { p: p.i, tile: t, l: S.own[t][1] }); } }
    else if (m.t === "sell") { const t = int(m.x), o = S.own[t]; if (o && o[0] === p.i && o[1] > 0) { o[1]--; p.m += floorCost(t) / 2; this.tell("unbuild", { p: p.i, tile: t, l: o[1] }); } }
    else if (m.t === "pawn") { const t = int(m.x), o = S.own[t]; if (o && o[0] === p.i && !o[2] && !o[1]) { o[2] = 1; p.m += pawnSum(t); this.tell("pawn", { p: p.i, tile: t }); } }
    else if (m.t === "redeem") { const t = int(m.x), o = S.own[t]; if (o && o[0] === p.i && o[2] && p.m >= redeemSum(t)) { o[2] = 0; p.m -= redeemSum(t); this.tell("redeem", { p: p.i, tile: t }); } }
    else if (m.t === "offer") this.offer(p, m);
    else if (m.t === "deal") this.deal(p, m);
    else if (m.t === "drop") S.offers = S.offers.filter(o => o.a !== p.i);
    else return;
    this.after();
  }
  // după orice mișcare de bani: poate datornicul are acum destul
  after() {
    const S = this.S, st = S.st;
    if (st.t === "debt") { const p = this.p(st.p); if (p.m >= st.sum) return this.settle(); st.can = worthNow(S, p.i) >= st.sum ? 1 : 0; }
    S.offers = S.offers.filter(o => this.fair(o));
  }

  // ---------- schimburile ----------
  // o ofertă: a dă (dm lei, dt cartiere) și cere de la b (cm lei, ct cartiere)
  fair(o) {
    const S = this.S, a = this.p(o.a), b = this.p(o.b), all = (ts, id) => ts.every(t => S.own[t] && S.own[t][0] === id);
    return !!a && !!b && a !== b && !a.out && !b.out && a.m >= o.dm && b.m >= o.cm && all(o.dt, o.a) && all(o.ct, o.b) && o.dt.length + o.ct.length > 0;
  }
  offer(p, m) {
    const S = this.S, ts = x => Array.isArray(x) ? x.map(int).filter((t, i, a) => t >= 0 && t < SIZE && a.indexOf(t) === i).slice(0, 8) : [], sum = x => Math.max(0, int(x) || 0);
    const o = { id: ++this.X.nid, a: p.i, b: String(m.to), dm: sum(m.dm), dt: ts(m.dt), cm: sum(m.cm), ct: ts(m.ct) };
    if (!this.fair(o)) return;
    S.offers = S.offers.filter(x => x.a !== p.i).concat(o); this.X.ob = this.now() + 1500 + this.rnd() * 1500;
    this.tell("offer", { o: o.id, p: p.i, q: o.b, dm: o.dm, dt: o.dt, cm: o.cm, ct: o.ct });
  }
  deal(p, m) {
    const S = this.S, o = S.offers.find(x => x.id === m.x && x.b === p.i); if (!o) return;
    S.offers = S.offers.filter(x => x !== o);
    if (!m.yes || !this.fair(o)) return this.tell("no", { p: o.a, q: o.b });
    const a = this.p(o.a), b = this.p(o.b);
    a.m += o.cm - o.dm; b.m += o.dm - o.cm; o.dt.forEach(t => { S.own[t][0] = b.i; }); o.ct.forEach(t => { S.own[t][0] = a.i; });
    this.stat(a.i).deal++; this.stat(b.i).deal++;
    this.tell("deal", { p: a.i, q: b.i, dm: o.dm, dt: o.dt, cm: o.cm, ct: o.ct });
  }

  // ---------- ceasul ----------
  tick() {
    const S = this.S, X = this.X, t = this.now();
    let ch = false;
    S.pl.forEach(p => { const on = p.bot || t - (p.seen || 0) < 9000 ? 1 : 0; if (on !== p.on) { p.on = on; ch = true; } });
    if (S.ph === "lobby" && S.pl.some(p => !p.on && t - (p.seen || 0) > 30000)) { S.pl = S.pl.filter(p => p.on || t - (p.seen || 0) <= 30000); ch = true; }
    if (ch) this.change();
    if (S.ph !== "play") return;
    const d = t - (X.tick || t); X.tick = t;
    // pauză, sau au plecat toți oamenii: timpul stă pe loc
    if (S.pause || S.pl.every(p => p.bot || !p.on) && S.pl.some(p => !p.bot)) { this.slide(d); return; }
    if (X.then && t >= X.at) { const f = X.then; X.then = null; return this[f](); }
    if (S.st.t === "bid" && t >= X.at) return this.sold();
    this.robots(t);
  }
  robots(t) {
    const S = this.S, X = this.X, st = S.st;
    // ofertele primite de roboți
    const of = S.offers.find(o => { const b = this.p(o.b); return b && b.bot; });
    if (of && t > (X.ob || 0) && !this.busy) { X.ob = t + 1500; this.deal(this.p(of.b), { x: of.id, yes: this.likes(of) }); this.after(); return this.change(); }
    if (st.t === "bid") {
      if (t < X.open) return;
      for (const id of st.in) {
        const p = this.p(id); if (!p.bot && p.on) continue;
        if (!X.think[id]) X.think[id] = { max: Math.min(p.m - 30, this.want(p.i, st.tile) * (.75 + this.rnd() * .4)), at: t + 700 + this.rnd() * 1600 };
        const w = X.think[id]; if (t < w.at || st.by === id) continue;
        w.at = t + 900 + this.rnd() * 1900;
        const next = st.top + 10 * (1 + Math.floor(this.rnd() * 3));
        if (st.top + 10 > w.max) this.fold(p); else this.bid(p, Math.floor(Math.min(next, w.max) / 10) * 10);
        return;
      }
      return;
    }
    if (X.then || !st.p) return;
    const p = this.p(st.p); if (!p) return;
    if (p.bot) { if (!X.bot) X.bot = Math.max(t, X.open) + 700 + this.rnd() * 900 + (this.pace || 0); if (t < X.bot) return; }
    else if (t < (p.on ? X.due : Math.min(X.due, (X.open || t) + 15000))) return;
    X.bot = 0; this.auto(p);
  }
  // Ce-ar face robotul în locul lui p la pasul de acum
  auto(p) {
    const S = this.S, st = S.st, m = { i: p.i }, own = ownedBy(S, p.i);
    const keep = 70 + Math.min(180, S.round * 9);
    if (st.t === "roll") { if (p.bot) this.plan(p, keep); return this.S.st === st ? this.roll() : 0; }
    if (st.t === "queue") return this.act(p, { t: "skip", x: p.m > 250 && Object.keys(S.own).length < 16 });
    if (st.t === "buy") { const v = this.want(p.i, st.tile), c = TILES[st.tile].p; return this.act(p, { t: "buy", x: p.bot && p.m >= c && (p.m - c >= keep || v > c * 1.5 && p.m - c >= 15) ? 1 : 0 }); }
    if (st.t === "more") return this.next();
    if (st.t === "metro") {
      const free = TILES.map((T, i) => i).filter(i => TILES[i].p && !S.own[i] && p.m - RIDE - TILES[i].p >= 40 && i !== p.at).sort((a, b) => this.want(p.i, b) / TILES[b].p - this.want(p.i, a) / TILES[a].p);
      return this.act(p, { t: "ride", x: p.bot && free.length && this.want(p.i, free[0]) > TILES[free[0]].p * 1.25 ? free[0] : -1 });
    }
    if (st.t === "pick") { const r = this.live().filter(q => q !== p).sort((a, b) => b.m - a.m); return this.act(p, { t: "pick", x: r[0].i }); }
    if (st.t === "debt") {
      if (worthNow(S, p.i) < st.sum) return this.bust();
      const a = own.filter(t => !S.own[t][1] && !S.own[t][2]).sort((x, y) => price(S, x) - price(S, y))[0], b = own.filter(t => S.own[t][1]).sort((x, y) => price(S, x) - price(S, y))[0];
      const lone = a != null && (TILES[a].t === "kiosk" || inGroup(S, p.i, TILES[a].g) < 2);
      if (lone || b == null) this.act(p, { t: "pawn", x: a }); else this.act(p, { t: "sell", x: b });
      return this.change();
    }
  }
  // Înainte să dea cu zarul, robotul construiește, răscumpără și propune schimburi
  plan(p, keep) {
    const S = this.S;
    for (let k = 0; k < 6; k++) {
      const c = ownedBy(S, p.i).filter(t => canBuild(S, p.i, t) && p.m - floorCost(t) >= keep).sort((a, b) => (price(S, b, S.own[b][1] + 1) - price(S, b)) / floorCost(b) - (price(S, a, S.own[a][1] + 1) - price(S, a)) / floorCost(a))[0];
      if (c == null) break;
      this.act(p, { t: "build", x: c });
    }
    const back = ownedBy(S, p.i).filter(t => S.own[t][2] && p.m - redeemSum(t) >= keep * 1.5)[0];
    if (back != null) this.act(p, { t: "redeem", x: back });
    if (this.rnd() < .3 && !S.offers.some(o => o.a === p.i)) {
      const seek = [];
      GROUP.forEach((ts, g) => { const n = inGroup(S, p.i, g); if (n === 1 || n === 2) ts.forEach(t => { if (S.own[t] && S.own[t][0] !== p.i) seek.push(t); }); });
      const t = seek[Math.floor(this.rnd() * seek.length)];
      if (t != null) { const sum = Math.round(Math.min(p.m - keep, this.want(p.i, t) * (.85 + this.rnd() * .25)) / 10) * 10; if (sum >= TILES[t].p * .9) this.act(p, { t: "offer", to: S.own[t][0], dm: sum, dt: [], cm: 0, ct: [t] }); }
    }
  }
  // Cât prețuiește o căsuță pentru cineva
  want(id, t) {
    const S = this.S, T = TILES[t], o = S.own[t], floors = o ? o[1] * (T.t === "hood" ? floorCost(t) : 0) : 0;
    if (T.t === "kiosk") return T.p * (.95 + .3 * KIOSKS.filter(k => k !== t && S.own[k] && S.own[k][0] === id).length);
    const mine = GROUP[T.g].filter(x => x !== t && S.own[x] && S.own[x][0] === id).length, foe = S.pl.some(q => q.i !== id && GROUP[T.g].filter(x => x !== t && S.own[x] && S.own[x][0] === q.i).length === 1);
    return T.p * ([1.05, 1.75, 2.1][mine] + (foe ? .15 : 0)) + floors;
  }
  likes(o) {
    const sum = (id, ts) => ts.reduce((n, t) => n + this.want(id, t), 0), g = o.dm + sum(o.b, o.dt), l = o.cm + sum(o.b, o.ct);
    const danger = o.ct.some(t => TILES[t].t === "hood" && inGroup(this.S, o.a, TILES[t].g) >= 1) ? 1.3 : 1.05;
    return g >= l * danger;
  }
}
