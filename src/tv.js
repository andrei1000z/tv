// Ecranul de televizor: masa, cărțile și mersul rundei. Aici rulează și regulile (Game).
import { Game, MIN, VER, introTimes, revealTimes } from "./game.js";
import { Net } from "./net.js";
import { qrcode } from "./qrcode.js";
import { $, awake, calm, disk, list, make, newId, num, quote, ranked, tab, text, whole } from "./util.js";
import { play, unlock } from "./sound.js";
import { SH, SW, curve, unpack } from "./sketch.js";

const root = document.documentElement, tv = $("tv");
const CW = 15, CH = 20;                 // cartea, în rem; 1rem = 16px pe un ecran de 1920×1080
const wideW = 21, wideH = 15;           // la cuvinte și nume, cartea stă culcată, ca literele să fie mari
let rem = 16, W = 120, H = 67.5;
let game, net, code = "", S = null, scene = "lobby", key = "", timers = [], elapsed = 0, lastBeat = Date.now(), endAt = 0, downSince = 0;
const seats = new Map();
let stage = null; // cărțile rămase în lumină la dezvăluire

// ---------- cronologia unei scene ----------
const clear = () => { timers.forEach(clearTimeout); timers = []; };
// Face ceva la ms de la începutul scenei; dacă momentul a trecut (pagină reîncărcată), face pe loc
const at = (ms, fn) => { if (ms - elapsed <= 0) fn(true); else timers.push(setTimeout(() => fn(false), ms - elapsed)); };
const move = (e, frames, ms, easing, delay) => e.animate(frames, { duration: calm ? 1 : ms, easing: easing || "cubic-bezier(.2,.8,.2,1)", delay: calm ? 0 : delay || 0, fill: "backwards" });
const nameOf = id => { const p = S.pl.find(x => x.i === id); return p ? p.n : "Cineva"; };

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

// ---------- cărțile ----------
function seat(id) {
  let s = seats.get(id);
  if (s) return s;
  const el = make("div", "seat"), slot = make("div", "slot"), card = make("div", "card"), fly = make("div", "fly"), face = make("div", "face"), span = make("span"), label = make("div", "label"), name = make("b"), sub = make("small"), badge = make("i", "badge"), gain = make("em", "gain");
  badge.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  face.append(span); fly.append(face); card.append(fly); label.append(name, sub);
  el.append(slot, card, label, badge, gain);
  $("table").append(el);
  s = { id, el, slot, card, fly, face, span, label, name, sub, badge, gain, kind: "none", x: 0, y: 0, z: 1, fresh: true };
  card.style.visibility = "hidden";
  seats.set(id, s);
  return s;
}
function paint(s, kind, str) {
  s.face.className = "face " + kind;
  s.span.textContent = kind === "back" ? "?" : kind === "wrong" ? "¿" : whole(str);
  s.span.style.cssText = "";
  if (s.art) { s.art.remove(); s.art = null; }
  if (kind === "up" && S.y === "d") {
    s.span.textContent = "";
    const box = make("div");
    box.innerHTML = `<svg class="art" viewBox="0 0 ${SW} ${SH}"><path d="${unpack(str).map(curve).join("")}"/></svg>`; // doar numere, deci sigur
    s.face.append(s.art = box.firstChild);
  } else if (kind === "up" || kind === "score") fit(s, str);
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
const wide = () => !!game.X.pair && "oc".indexOf(game.X.pair.y) >= 0;
function agree(ids) {
  if (S.y === "d") return;
  const s = seat(ids[0]), was = { cls: s.face.className, str: s.span.textContent, css: s.span.style.cssText };
  let most = 0;
  common = 0;
  s.wide = wide();
  s.el.classList.toggle("wide", s.wide);
  ids.forEach(id => { s.span.style.cssText = ""; s.span.textContent = whole(said(id)); most = Math.max(most, fit(s)); });
  s.face.className = was.cls; s.span.textContent = was.str; s.span.style.cssText = was.css;
  common = most;
}
function face(s, kind, str, instant) {
  str = str == null ? "" : String(str);
  if (s.kind === kind && s.str === str) return;
  const was = s.kind;
  s.kind = kind; s.str = str;
  const turn = s.turn = (s.turn || 0) + 1;
  if (kind === "none") {
    if (instant || calm) { s.card.style.visibility = "hidden"; return; }
    const a = move(s.fly, [{ transform: "none", opacity: 1 }, { transform: "translateY(-9rem) rotate(5deg)", opacity: 0 }], 300, "ease-in");
    a.onfinish = () => { if (s.turn === turn) s.card.style.visibility = "hidden"; };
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
    if (s.turn !== turn) return paint(s, s.kind, s.str);
    paint(s, kind, str);
    move(s.face, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 260, "cubic-bezier(.2,.9,.3,1.25)");
  };
}
const mark = (s, cls, on) => s.el.classList.toggle(cls, !!on);
const tidy = s => { ["out", "done", "dim", "hush", "won"].forEach(c => mark(s, c)); text(s.sub, ""); };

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
  // Eticheta are lățimea locului; doar numele prea lungi se micșorează
  const base = scene === "spot" || scene === "lobby" ? .82 : scene === "final" && z < .5 ? .8 : 1, own = (room - .7) / base, long = s.name.offsetWidth / rem || 1;
  s.label.style.width = own + "rem"; s.label.style.left = -own / 2 + "rem";
  s.label.style.transform = `translateY(${h + (scene === "lobby" ? .7 : 1.1)}rem) scale(${base})`;
  s.name.style.transform = long > own ? `translateX(${(own - long) / 2}rem) scale(${own / long})` : "";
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
  ids.forEach(id => { const p = S.pl.find(x => x.i === id), s = seat(id); text(s.name, p ? p.n : ""); mark(s, "off", p && !p.on); });
  if (scene === "lobby") {
    const k = Math.min(1, (H - 19.5) / 47.6);
    $("intro").style.transform = $("invite").style.transform = `scale(${k})`;
    const z = Math.min(.46, (W - 12) / ids.length / (CW + 3.4)), pitch = Math.max(CW * z + 2.4, Math.min(11, (W - 12) / ids.length));
    ids.forEach((id, i) => put(seat(id), 6 + CW * z / 2 + i * pitch, H - 13.6, z, pitch));
  } else if (scene === "table" || scene === "chaos") {
    const h = $("head"), top = Math.max(16.5, (h.offsetTop + h.offsetHeight) / rem + 1.8);
    if (scene === "table" && stage) rows(stage, top + 1, H - 6, 1.72, stage.length > 2 ? 7 : 11, 7);
    else if (scene === "table") rows(ids, top, H - 6.5, game.X.kind === "d" ? 1.6 : 1.16, 2.6, 6.4); else rows(ids, top, H - 6, .78, 2.6, ids.length > 6 ? 12.6 : 10.5);
  }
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
  seats.forEach(s => { s.fresh = true; if (!s.art && (s.kind === "up" || s.kind === "score")) fit(s, s.str); });
  layout();
}
function go(name) { scene = name; tv.dataset.scene = name; layout(); }

// ---------- scenele ----------
const was = () => S.y === "d" ? "Pe telefon scria" : "Întrebarea era";
const round = () => S.x2 ? "Ultima rundă, cu puncte duble" : `Runda ${S.r} din ${S.R}`;
const enter = {
  lobby() {
    dry(); hero(null);
    seats.forEach(s => { face(s, "none", "", true); tidy(s); });
    swap($("kick"), ""); swap($("title"), "");
    go("lobby");
  },
  ask() {
    dry(); hero(null);
    seats.forEach(s => { tidy(s); if (S.done.indexOf(s.id) < 0) face(s, "none"); });
    swap($("kick"), round());
    swap($("title"), S.redo ? "Altă întrebare, uitați-vă pe telefon" : game.X.kind === "d" ? "Desenați pe telefon" : "Răspundeți pe telefon");
    go("table");
    play("ask");
  },
  talk() {
    hero(null);
    const ids = Object.keys(S.a), T = introTimes(ids.length);
    elapsed = T.open - (S.wait || 0);
    swap($("kick"), round()); swap($("title"), S.y === "d" ? "Desenele voastre" : "Răspunsurile voastre");
    go("table");
    agree(ids);
    S.in.forEach(id => face(seat(id), S.a[id] === undefined ? "none" : "back", "", true));
    S.in.filter(id => S.a[id] !== undefined).forEach((id, i) => at(T.flips + i * T.step, now => { face(seat(id), "up", said(id), now); if (!now) play("flip"); }));
    at(T.question, () => { swap($("kick"), was()); swap($("title"), S.q); layout(); });
  },
  reveal() {
    const ids = S.in.filter(id => S.a[id] !== undefined), all = !!S.all, two = all ? !!S.two : S.imps.length > 1, T = revealTimes(ids.length, two ? 2 : 1, all);
    elapsed = T.open - (S.wait || 0); stage = null;
    if (elapsed >= T.spot) return (all ? chaos : spotlight)(true);
    go("table");
    agree(ids);
    S.in.forEach(id => mark(seat(id), "done"));
    ids.forEach(id => face(seat(id), "up", said(id), true));
    swap($("kick"), was()); swap($("title"), S.q);
    at(T.votes, () => ids.forEach((id, i) => {
      const from = S.in.filter(v => S.votes[v] === id).map(nameOf), sub = seat(id).sub;
      text(sub, from.length ? (from.length === 1 ? "vot de la " : "voturi de la ") + list(from) : "niciun vot");
      move(sub, [{ opacity: 0, transform: "translateY(.6rem)" }, { opacity: 1, transform: "none" }], 350, "", i * 90);
    }));
    // Ordinea e aceeași și după o reîncărcare a paginii. În runda-surpriză, întâi se întorc cei mai bănuiți.
    const sus = id => S.in.filter(v => S.votes[v] === id).length;
    const imps = all ? ids.slice().sort((a, b) => sus(b) - sus(a) || mix(a) - mix(b)).slice(0, two ? 2 : 1) : S.imps;
    const good = ids.filter(id => imps.indexOf(id) < 0).sort((a, b) => mix(a) - mix(b)), last = good.pop(), duel = ids.filter(id => id === last || imps.indexOf(id) >= 0);
    at(T.dark, () => { tv.classList.add("dark"); S.in.forEach(id => mark(seat(id), "out", S.a[id] === undefined)); swap($("kick"), ""); swap($("title"), two ? "Cine sunt impostorii?" : "Cine e impostorul?"); });
    good.forEach((id, i) => at(T.out[i], now => { face(seat(id), "back", "", now); mark(seat(id), "out", 1); if (!now) play("safe"); }));
    at(T.duel, () => { stage = duel; layout(); });
    // La fiecare bătaie, lumina sare de pe o carte pe alta; după ultima, toate stau nemișcate
    const first = mix("inima");
    T.beats.forEach((ms, i) => at(ms, now => {
      if (now) return;
      const left = duel.filter(id => seat(id).kind === "up"), id = left[(first + i) % left.length];
      left.forEach(x => { mark(seat(x), "dim", x !== id); mark(seat(x), "hush"); });
      play("beat");
      move(seat(id).fly, [{ transform: "none" }, { transform: "scale(1.07)", offset: .22 }, { transform: "scale(1.02)", offset: .5 }, { transform: "scale(1.05)", offset: .62 }, { transform: "none" }], 420, "ease-out");
      if (!(T.beats[i + 1] - ms < 900)) timers.push(setTimeout(() => left.forEach(x => { mark(seat(x), "dim"); mark(seat(x), "hush", 1); }), 460));
    }));
    imps.forEach((id, i) => at(T.wrong[i], now => { turn(id, now); if (!now && !all && i === imps.length - 1) { mark(seat(last), "out", 1); swap($("title"), ""); flood(id); } }));
    if (all) {
      [last, ...good].forEach((id, i) => at(T.back[i], now => {
        if (i === 1) { stage = null; layout(); }
        turn(id, now, i && "more", i);
        if (!now && T.back[i] === T.end) flood(id);
      }));
      at(T.spot, () => chaos(false));
      return;
    }
    at(T.spot, () => spotlight(false));
  },
  final() {
    dry(); hero(null);
    const r = ranked(S.pl), win = r.filter(p => p.rank === 1);
    seats.forEach(tidy);
    swap($("kick"), "Clasament final");
    swap($("title"), !win.length ? "Gata jocul!" : win.length > 1 ? "Egalitate: " + list(win.map(p => p.n)) + "!" : "Câștigă " + win[0].n + "!");
    go("final");
    r.forEach((p, i) => { const s = seat(p.i); face(s, "score", p.s); text(s.sub, S.ti && S.ti[p.i] || ""); move(s.sub, [{ opacity: 0, transform: "translateY(.8rem)" }, { opacity: 1, transform: "none" }], 450, "", 900 + i * 220); });
    play("win"); confetti();
  }
};
// Răspunsul cuiva, așa cum apare pe carte (la desene, desenul însuși)
const said = id => { const x = S.a[id]; return S.y === "d" ? game.X.ans[id] : S.y === "o" ? nameOf(x) : typeof x === "number" ? num(x) : x; };
const mix = id => { let h = S.k * 7 + 11; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

const what = () => S.y === "d" ? "altceva de desenat" : "altă întrebare";
const update = {
  lobby() {
    const n = S.pl.length;
    S.pl.forEach(p => { const s = seat(p.i); if (s.kind === "none") { face(s, "back"); play("join"); } });
    text($("note"), n === 0 ? "Merge de la 3 jucători în sus" : n < MIN ? (n === 1 ? "Mai trebuie 2 jucători" : "Mai trebuie un jucător") : `Sunteți ${n}. Apăsați „Începem” pe un telefon.`);
  },
  ask() {
    S.in.forEach(id => { const s = seat(id), on = S.done.indexOf(id) >= 0; if (on && s.kind === "none") { face(s, "back"); setTimeout(() => play("land"), 330); } else if (!on) face(s, "none"); });
    text($("note"), `Nu vă arătați ecranele. Au răspuns ${S.done.length} din ${S.in.length}.`);
  },
  talk() {
    const n = S.in.filter(id => id in S.vo).length;
    S.in.forEach(id => { const s = seat(id), on = id in S.vo; if (on && !s.el.classList.contains("done")) play("vote"); mark(s, "done", on); });
    text($("note"), S.wait > 0 ? "" : (S.two ? `Doi dintre voi au avut ${what()}. ` : n ? "" : `Cine a avut ${what()}? `) + (n ? `Discutați și votați pe telefon. Au votat ${n} din ${S.in.length}.` : "Discutați, apoi votați pe telefon."));
  },
  reveal() {
    const next = `Apăsați „${S.r >= S.R ? "Vezi clasamentul" : "Runda următoare"}” pe un telefon`;
    text($("note"), scene === "spot" ? next : scene === "chaos" ? "Fiecare ia câte un punct de la cine nu l-a bănuit. " + next + "." : "");
  },
  final() { text($("note"), "Încă un joc? Apăsați pe un telefon."); }
};

// Cartea se întoarce pe partea greșită
function turn(id, now, sound, i) { const s = seat(id); ["out", "dim", "hush"].forEach(c => mark(s, c)); face(s, "wrong", "", now); if (!now) play(sound || "wrong", i); }
// Culoarea impostorului inundă ecranul, pornind din cartea lui
function flood(id) {
  const s = seat(id), e = $("flood"), far = Math.sqrt(W * W + H * H);
  e.style.left = s.x - 5 + "rem"; e.style.top = s.y - 5 + "rem"; e.style.display = "block";
  const a = move(e, [{ transform: "scale(0)" }, { transform: `scale(${far / 4.6})` }], 900, "cubic-bezier(.6,0,.35,1)", 380);
  timers.push(setTimeout(() => { hot(); }, calm ? 0 : 920));
  a.onfinish = () => { e.style.display = "none"; };
}
const hot = () => { tv.classList.add("hot"); tv.classList.remove("dark"); };
const dry = () => { stage = null; tv.classList.remove("hot"); tv.classList.remove("dark"); $("flood").style.display = "none"; };

// Cartea impostorului, mare, în prim-plan. Când sunt doi, sunt două cărți.
let heroes = [];
function hero(list) {
  heroes.forEach(old => { move(old.fly, [{ transform: "none", opacity: 1 }, { transform: "translateY(-5rem)", opacity: 0 }], 260, "ease-in").onfinish = () => old.el.remove(); });
  heroes = (list || []).map(id => {
    const from = seat(id), s = seat("erou");
    seats.delete("erou");
    s.slot.remove(); s.label.remove(); s.badge.remove(); s.gain.remove();
    s.card.style.visibility = "";
    paint(s, "wrong"); s.kind = "wrong"; s.str = ""; s.el.className += " hero";
    s.face.setAttribute("data-cap", list.length > 1 ? nameOf(id) : S.y === "d" ? "" : "răspunsul"); mark(s, "named", list.length > 1);
    s.wide = wide(); mark(s, "wide", s.wide);
    s.el.classList.add("still");
    s.el.style.transform = `translate(${from.x || W / 2}rem,${from.y || H / 2}rem)`; s.card.style.transform = `scale(${from.z || 1})`; s.el.style.zIndex = 5;
    void s.el.offsetWidth;
    s.el.classList.remove("still");
    return s;
  });
  return heroes;
}
// Cea mai mare literă la care textul încape pe un rând
function shrink(e, sizes, room) { for (const z of sizes) { e.style.fontSize = z + "rem"; if (e.scrollWidth <= room * rem) return; } }
function spotlight(now) {
  const h = hero(S.imps), two = h.length > 1;
  hot();
  swap($("kick"), ""); swap($("title"), "");
  text($("s1"), two ? "Impostorii sunt" : "Impostorul e");
  text($("who"), list(S.imps.map(nameOf)) + "!");
  text($("s2"), S.y === "d" ? (two ? "Au avut altceva de desenat:" : "A avut altceva de desenat:") : two ? "Au primit altă întrebare:" : "A primit altă întrebare:");
  text($("other"), quote(S.q2));
  const hits = S.in.filter(id => S.imps.indexOf(S.votes[id]) >= 0).map(nameOf);
  text($("caught"), (hits.length ? (hits.length === 1 ? "A ghicit " : "Au ghicit ") + list(hits) + "." : "N-a ghicit nimeni!") + (S.x2 ? " Puncte duble!" : ""));
  stage = null;
  seats.forEach(s => { tidy(s); s.fresh = true; });
  go("spot");
  shrink($("who"), [9, 7.6, 6.4, 5.4, 4.6, 3.8], W * .57 - 6.5);
  // Clasamentul de jos urcă dintr-odată, ca să nu se amestece cu cărțile care pleacă
  ranked(S.pl).forEach((p, i) => {
    const s = seat(p.i);
    face(s, "score", p.s, true);
    if (now) return;
    move(s.fly, [{ transform: "translateY(16rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 520, "", 340 + i * 55);
    move(s.label, [{ opacity: 0 }, { opacity: 1 }], 400, "", 520 + i * 55);
  });
  points(now);
  // Locul din stânga: o carte mare sau două alăturate
  const cw = h[0].wide ? wideW : CW, ch = h[0].wide ? wideH : CH, z = Math.min(1.7, (H - 28.5) / ch, (W * .41 - 5 - (h.length - 1) * 1.6) / (cw * h.length));
  h.forEach((s, i) => {
    s.el.style.transform = `translate(${W * (two ? .222 : .245) + (i - (h.length - 1) / 2) * (cw * z + 1.6)}rem,${(H - 21) / 2 + 1.8}rem)`;
    s.card.style.transform = `scale(${z})`;
    s.face.style.setProperty("--cap", 2.2 / z + "rem");
    setTimeout(() => { if (heroes[i] === s) face(s, "up", said(S.imps[i]), now); }, now ? 0 : 520 + i * 160);
  });
  ["s1", "who", "s2", "other", "caught"].forEach((k, i) => move($(k), [{ opacity: 0, transform: "translateX(2.4rem)" }, { opacity: 1, transform: "none" }], 520, "", now ? 0 : 160 + i * 150));
  update.reveal();
}
function points(now) {
  S.pl.forEach(p => {
    const s = seats.get(p.i), g = S.gain[p.i];
    if (s && g) { text(s.gain, "+" + g); timers.push(setTimeout(() => mark(s, "won", 1), now ? 0 : 1300)); }
  });
}
// Runda-surpriză: sub fiecare răspuns apare întrebarea pe care a avut-o omul
function chaos(now) {
  hot();
  const ids = S.in.filter(id => S.a[id] !== undefined);
  stage = null;
  seats.forEach(s => { tidy(s); if (now) s.fresh = true; });
  go("chaos");
  swap($("kick"), "Surpriză!"); swap($("title"), "Toți ați fost impostori!");
  agree(ids);
  ids.forEach((id, i) => {
    const s = seat(id);
    face(s, "up", said(id), now); text(s.sub, S.all[id]);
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
    clear(); key = k; elapsed = 0;
    enter[S.ph]();
    if (S.ph === "talk" && S.wait) timers.push(setTimeout(() => { S.wait = 0; update.talk(); clock(); }, S.wait));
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
  game = new Game({ saved, used: disk.get("used") || [], publish, tell: (id, m) => mine.send("p/" + id, m) });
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
  // o masă salvată de altă versiune a jocului nu se potrivește: începe una nouă
  open(old && old.S && old.X && old.X.ver === VER && !busy && Date.now() - old.at < 3 * 3600e3 ? old : null);
  disk.set("tvlive", { id: me, at: Date.now() });
  let n = 0, said = 0;
  setInterval(() => {
    const t = Date.now();
    if (t - lastBeat > 5000) net.wake();
    lastBeat = t;
    game.tick(net.up);
    if (++n % 4 === 0) disk.set("tvlive", { id: me, at: t });
    if (n % 16 === 0) net.send("s", game.view());
    const s = endAt ? Math.ceil((endAt - t) / 1000) : 0, last = s > 0 && s <= 10;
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

  // OK pe telecomandă sau un click: sunet și ecran complet, iar după dezvăluire, runda următoare
  const full = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const press = e => {
    unlock(); awake();
    if (e.target && e.target.closest && e.target.closest("a")) return;
    if (full && !isFull() && !tv.classList.contains("pressed")) { try { const r = full.call(root); if (r && r.catch) r.catch(() => {}); } catch (x) {} }
    else if (S.ph === "reveal") game.go("reveal", S.k);
    tv.classList.add("pressed");
  };
  addEventListener("click", press);
  addEventListener("keydown", e => { if (e.target && e.target.id === "altjoc") return; if (e.key === "Enter" || e.key === " " || e.keyCode === 13) { e.preventDefault(); press(e); } });
  document.addEventListener("fullscreenchange", () => { if (!isFull()) tv.classList.remove("pressed"); });
  let idle;
  const cursor = () => { tv.classList.remove("idle"); clearTimeout(idle); idle = setTimeout(() => tv.classList.add("idle"), 2500); };
  addEventListener("mousemove", cursor); cursor();
  if (isTv) $("qr").removeAttribute("href"); else text($("hint"), "Dă un click pentru sunet și ecran complet");
}
