// Regulile. Rulează pe televizor; telefoanele trimit doar ce apasă fiecare. Fiecare moment al jocului e un „pas” (S.st):
// unii pași țin un timp fix, cât durează animația, apoi trec singuri mai departe; alții așteaptă pe cineva.
import { BAIL, CELL, DECKS, EXTRA, FLATS, FLOORS, GROUP, GROUPS, HOME, HOTELS, POT, RAIL, RAILS, SIZE, START, TILES, TOP, TRIES, UTIL, UTILS } from "./board.js";

export const MIN = 2, MAX = 8, VER = 3, LENGTHS = [30, 60, 90, 0];
export const HOP = 210;
const clean = (x, n) => typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\ufeff]/g, "").replace(/\s+/g, " ").trim().slice(0, n) : "";
const int = x => typeof x === "number" && isFinite(x) ? Math.floor(x) : NaN, sum = (a, f) => a.reduce((n, x) => n + f(x), 0), pos = x => Math.max(0, int(x) || 0);
const BOTS = ["Robotel", "Tanti Tuța", "Nea Gigi", "Domnul Popa", "Doamna Ionescu", "Vecinul", "Administratorul"];

// ---------- ce se vede din stare; le folosesc și televizorul, și telefonul ----------
export const cash = (S, id) => { const p = S.pl.find(q => q.i === id); return p ? p.m : 0; };
export const ownedBy = (S, id) => Object.keys(S.own).map(Number).filter(t => S.own[t][0] === id);
export const has = (S, id, t) => !!S.own[t] && S.own[t][0] === id;
// Grupa din care face parte căsuța: cartierele de aceeași culoare, cele patru legături sau cele două facturi
export const mates = t => TILES[t].t === "hood" ? GROUP[TILES[t].g] : TILES[t].t === "rail" ? RAILS : UTILS;
export const count = (S, id, t) => mates(t).filter(x => has(S, id, x)).length;
export const full = (S, id, g) => GROUP[g].every(t => has(S, id, t));
export const floorCost = t => GROUPS[TILES[t].g].f;
// Chiria de acum; la facturi e de câte ori se înmulțesc zarurile. l = cu câte etaje (dacă nu spui, câte are)
export const price = (S, t, l) => {
  const T = TILES[t], o = S.own[t]; if (!o) return 0;
  if (T.t === "rail") return RAIL[count(S, o[0], t)];
  if (T.t === "util") return UTIL[count(S, o[0], t)];
  const k = l == null ? o[1] : l; return k ? T.r[k] : T.r[0] * (full(S, o[0], T.g) ? 2 : 1);
};
// Câte etaje și câte hoteluri mai are banca. Un hotel dă înapoi cele patru etaje de sub el.
export const supply = S => { let f = FLOORS, h = HOTELS; Object.keys(S.own).forEach(t => { const l = S.own[t][1]; if (l === TOP) h--; else f -= l; }); return [Math.max(0, f), Math.max(0, h)]; };
// Se construiește doar cu toată grupa, nimic amanetat, și pe rând: niciun cartier nu sare cu două etaje peste altul
export const mayBuild = (S, id, t) => { const o = S.own[t], T = TILES[t]; return !!o && o[0] === id && T.t === "hood" && o[1] < TOP && full(S, id, T.g) && GROUP[T.g].every(x => !S.own[x][2] && S.own[x][1] >= o[1]); };
export const canBuild = (S, id, t) => mayBuild(S, id, t) && supply(S)[S.own[t][1] === TOP - 1 ? 1 : 0] > 0;
// Ce se ridică dacă cere un etaj peste toată grupa: cartierele rămase jos, câte îi ajung băncii
export const nextUp = (S, g) => { const low = Math.min(...GROUP[g].map(t => S.own[t][1])); return low === TOP ? [] : GROUP[g].filter(t => S.own[t][1] === low).slice(0, supply(S)[low === TOP - 1 ? 1 : 0]); };
export const canSell = (S, id, t) => { const o = S.own[t], T = TILES[t]; return !!o && o[0] === id && o[1] > 0 && GROUP[T.g].every(x => S.own[x][1] <= o[1]); };
// Amanetul și schimburile merg numai dacă grupa n-are niciun etaj
export const bare = (S, t) => TILES[t].t !== "hood" || GROUP[TILES[t].g].every(x => !S.own[x] || !S.own[x][1]);
export const canPawn = (S, id, t) => { const o = S.own[t]; return !!o && o[0] === id && !o[2] && bare(S, t); };
export const pawnSum = t => TILES[t].p / 2, redeemSum = t => Math.round(TILES[t].p * .55);
const built = (S, t) => S.own[t][1] ? S.own[t][1] * floorCost(t) : 0;
export const wealth = (S, id) => cash(S, id) + sum(ownedBy(S, id), t => (S.own[t][2] ? TILES[t].p / 2 : TILES[t].p) + built(S, t));
// Cât ar putea strânge dacă vinde etajele și amanetează tot
export const worthNow = (S, id) => cash(S, id) + sum(ownedBy(S, id), t => built(S, t) / 2 + (S.own[t][2] ? 0 : pawnSum(t)));

export class Game {
  constructor(io, saved) {
    this.io = io; this.rnd = io.rnd || Math.random;
    if (saved && saved.X && saved.X.ver === VER) { this.S = saved.S; this.X = saved.X; this.slide(this.now() - (saved.at || this.now())); }
    else this.fresh();
  }
  now() { return this.io.now ? this.io.now() : Date.now(); }
  fresh(pl, len, pk, qk) {
    this.S = { h: this.S ? this.S.h : Math.random().toString(36).slice(2, 10), v: (this.S ? this.S.v : 0) + 1, ph: "lobby", len: len == null ? 60 : len, pk: pk == null ? 1 : pk, qk: qk ? 1 : 0, pl: pl || [], own: {}, pot: POT, turn: null, round: 0, st: { id: 0, t: "lobby" }, news: [], offers: [] };
    this.X = { ver: VER, sid: 0, nid: 0, then: null, at: 0, due: 0, dbl: 0, deck: [[], []], st: {}, z: {}, bot: 0, hist: [], ask: {}, rest: {} };
  }
  p(id) { return this.S.pl.find(p => p.i === id); }
  get me() { return this.p(this.S.turn); }
  live() { return this.S.pl.filter(p => !p.out); }
  stat(id) { const x = this.X.st; return x[id] || (x[id] = { paid: 0, got: 0, buy: 0, bid: 0, floor: 0, hotel: 0, lap: 0, jail: 0, pot: 0, deal: 0, card: 0, top: 0, hit: 0, pawn: 0 }); }
  change() { this.S.v++; if (!this.mute) this.io.publish(this.view()); }
  // Starea trimisă telefoanelor, cu timpii rămași (ceasurile lor pot fi diferite)
  view() {
    const S = this.S, X = this.X, t = this.now(), W = { ...S, ver: VER };
    if (S.ph === "play") {
      W.wait = Math.max(0, (X.open || 0) - t); W.time = X.end ? Math.max(0, X.end - t) : 0;
      if (S.st.t === "bid") W.left = Math.max(0, X.at - t); else if (S.st.t === "bill") W.left = Math.max(0, X.due - t);
    }
    return W;
  }
  slide(ms) { const X = this.X; ["at", "due", "open", "end", "bot", "ob", "nudge"].forEach(k => { if (X[k]) X[k] += ms; }); if (X.think) Object.keys(X.think).forEach(i => { X.think[i].at += ms; }); }

  // ---------- pașii ----------
  // fără „then”, pasul așteaptă pe cineva; ms e atunci cât stă telefonul blocat până se vede pe televizor despre ce e vorba
  step(t, data, ms, then) {
    const X = this.X, n = this.now(); if (this.S.ph === "play") this.shelf();
    this.S.st = { id: ++X.sid, t, ...data };
    X.then = then || null; X.at = then ? n + ms : 0; X.open = then ? 0 : n + (ms || 0);
    X.due = then ? 0 : n + (ms || 0) + ({ bid: 1e9, first: 14000, more: 25000, debt: 120000, bill: 7000 }[t] || 50000); X.bot = 0;
    this.change();
  }
  // banca anunță când etajele sunt pe terminate, când s-au terminat și când apar din nou
  shelf() { const X = this.X, f = supply(this.S)[0], was = X.left == null ? FLOORS : X.left; X.left = f; if (!f && was) this.tell("dry", {}); else if (f && !was) this.tell("wet", { n: f }); else if (f <= 6 && was > 6) this.tell("few", { n: f }); }
  tell(t, data) { const S = this.S; S.news = [...S.news, { id: ++this.X.nid, t, ...data }].slice(-8); }
  begin() {
    const S = this.S, X = this.X;
    X.deck = [[], []]; X.st = {}; X.t0 = this.now(); X.end = S.len ? X.t0 + S.len * 60000 : 0; X.hist = []; X.ask = {}; X.rest = {}; X.hits = {}; X.inc = {}; X.peak = null; X.left = FLOORS;
    S.ph = "play"; S.own = {}; S.pot = POT; S.round = 1; S.last = 0; S.offers = []; S.news = []; S.rank = S.ti = S.line = S.best = null; S.pause = null; S.turn = null;
    S.pl.forEach(p => { p.m = START; p.at = 0; p.q = 0; p.out = 0; p.c = 0; });
    this.note(); this.step("open", {}, 3100, S.qk ? "gift" : "throws");
  }
  // Startul rapid: fiecare primește două proprietăți la întâmplare și plătește prețul lor. Nimeni nu pornește cu o grupă întreagă.
  gift() {
    const S = this.S, all = TILES.map((T, t) => T.p ? [this.rnd(), t] : null).filter(Boolean).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const g = S.pl.map(p => { const a = all.pop(); let k = all.length - 1; while (k > 0 && mates(all[k]).length === 2 && mates(a).indexOf(all[k]) >= 0) k--; const b = all.splice(k, 1)[0]; [a, b].forEach(t => { S.own[t] = [p.i, 0, 0]; p.m -= TILES[t].p; this.stat(p.i).buy++; }); return [p.i, a, b]; });
    this.step("gift", { g }, 1500 + g.length * 620, "throws");
  }
  // Cine începe: aruncă toți deodată; la egalitate mai aruncă doar cei cu cel mai mult
  throws() { this.X.think = {}; this.step("first", { in: this.S.pl.map(p => p.i), r: {}, n: 0 }, 500); }
  toss(p) {
    const st = this.S.st, X = this.X, d = () => 1 + Math.floor(this.rnd() * 6); if (st.in.indexOf(p.i) < 0 || st.r[p.i]) return;
    st.r[p.i] = [d(), d()]; if (st.in.every(i => st.r[i])) { X.then = "order"; X.at = this.now() + 2100; } this.change();
  }
  order() {
    const S = this.S, st = S.st, v = i => st.r[i][0] + st.r[i][1], top = Math.max(...st.in.map(v)), w = st.in.filter(i => v(i) === top);
    if (w.length > 1) { this.X.think = {}; return this.step("first", { in: w, r: {}, n: st.n + 1 }, 500); }
    S.turn = this.X.first = w[0]; this.step("begins", { p: w[0] }, 2100, "start");
  }
  // averile de la începutul fiecărei ture, pentru graficul de la final
  note() { this.X.hist.push(this.S.pl.map(p => p.out ? 0 : wealth(this.S, p.i))); }
  start() { const p = this.me; this.X.dbl = 0; this.X.cell = 0; this.step(p.q > 0 ? "jail" : "roll", p.q > 0 ? { p: p.i, n: p.q } : { p: p.i }, 300); }
  roll(cell) {
    const d = () => 1 + Math.floor(this.rnd() * 6), a = d(), b = d(), X = this.X;
    X.dice = [a, b]; X.cell = cell ? 1 : 0; if (!cell && a === b) X.dbl++;
    this.step("dice", { p: this.S.turn, a, b, cell: X.cell, n: a === b ? X.dbl : 0 }, 2000, "go");
  }
  go() {
    const X = this.X, p = this.me, [a, b] = X.dice;
    if (X.cell) {
      if (a === b) { p.q = 0; return this.walk(a + b); }
      if (--p.q > 0) return this.step("stay", { p: p.i, n: p.q }, 1700, "next");
      X.owe = { p: p.i, o: null, sum: BAIL, pot: 1, why: "bail", then: "leave" }; return this.settle();
    }
    if (X.dbl === 3 && a === b) return this.step("speed", { p: p.i }, 1900, "arrest");
    this.walk(a + b);
  }
  leave() { this.me.q = 0; this.walk(this.X.dice[0] + this.X.dice[1]); }
  // n căsuțe înainte (sau înapoi); la trecerea pe la Start, mama dă bani
  walk(n) {
    const p = this.me, from = p.at, gift = n > 0 && from + n >= SIZE ? HOME : 0;
    p.at = (from + n + SIZE) % SIZE; p.m += gift; if (gift) this.stat(p.i).lap++;
    this.step("move", { p: p.i, from, n, home: gift }, Math.abs(n) * HOP * (Math.abs(n) > 12 ? .55 : 1) + 520, "land");
  }
  land() {
    const S = this.S, X = this.X, p = this.me, t = p.at, T = TILES[t], o = S.own[t], twice = X.twice ? 2 : 1; X.twice = 0; X.hits[t] = (X.hits[t] || 0) + 1;
    if (T.t === "start") return this.step("home", { p: p.i }, 1300, "done");
    if (T.t === "jail") return this.step("visit", { p: p.i }, 1300, "done");
    if (T.t === "park") { if (!S.pk) return this.step("park", { p: p.i, sum: 0 }, 1500, "done"); const x = S.pot; p.m += x; S.pot = POT; this.stat(p.i).pot += x; return this.step("park", { p: p.i, sum: x }, 3600, "done"); }
    if (T.t === "control") return this.step("control", { p: p.i }, 2300, "arrest");
    if (T.t === "card") return this.draw(T.d);
    if (T.t === "tax") return this.bill(t, T.sum);
    if (!o) return this.step("buy", { p: p.i, tile: t }, 500);
    if (o[0] === p.i) return this.step("mine", { p: p.i, tile: t }, 1100, "done");
    if (o[2]) return this.step("idle", { p: p.i, tile: t }, 1700, "done");
    this.bill(t, price(S, t) * (T.t === "util" ? X.dice[0] + X.dice[1] : 1) * twice);
  }
  arrest() { const p = this.me; p.at = CELL; p.q = TRIES; this.stat(p.i).jail++; this.X.dbl = 0; this.X.dice = [1, 2]; this.step("sent", { p: p.i }, 1900, "done"); }
  // Chitanța: suma împărțită pe rânduri, să se vadă pentru ce plătești. Cine plătește o poate grăbi de pe telefon.
  bill(t, total) {
    const S = this.S, T = TILES[t], o = S.own[t], pick = a => a[Math.floor(this.rnd() * a.length)];
    let names = T.t === "hood" ? [FLATS[o[1]], pick(T.items), pick(EXTRA)] : T.items.slice();
    if (total < 10) names = names.slice(0, 2);
    const parts = names.map((_, i) => i ? Math.max(1, Math.round(total * (.08 + this.rnd() * .2))) : 0);
    parts[0] = total - parts.reduce((a, b) => a + b, 0);
    this.X.owe = { p: S.turn, o: o ? o[0] : null, sum: total, pot: o ? 0 : 1, why: o ? "rent" : "tax", tile: t };
    this.step("bill", { p: S.turn, o: o ? o[0] : null, tile: t, sum: total, l: o ? o[1] : 0, rows: names.map((n, i) => [n, parts[i]]) }, 500);
  }
  // Plătește ce datorează; dacă n-are destul, jocul așteaptă să strângă banii
  settle() {
    const S = this.S, X = this.X, w = X.owe, p = this.p(w.p), q = w.o ? this.p(w.o) : null;
    if (p.m < w.sum) return this.step("debt", { p: p.i, o: w.o || null, sum: w.sum, can: worthNow(S, p.i) >= w.sum ? 1 : 0 }, 300);
    p.m -= w.sum; const s = this.stat(p.i); s.paid += w.sum; s.hit = Math.max(s.hit, w.sum);
    if (q) { q.m += w.sum; const z = this.stat(q.i); z.got += w.sum; z.top = Math.max(z.top, w.sum); if (w.why === "rent") { X.inc[w.tile] = (X.inc[w.tile] || 0) + w.sum; if (!X.peak || w.sum > X.peak[1]) X.peak = [w.tile, w.sum, p.i, q.i]; } } else if (S.pk) S.pot += w.sum;
    X.owe = null;
    this.step("paid", { p: p.i, o: w.o || null, sum: w.sum, pot: !q && S.pk ? 1 : 0, why: w.why }, 1700, w.then || "done");
  }
  owe(x, why) { this.X.owe = { p: this.S.turn, o: null, sum: x, why: why || "card" }; this.settle(); }
  // Falimentul: dacă datora unui jucător, acela ia tot ce a mai rămas; dacă datora băncii, cartierele se întorc la vânzare
  bust() {
    const S = this.S, X = this.X, w = X.owe, p = this.p(w.p), q = w.o ? this.p(w.o) : null, own = ownedBy(S, p.i), left = p.m + sum(own, t => built(S, t) / 2);
    own.forEach(t => { if (q) S.own[t] = [q.i, 0, S.own[t][2]]; else delete S.own[t]; });
    if (q) { q.m += left; q.c += p.c; this.stat(q.i).got += left; } else if (S.pk) S.pot += left;
    p.m = 0; p.c = 0; p.q = 0; p.out = S.pl.filter(x => x.out).length + 1; X.owe = null; X.dbl = 0; X.dice = [1, 2];
    S.offers = S.offers.filter(o => o.a !== p.i && o.b !== p.i);
    this.step("bust", { p: p.i, o: w.o || null, sum: left, got: q ? own : [] }, 5200, "done");
    if (q) { this.sets(q.i, own); this.change(); }
  }
  done() {
    const S = this.S, X = this.X, p = this.me, d = X.dice || [1, 2];
    if (this.live().length < 2) return this.finish();
    if (d[0] === d[1] && X.dbl && !X.cell && !p.q && !p.out) return this.step("roll", { p: p.i, again: X.dbl }, 300);
    if (!p.out && !p.bot && p.on && (X.rest[p.i] || 0) <= S.round && ownedBy(S, p.i).some(t => canBuild(S, p.i, t) && p.m >= floorCost(t))) { X.raised = 0; return this.step("more", { p: p.i }, 300); }
    this.next();
  }
  next() {
    const S = this.S, X = this.X, n = S.pl.length, k0 = S.pl.findIndex(p => p.i === S.turn), f = S.pl.findIndex(p => p.i === X.first);
    if (this.live().length < 2) return this.finish();
    let k = k0, lap = false;
    do { k = (k + 1) % n; if (k === f) lap = true; } while (S.pl[k].out);
    if (lap) { // s-a încheiat o tură de masă
      if (S.last) return this.finish();
      S.round++; this.note();
      if (X.end && this.now() >= X.end) { S.last = 1; this.tell("last", {}); }
    }
    S.turn = S.pl[k].i;
    this.start();
  }
  finish() {
    const S = this.S, X = this.X; this.note();
    S.rank = S.pl.map(p => { const own = ownedBy(S, p.i); return { i: p.i, m: p.m, h: own.length, f: sum(own, t => S.own[t][1]), w: p.out ? 0 : wealth(S, p.i), out: p.out || 0 }; }).sort((a, b) => b.w - a.w || b.out - a.out);
    // pentru grafic ajung câteva zeci de puncte
    const H = X.hist, every = Math.max(1, Math.ceil(H.length / 48)); S.line = S.pl.map((p, k) => H.filter((_, j) => j % every === 0 || j === H.length - 1).map(r => r[k] || 0));
    // recordurile serii: unde s-a oprit cel mai des cineva, ce a adus cei mai mulți bani, cea mai mare chirie
    const most = o => Object.keys(o).map(t => [+t, o[t]]).filter(x => TILES[x[0]].p).sort((a, b) => b[1] - a[1])[0] || null;
    S.best = { hot: most(X.hits), cash: most(X.inc), peak: X.peak };
    S.ti = this.titles(); S.ph = "final"; S.offers = []; X.then = null; X.owe = null;
    this.step("final", {}, 0);
  }
  // Fiecare primește titlul la care e cel mai bun; câștigătorul e mereu șeful orașului
  titles() {
    const S = this.S, st = id => this.stat(id), ti = {}, used = {}, W = S.rank[0].i;
    ti[W] = "Șeful Bucureștiului";
    const T = [["Proprietar de hoteluri", "hotel", 1], ["Regele schimburilor", "deal", 2], ["Constructor cu acte", "floor", 4], ["As la licitații", "bid", 2], ["Norocos la parcare", "pot", 250], ["Client fidel la închisoare", "jail", 2], ["Proprietar temut", "top", 300], ["Chiriașul anului", "paid", 700], ["Prieten cu amanetul", "pawn", 3], ["Colecționar de cartiere", "buy", 4], ["Cu cartea la el", "card", 4], ["Plimbăreț", "lap", 4]];
    const left = S.pl.map(p => p.i).filter(i => i !== W);
    T.forEach(([name, k, min]) => {
      const c = left.filter(i => !ti[i] && st(i)[k] >= min).sort((a, b) => st(b)[k] - st(a)[k]);
      if (c.length && !used[name]) { ti[c[0]] = name; used[name] = 1; }
    });
    const rest = ["Vecin de treabă", "Suflet bun", "Om de încredere", "Optimistul blocului", "Cu picioarele pe pământ", "Filozoful scării", "Rezervă de nădejde"];
    left.forEach(i => { if (!ti[i]) ti[i] = rest.shift(); });
    return ti;
  }

  // ---------- cărțile ----------
  draw(d) {
    const X = this.X; if (!X.deck[d].length) X.deck[d] = DECKS[d].map((_, i) => [this.rnd(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const c = X.deck[d].pop(); this.stat(this.S.turn).card++;
    this.step("card", { p: this.S.turn, d, c }, 3600 + DECKS[d][c].s.length * 24, "fate");
  }
  fate() {
    const S = this.S, X = this.X, p = this.me, L = DECKS[S.st.d][S.st.c], own = ownedBy(S, p.i), others = this.live().filter(q => q !== p);
    const gain = (x, from) => { p.m += x; this.step("gain", { p: p.i, sum: x, from: from || null }, 1700, "done"); }, phew = () => this.step("phew", { p: p.i }, 1600, "done");
    if (L.get) return gain(L.get);
    if (L.lose) return this.owe(L.lose);
    if (L.each > 0) { let n = 0; others.forEach(q => { const x = Math.min(q.m, L.each); q.m -= x; n += x; }); return gain(n, "all"); }
    if (L.each < 0) { const x = Math.min(-L.each, Math.floor(p.m / others.length)); others.forEach(q => { q.m += x; }); p.m -= x * others.length; return this.step("paid", { p: p.i, o: null, sum: x * others.length, all: 1 }, 1700, "done"); }
    if (L.bill) { const x = sum(own, t => S.own[t][1] === TOP ? L.bill[1] : S.own[t][1] * L.bill[0]); return x ? this.owe(x) : phew(); }
    if (L.lamps) return own.length ? this.owe(L.lamps * own.length) : phew();
    if (L.bonus) return own.length ? gain(L.bonus * own.length) : phew();
    if (L.free) { p.c++; return this.step("keep", { p: p.i }, 1700, "done"); }
    if (L.to != null) return this.walk((L.to - p.at + SIZE) % SIZE || SIZE);
    if (L.near) { let n = 1; while (TILES[(p.at + n) % SIZE].t !== "rail") n++; X.twice = 1; return this.walk(n); }
    if (L.hop) return this.walk(L.hop);
    if (L.jail) return this.arrest();
    if (L.pick) return this.step("pick", { p: p.i, k: L.pick, sum: L.sum || 0 }, 300);
    if (L.chip) { let n = 0; this.live().forEach(q => { const x = Math.min(q.m, L.chip); q.m -= x; n += x; }); if (S.pk) S.pot += n; return this.step("chip", { sum: n }, 2000, "done"); }
    if (L.rich) { const r = this.live().sort((a, b) => b.m - a.m), q = r[0], x = Math.min(L.rich, Math.floor(q.m / (r.length - 1))); r.forEach(z => { if (z !== q) z.m += x; }); q.m -= x * (r.length - 1); return this.step("paid", { p: q.i, o: null, sum: x * (r.length - 1), all: 1 }, 2000, "done"); }
    if (L.drop) { const t = own.filter(x => canSell(S, p.i, x)).sort((a, b) => floorCost(a) - floorCost(b))[0]; if (t == null) return phew(); S.own[t][1]--; return this.step("drop", { p: p.i, tile: t }, 2100, "done"); }
    if (L.grow) { const t = own.filter(x => canBuild(S, p.i, x)).sort((a, b) => floorCost(b) - floorCost(a))[0]; if (t == null) return gain(L.grow); S.own[t][1]++; this.stat(p.i).floor++; return this.step("grow", { p: p.i, tile: t }, 2100, "done"); }
    this.done();
  }

  // ---------- licitația ----------
  auction(t) {
    this.step("bid", { tile: t, top: 0, by: null, in: this.live().map(p => p.i) }, 0);
    this.X.at = this.now() + 9000; this.X.open = this.now() + 700; this.X.think = {};
    this.change();
  }
  bid(p, x) {
    const st = this.S.st, X = this.X;
    if (st.t !== "bid" || p.out || st.in.indexOf(p.i) < 0 || !(x >= st.top + 10) || x > p.m || st.by === p.i) return;
    st.top = x; st.by = p.i; X.at = Math.max(Math.min(X.at, this.now() + 9000), this.now() + 5200);
    if (st.in.length < 2) X.at = this.now() + 600;
    this.change();
  }
  fold(p) {
    const st = this.S.st;
    if (st.t !== "bid" || st.by === p.i || st.in.indexOf(p.i) < 0) return;
    st.in = st.in.filter(i => i !== p.i);
    if (!st.in.length || st.in.length === 1 && st.by) this.X.at = Math.min(this.X.at, this.now() + 600);
    this.change();
  }
  sold() {
    const S = this.S, st = S.st, p = st.by && this.p(st.by);
    if (!p) return this.step("nobody", { tile: st.tile }, 1700, "done");
    p.m -= st.top; this.stat(p.i).bid++; this.give(p, st.tile, st.top, 1);
  }
  give(p, t, x, bid) { this.S.own[t] = [p.i, 0, 0]; this.stat(p.i).buy++; this.step("sold", { p: p.i, tile: t, sum: x, bid: bid || 0 }, 2500, "done"); this.sets(p.i, [t]); this.change(); }
  // cineva tocmai a întregit o grupă?
  sets(id, ts) { const seen = []; ts.forEach(t => { const T = TILES[t]; if (T.t === "hood" && seen.indexOf(T.g) < 0 && full(this.S, id, T.g)) { seen.push(T.g); this.tell("set", { p: id, g: T.g }); } }); }

  // ---------- ce apasă jucătorii ----------
  msg(m) {
    if (!m || typeof m !== "object" || typeof m.i !== "string" || m.i.length > 24) return;
    const S = this.S, X = this.X, p = this.p(m.i);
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
      if (S.pl.length >= MAX || S.ph === "play" && S.round > 4 || S.ph === "final") return this.io.tell && this.io.tell(m.i, { t: S.ph === "lobby" || S.ph === "play" && S.round <= 4 ? "full" : "late" });
      p = { i: m.i, n: this.unique(n, m.i), k: this.look(m.k), m: START, at: 0, q: 0, out: 0, c: 0, on: 1, z: 0 };
      S.pl.push(p); if (S.ph === "play") { this.tell("join", { p: p.i }); this.X.hist.forEach(r => r.push(START)); }
      p.seen = this.now(); return this.change();
    }
    p.seen = this.now(); let ch = !p.on; p.on = 1;
    if (m.n && p.n !== n && this.unique(n, m.i) !== p.n) { p.n = this.unique(n, m.i); ch = true; }
    if (ch || m.v !== S.v) this.change();
  }
  unique(n, id) { let x = n, k = 2; while (this.S.pl.some(p => p.i !== id && p.n.toLowerCase() === x.toLowerCase())) x = n.slice(0, 10) + " " + k++; return x; }
  look(k) { const t = this.S.pl.map(p => p.k); k = int(k); if (k >= 0 && k < 8 && t.indexOf(k) < 0) return k; for (k = 0; t.indexOf(k) >= 0; k++); return k; }
  // jocul e în mijlocul unei mișcări sau al unei plăți: nu se construiește și nu se schimbă nimic atunci
  get busy() { return ["dice", "move", "bill", "card", "speed", "control", "sent", "bust", "paid"].indexOf(this.S.st.t) >= 0; }
  act(p, m) {
    const S = this.S, X = this.X, st = S.st, mine = st.p === p.i, ok = m.k == null || m.k === st.id;
    if (S.ph === "lobby") {
      if (m.t === "len" && LENGTHS.indexOf(m.x) >= 0) S.len = m.x;
      else if (m.t === "pk") S.pk = m.x ? 1 : 0;
      else if (m.t === "qk") S.qk = m.x ? 1 : 0;
      else if (m.t === "tok") { const k = int(m.x); if (k >= 0 && k < 8 && !S.pl.some(q => q.k === k)) p.k = k; }
      else if (m.t === "bot" && S.pl.length < MAX) { const n = BOTS.filter(b => !S.pl.some(q => q.n === b))[0]; S.pl.push({ i: "robot" + this.now().toString(36) + S.pl.length, n, k: this.look(), m: START, at: 0, q: 0, out: 0, c: 0, on: 1, bot: 1, z: 0 }); }
      else if (m.t === "nobot") S.pl = S.pl.filter(q => !q.bot);
      else if (m.t === "start" && S.pl.length >= MIN) this.begin();
      return;
    }
    if (S.ph === "final") { if (m.t === "again") { const z = X.z; this.fresh(S.pl.filter(q => q.on).map(q => ({ ...q, m: START, at: 0, q: 0, out: 0, c: 0 })), S.len, S.pk, S.qk); this.X.z = z; } return; }
    if (m.t === "pause") { S.pause = S.pause ? null : p.i; return; }
    if (m.t === "stop") { if (!S.last) { S.last = 1; this.tell("last", { p: p.i }); } S.pause = null; return; }
    if (S.pause) return;
    if (m.t === "noise" && p.out) { const k = int(m.x); if (k >= 0 && k < 4 && this.now() - (p.ny || 0) > 2500) { p.ny = this.now(); this.tell("noise", { p: p.i, x: k }); } return; }
    if (m.t === "roll" && ok && st.t === "first") return this.toss(p);
    if (m.t === "roll" && mine && ok && st.t === "roll") return this.roll();
    if (m.t === "bail" && mine && ok && st.t === "jail") {
      if (m.x === "pay" && p.m >= BAIL) { p.m -= BAIL; if (S.pk) S.pot += BAIL; p.q = 0; return this.step("free", { p: p.i, sum: BAIL }, 1500, "start"); }
      if (m.x === "card" && p.c) { p.c--; p.q = 0; return this.step("free", { p: p.i, sum: 0 }, 1500, "start"); }
      if (m.x === "dice") return this.roll(1);
      return;
    }
    if (m.t === "pay" && mine && ok && st.t === "bill") return this.settle();
    if (m.t === "buy" && mine && ok && st.t === "buy") {
      const c = TILES[st.tile].p; if (!m.x) return this.auction(st.tile);
      if (p.m >= c) { p.m -= c; this.give(p, st.tile, c); }
      return;
    }
    if (m.t === "bid") return this.bid(p, int(m.x));
    if (m.t === "fold") return this.fold(p);
    if (m.t === "end" && mine && ok && st.t === "more") { if (!X.raised) X.rest[p.i] = S.round + 3; return this.next(); }
    if (m.t === "pick" && mine && ok && st.t === "pick") {
      const q = this.p(m.x); if (!q || q === p || q.out) return;
      if (st.k === "swap") { const a = p.at, j = q.q; p.at = q.at; q.at = a; q.q = 0; p.q = j; X.dbl = j ? 0 : X.dbl; return this.step("swap", { p: p.i, o: q.i }, 2100, "done"); }
      const x = Math.min(q.m, st.sum); q.m -= x; p.m += x; return this.step("gain", { p: p.i, sum: x, from: q.i }, 1700, "done");
    }
    if (m.t === "nudge" && !mine && st.p && !X.then && this.now() - (X.nudge || 0) > 6000) { X.nudge = this.now(); return this.tell("nudge", { p: st.p, by: p.i }); }
    if (m.t === "bust" && mine && st.t === "debt") return this.bust();
    if (p.out || this.busy) return;
    if (m.t === "build") this.build(p, int(m.x), mine && st.t === "debt");
    else if (m.t === "raise") { const g = int(m.x); if (GROUP[g] && full(S, p.i, g)) nextUp(S, g).forEach(t => this.build(p, t, mine && st.t === "debt")); }
    else if (m.t === "sell") { const t = int(m.x); if (TILES[t] && canSell(S, p.i, t)) { S.own[t][1]--; p.m += floorCost(t) / 2; this.tell("unbuild", { p: p.i, tile: t, l: S.own[t][1] }); } }
    else if (m.t === "pawn") { const t = int(m.x); if (TILES[t] && canPawn(S, p.i, t)) { S.own[t][2] = 1; p.m += pawnSum(t); this.stat(p.i).pawn++; this.tell("pawn", { p: p.i, tile: t }); } }
    else if (m.t === "redeem") { const t = int(m.x), o = S.own[t]; if (o && o[0] === p.i && o[2] && p.m >= redeemSum(t)) { o[2] = 0; p.m -= redeemSum(t); this.tell("redeem", { p: p.i, tile: t }); } }
    else if (m.t === "offer") this.offer(p, m);
    else if (m.t === "deal") this.deal(p, m);
    else if (m.t === "drop") S.offers = S.offers.filter(o => o.a !== p.i);
    else return;
    this.after();
  }
  build(p, t, poor) {
    const S = this.S; if (!TILES[t] || poor || !canBuild(S, p.i, t) || p.m < floorCost(t)) return;
    p.m -= floorCost(t); const l = ++S.own[t][1], s = this.stat(p.i); s.floor++; if (l === TOP) s.hotel++; this.X.raised = 1; this.X.rest[p.i] = 0;
    this.tell("build", { p: p.i, tile: t, l });
  }
  // după orice mișcare de bani: poate datornicul are acum destul
  after() {
    const S = this.S, st = S.st; this.shelf();
    // nu mai are ce ridica sau cu ce: mergem mai departe singuri
    if (st.t === "more") { const p = this.p(st.p); if (!ownedBy(S, p.i).some(t => canBuild(S, p.i, t) && p.m >= floorCost(t))) this.X.due = Math.min(this.X.due, this.now() + 1700); }
    if (st.t === "debt") { const p = this.p(st.p); if (p.m >= st.sum) return this.settle(); st.can = worthNow(S, p.i) >= st.sum ? 1 : 0; }
    S.offers = S.offers.filter(o => this.fair(o));
  }

  // ---------- schimburile ----------
  // o ofertă: a dă (dm lei, dt cartiere, dc cărți de ieșire) și cere de la b (cm, ct, cc)
  fair(o) {
    const S = this.S, a = this.p(o.a), b = this.p(o.b), all = (ts, id) => ts.every(t => has(S, id, t) && bare(S, t));
    return !!a && !!b && a !== b && !a.out && !b.out && a.m >= o.dm && b.m >= o.cm && a.c >= o.dc && b.c >= o.cc && all(o.dt, o.a) && all(o.ct, o.b) && o.dt.length + o.ct.length + o.dc + o.cc > 0;
  }
  offer(p, m) {
    const S = this.S, ts = x => Array.isArray(x) ? x.map(int).filter((t, i, a) => t >= 0 && t < SIZE && a.indexOf(t) === i).slice(0, 12) : [];
    const o = { id: ++this.X.nid, a: p.i, b: String(m.to), dm: pos(m.dm), dt: ts(m.dt), dc: pos(m.dc), cm: pos(m.cm), ct: ts(m.ct), cc: pos(m.cc) };
    if (!this.fair(o)) return;
    o.n = 90000; S.offers = S.offers.filter(x => x.a !== p.i).concat(o); this.X.ob = this.now() + 1800 + this.rnd() * 1500;
    this.tell("offer", { o: o.id, p: p.i, q: o.b, dm: o.dm, dt: o.dt, dc: o.dc, cm: o.cm, ct: o.ct, cc: o.cc });
  }
  deal(p, m) {
    const S = this.S, o = S.offers.find(x => x.id === m.x && x.b === p.i); if (!o) return;
    S.offers = S.offers.filter(x => x !== o);
    if (!m.yes || !this.fair(o)) return this.tell("no", { p: o.a, q: o.b, o: o.id });
    const a = this.p(o.a), b = this.p(o.b);
    a.m += o.cm - o.dm; b.m += o.dm - o.cm; a.c += o.cc - o.dc; b.c += o.dc - o.cc; o.dt.forEach(t => { S.own[t][0] = b.i; }); o.ct.forEach(t => { S.own[t][0] = a.i; });
    this.stat(a.i).deal++; this.stat(b.i).deal++; this.X.rest[a.i] = this.X.rest[b.i] = 0;
    this.tell("deal", { o: o.id, p: a.i, q: b.i, dm: o.dm, dt: o.dt, dc: o.dc, cm: o.cm, ct: o.ct, cc: o.cc });
    this.sets(a.i, o.ct); this.sets(b.i, o.dt);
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
    // o ofertă la care nu răspunde nimeni expiră
    if (S.offers.length) { S.offers.forEach(o => { o.n -= d; }); if (S.offers.some(o => o.n <= 0)) { S.offers = S.offers.filter(o => o.n > 0); this.change(); } }
    if (X.then && t >= X.at) { const f = X.then; X.then = null; return this[f](); }
    if (S.st.t === "bid" && t >= X.at) return this.sold();
    this.robots(t);
  }
  robots(t) {
    const S = this.S, X = this.X, st = S.st;
    // ofertele primite de roboți; cele fără răspuns expiră
    const of = S.offers.find(o => { const b = this.p(o.b); return b && b.bot; });
    if (of && t > (X.ob || 0) && !this.busy) { X.ob = t + 1500; const b = this.p(of.b); this.deal(b, { x: of.id, yes: this.likes(of) }); this.after(); return this.change(); }
    if (st.t === "bid") {
      if (t < X.open) return;
      for (const id of st.in) {
        const p = this.p(id); if (!p.bot && p.on) continue;
        if (!X.think[id]) X.think[id] = { max: p.bot ? Math.min(p.m - 40, this.want(p.i, st.tile) * (.72 + this.rnd() * .4)) : 0, at: t + 700 + this.rnd() * 1600 };
        const w = X.think[id]; if (t < w.at || st.by === id) continue;
        w.at = t + 900 + this.rnd() * 1900;
        const next = st.top + 10 * (1 + Math.floor(this.rnd() * 4));
        if (st.top + 10 > w.max) this.fold(p); else this.bid(p, Math.floor(Math.min(next, w.max) / 10) * 10);
        return;
      }
      return;
    }
    if (st.t === "first") {
      if (X.then || t < X.open) return;
      st.in.forEach(id => { const p = this.p(id), w = X.think[id] || (X.think[id] = { at: t + 500 + this.rnd() * 2200 }); if (!st.r[id] && t >= (p.bot ? w.at : p.on ? X.due : X.open + 4000)) this.toss(p); });
      return;
    }
    if (X.then || !st.p) return;
    const p = this.p(st.p); if (!p) return;
    if (p.bot) { if (!X.bot) X.bot = Math.max(t, X.open) + ({ bill: 2100, roll: 600, buy: 1500 }[st.t] || 900) + this.rnd() * 800 + (this.pace || 0); if (t < X.bot) return; }
    else if (t < (p.on ? X.due : Math.min(X.due, (X.open || t) + 15000))) return;
    X.bot = 0; this.auto(p);
  }
  // Cea mai mare chirie pe care o poate întâlni: cu cât e mai mare, cu atât ține mai mulți bani de-o parte
  danger(id) { const S = this.S; return Object.keys(S.own).reduce((m, t) => S.own[t][0] === id || S.own[t][2] ? m : Math.max(m, TILES[t].t === "util" ? price(S, +t) * 7 : price(S, +t)), 0); }
  keep(id) { return Math.min(520, 50 + this.danger(id) * .42); }
  // Ce-ar face robotul în locul lui p la pasul de acum
  auto(p) {
    const S = this.S, st = S.st, keep = this.keep(p.i);
    if (st.t === "roll") { if (p.bot) this.plan(p, keep); return this.S.st === st ? this.roll() : 0; }
    if (st.t === "jail") { const early = Object.keys(S.own).length < 20; return this.act(p, { t: "bail", x: early && p.c ? "card" : early && p.m > 260 ? "pay" : "dice" }); }
    if (st.t === "bill") return this.settle();
    if (st.t === "buy") { const v = this.want(p.i, st.tile), c = TILES[st.tile].p; return this.act(p, { t: "buy", x: p.bot && p.m >= c && (p.m - c >= Math.min(keep, 160) || v > c * 1.45 && p.m - c >= 20) ? 1 : 0 }); }
    if (st.t === "more") return this.next();
    if (st.t === "pick") { const r = this.live().filter(q => q !== p).sort((a, b) => b.m - a.m); return this.act(p, { t: "pick", x: r[0].i }); }
    if (st.t === "debt") {
      if (worthNow(S, p.i) < st.sum) return this.bust();
      const own = ownedBy(S, p.i), low = (a, b) => price(S, a) / pawnSum(a) - price(S, b) / pawnSum(b), a = own.filter(t => canPawn(S, p.i, t)).sort((x, y) => (count(S, p.i, x) === mates(x).length) - (count(S, p.i, y) === mates(y).length) || low(x, y))[0], b = own.filter(t => canSell(S, p.i, t)).sort((x, y) => price(S, x) - price(S, y))[0];
      if (a != null && (b == null || count(S, p.i, a) < mates(a).length)) this.act(p, { t: "pawn", x: a }); else this.act(p, { t: "sell", x: b });
      return this.change();
    }
  }
  // Înainte să dea cu zarul, robotul construiește, răscumpără și propune schimburi
  plan(p, keep) {
    const S = this.S;
    for (let k = 0; k < 9; k++) {
      const gain = t => (price(S, t, S.own[t][1] + 1) - price(S, t)) / floorCost(t), c = ownedBy(S, p.i).filter(t => canBuild(S, p.i, t) && p.m - floorCost(t) >= keep).sort((a, b) => gain(b) - gain(a))[0];
      if (c == null) break;
      this.act(p, { t: "build", x: c });
    }
    const back = ownedBy(S, p.i).filter(t => S.own[t][2] && p.m - redeemSum(t) >= keep * 1.4).sort((a, b) => count(S, p.i, b) / mates(b).length - count(S, p.i, a) / mates(a).length)[0];
    if (back != null) this.act(p, { t: "redeem", x: back });
    if (this.rnd() < .55 && !S.offers.length) this.propose(p, keep);
  }
  // Cât valorează cartierele cuiva, cu tot cu șansa de a întregi o grupă
  stock(id, own) {
    let v = 0; const mine = t => own[t] && own[t][0] === id;
    GROUP.forEach((ts, g) => {
      const m = ts.filter(mine), all = sum(ts, t => TILES[t].p); if (!m.length) return;
      v += sum(m, t => TILES[t].p * (own[t][2] ? .5 : 1) + own[t][1] * GROUPS[g].f);
      if (m.length === ts.length) v += all * .95 + GROUPS[g].f * 2; else if (m.length === ts.length - 1) v += all * .2;
    });
    const k = t => own[t][2] ? .5 : 1, r = RAILS.filter(mine), u = UTILS.filter(mine);
    return v + sum(r, t => 200 * k(t)) + [0, 0, 60, 190, 420][r.length] + sum(u, t => 150 * k(t)) + [0, 0, 90][u.length];
  }
  // Ce câștigă fiecare dacă se face schimbul
  gains(o) {
    const S = this.S, N = { ...S.own }; o.dt.forEach(t => { N[t] = [o.b, N[t][1], N[t][2]]; }); o.ct.forEach(t => { N[t] = [o.a, N[t][1], N[t][2]]; });
    const d = id => this.stock(id, N) - this.stock(id, S.own); return [d(o.a) + o.cm - o.dm + 45 * ((o.cc || 0) - (o.dc || 0)), d(o.b) + o.dm - o.cm + 45 * ((o.dc || 0) - (o.cc || 0))];
  }
  // Robotul acceptă dacă iese în câștig și dacă celălalt nu câștigă mult mai mult decât el
  likes(o) { const [a, b] = this.gains(o), p = this.p(o.b), st = this.S.st; if (p.m + o.dm - o.cm < 20) return false; if (st.t === "debt" && st.p === p.i && o.dm > 0 && b > -60) return true; return b >= 15 && b >= a * .42; }
  // Caută un schimb care îi întregește o grupă și care e bun și pentru celălalt
  propose(p, keep) {
    const S = this.S, X = this.X, own = ownedBy(S, p.i), best = [], spare = own.filter(t => bare(S, t) && !(TILES[t].t === "hood" && count(S, p.i, t) >= mates(t).length - 1) && count(S, p.i, t) < mates(t).length);
    GROUP.forEach((ts, g) => {
      const miss = ts.filter(t => !has(S, p.i, t)); if (miss.length !== 1 || ts.length < 2 || !S.own[miss[0]]) return;
      const t = miss[0], b = S.own[t][0], key = b + ":" + t; if (!bare(S, t) || (X.ask[key] || 0) > S.round || (X.ask[b] || 0) > S.round) return;
      [null, ...spare].forEach(y => {
        const o = { a: p.i, b, dm: 0, dt: y == null ? [] : [y], cm: 0, ct: [t], dc: 0, cc: 0 }, [ga, gb] = this.gains(o), q = this.p(b);
        // banii care fac schimbul cinstit: celălalt câștigă cam jumătate din cât câștigă robotul
        let x = Math.round((ga * .55 - gb) / 1.55 / 10) * 10; x = Math.min(x, Math.floor((p.m - keep * .6) / 10) * 10); x = Math.max(x, -Math.floor((q.m - 60) / 10) * 10);
        if (x >= 0) o.dm = x; else o.cm = -x;
        const [na, nb] = this.gains(o); if (na > 40 && nb >= Math.max(25, na * .42) && p.m - o.dm >= 20) best.push([na, o, key]);
      });
    });
    best.sort((a, b) => b[0] - a[0]); if (!best.length) return;
    const [, o, key] = best[0]; X.ask[key] = S.round + 5; if (!this.p(o.b).bot) X.ask[o.b] = S.round + 3; /* oamenii nu trebuie pisați la fiecare tură */ this.act(p, { t: "offer", to: o.b, dm: o.dm, dt: o.dt, dc: 0, cm: o.cm, ct: o.ct, cc: 0 });
  }
  // Cât ar da robotul pe o căsuță liberă
  want(id, t) {
    const S = this.S, c = TILES[t].p, mine = this.stock(id, { ...S.own, [t]: [id, 0, 0] }) - this.stock(id, S.own), foe = S.pl.some(q => q.i !== id && mates(t).filter(x => x !== t).every(x => has(S, q.i, x)));
    return Math.max(c, mine) * 1.04 + (foe ? c * .35 : 0);
  }
}
