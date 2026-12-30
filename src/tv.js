// Ecranul de televizor: masa, cărțile, prezentatorul și mersul rundei. Aici rulează și regulile (Game).
import { ANIMALS, Game, MIN, REACTIONS, chaosTimes, introTimes, revealTimes } from "./game.js";
import { Net } from "./net.js";
import { qrcode } from "./qrcode.js";
import { $, awake, calm, disk, list, make, newId, num, quote, ranked, tab, text, whole } from "./util.js";
import { play, unlock } from "./sound.js";

const root = document.documentElement, tv = $("tv");
const CW = 15, CH = 20;                 // cartea, în rem; 1rem = 16px pe un ecran de 1920×1080
const wideW = 21, wideH = 15;           // la cuvinte și nume, cartea stă culcată, ca literele să fie mari
let rem = 16, W = 120, H = 67.5;
let game, net, code = "", S = null, scene = "lobby", key = "", timers = [], elapsed = 0, lastBeat = Date.now(), endAt = 0, downSince = 0, turn = "";
const seats = new Map();

// ---------- cronologia unei scene ----------
const clear = () => { timers.forEach(clearTimeout); timers = []; };
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
// Face ceva la ms de la începutul scenei; dacă momentul a trecut (pagină reîncărcată), face pe loc
const at = (ms, fn) => { if (ms - elapsed <= 0) fn(true); else later(ms - elapsed, () => fn(false)); };
const move = (e, frames, ms, easing, delay) => e.animate(frames, { duration: calm ? 1 : ms, easing: easing || "cubic-bezier(.2,.8,.2,1)", delay: calm ? 0 : delay || 0, fill: "backwards" });
const nameOf = id => { const p = S.pl.find(x => x.i === id); return p ? p.n : "Cineva"; };
const pic = a => `av/${a}.svg`;

// Schimbă un text cu o trecere scurtă, nu brusc
function swap(e, s) {
  if (e._s === s) return;
  const first = e._s === undefined || !e.textContent;
  e._s = s;
  const put = () => { e.textContent = whole(s); if (e === $("title")) { fitTitle(); if (scene === "table" || scene === "chaos") layout(); } if (s) move(e, [{ opacity: 0, transform: "translateY(1.2rem)" }, { opacity: 1, transform: "none" }], 420); };
  if (first || calm) return put();
  const a = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" });
  a.onfinish = () => { a.cancel(); if (e._s === s) put(); };
}
// Pe un rând dacă încape, altfel pe două rânduri cam la fel de lungi
function fitTitle() {
  const e = $("title"), st = e.style;
  st.maxWidth = "none"; st.whiteSpace = "nowrap"; st.display = "inline-block";
  let wide = 0;
  for (const size of [5.6, 5, 4.5]) { st.fontSize = size + "rem"; wide = e.offsetWidth / rem; if (wide <= W - 16) break; }
  st.whiteSpace = "";
  if (wide > W - 16) for (const part of [.54, .6, .68, .8]) { st.maxWidth = wide * part + "rem"; if (e.offsetHeight < 2.4 * 4.5 * rem) break; }
}
const note = (s, big) => { $("note").className = big ? "big" : ""; swap($("note"), s); };

// ---------- cărțile ----------
function seat(id) {
  let s = seats.get(id);
  if (s) return s;
  const el = make("div", "seat"), slot = make("div", "slot"), card = make("div", "card"), fly = make("div", "fly"), face = make("div", "face"), span = make("span"), img = make("img"), label = make("div", "label"), who = make("div", "who"), mini = make("img"), name = make("b"), sub = make("small"), badge = make("i", "badge"), gain = make("em", "gain");
  badge.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  img.alt = mini.alt = "";
  face.append(span, img); fly.append(face); card.append(fly); who.append(mini, name); label.append(who, sub);
  el.append(slot, card, label, badge, gain);
  $("table").append(el);
  s = { id, el, slot, card, fly, face, span, img, label, who, mini, name, sub, badge, gain, kind: "none", x: 0, y: 0, z: 1, fresh: true };
  card.style.visibility = "hidden";
  seats.set(id, s);
  return s;
}
function paint(s, kind, str) {
  s.face.className = "face " + kind;
  s.span.textContent = kind === "back" || kind === "wrong" ? "" : whole(str);
  s.span.style.cssText = "";
  if (kind === "up" || kind === "score") fit(s, str);
}
// Cel mai mare corp de literă care încape pe carte. Într-o rundă, toate cărțile folosesc aceeași mărime.
const SIZES = [10, 8.4, 7, 5.8, 4.8, 4, 3.4, 2.9, 2.5, 2.15, 1.8];
let common = 0;
function fit(s, str) {
  const e = s.span, w = (s.wide ? 18.2 : 11.6) * rem, h = (s.wide ? 11.5 : 15.5) * rem;
  for (let i = s.kind === "up" ? common : 0; i < SIZES.length; i++) {
    e.style.fontSize = SIZES[i] + "rem";
    if (e.scrollWidth <= w + 1 && e.offsetHeight <= h) return i;
  }
  e.style.wordBreak = "break-word";
  return SIZES.length - 1;
}
const wide = () => !!game.X.pair && game.X.pair.y !== "n";
function agree(ids) {
  const s = seat(ids[0]), was = { cls: s.face.className, str: s.span.textContent, css: s.span.style.cssText };
  let most = 0;
  common = 0;
  s.wide = wide();
  s.el.classList.toggle("wide", s.wide);
  s.face.className = "face up";
  ids.forEach(id => { s.span.style.cssText = ""; s.span.textContent = whole(show(S.a[id])); most = Math.max(most, fit(s)); });
  s.face.className = was.cls; s.span.textContent = was.str; s.span.style.cssText = was.css;
  common = most;
}
function face(s, kind, str, instant) {
  str = str == null ? "" : String(str);
  if (s.kind === kind && s.str === str) return;
  const was = s.kind;
  s.kind = kind; s.str = str;
  const go = s.go = (s.go || 0) + 1;
  if (kind === "none") {
    if (instant || calm) { s.card.style.visibility = "hidden"; return; }
    const a = move(s.fly, [{ transform: "none", opacity: 1 }, { transform: "translateY(-9rem) rotate(5deg)", opacity: 0 }], 300, "ease-in");
    a.onfinish = () => { if (s.go === go) s.card.style.visibility = "hidden"; };
    return;
  }
  if (was === "none") {
    paint(s, kind, str);
    s.card.style.visibility = "";
    if (instant || calm) return;
    const tilt = Math.random() * 24 - 12;
    move(s.fly, [{ transform: `translateY(${H - s.y + 6}rem) rotate(${tilt}deg)` }, { transform: `translateY(-.8rem) rotate(${-tilt / 6}deg)`, offset: .78 }, { transform: "none" }], 620, "cubic-bezier(.22,.7,.3,1)");
    return;
  }
  if (instant || calm) return paint(s, kind, str);
  const a = s.face.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: 150, easing: "ease-in", fill: "forwards" });
  a.onfinish = () => {
    a.cancel();
    if (s.go !== go) return paint(s, s.kind, s.str);
    paint(s, kind, str);
    move(s.face, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 260, "cubic-bezier(.2,.9,.3,1.25)");
  };
}
const mark = (s, cls, on) => s.el.classList.toggle(cls, !!on);
const wipe = (s, ...cls) => { cls.forEach(c => mark(s, c)); text(s.sub, ""); };

// ---------- așezarea pe masă ----------
function put(s, x, y, z, room, order, flat) {
  s.x = x; s.y = y; s.z = z; s.wide = !!flat;
  const w = (flat ? wideW : CW) * z / 2, h = (flat ? wideH : CH) * z / 2;
  if (s.fresh) s.el.classList.add("still");
  mark(s, "wide", flat);
  s.el.style.transform = `translate(${x}rem,${y}rem)`;
  s.el.style.zIndex = order || 1;
  s.card.style.transform = s.slot.style.transform = `scale(${z})`;
  s.badge.style.transform = s.gain.style.transform = `translate(${w - 1.1}rem,${-h - .9}rem)`;
  const base = scene === "spot" || scene === "lobby" ? .82 : scene === "final" && z < .5 ? .8 : 1, own = (room - .7) / base;
  s.label.style.width = own + "rem"; s.label.style.left = -own / 2 + "rem";
  s.label.style.transform = `translateY(${h + (scene === "lobby" ? .7 : 1.1)}rem) scale(${base})`;
  const long = s.who.offsetWidth / rem || 1;
  s.who.style.transform = long > own ? `translateX(${(own - long) / 2}rem) scale(${own / long})` : "";
  if (s.fresh) { void s.el.offsetWidth; s.el.classList.remove("still"); s.fresh = false; }
}
function rows(ids, top, bottom, max, gap, tail) {
  const n = ids.length, room = W - 11, flat = wide(), cw = flat ? wideW : CW, ch = flat ? wideH : CH;
  const size = (cols, lines) => Math.min(max, (room - (cols - 1) * gap) / (cols * cw), ((bottom - top) / lines - tail) / ch);
  const one = size(n, 1), two = size(Math.ceil(n / 2), 2), lines = n > 3 && two > one * 1.08 ? 2 : 1, z = lines === 2 ? two : one;
  const first = lines === 2 ? Math.ceil(n / 2) : n, step = ch * z + tail, y0 = (top + bottom) / 2 - step * lines / 2 + ch * z / 2;
  const pitch = Math.min(Math.max(cw * z + Math.max(gap, 3), scene === "chaos" ? 18 : 0), room / first);
  tv.classList.toggle("two", lines === 2);
  ids.forEach((id, i) => {
    const line = i < first ? 0 : 1, cols = line ? n - first : first, c = line ? i - first : i;
    put(seat(id), W / 2 + (c - (cols - 1) / 2) * pitch, y0 + line * step, z, pitch, 1, flat);
  });
}
function layout() {
  if (!S) return;
  let ids = S.pl.map(p => p.i);
  if (scene === "lobby") { for (let i = ids.length; i < MIN; i++) ids.push("gol" + i); }
  else if (scene === "table" || scene === "chaos") ids = S.in;
  else ids = ranked(S.pl).map(p => p.i);
  for (const [id, s] of seats) if (ids.indexOf(id) < 0) { s.el.remove(); seats.delete(id); }
  ids.forEach(id => {
    const p = S.pl.find(x => x.i === id), s = seat(id);
    text(s.name, p ? p.n : ""); mark(s, "off", p && !p.on); mark(s, "ghost", !p);
    if (p && s.av !== p.av) {
      if (s.av && s.kind === "back") move(s.face, [{ transform: "scale(1.12) rotate(-6deg)" }, { transform: "none" }], 420);
      s.av = p.av; s.img.src = s.mini.src = pic(p.av);
    }
  });
  const under = () => { const h = $("head"); return Math.max(16.5, (h.offsetTop + h.offsetHeight) / rem + 1.8); };
  if (scene === "lobby") {
    const k = Math.min(1, (H - 19.5) / 47.6);
    $("intro").style.transform = $("invite").style.transform = `scale(${k})`;
    const z = Math.min(.46, (W - 12) / ids.length / (CW + 3.4)), pitch = Math.max(CW * z + 2.4, Math.min(11, (W - 12) / ids.length));
    ids.forEach((id, i) => put(seat(id), 6 + CW * z / 2 + i * pitch, H - 13.6, z, pitch));
  } else if (scene === "table") rows(ids, under(), H - 8, 1.16, 2.6, 6.4);
  else if (scene === "chaos") rows(ids, under(), H - 6, .78, 2.6, ids.length > 6 ? 12.6 : 10.5);
  else if (scene === "spot") {
    const pitch = Math.min(15, (W - 11) / ids.length), z = Math.min(.5, (pitch - 1.6) / CW);
    ids.forEach((id, i) => put(seat(id), W / 2 + (i - (ids.length - 1) / 2) * pitch, H - 14.4, z, pitch));
  } else {
    // Podiumul: primul la mijloc, toți cu baza pe aceeași linie; la egalitate, cărți egale
    const top = ranked(S.pl).slice(0, 3), rest = ids.slice(3), base = rest.length ? H - 28 : H - 14, big = Math.min(1.35, (base - 15) / CH);
    top.forEach((p, i) => { const k = [1, .8, .66][p.rank - 1] * big; put(seat(p.i), W / 2 + [0, -1, 1][i] * (CW * big + 5), base - CH * k / 2, k, CW * big + 4.4, 3 - i); });
    const pitch = Math.min(17, (W - 10) / Math.max(1, rest.length));
    rest.forEach((id, i) => put(seat(id), W / 2 + (i - (rest.length - 1) / 2) * pitch, H - 15.8, Math.min(.38, (pitch - 1.6) / CW), pitch));
  }
}
function size() {
  rem = Math.min(innerWidth / 120, innerHeight / 62);
  rem = Math.max(6, Math.min(rem, innerWidth / 100));
  root.style.fontSize = rem + "px";
  W = innerWidth / rem; H = innerHeight / rem;
  if ($("title").textContent) fitTitle();
  seats.forEach(s => { s.fresh = true; if (s.kind === "up" || s.kind === "score") fit(s, s.str); });
  layout();
}
function go(name) { scene = name; tv.dataset.scene = name; layout(); }

// ---------- scenele ----------
const round = () => S.x2 ? "Ultima rundă, cu puncte duble" : `Runda ${S.r} din ${S.R}`;
const enter = {
  lobby() {
    dry(); hero(null);
    seats.forEach(s => { face(s, "none", "", true); wipe(s, "out", "done", "won", "talks", "bare"); });
    swap($("kick"), ""); swap($("title"), "");
    go("lobby");
  },
  ask() {
    dry(); hero(null);
    seats.forEach(s => { wipe(s, "out", "done", "duel", "won", "talks", "bare"); if (S.done.indexOf(s.id) < 0) face(s, "none"); });
    swap($("kick"), round());
    swap($("title"), S.redo ? "Altă întrebare, uitați-vă pe telefon" : "Răspundeți pe telefon");
    go("table");
    play("ask");
  },
  talk() {
    hero(null);
    const ids = S.in.filter(id => S.a[id] !== undefined), T = introTimes(ids.length);
    elapsed = S.wait > 0 ? T.open - S.wait : T.open + 1;
    swap($("kick"), round()); swap($("title"), "Răspunsurile voastre");
    go("table");
    agree(ids);
    S.in.forEach(id => face(seat(id), S.a[id] === undefined ? "none" : "back", "", true));
    ids.forEach((id, i) => at(T.flips + i * T.step, now => { face(seat(id), "up", show(S.a[id]), now); if (!now) play("flip"); }));
    at(T.question, () => { swap($("kick"), "Întrebarea era"); swap($("title"), S.q); });
  },
  reveal() {
    const ids = S.in.filter(id => S.a[id] !== undefined), all = !!S.all, T = (all ? chaosTimes : revealTimes)(ids.length);
    elapsed = S.wait > 0 ? T.open - S.wait : T.open + 1;
    if (elapsed >= T.spot) return (all ? chaos : spotlight)(true);
    go("table");
    agree(ids);
    ids.forEach(id => { const s = seat(id); face(s, "up", show(S.a[id]), true); mark(s, "done"); mark(s, "talks"); });
    swap($("kick"), "Întrebarea era"); swap($("title"), S.q); note("");
    at(T.votes, () => ids.forEach((id, i) => {
      const from = S.in.filter(v => S.votes[v] === id).map(nameOf), sub = seat(id).sub;
      text(sub, from.length ? (from.length === 1 ? "vot de la " : "voturi de la ") + list(from) : "niciun vot");
      move(sub, [{ opacity: 0, transform: "translateY(.6rem)" }, { opacity: 1, transform: "none" }], 350, "", i * 90);
    }));
    // Ordinea întoarcerii e aceeași la o reîncărcare a paginii
    const good = ids.filter(id => id !== S.imp).sort((a, b) => mix(a) - mix(b)), last = good[good.length - 1];
    if (all) {
      good.forEach((id, i) => at(T.out[i], now => { face(seat(id), "wrong", "", now); if (!now) play(i < 2 ? "wrong" : "safe"); if (!now && id === last) flood(id); }));
      at(T.spot, () => chaos(false));
      return;
    }
    good.forEach((id, i) => {
      if (i === good.length - 1 && good.length > 1) at(T.out[i] - 1300, now => { mark(seat(id), "duel", 1); mark(seat(S.imp), "duel", 1); if (!now) play("hold"); });
      at(T.out[i], now => { const s = seat(id); face(s, "back", "", now); mark(s, "out", 1); if (id === last) { mark(s, "duel"); mark(seat(S.imp), "duel"); } if (!now) play("safe"); });
    });
    at(T.wrong, now => { face(seat(S.imp), "wrong", "", now); if (!now) { play("wrong"); flood(S.imp); } });
    at(T.spot, () => spotlight(false));
  },
  final() {
    dry(); hero(null);
    const r = ranked(S.pl), win = r.filter(p => p.rank === 1);
    seats.forEach(s => wipe(s, "out", "done", "duel", "won", "bare"));
    swap($("kick"), "Clasament final");
    swap($("title"), !win.length ? "Gata jocul!" : win.length > 1 ? "Egalitate: " + list(win.map(p => p.n)) + "!" : "Câștigă " + win[0].n + "!");
    go("final");
    r.forEach((p, i) => { const s = seat(p.i); face(s, "score", p.s); text(s.sub, S.ti && S.ti[p.i] || ""); move(s.sub, [{ opacity: 0, transform: "translateY(.8rem)" }, { opacity: 1, transform: "none" }], 450, "", 900 + i * 220); });
    play("win"); confetti();
  }
};
const show = x => S.y === "o" ? nameOf(x) : typeof x === "number" ? num(x) : x;
const mix = id => { let h = S.k * 7 + 11; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

// ---------- prezentatorul ----------
const ASKS = {
  n: ["{n}, de ce {a}?", "{n}, {a}? Explică.", "{n}, convinge-ne: de ce {a}?", "{n}, {a}? Sigur?", "{n}, cum adică {a}?"],
  o: ["{n}, de ce {a}?", "{n}, ce-ai cu {a}?", "{n}, {a}? Explică.", "{n}, cum adică {a}?"],
  c: ["{n}, de ce „{a}”?", "{n}, „{a}”? Explică.", "{n}, cum adică „{a}”?", "{n}, convinge-ne: „{a}”?"],
  self: ["{n}, chiar tu?", "{n}, te-ai ales pe tine?"]
};
const EXCUSES = ["Așa scrie în program.", "Bip. Nu comentez.", "Am calculat de două ori.", "Întrebați-l pe celălalt robot.", "Eroare de sistem.", "Eu n-am sentimente."];
function present() {
  const id = S.order[S.turn], now = S.k + ":" + S.turn;
  S.in.forEach(x => mark(seat(x), "talks", x === id));
  if (!id) return note("Acum votați pe telefon!", true);
  if (turn === now) return;
  turn = now;
  const pick = ASKS[S.y === "o" && S.a[id] === id ? "self" : S.y];
  note(pick[(S.k * 5 + S.turn * 3) % pick.length].replace("{n}", nameOf(id)).replace("{a}", show(S.a[id])), true);
  play("turn");
  const p = S.pl.find(x => x.i === id);
  if (p.bot) later(2200, () => { if (turn === now && S.ph === "talk" && S.order[S.turn] === id) note(`${p.n}: ${quote(EXCUSES[(S.k * 3 + S.turn) % EXCUSES.length])}`, true); });
}
// O reacție trimisă de pe telefon pornește din cartea omului
function react(id, e) {
  const s = seats.get(id), all = tv.getElementsByClassName("fx");
  if (!s || all.length > 36 || calm) return;
  const i = make("img", "fx"), x = s.x + Math.random() * 5 - 5.2, y = s.y - (s.wide ? wideH : CH) * s.z / 2 - 2, lean = Math.random() * 30 - 15, up = 13 + Math.random() * 7;
  i.src = pic("r" + (e + 1)); i.alt = "";
  tv.append(i);
  i.animate([
    { transform: `translate(${x}rem,${y + 3}rem) scale(.2) rotate(0)`, opacity: 0 },
    { transform: `translate(${x}rem,${y}rem) scale(1.15) rotate(${lean}deg)`, opacity: 1, offset: .14 },
    { transform: `translate(${x + lean / 9}rem,${y - up * .6}rem) scale(1) rotate(${-lean}deg)`, opacity: 1, offset: .66 },
    { transform: `translate(${x + lean / 5}rem,${y - up}rem) scale(.9) rotate(${lean}deg)`, opacity: 0 }
  ], { duration: 2100, easing: "ease-out", fill: "both" }).onfinish = () => i.remove();
  play("pop");
}

const update = {
  lobby() {
    const n = S.pl.length;
    S.pl.forEach(p => { const s = seat(p.i); if (s.kind === "none") { face(s, "back"); play("join"); } });
    note(n === 0 ? "Merge de la 3 jucători în sus" : n < MIN ? (n === 1 ? "Mai trebuie 2 jucători" : "Mai trebuie un jucător") : `Sunteți ${n}. Apăsați „Începem” pe un telefon.`);
  },
  ask() {
    S.in.forEach(id => { const s = seat(id), on = S.done.indexOf(id) >= 0; if (on && s.kind === "none") { face(s, "back"); setTimeout(() => play("land"), 330); } else if (!on) face(s, "none"); });
    note(`Nu vă arătați ecranele. Au răspuns ${S.done.length} din ${S.in.length}.`);
  },
  talk() {
    S.in.forEach(id => { const s = seat(id), on = id in S.vo; if (on && !s.el.classList.contains("done")) play("vote"); mark(s, "done", on); });
    if (S.wait > 0) note(""); else present();
  },
  reveal() {
    const next = `Apăsați „${S.r >= S.R ? "Vezi clasamentul" : "Runda următoare"}” pe un telefon`;
    if (scene === "spot") note(next);
    if (scene === "chaos") note("Fiecare ia câte un punct de la cine nu l-a bănuit. " + next + ".");
  },
  final() { note("Încă un joc? Apăsați pe un telefon."); }
};

// Culoarea impostorului inundă ecranul, pornind din cartea lui
function flood(id) {
  const s = seat(id), e = $("flood"), far = Math.sqrt(W * W + H * H);
  e.style.left = s.x - 5 + "rem"; e.style.top = s.y - 5 + "rem"; e.style.display = "block";
  later(400, () => S.in.forEach(x => { if (seat(x).kind === "wrong") mark(seat(x), "bare", 1); }));
  const a = move(e, [{ transform: "scale(0)" }, { transform: `scale(${far / 4.6})` }], 900, "cubic-bezier(.6,0,.35,1)", 380);
  setTimeout(() => { if (S.ph === "reveal") tv.classList.add("hot"); }, calm ? 0 : 800);
  a.onfinish = () => { e.style.display = "none"; };
}
const dry = () => { tv.classList.remove("hot"); $("flood").style.display = "none"; };

let heroSeat = null;
function hero(from) {
  const old = heroSeat;
  heroSeat = null;
  if (old) move(old.fly, [{ transform: "none", opacity: 1 }, { transform: "translateY(-5rem)", opacity: 0 }], 260, "ease-in").onfinish = () => old.el.remove();
  if (!from) return;
  const s = heroSeat = seat("erou");
  seats.delete("erou");
  s.slot.remove(); s.label.remove(); s.badge.remove(); s.gain.remove();
  s.card.style.visibility = ""; s.img.src = pic(from.av);
  paint(s, "wrong"); s.kind = "wrong"; s.str = ""; s.el.className += " hero";
  s.wide = from.wide; mark(s, "wide", s.wide);
  s.el.classList.add("still");
  s.el.style.transform = `translate(${from.x}rem,${from.y}rem)`; s.card.style.transform = `scale(${from.z})`; s.el.style.zIndex = 5;
  void s.el.offsetWidth;
  s.el.classList.remove("still");
  return s;
}
function points(now) {
  S.pl.forEach(p => {
    const s = seat(p.i), g = S.gain[p.i];
    if (g) { text(s.gain, "+" + g); later(now ? 0 : 1300, () => mark(s, "won", 1)); }
  });
}
function spotlight(now) {
  const from = seat(S.imp), h = hero({ x: from.x || W / 2, y: from.y || H / 2, z: from.z || 1, wide: wide(), av: (S.pl.find(p => p.i === S.imp) || {}).av });
  tv.classList.add("hot");
  swap($("kick"), ""); swap($("title"), "");
  text($("who"), nameOf(S.imp) + "!");
  $("who").style.fontSize = nameOf(S.imp).length > 9 ? "7rem" : "9rem";
  text($("other"), quote(S.q2));
  const hits = S.in.filter(id => S.votes[id] === S.imp).map(nameOf);
  text($("caught"), (hits.length ? (hits.length === 1 ? "A ghicit " : "Au ghicit ") + list(hits) + "." : "N-a ghicit nimeni!") + (S.x2 ? " Puncte duble!" : ""));
  seats.forEach(s => { wipe(s, "out", "done", "duel", "bare", "talks"); if (now) s.fresh = true; });
  go("spot");
  S.pl.forEach(p => face(seat(p.i), "score", p.s, now));
  points(now);
  h.el.style.transform = `translate(${W * .245}rem,${(H - 21) / 2 + 1.8}rem)`;
  h.card.style.transform = `scale(${h.wide ? Math.min(1.7, W * .3 / wideW) : Math.min(1.7, (H - 28.5) / CH)})`;
  setTimeout(() => { if (heroSeat === h) face(h, "up", show(S.a[S.imp]), now); }, now ? 0 : 520);
  ["s1", "who", "s2", "other", "caught"].forEach((k, i) => move(k[0] === "s" ? document.querySelector("#spot ." + k) : $(k), [{ opacity: 0, transform: "translateX(2.4rem)" }, { opacity: 1, transform: "none" }], 520, "", now ? 0 : 160 + i * 150));
  update.reveal();
}
// Runda-surpriză: sub fiecare răspuns apare întrebarea pe care a avut-o omul
function chaos(now) {
  tv.classList.add("hot");
  const ids = S.in.filter(id => S.a[id] !== undefined);
  seats.forEach(s => { wipe(s, "out", "done", "duel", "bare", "talks"); if (now) s.fresh = true; });
  go("chaos");
  swap($("kick"), "Surpriză!"); swap($("title"), "Toți ați fost impostori!");
  agree(ids);
  ids.forEach((id, i) => {
    const s = seat(id);
    face(s, "up", show(S.a[id]), now); text(s.sub, S.all[id]);
    move(s.sub, [{ opacity: 0, transform: "translateY(1rem)" }, { opacity: 1, transform: "none" }], 450, "", now ? 0 : 500 + i * 160);
  });
  points(now);
  update.reveal();
}
function confetti() {
  if (calm) return;
  for (let i = 0; i < 26; i++) {
    const e = make("i", "bit" + (i % 4 === 0 ? " wrong" : ""), i % 4 === 0 ? "¿" : "?"), x = Math.random() * W, z = .7 + Math.random() * .7;
    tv.append(e);
    e.animate([{ transform: `translate(${x}rem,-6rem) rotate(0) scale(${z})` }, { transform: `translate(${x + Math.random() * 16 - 8}rem,${H + 6}rem) rotate(${Math.random() * 900 - 450}deg) scale(${z})` }], { duration: 2600 + Math.random() * 2400, delay: Math.random() * 1500, easing: "cubic-bezier(.3,.2,.7,.9)", fill: "both" }).onfinish = () => e.remove();
  }
}

function render(state) {
  S = state;
  const k = S.ph + S.k;
  if (k !== key) {
    clear(); key = k; elapsed = 0; turn = "";
    enter[S.ph]();
    if (S.ph === "talk" && S.wait > 0) later(S.wait, () => { S.wait = 0; update.talk(); clock(); });
  } else layout();
  update[S.ph]();
  text($("corner"), scene === "lobby" ? "" : "Cod " + code);
  clock();
}
// Linia de jos se scurge singură, cu o singură animație
function clock() {
  const bar = $("bar"), i = bar.firstElementChild, on = S.left > 0 && !(S.ph === "talk" && S.wait > 0);
  bar.classList.toggle("on", on);
  if (!on) { endAt = 0; return; }
  const end = Date.now() + S.left;
  if (Math.abs(end - endAt) < 700) return;
  endAt = end;
  i.style.transition = "none"; i.style.transform = `scaleX(${Math.min(1, S.left / S.dur)})`;
  void i.offsetWidth;
  i.style.transition = `transform ${S.left}ms linear`; i.style.transform = "scaleX(0)";
}

// ---------- camera ----------
function save() { disk.set("host", { code, at: Date.now(), S: game.S, X: game.X }); disk.set("used", game.X.used); }
function open(saved) {
  if (net) net.close();
  if (window.TV_TEST) setTimeout(() => window.TV_TEST(game));
  code = saved ? saved.code : String(1000 + Math.floor(Math.random() * 9000));
  const born = Date.now();
  const mine = net = new Net({
    onData(sub, m) {
      if (net !== mine) return;
      if (sub === "h") game.msg(m);
      // Alt televizor folosește deja codul: iau altul, dacă n-a intrat nimeni
      else if (sub === "s" && m && m.h !== game.S.h && game.S.ph === "lobby" && !game.S.pl.length && Date.now() - born < 9000) open(null);
    },
    onChange(up) { downSince = up ? 0 : Date.now(); if (up) publish(game.view()); }
  });
  downSince = Date.now();
  const publish = s => { if (net !== mine) return; save(); render(s); mine.send("s", s); };
  game = new Game({ saved, used: disk.get("used") || [], publish, react, tell: (id, m) => mine.send("p/" + id, m) });
  key = "";
  const url = location.origin + location.pathname.replace(/index\.html$/, "") + "#" + code;
  qr(url);
  $("qr").href = url;
  text($("addr"), (location.host + location.pathname).replace(/(index\.html)?$/, "").replace(/\/$/, ""));
  text($("code"), code);
  save(); render(game.view());
  mine.start(code, ["h", "s"]);
}
function qr(url) {
  const q = qrcode(0, "M");
  q.addData(url); q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w - 1; }
  $("qr").innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
}

// ---------- pornire ----------
export function startTv(isTv) {
  tv.hidden = false;
  document.body.className = "tvmode";
  size();
  addEventListener("resize", size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  // Aceeași cameră după o reîncărcare, dar nu și în al doilea tab
  const me = tab.get("tvid") || newId(), old = disk.get("host"), live = disk.get("tvlive");
  tab.set("tvid", me);
  const busy = live && live.id !== me && Date.now() - live.at < 2600;
  if (old && live) old.at = Math.max(old.at, live.at); // până când a fost aprins, nu până la ultima schimbare
  // o masă salvată de o versiune mai veche a jocului nu se mai potrivește
  open(old && old.S && old.X && old.X.st && !busy && Date.now() - old.at < 3 * 3600e3 ? old : null);
  disk.set("tvlive", { id: me, at: Date.now() });
  setTimeout(() => { ANIMALS.map(pic).concat(Array.from({ length: REACTIONS }, (_, i) => pic("r" + (i + 1)))).forEach(src => { new Image().src = src; }); }, 1500);
  let n = 0, said = 0;
  setInterval(() => {
    const t = Date.now();
    if (t - lastBeat > 5000) net.wake();
    lastBeat = t;
    game.tick(net.up);
    if (++n % 4 === 0) disk.set("tvlive", { id: me, at: t });
    if (n % 16 === 0) net.send("s", game.view());
    const s = endAt ? Math.ceil((endAt - t) / 1000) : 0, last = s > 0 && s <= (S.ph === "talk" && S.turn < S.order.length ? 3 : 10);
    tv.classList.toggle("low", last);
    if (last && s !== said) play("tick");
    said = s;
    const off = !net.up && downSince && t - downSince > 4000;
    $("net").hidden = !off;
    if (off) text($("net"), navigator.onLine === false ? "Televizorul nu are internet. Jocul așteaptă." : t - downSince > 20000 ? "Nu mă pot conecta. Verifică netul televizorului." : "Se conectează…");
  }, 250);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { net.wake(); awake(); } });
  addEventListener("online", () => net.wake());
  awake();

  // OK pe telecomandă sau un click: sunet și ecran complet, apoi „mai departe”
  const full = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const press = e => {
    unlock(); awake();
    if (e.target && e.target.closest && e.target.closest("#qr")) return;
    if (full && !isFull() && !tv.classList.contains("pressed")) { try { const r = full.call(root); if (r && r.catch) r.catch(() => {}); } catch (x) {} }
    else if (S.ph === "reveal") game.go("reveal", S.k);
    else if (S.ph === "talk") game.skip();
    tv.classList.add("pressed");
  };
  addEventListener("click", press);
  addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " " || e.keyCode === 13) { e.preventDefault(); press(e); } });
  document.addEventListener("fullscreenchange", () => { if (!isFull()) tv.classList.remove("pressed"); });
  let idle;
  const cursor = () => { tv.classList.remove("idle"); clearTimeout(idle); idle = setTimeout(() => tv.classList.add("idle"), 2500); };
  addEventListener("mousemove", cursor); cursor();
  if (isTv) $("qr").removeAttribute("href"); else text($("hint"), "Dă un click pentru sunet și ecran complet");
}
