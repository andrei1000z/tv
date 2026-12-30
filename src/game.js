// Regulile jocului. Rulează doar pe televizor; telefoanele trimit mesaje și primesc starea.
// S = ce are voie să vadă toată lumea. X = secretele (cine e impostorul, răspunsurile de până la dezvăluire).
import { draw, several } from "./questions.js";

export const MIN = 3, MAX = 12, ROUNDS = [5, 8, 12], REACTIONS = 5;
export const ASK = 60000, VOTE = 45000;
export const ANIMALS = ["vulpe", "panda", "broasca", "unicorn", "leu", "tigru", "koala", "bufnita", "pinguin", "arici", "caine", "pisica", "iepure", "hamster", "urs", "lup", "raton", "lenes", "broscuta", "rechin", "dinozaur", "flamingo", "papagal", "crocodil"];
const GONE = 12000; // atât stă un telefon tăcut până îl considerăm plecat

// Cât are fiecare ca să-și explice răspunsul
export const turnTime = n => Math.max(9000, Math.min(15000, Math.round(95000 / n)));
// Cât durează pe TV întoarcerea cărților cu răspunsuri și apariția întrebării
export const introTimes = n => {
  const step = Math.min(420, 2600 / n), flips = 700, question = flips + n * step + 1500;
  return { flips, step, question, open: question + 1700 };
};
// Dezvăluirea: întâi voturile, apoi se întorc pe rând cei nevinovați, la final impostorul
export const revealTimes = n => {
  const votes = 700, start = votes + 2600, others = Math.max(1, n - 1), step = Math.min(620, 3000 / others), out = [];
  let t = start;
  for (let i = 0; i < others; i++) {
    if (others > 1 && i === others - 1) t += 1300; // ultimii doi: suspans
    out.push(t);
    t += step;
  }
  const wrong = out[out.length - 1] + 900;
  return { votes, out, wrong, spot: wrong + 1500, open: wrong + 3000 };
};
// Runda-surpriză: prima carte iese greșită, apoi a doua, apoi toate
export const chaosTimes = n => {
  const votes = 700, out = [votes + 2600, votes + 4700], step = Math.min(420, 2400 / n);
  for (let i = 2; i < n; i++) out.push(out[1] + 1100 + (i - 2) * step);
  const wrong = out[n - 1];
  return { votes, out, wrong, spot: wrong + 1700, open: wrong + 3400 };
};

const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const BOTS = ["Robo", "Bip", "Tinichea"];

export class Game {
  constructor({ publish, tell, react, saved, used, now, rnd }) {
    this.publish = publish; this.tell = tell; this.react = react || (() => {}); this.now = now || Date.now; this.rnd = rnd || Math.random;
    const t = this.at = this.now();
    this.S = saved ? saved.S : { v: 0, h: Math.floor(this.rnd() * 1e9).toString(36), ph: "lobby", k: 0, r: 0, R: 8, pl: [] };
    this.X = saved ? saved.X : { used: used || [], recent: [], seen: {}, ans: {}, votes: {}, count: {}, st: {}, bot: {}, imp: "", pair: null, own: null, last: 0, fx: {} };
    if (saved) this.shift(t - saved.at);
  }
  // Televizorul a dormit: mutăm termenele, ca nimeni să nu piardă timp
  shift(ms) {
    const { S, X } = this;
    if (S.end) S.end += ms;
    if (S.open) S.open += ms;
    X.last += ms;
    if (X.t0) X.t0 += ms;
    for (const id in X.seen) X.seen[id] = this.now();
    for (const id in X.bot) X.bot[id] += ms;
  }
  p(id) { return this.S.pl.find(p => p.i === id); }
  get online() { return this.S.pl.filter(p => p.on); }
  any(a) { return a[Math.floor(this.rnd() * a.length)]; }
  stat(id) { return this.X.st[id] || (this.X.st[id] = { hit: 0, miss: 0, fool: 0, sus: 0, ms: 0, n: 0, fx: 0 }); }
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
    else if (m.t === "ok") { if (this.S.ph === "talk" && m.k === this.S.k && m.n === this.S.turn && this.S.order[m.n] === p.i) this.skip(); }
    else if (m.t === "opt") this.option(m.R);
    else if (m.t === "bot") this.bots(!!m.on);
    else if (m.t === "av") { p.av = this.animal(m.a, p.i, true); this.change(); }
    else if (m.t === "fx") this.reaction(p, m.e);
  }
  hi(m) {
    let p = this.p(m.i), changed = false;
    if (!p) {
      const name = clean(m.n, 12) || "Jucător";
      const old = this.S.pl.find(x => !x.on && !x.bot && plain(x.n) === plain(name));
      if (old) { this.swap(old.i, m.i); p = this.p(m.i); } // același om, de pe alt browser: își ia punctele înapoi
      else if (this.online.length >= MAX) return this.tell(m.i, { t: "full" });
      else { p = { i: m.i, n: this.unique(name), s: 0, on: true, av: this.animal(m.a, m.i) }; this.S.pl.push(p); }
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
  // Fiecare are animalul lui. next = vrea altul decât a
  animal(a, id, next) {
    const free = x => !this.S.pl.some(p => p.i !== id && p.av === x), at = ANIMALS.indexOf(a);
    if (at >= 0 && !next && free(a)) return a;
    const from = at >= 0 ? at + 1 : Math.floor(this.rnd() * ANIMALS.length);
    for (let i = 0; i < ANIMALS.length; i++) { const x = ANIMALS[(from + i) % ANIMALS.length]; if (free(x)) return x; }
    return ANIMALS[0];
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
      S.pl.push({ i: "robot" + (BOTS.indexOf(free) + 1), n: free, s: 0, on: true, bot: 1, av: "robot" });
    }
    this.change();
  }
  // Reacțiile zboară pe televizor și atât: nu schimbă starea jocului
  reaction(p, e) {
    const t = this.now();
    if (!(e >= 0 && e < REACTIONS) || t - (this.X.fx[p.i] || 0) < 180) return;
    this.X.fx[p.i] = t; this.stat(p.i).fx++;
    this.react(p.i, Math.floor(e));
  }

  // ---------- mersul jocului ----------
  // Orice telefon poate apăsa butonul. ph și k spun la ce ecran s-a apăsat, ca două apăsări să nu sară o rundă.
  go(ph, k) {
    const { S, X } = this, enough = this.online.length >= MIN;
    if (ph !== S.ph || k !== S.k) return;
    if (ph === "lobby" && enough) {
      S.pl.forEach(p => { p.s = 0; });
      X.count = {}; X.st = {};
      // Runda-surpriză vine în cam două din trei jocuri, niciodată în primele două runde sau în ultima
      const spots = S.R - 3;
      X.chaos = this.rnd() < .67 ? 3 + Math.floor(this.rnd() * spots) : 0;
      S.r = 1;
      this.deal();
    } else if (ph === "reveal" && this.now() >= S.open) {
      if (S.r >= S.R || !enough) this.final();
      else { S.r++; this.deal(); }
    } else if (ph === "final") this.lobby();
  }
  reset() { for (const f of ["in", "done", "q", "y", "a", "vo", "imp", "q2", "votes", "gain", "ti", "all", "x2", "order", "turn", "end", "open", "dur", "redo"]) delete this.S[f]; }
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
    if (S.r === S.R) S.x2 = 1;
    S.ph = "ask"; S.k++;
    S.in = this.online.map(p => p.i); S.done = [];
    if (X.imp && redo) X.count[X.imp]--;
    X.own = null; X.imp = "";
    if (X.chaos === S.r) {
      // Toți primesc întrebări diferite, iar pe TV apare una pe care n-a avut-o nimeni
      const d = several(S.in.length + 1, X.used, this.rnd);
      X.used = d.used; X.pair = { y: d.y, m: d.m, a: d.list[0] }; X.own = {};
      S.in.forEach((id, i) => { X.own[id] = d.list[i + 1]; });
    } else {
      // Cine a fost deja impostor are șanse mai mici, dar niciodată zero: altfel s-ar ghici din numărătoare
      const w = S.in.map(id => 1 / Math.pow(4, X.count[id] || 0)), sum = w.reduce((a, b) => a + b, 0);
      let x = this.rnd() * sum, i = 0;
      while (i < w.length - 1 && (x -= w[i]) > 0) i++;
      X.imp = S.in[i]; X.count[X.imp] = (X.count[X.imp] || 0) + 1;
      const d = draw(X.used, X.recent, this.rnd);
      X.used = d.used; X.pair = d.pair;
    }
    X.recent = [...X.recent, X.pair.y].slice(-2);
    X.ans = {}; X.votes = {}; X.last = X.t0 = t; X.bot = {};
    S.dur = ASK; S.end = t + ASK;
    S.pl.filter(p => p.bot).forEach(p => { X.bot[p.i] = t + 1800 + this.rnd() * 5000; });
    this.change();
    S.in.forEach(id => this.deliver(id));
  }
  // Întrebarea primită de fiecare
  mine(id) { const { X } = this; return X.own ? X.own[id] || X.pair.a : id === X.imp ? X.pair.b : X.pair.a; }
  deliver(id) {
    const { S, X } = this, p = this.p(id);
    if (!S.in || S.in.indexOf(id) < 0 || !X.pair || !p || p.bot) return;
    this.tell(id, { t: "q", k: S.k, y: X.pair.y, x: this.mine(id).x, m: X.pair.m });
  }
  check(x) {
    const { y, m } = this.X.pair;
    if (y === "n") return typeof x === "number" && x >= 0 && x <= m && Math.floor(x) === x ? x : null;
    if (y === "o") return this.S.in.indexOf(x) >= 0 ? x : null;
    return clean(x, 30) || null;
  }
  answer(p, m) {
    const { S, X } = this, t = this.now();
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
    if (!has(X.ans, p.i)) { const st = this.stat(p.i); st.ms += t - X.t0; st.n++; }
    X.ans[p.i] = x; X.last = t;
    if (!had) S.done = [...S.done, p.i];
    this.change();
  }
  talk() {
    const { S, X } = this, ids = Object.keys(X.ans);
    delete S.redo;
    S.ph = "talk"; S.y = X.pair.y; S.q = X.pair.a.x; S.a = { ...X.ans }; S.vo = {};
    // Fiecare e chemat pe rând să-și explice răspunsul, apoi se votează
    S.order = ids.map(id => [this.rnd(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    S.turn = 0;
    S.open = this.now() + introTimes(ids.length).open;
    S.dur = turnTime(ids.length); S.end = S.open + S.dur;
    X.bot = {};
    this.change();
  }
  skip() {
    const { S, X } = this, t = this.now();
    if (S.ph !== "talk" || t < S.open - 300 || S.turn >= S.order.length) return;
    S.turn++;
    S.dur = S.turn < S.order.length ? turnTime(S.order.length) : VOTE;
    S.end = t + S.dur;
    if (S.turn >= S.order.length) {
      X.last = Math.max(X.last, t + 1700); // o clipă de gândire, chiar dacă au votat deja toți
      S.pl.filter(p => p.bot).forEach(p => { X.bot[p.i] = t + 1500 + this.rnd() * 5000; });
    }
    this.change();
  }
  vote(p, m) {
    const { S, X } = this, t = this.now();
    if (S.ph !== "talk" || m.k !== S.k || S.in.indexOf(p.i) < 0 || m.x === p.i || !has(S.a, m.x) || t < S.open - 1500) return;
    X.votes[p.i] = m.x; X.last = Math.max(X.last, t);
    S.vo = { ...S.vo, [p.i]: +m.z || 1 };
    this.change();
  }
  reveal() {
    const { S, X } = this, gain = {}, ids = Object.keys(S.a), k = S.x2 ? 2 : 1;
    const voters = S.in.filter(id => this.p(id).on || X.votes[id]);
    if (X.own) {
      // Toți au fost impostori: fiecare ia un punct de la cine nu l-a bănuit
      ids.forEach(id => { gain[id] = voters.filter(v => v !== id && X.votes[v] !== id).length; });
      S.all = {}; ids.forEach(id => { S.all[id] = this.mine(id).x; });
    } else {
      let fooled = 0;
      for (const id of voters) if (id !== X.imp) {
        const st = this.stat(id);
        if (X.votes[id] === X.imp) { gain[id] = 2 * k; st.hit++; }
        else { gain[id] = 0; fooled++; if (X.votes[id]) st.miss++; }
        if (X.votes[id] && X.votes[id] !== X.imp) this.stat(X.votes[id]).sus++;
      }
      if (X.votes[X.imp]) this.stat(X.votes[X.imp]).sus++;
      gain[X.imp] = fooled * k; this.stat(X.imp).fool += fooled;
      S.imp = X.imp; S.q2 = X.pair.b.x;
    }
    for (const id in gain) this.p(id).s += gain[id];
    S.ph = "reveal"; S.votes = { ...X.votes }; S.gain = gain;
    delete S.end; delete S.dur;
    S.open = this.now() + (X.own ? chaosTimes : revealTimes)(ids.length).open;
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
    const st = id => this.stat(id), left = this.S.pl.map(p => p.i), out = {};
    const give = (title, score, min) => {
      const best = left.map(id => [score(st(id)), id]).filter(x => x[0] >= min).sort((a, b) => b[0] - a[0])[0];
      if (best) { out[best[1]] = title; left.splice(left.indexOf(best[1]), 1); }
    };
    give("Talent la minciuni", s => s.fool, 2);
    give("Nas de detectiv", s => s.hit, 2);
    give("Față suspectă", s => s.sus, 2);
    give("Radar stricat", s => s.miss, 2);
    give("Sufletul petrecerii", s => s.fx, 8);
    give("Răspuns fulger", s => s.n > 1 ? 60000 - s.ms / s.n : 0, 52000);
    give("Gândește profund", s => s.n > 1 ? s.ms / s.n : 0, 15000);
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
      const got = S.done.length, enough = got >= MIN && (X.own || has(X.ans, X.imp)), wait = S.in.filter(id => !has(X.ans, id) && this.p(id).on);
      if (!wait.length && got && t - X.last > 650) {
        if (enough) this.talk(); else if (this.online.length >= MIN) this.deal(true);
      } else if (t >= S.end) {
        if (enough) this.talk(); else if (this.online.length >= MIN && got) this.deal(true); else S.end = t + 20000;
      }
    } else if (S.ph === "talk") {
      const who = S.order[S.turn];
      if (who) {
        // Roboții se explică repede, iar cine a plecat nu ține lumea în loc
        const p = this.p(who), since = t - (S.end - S.dur);
        if (t >= S.end || since > 1500 && !p.on || since > 6000 && p.bot) this.skip();
      } else if (t >= S.end || t - X.last > 900 && !S.in.some(id => !has(X.votes, id) && this.p(id).on)) this.reveal();
    }
  }
  playBots(t) {
    const { S, X } = this;
    for (const id in X.bot) {
      const p = this.p(id);
      if (!p || t < X.bot[id] || S.in.indexOf(id) < 0) continue;
      delete X.bot[id];
      if (S.ph === "ask") {
        const side = this.mine(id), y = X.pair.y;
        let x = y === "o" ? this.any(S.in) : y === "c" ? this.any(side.w) : side.r[0] + Math.round(this.rnd() * (side.r[1] - side.r[0]));
        if (y === "n" && side.r[1] >= 300) x = Math.max(side.r[0], Math.round(x / (x > 1000 ? 500 : 50)) * (x > 1000 ? 500 : 50));
        this.answer(p, { k: S.k, x });
      } else this.vote(p, { k: S.k, x: this.any(Object.keys(S.a).filter(i => i !== id)) });
    }
  }
}
