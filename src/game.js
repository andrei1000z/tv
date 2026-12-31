// Regulile jocului. Rulează doar pe televizor; telefoanele trimit mesaje și primesc starea.
// S = ce are voie să vadă toată lumea. X = secretele (cine e impostorul, răspunsurile de până la dezvăluire).
import { draw, nextKind, several } from "./questions.js";
import { doodle, isSketch } from "./sketch.js";

export const MIN = 3, MAX = 12, TWO = 6, // de la TWO jucători în sus sunt doi impostori
  ROUNDS = [5, 8, 12];
export const VER = 4; // se schimbă când starea salvată nu mai seamănă cu cea veche
export const ASK = 60000, DRAW = 90000, TALK = 120000;
const GONE = 12000; // atât stă un telefon tăcut până îl considerăm plecat

// Cât durează pe TV întoarcerea cărților cu răspunsuri și apariția întrebării
export const introTimes = n => {
  const step = Math.min(420, 2600 / n), flips = 700, question = flips + n * step + 1500;
  return { flips, step, question, open: question + 900 };
};
// Dezvăluirea: voturile, apoi se întunecă. Cărțile pleacă una câte una până rămân două (trei, la doi impostori),
// bate inima din ce în ce mai repede, o clipă de liniște, apoi se întoarce impostorul. k = câți impostori.
// În runda-surpriză (all) totul începe la fel, dar după impostor se întorc și celelalte (back).
export const revealTimes = (n, k = 1, all) => {
  const votes = 700, dark = votes + 2600, gone = Math.max(0, n - k - 1), step = Math.min(560, 2600 / Math.max(1, gone)), out = [], beats = [], wrong = [], back = [];
  for (let i = 0; i < gone; i++) out.push(dark + 1000 + i * step);
  const duel = dark + 1100 + gone * step;
  const heart = (t, times, gap) => { for (let i = 0; i < times; i++) { beats.push(t); t += gap; gap *= .84; } return beats[beats.length - 1] + 950; };
  let end = heart(duel + 1000, 6, 840);
  wrong.push(end);
  if (k > 1) wrong.push(end = heart(end + 950, 3, 520));
  if (all) for (let i = 0; i <= gone; i++) back.push(end = end + (i > 1 ? Math.min(300, 2400 / gone) : 1250));
  return { votes, dark, out, duel, beats, wrong, back, end, spot: end + 1500, open: end + 3000 };
};

const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const BOTS = ["Robo", "Bip", "Tinichea"];

export class Game {
  constructor({ publish, tell, saved, used, now, rnd }) {
    this.publish = publish; this.tell = tell; this.now = now || Date.now; this.rnd = rnd || Math.random;
    const t = this.at = this.now();
    this.S = saved ? saved.S : { v: 0, h: Math.floor(this.rnd() * 1e9).toString(36), ph: "lobby", k: 0, r: 0, R: 8, pl: [] };
    this.X = saved ? saved.X : { ver: VER, used: used || [], bag: [], kind: "", seen: {}, ans: {}, votes: {}, count: {}, st: {}, bot: {}, imps: [], pair: null, own: null, chaos: 0, last: 0, t0: 0 };
    if (saved) this.shift(t - saved.at);
  }
  // Televizorul a dormit: mutăm termenele, ca nimeni să nu piardă timp
  shift(ms) {
    const { S, X } = this;
    if (S.end) S.end += ms;
    if (S.open) S.open += ms;
    X.last += ms; X.t0 += ms;
    for (const id in X.seen) X.seen[id] = this.now();
    for (const id in X.bot) X.bot[id] += ms;
  }
  p(id) { return this.S.pl.find(p => p.i === id); }
  stat(id) { return this.X.st[id] || (this.X.st[id] = { hit: 0, miss: 0, fool: 0, sus: 0, ms: 0, n: 0 }); }
  get online() { return this.S.pl.filter(p => p.on); }
  view() {
    const t = this.now(), { end, open, ...s } = this.S;
    if (end) s.left = Math.max(0, end - t);
    if (open) s.wait = Math.max(0, open - t);
    return s;
  }
  change() { this.S.v++; this.publish(this.view()); }

  // ---------- mesaje de la telefoane ----------
  msg(m) {
    if (!m || typeof m !== "object" || typeof m.i !== "string" || !/^[a-z0-9]{6,24}$/.test(m.i)) return;
    if (m.t === "hi") return this.hi(m);
    const p = this.p(m.i);
    if (!p) return;
    this.X.seen[p.i] = this.now();
    if (m.t === "bye") return this.bye(p);
    if (!p.on) { p.on = true; this.change(); }
    if (m.t === "a") this.answer(p, m);
    else if (m.t === "v") this.vote(p, m);
    else if (m.t === "go") this.go(m.ph, m.k);
    else if (m.t === "opt") this.option(m.R);
    else if (m.t === "bot") this.bots(!!m.on);
  }
  hi(m) {
    let p = this.p(m.i), changed = false;
    if (!p) {
      const name = clean(m.n, 12) || "Jucător";
      const old = this.S.pl.find(x => !x.on && !x.bot && plain(x.n) === plain(name));
      if (old) { this.swap(old.i, m.i); p = this.p(m.i); } // același om, de pe alt browser: își ia punctele înapoi
      else if (this.online.length >= MAX) return this.tell(m.i, { t: "full" });
      else { p = { i: m.i, n: this.unique(name), s: 0, on: true }; this.S.pl.push(p); }
      changed = true;
    }
    if (!p.on) { p.on = true; changed = true; }
    this.X.seen[p.i] = this.now();
    if (changed) this.change();
    else if (m.v !== this.S.v) this.tell(p.i, { t: "s", s: this.view() });
    if (this.S.ph !== "lobby" && m.k !== this.S.k) this.deliver(p.i);
  }
  unique(name) {
    const taken = n => this.S.pl.some(p => plain(p.n) === plain(n));
    if (!taken(name)) return name;
    for (let i = 2; ; i++) if (!taken(name.slice(0, 10) + " " + i)) return name.slice(0, 10) + " " + i;
  }
  swap(a, b) {
    const all = JSON.parse(JSON.stringify({ S: this.S, X: this.X }).split(a).join(b));
    this.S = all.S; this.X = all.X;
  }
  bye(p) {
    if (this.S.ph === "lobby") this.S.pl = this.S.pl.filter(x => x !== p);
    else p.on = false;
    this.change();
  }
  option(R) { if (this.S.ph === "lobby" && ROUNDS.indexOf(R) >= 0 && R !== this.S.R) { this.S.R = R; this.change(); } }
  bots(on) {
    const { S } = this;
    if (S.ph !== "lobby") return;
    const have = S.pl.filter(p => p.bot).length;
    if (!on) { if (!have) return; S.pl = S.pl.filter(p => !p.bot); }
    else {
      const free = BOTS.find(n => !S.pl.some(p => p.n === n));
      if (!free || this.online.length >= MAX) return;
      S.pl.push({ i: "robot" + (BOTS.indexOf(free) + 1), n: free, s: 0, on: true, bot: 1 });
    }
    this.change();
  }

  // ---------- mersul jocului ----------
  // Orice telefon poate apăsa butonul. ph și k spun la ce ecran s-a apăsat, ca două apăsări să nu sară o rundă.
  go(ph, k) {
    const { S } = this, enough = this.online.length >= MIN;
    if (ph !== S.ph || k !== S.k) return;
    if (ph === "lobby" && enough) {
      S.pl.forEach(p => { p.s = 0; });
      this.X.count = {}; this.X.st = {};
      // Runda-surpriză vine în cam două din trei jocuri, niciodată în primele două runde sau în ultima
      this.X.chaos = this.rnd() < .67 ? 3 + Math.floor(this.rnd() * (S.R - 3)) : 0;
      S.r = 1;
      this.deal();
    } else if (ph === "reveal" && this.now() >= S.open) {
      if (S.r >= S.R || !enough) this.final();
      else { S.r++; this.deal(); }
    } else if (ph === "final") this.lobby();
  }
  reset() { for (const f of ["in", "done", "q", "y", "a", "vo", "two", "imps", "fooled", "q2", "votes", "gain", "all", "ti", "x2", "end", "open", "dur", "redo"]) delete this.S[f]; }
  lobby() {
    this.reset();
    this.S.ph = "lobby"; this.S.r = 0;
    this.S.pl = this.online.some(p => !p.bot) ? this.online : [];
    this.S.pl.forEach(p => { p.s = 0; });
    this.change();
  }
  deal(redo) {
    const { S, X } = this, t = this.now();
    this.reset();
    if (redo) S.redo = 1;
    if (S.r === S.R) S.x2 = 1; // ultima rundă: puncte duble
    S.ph = "ask"; S.k++;
    S.in = this.online.map(p => p.i); S.done = [];
    if (redo) X.imps.forEach(id => { X.count[id]--; });
    X.imps = []; X.own = null;
    if (X.chaos !== S.r) for (let k = S.in.length >= TWO ? 2 : 1; k > 0; k--) X.imps.push(this.pick(S.in.filter(id => X.imps.indexOf(id) < 0)));
    X.imps.forEach(id => { X.count[id] = (X.count[id] || 0) + 1; });
    if (X.chaos === S.r) {
      // Toți primesc întrebări diferite, iar pe TV apare una pe care n-a avut-o nimeni
      const d = several(S.in.length + 1, X.used, this.rnd);
      X.used = d.used; X.pair = { y: d.y, m: d.m, a: d.list[0] }; X.own = {};
      S.in.forEach((id, i) => { X.own[id] = d.list[i + 1]; });
    } else {
      const next = nextKind(X.bag, X.kind, this.rnd), d = draw(next.y, X.used, this.rnd);
      X.bag = next.bag; X.used = d.used; X.pair = d.pair;
    }
    X.kind = X.pair.y;
    X.ans = {}; X.votes = {}; X.last = X.t0 = t; X.bot = {};
    S.dur = X.kind === "d" ? DRAW : ASK; S.end = t + S.dur;
    S.pl.filter(p => p.bot).forEach(p => { X.bot[p.i] = t + 1800 + this.rnd() * 5000; });
    this.change();
    S.in.forEach(id => this.deliver(id));
  }
  // Cine a fost deja impostor are șanse mai mici, dar niciodată zero: altfel s-ar ghici din numărătoare
  pick(ids) {
    const w = ids.map(id => 1 / Math.pow(4, this.X.count[id] || 0));
    let x = this.rnd() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (x -= w[i]) > 0) i++;
    return ids[i];
  }
  bad(id) { return this.X.imps.indexOf(id) >= 0; }
  // Întrebarea primită de fiecare
  mine(id) { const { X } = this; return X.own ? X.own[id] || X.pair.a : this.bad(id) ? X.pair.b : X.pair.a; }
  // Sunt destule răspunsuri: cel puțin un impostor, iar ceilalți sunt mai mulți
  enough() {
    const ids = Object.keys(this.X.ans), bad = ids.filter(id => this.bad(id)).length;
    return ids.length >= MIN && (!!this.X.own || bad > 0 && ids.length - bad > bad);
  }
  deliver(id) {
    const { S, X } = this, p = this.p(id);
    if (!S.in || S.in.indexOf(id) < 0 || !X.pair || !p || p.bot) return;
    this.tell(id, { t: "q", k: S.k, y: X.pair.y, x: this.mine(id).x, m: X.pair.m });
  }
  check(x) {
    const { y, m } = this.X.pair;
    if (y === "n") return typeof x === "number" && x >= 0 && x <= m && Math.floor(x) === x ? x : null;
    if (y === "o") return this.S.in.indexOf(x) >= 0 ? x : null;
    if (y === "d") return isSketch(x) ? x : null;
    return clean(x, 30) || null;
  }
  answer(p, m) {
    const { S, X } = this;
    if (S.ph !== "ask" || m.k !== S.k || S.in.indexOf(p.i) < 0) return;
    const had = S.done.indexOf(p.i) >= 0;
    if (m.x === null) { // vrea să schimbe
      if (!had) return;
      delete X.ans[p.i]; S.done = S.done.filter(id => id !== p.i);
      return this.change();
    }
    const x = this.check(m.x);
    if (x === null) return;
    if (had && X.ans[p.i] === x) return this.tell(p.i, { t: "s", s: this.view() });
    if (!has(X.ans, p.i) && X.kind !== "d") { const st = this.stat(p.i); st.ms += this.now() - X.t0; st.n++; }
    X.ans[p.i] = x; X.last = this.now();
    if (!had) S.done = [...S.done, p.i];
    this.change();
  }
  talk() {
    const { S, X } = this, t = this.now();
    delete S.redo;
    X.imps = X.imps.filter(id => has(X.ans, id));
    S.two = (X.own ? Object.keys(X.ans).length >= TWO : X.imps.length > 1) ? 1 : 0;
    S.ph = "talk"; S.y = X.pair.y; S.q = X.pair.a.x; S.a = { ...X.ans }; S.vo = {};
    if (S.y === "d") for (const id in S.a) S.a[id] = 1; // desenele rămân pe televizor, telefoanele n-au nevoie de ele
    S.open = t + introTimes(Object.keys(S.a).length).open;
    S.dur = TALK; S.end = S.open + TALK;
    S.pl.filter(p => p.bot).forEach(p => { X.bot[p.i] = S.open + 3000 + this.rnd() * 6000; });
    this.change();
  }
  vote(p, m) {
    const { S, X } = this, t = this.now();
    if (S.ph !== "talk" || m.k !== S.k || S.in.indexOf(p.i) < 0 || m.x === p.i || !has(S.a, m.x) || t < S.open - 1500) return;
    X.votes[p.i] = m.x; X.last = t;
    S.vo = { ...S.vo, [p.i]: +m.z || 1 };
    this.change();
  }
  // Cine ghicește un impostor ia 2 puncte, chiar dacă e și el impostor. Impostorii iau câte un punct de la fiecare om păcălit.
  reveal() {
    const { S, X } = this, gain = {}, k = S.x2 ? 2 : 1;
    if (X.own) return this.surprise();
    let fooled = 0;
    for (const id of S.in) {
      const v = X.votes[id], hit = !!v && this.bad(v);
      if (!v && !this.p(id).on && !this.bad(id)) continue;
      gain[id] = hit ? 2 * k : 0;
      if (hit) this.stat(id).hit++; else if (v) this.stat(id).miss++;
      if (v && !hit) this.stat(v).sus++;
      if (!hit && !this.bad(id)) fooled++;
    }
    X.imps.forEach(id => { gain[id] = (gain[id] || 0) + fooled * k; this.stat(id).fool += fooled; });
    for (const id in gain) this.p(id).s += gain[id];
    S.ph = "reveal"; S.imps = [...X.imps]; S.q2 = X.pair.b.x; S.votes = { ...X.votes }; S.gain = gain;
    S.fooled = [fooled, Object.keys(gain).filter(id => !this.bad(id)).length];
    delete S.end; delete S.dur;
    S.open = this.now() + revealTimes(Object.keys(S.a).length, X.imps.length).open;
    this.change();
  }
  // Toți au fost impostori: fiecare ia un punct de la cine nu l-a bănuit
  surprise() {
    const { S, X } = this, ids = Object.keys(S.a), voters = S.in.filter(id => this.p(id).on || X.votes[id]);
    S.gain = {}; S.all = {};
    ids.forEach(id => { S.gain[id] = voters.filter(v => v !== id && X.votes[v] !== id).length; S.all[id] = this.mine(id).x; this.p(id).s += S.gain[id]; });
    S.ph = "reveal"; S.imps = []; S.votes = { ...X.votes };
    delete S.end; delete S.dur;
    S.open = this.now() + revealTimes(ids.length, S.two ? 2 : 1, true).open;
    this.change();
  }
  final() {
    this.reset();
    this.S.ph = "final";
    this.S.ti = this.titles();
    this.change();
  }
  // Fiecare pleacă acasă cu un titlu, ales după cum a jucat
  titles() {
    const left = this.S.pl.map(p => p.i), out = {};
    const give = (title, score, min) => {
      const best = left.map(id => [score(this.stat(id)), id]).filter(x => x[0] >= min).sort((a, b) => b[0] - a[0])[0];
      if (best) { out[best[1]] = title; left.splice(left.indexOf(best[1]), 1); }
    };
    give("Talent la minciuni", s => s.fool, 2);
    give("Nas de detectiv", s => s.hit, 2);
    give("Față suspectă", s => s.sus, 2);
    give("Radar stricat", s => s.miss, 2);
    give("Răspuns fulger", s => s.n > 1 ? 60000 - s.ms / s.n : 0, 52000);
    give("Gândește profund", s => s.n > 1 ? s.ms / s.n : 0, 18000);
    const rest = ["Mister total", "Om de încredere", "Pare că știe ceva", "Carismă pură", "Încă se încălzește", "Prezență regală", "Calm suspect", "Vede tot, tace"].map(x => [this.rnd(), x]).sort((a, b) => a[0] - b[0]);
    left.forEach((id, i) => { out[id] = rest[i % rest.length][1]; });
    return out;
  }

  // ---------- ceasul: chemat de 4 ori pe secundă ----------
  tick(connected = true) {
    const { S, X } = this, t = this.now(), gap = t - this.at;
    this.at = t;
    if (gap > 4000) this.shift(gap);
    if (!connected) { if (gap <= 4000) this.shift(gap); return; } // televizorul n-are net: timpul stă pe loc
    let changed = false;
    for (const p of S.pl) if (p.on && !p.bot && t - (X.seen[p.i] || 0) > GONE) { p.on = false; changed = true; }
    if (S.ph === "lobby" && S.pl.some(p => !p.on)) { S.pl = this.online; changed = true; }
    if (changed) this.change();
    // Au plecat toți cei din rundă: masa se strânge, ca să poată începe alții
    if (S.in && !S.in.some(id => this.p(id).on && !this.p(id).bot)) {
      X.empty = X.empty || t;
      if (t - X.empty > (this.online.some(p => !p.bot) ? 15000 : 600000)) { X.empty = 0; return this.lobby(); }
    } else X.empty = 0;
    if (S.ph === "ask" || S.ph === "talk") this.playBots(t);
    if (S.ph === "ask") {
      const got = S.done.length, enough = this.enough(), wait = S.in.filter(id => !has(X.ans, id) && this.p(id).on);
      if (!wait.length && got && t - X.last > 650) {
        if (enough) this.talk(); else if (this.online.length >= MIN) this.deal(true);
      } else if (t >= S.end) {
        if (enough) this.talk(); else if (this.online.length >= MIN && got) this.deal(true); else S.end = t + 20000;
      }
    } else if (S.ph === "talk") {
      const wait = S.in.filter(id => !has(X.votes, id) && this.p(id).on);
      if (t >= S.end || (t > S.open && !wait.length && t - X.last > 900)) this.reveal();
    }
  }
  playBots(t) {
    const { S, X } = this, any = a => a[Math.floor(this.rnd() * a.length)];
    for (const id in X.bot) {
      const p = this.p(id);
      if (!p || t < X.bot[id] || S.in.indexOf(id) < 0) continue;
      delete X.bot[id];
      if (S.ph === "ask") {
        const side = this.mine(id), y = X.pair.y;
        let x = y === "d" ? doodle(this.rnd) : y === "o" ? any(S.in) : y === "c" ? any(side.w) : side.r[0] + Math.round(this.rnd() * (side.r[1] - side.r[0]));
        if (y === "n" && side.r[1] >= 300) x = Math.max(side.r[0], Math.round(x / (x > 1000 ? 500 : 50)) * (x > 1000 ? 500 : 50));
        this.answer(p, { k: S.k, x });
      } else this.vote(p, { k: S.k, x: any(Object.keys(S.a).filter(i => i !== id)) });
    }
  }
}
