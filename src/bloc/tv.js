// Ecranul de televizor: orașul, pionii, zarurile și tot ce se întâmplă. Aici rulează și regulile (Game).
import { ART } from "./art.js";
import { FLATS, GROUP, GROUPS, LUCK, SIZE, TILES } from "./board.js";
import { Game, HOP, MIN, VER, floorCost, inGroup, ownedBy, price, redeemSum } from "./game.js";
import { TOKENS, brief, house, img, lei, nr, token } from "./look.js";
import { Net } from "../net.js";
import { qrcode } from "../qrcode.js";
import { $, awake, calm, disk, make, newId, tab, text, whole } from "../util.js";
import { play, unlock } from "./sound.js";

const root = document.documentElement, tv = $("tv"), world = $("world");
// Lumea e desenată de o dată și jumătate mai mare decât ecranul, ca să rămână clară când camera se apropie
const K = 1.5, U = 9.375 * K, SIN = .573576, COS = .819152;
const at3 = (x, y, z) => [K * 60 + (x - 5.5) * U, K * 33.75 + (2.3 - y * SIN - (z || 0) * COS) * U];
const xy = t => t <= 10 ? [t + .5, .5] : t <= 14 ? [10.5, t - 9.5] : t <= 15 ? [10.5, 5.5] : t <= 25 ? [25.5 - t, 5.5] : [.5, 30.5 - t];
let rem = 16, game, net, code = "", S = null, was = "", timers = [], born = 0, lastBeat = Date.now(), downSince = 0, newsId = 0, hold = {}, said = 0, bidSeen = 0;
const plates = [], blocks = {}, pawns = new Map(), chips = new Map(), shown = {};

const P = id => S.pl.find(p => p.i === id), name = id => { const p = P(id); return p ? p.n : "Cineva"; };
const clear = () => { timers.forEach(clearTimeout); timers = []; };
// Face ceva la ms de la începutul pasului; dacă pagina tocmai s-a reîncărcat, momentele trecute se fac pe loc
const at = (ms, fn) => { const d = ms - born; if (d <= 0) fn(true); else timers.push(setTimeout(() => fn(false), d)); };
const anim = (e, frames, ms, ease, delay) => e.animate(frames, { duration: calm ? 1 : ms, easing: ease || "cubic-bezier(.2,.8,.2,1)", delay: calm ? 0 : delay || 0, fill: "backwards" });

// ---------- camera ----------
// zoom q; punctul (X, Y) din lume ajunge pe ecran la (x, y)
let camKey = "";
function cam(q, X, Y, x, y, ms) {
  if (calm && q !== 1) return;
  const s = q / K, v = `translate3d(${(x - X * s).toFixed(3)}rem,${(y - Y * s).toFixed(3)}rem,0) scale(${s.toFixed(4)})`;
  if (v === camKey) return;
  camKey = v; tv.classList.toggle("near", q > 1.1);
  world.style.transition = born > 200 ? "none" : `transform ${ms || 900}ms cubic-bezier(.45,.05,.2,1)`; world.style.transform = v;
}
const full = ms => cam(1, 90, 50.625, 60, 33.75, ms);
// De aproape: căsuța stă în stânga când în dreapta e un panou; altfel la mijloc, fără să se vadă prea multă masă goală
function stage(t, panel, ms) {
  const [x, y] = xy(t), [X, Y] = at3(x, y, .35), q = 1.62, s = q / K; if (panel) return cam(q, X, Y, 35, 37, ms);
  const L = at3(-.9, 0)[0], R = at3(11.9, 0)[0], B = at3(0, -.9)[1], sx = Math.max(116 - (R - X) * s, Math.min(4 + (X - L) * s, 60)); cam(q, X, Y, sx, Math.max(60 - (B - Y) * s, 38), ms);
}

// ---------- orașul ----------
function build() {
  $("town").style.backgroundImage = `url(${img("oras")})`;
  TILES.forEach((T, t) => {
    const [x, y] = xy(t), [X, Y] = at3(x, y), e = make("div", "plate " + T.t);
    e.style.left = X - U * .465 + "rem"; e.style.top = Y - U * .44 * SIN + "rem"; e.style.width = U * .93 + "rem"; e.style.height = U * .88 * SIN + "rem";
    e.append(make("b", "", brief(t)), make("i", "", ""));
    $("plates").append(e); plates[t] = e;
  });
  // clădirile din spate întâi, apoi cele din față; în fiecare rând, de la stânga la dreapta, ca umbrele să cadă bine
  TILES.map((T, t) => t).filter(t => TILES[t].t === "hood").sort((a, b) => (b > 15) - (a > 15) || xy(a)[0] - xy(b)[0]).forEach(t => {
    const e = make("img", "block"); e.alt = ""; $("blocks").append(e); blocks[t] = { e, l: -1 }; raise(t, 0);
  });
}
function raise(t, l, how) {
  const b = blocks[t]; if (!b || b.l === l) return;
  const first = b.l < 0; b.l = l;
  while (l && !ART[TILES[t].id + "-" + l]) l--;
  const [w, h, ax, ay, px] = ART[TILES[t].id + "-" + l], f = U / px, [X, Y] = at3(xy(t)[0], t > 15 ? 6.45 : 1.45), s = b.e.style;
  s.left = X - ax * f + "rem"; s.top = Y - ay * f + "rem"; s.width = w * f + "rem"; s.height = h * f + "rem"; s.transformOrigin = `${ax * f}rem ${ay * f}rem`;
  b.e.src = house(t, l);
  if (!first && how !== false) anim(b.e, how === "down" ? [{ transform: "scale(1.04,1.1)" }, { transform: "scale(1.08,.82)", offset: .4 }, { transform: "none" }] : [{ transform: "scale(1.14,.62)" }, { transform: "scale(.92,1.13)", offset: .45 }, { transform: "scale(1.03,.97)", offset: .72 }, { transform: "none" }], 620, "ease-out");
}
// Plăcuța din stradă: prețul, cât e de vânzare; chiria, în culoarea proprietarului, după aceea
function plate(t) {
  const T = TILES[t], e = plates[t], o = S.own[t], p = o && P(o[0]), [b, i] = e.children;
  const key = JSON.stringify([o, p && p.k, T.p && o ? price(S, t) : 0, T.t === "pot" ? S.pot : 0]);
  if (e._k === key) return; e._k = key;
  const c = p ? TOKENS[p.k] : null;
  e.style.background = c && !o[2] ? c[2] : ""; e.style.color = b.style.color = i.style.color = c && !o[2] ? c[3] : "";
  e.classList.toggle("lien", !!(o && o[2])); e.classList.toggle("sold", !!o); e.style.borderColor = c && o[2] ? c[2] : "";
  i.textContent = T.p ? (o ? (o[2] ? "amanet" : nr(price(S, t))) : nr(T.p)) : T.t === "pot" ? nr(S.pot) : "";
  if (T.t === "hood") raise(t, o ? o[1] : 0);
}

// ---------- pionii ----------
const SPOTS = { 1: [[0, 0]], 2: [[-.2, 0], [.2, 0]], 3: [[-.27, .1], [.27, .1], [0, -.16]], 4: [[-.24, .15], [.24, .15], [-.24, -.15], [.24, -.15]] };
function spotOf(p, t) {
  const here = S.pl.filter(q => q.at === t && !(q.out && !p.out && q !== p && false)), n = here.length, k = here.indexOf(p), s = (SPOTS[n] || [[-.33, .17], [0, .17], [.33, .17], [-.33, -.16], [0, -.16], [.33, -.16], [-.16, 0], [.16, 0]])[Math.max(0, k) % 8], [x, y] = xy(t);
  return { x: x + s[0], y: y - .06 + s[1], z: n > 2 ? .8 : n > 1 ? .9 : 1 };
}
function pawn(p) {
  let w = pawns.get(p.i);
  if (!w) {
    const e = make("div", "pawn"), j = make("div", "jump"), m = make("img"); m.alt = ""; j.append(m); e.append(make("i"), j); $("pawns").append(e);
    w = { e, j, m, k: -1, busy: false }; pawns.set(p.i, w);
  }
  if (w.k !== p.k) {
    w.k = p.k; const [pw, ph, ax, ay, px] = ART["p-" + TOKENS[p.k][0]], f = U / px * 1.42;
    w.m.src = token(p.k); w.m.style.width = pw * f + "rem"; w.m.style.height = ph * f + "rem"; w.m.style.left = -ax * f + "rem"; w.m.style.top = -ay * f + "rem";
  }
  return w;
}
function put(w, s, ms) {
  const [X, Y] = at3(s.x, s.y);
  w.e.style.transition = ms ? `transform ${ms}ms cubic-bezier(.4,.1,.3,1)` : "none"; w.e.style.transform = `translate(${X.toFixed(2)}rem,${Y.toFixed(2)}rem) scale(${s.z})`; w.e.style.zIndex = Math.round(100 - s.y * 10);
}
function settle(ms) { S.pl.forEach(p => { const w = pawn(p); w.e.classList.toggle("gone", !!p.out); if (!w.busy) put(w, spotOf(p, p.at), ms == null ? 320 : ms); }); pawns.forEach((w, i) => { if (!P(i)) { w.e.remove(); pawns.delete(i); } }); }
const jump = (w, h) => { if (!calm) w.j.animate([{ transform: "translateY(0) scale(1.06,.92)" }, { transform: `translateY(-${h || 2.6}rem) scale(.95,1.06)`, offset: .45 }, { transform: "translateY(0) scale(1,1)" }], { duration: HOP - 20, easing: "ease-in-out" }); };
// Merge n căsuțe, sărind din una în alta
function walk(p, from, n, home, now) {
  const w = pawn(p), dir = n < 0 ? -1 : 1, steps = Math.abs(n);
  if (now) { w.busy = false; return settle(0); }
  w.busy = true; w.e.style.zIndex = 200;
  for (let i = 1; i <= steps; i++) at((i - 1) * HOP + 120, () => {
    const t = (from + dir * i + SIZE) % SIZE, [x, y] = xy(t), last = i === steps;
    put(w, last ? spotOf(p, t) : { x, y: y - .06, z: 1 }, HOP - 20); w.e.style.zIndex = 200; jump(w);
    timers.push(setTimeout(() => { play("hop", i - 1); glow(t); if (home && t === 0) { release(p.i); fly(plates[0], p.i, 7); aside(`Mama îi dă ${lei(home)}`); } if (last) { w.busy = false; settle(200); } }, HOP - 40));
  });
}
const glow = t => { if (!calm) anim(plates[t], [{ filter: "brightness(1.55)" }, { filter: "none" }], 420, "ease-out"); };

// ---------- jucătorii de jos ----------
function huds() {
  const box = $("huds"), n = S.pl.length; box.className = n > 6 ? "many" : n > 4 ? "some" : "";
  S.pl.forEach(p => {
    let c = chips.get(p.i);
    if (!c) { const e = make("div", "chip"), m = make("img"); m.alt = ""; e.append(m, make("b"), make("span")); box.append(e); c = { e, m, n: e.children[1], v: e.children[2], k: -1 }; chips.set(p.i, c); if (S.ph === "lobby" && born < 200) { anim(e, [{ transform: "translateY(9rem)" }, { transform: "none" }], 520); play("join"); } }
    if (c.k !== p.k) { c.k = p.k; c.m.src = token(p.k); c.e.style.borderColor = TOKENS[p.k][2]; }
    text(c.n, p.n); fitName(c.n);
    c.e.classList.toggle("on", S.ph === "play" && S.turn === p.i); c.e.classList.toggle("off", !p.on); c.e.classList.toggle("out", !!p.out);
    if (S.ph === "lobby") { c.v.textContent = TOKENS[p.k][1]; c.v.className = "word"; shown[p.i] = null; } else { c.v.className = ""; if (p.out) { c.v.textContent = "Inspector"; c.v.className = "word"; } else money(p.i, p.m - (hold[p.i] || 0)); }
  });
  chips.forEach((c, i) => { if (!P(i)) { c.e.remove(); chips.delete(i); } });
  // ordinea de la masă
  S.pl.forEach((p, i) => { const e = chips.get(p.i).e; if (box.children[i] !== e) box.insertBefore(e, box.children[i] || null); });
}
function fitName(e) { const n = e.textContent.length; e.className = n > 9 ? "long" : ""; }
// Banii urcă și coboară numărând
function money(id, to) {
  const c = chips.get(id); if (!c) return;
  const from = shown[id]; if (from === to && c.v.textContent) return; shown[id] = to;
  cancelAnimationFrame(c.raf);
  if (from == null || calm || born > 200) { c.v.textContent = nr(to); return; }
  c.v.classList.remove("up", "down"); void c.v.offsetWidth; c.v.classList.add(to > from ? "up" : "down");
  const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / 650), q = 1 - Math.pow(1 - k, 3); c.v.textContent = nr(Math.round(from + (to - from) * q)); if (k < 1) c.raf = requestAnimationFrame(f); };
  c.raf = requestAnimationFrame(f);
}
const release = id => { if (hold[id]) { delete hold[id]; const p = P(id); if (p) money(id, p.m); } };
const center = e => { const r = e.getBoundingClientRect(); return [(r.left + r.width / 2) / rem, (r.top + r.height / 2) / rem]; };
// Monede care zboară dintr-un loc în altul (elemente sau jucători)
function fly(a, b, n, delay) {
  if (calm) return;
  const el = x => typeof x === "string" ? chips.get(x) && chips.get(x).m : x, A = el(a), B = el(b); if (!A || !B) return;
  const [x0, y0] = center(A), [x1, y1] = center(B), up = Math.min(y0, y1) - 9;
  for (let i = 0; i < (n || 7); i++) {
    const c = make("i", "coin"); $("over").append(c);
    const d = (delay || 0) + i * 65, k = (i % 3 - 1) * 1.4;
    const a = anim(c, [{ transform: `translate(${x0 + k}rem,${y0}rem) scale(.5)`, opacity: 0 }, { transform: `translate(${x0 + k}rem,${y0 - 1.5}rem) scale(1)`, opacity: 1, offset: .12 }, { transform: `translate(${(x0 + x1) / 2 + k}rem,${up}rem) scale(1.1)`, opacity: 1, offset: .5 }, { transform: `translate(${x1}rem,${y1}rem) scale(.7)`, opacity: 1 }], 720, "ease-in-out", d);
    a.onfinish = () => c.remove();
  }
}

// ---------- textele ----------
function say(s, big) { const e = $("line"); if (e._s === s) return; e._s = s; e.textContent = ""; whole(s || "").split(/(\*[^*]+\*)/).forEach(x => x && e.append(x[0] === "*" ? make("em", "", x.slice(1, -1)) : x)); e.className = s.length > 46 ? "long" : ""; $("say").classList.toggle("empty", !s); if (s && born < 200) anim(e, [{ transform: "translateY(-1.4rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 380); aside(""); }
let asideT = 0;
function aside(s, ms) { const e = $("aside"); clearTimeout(asideT); if (e._s !== s) { e._s = s; text(e, s || ""); $("say").classList.toggle("two", !!s); if (s) anim(e, [{ transform: "translateY(-1rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 300); } if (s) asideT = setTimeout(() => aside(""), ms || 2600); }
// Panoul din dreapta
function side(kind, fill) {
  const e = $("side");
  if (!kind) { if (e.className) { e.className = ""; e.textContent = ""; } return e; }
  e.className = kind; e.textContent = ""; fill(e);
  if (born < 200) anim(e, kind === "bon" ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: "translateX(14rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 480);
  return e;
}
const gname = g => TILES[GROUP[g][0]].n;
function deed(e, t, note) { // ce cumperi: nume, preț, chirii, cine are restul grupei
  const T = TILES[t]; e.style.setProperty("--g", T.g < 6 ? GROUPS[T.g].c : "#8a5a33");
  e.append(make("h2", T.n.length > 11 ? "long" : "", T.n), make("strong", "", lei(T.p)));
  const ul = make("ul");
  if (T.t === "kiosk") [["cu un chioșc", 20], ["cu două", 45], ["cu toate trei", 100]].forEach(([a, b]) => { const li = make("li"); li.append(make("span", "", "Încasezi " + a), make("b", "", nr(b))); ul.append(li); });
  else ["Chirie", "cu un etaj", "cu două etaje", "cu trei etaje"].forEach((a, l) => { const li = make("li"); li.append(make("span", "", a), make("b", "", nr(rentAt(t, l)))); ul.append(li); });
  e.append(ul);
  const mates = (T.t === "kiosk" ? TILES.map((x, i) => i).filter(i => TILES[i].t === "kiosk") : GROUP[T.g]).filter(x => x !== t), row = make("div", "mates");
  mates.forEach(x => { const o = S.own[x], d = make("div"); if (o) { const m = make("img"); m.src = token(P(o[0]).k); m.alt = ""; d.append(m); } else d.append(make("i")); d.append(make("span", "", TILES[x].n)); row.append(d); });
  e.append(row); if (note) e.append(make("p", "", note));
}
const rentAt = (t, l) => { const own = S.own[t] || [null, 0, 0], F = { ...S, own: { ...S.own, [t]: [own[0], l, 0] } }; return price(F, t, l); };

// ---------- zarurile ----------
const DIE = 13.5;
function dice(a, b, now) {
  const box = $("over"); box.querySelectorAll(".die,.dieshade").forEach(e => e.remove());
  [[a, 0, 50.2, 31], [b, 1, 66.6, 34.5]].forEach(([v, k, x1, y1]) => {
    const e = make("div", "die"), sh = make("div", "dieshade"); box.append(sh, e);
    const rest = () => { e.style.backgroundImage = `url(${img("zar")})`; e.style.backgroundSize = `${DIE * 6}rem ${DIE * 2}rem`; e.style.backgroundPosition = `-${(v - 1) * DIE}rem -${k * DIE}rem`; e.style.transform = `translate(${x1 - DIE / 2}rem,${y1 - DIE / 2}rem)`; sh.style.transform = `translate(${x1 - 5}rem,${y1 + 1.6}rem)`; };
    if (now || calm) return rest();
    e.style.backgroundImage = `url(${img("zaruri")})`; e.style.backgroundSize = `${DIE * 15}rem ${DIE * 12}rem`;
    const x0 = 60 + (k ? 9 : -9), y0 = 78, t0 = performance.now(), T = k ? 1180 : 1060;
    const f = t => {
      const q = Math.min(1, Math.max(0, (t - t0) / T)), m = 1 - Math.pow(1 - q, 1.9), n = Math.min(14, Math.floor(q * 15)), z = Math.abs(Math.cos(Math.pow(q, .8) * Math.PI * 2.5)) * 15 * Math.pow(1 - q, 1.5);
      if (q >= 1) return rest();
      const x = x0 + (x1 - x0) * m, y = y0 + (y1 - y0) * m;
      e.style.backgroundPosition = `-${n * DIE}rem -${(k * 6 + v - 1) * DIE}rem`; e.style.transform = `translate(${x - DIE / 2}rem,${y - z - DIE / 2}rem)`; sh.style.transform = `translate(${x - 5}rem,${y + 1.6}rem) scale(${1 + z * .03})`; sh.style.opacity = Math.max(.25, 1 - z * .05);
      requestAnimationFrame(f);
    };
    f(t0);
  });
}
function nodice() { $("over").querySelectorAll(".die,.dieshade").forEach(e => { if (calm) return e.remove(); anim(e, [{ opacity: 1 }, { opacity: 0 }], 260).onfinish = () => e.remove(); }); }

// ---------- pașii ----------
const who = st => name(st.p);
const enter = {
  open(st) { full(1400); say(`Începe *${who(st)}*!`); play("good"); S.pl.forEach((p, i) => { const w = pawn(p); if (born < 200 && !calm) w.j.animate([{ transform: "translateY(-60rem)" }, { transform: "translateY(0)", offset: .7 }, { transform: "translateY(-2rem)", offset: .84 }, { transform: "none" }], { duration: 900, delay: 900 + i * 160, easing: "ease-in", fill: "backwards" }); }); },
  roll(st) { full(); side(); say(st.again ? `Dublă! *${who(st)}* mai dă o dată.` : `*${who(st)}*, aruncă zarurile!`); play("turn"); mark(st.p); },
  dice(st) { full(); side(); mark(); say(""); dice(st.a, st.b, born > 1200); if (born < 300) play("dice"); at(1230, () => say(`*${who(st)}* a dat *${st.a + st.b}*${st.a === st.b ? ", dublă!" : ""}`)); },
  move(st) {
    nodice(); side();
    const p = P(st.p), to = p.at, [x, y] = xy(to), [X, Y] = at3(x, y, .3), ms = Math.abs(st.n) * HOP + 300;
    cam(1.28, X, Y, 60 + (x - 5.5) * 2.2, 36 - (y - 3) * 1.5, Math.max(900, ms));
    if (born > ms) { delete hold[p.i]; return settle(0); }
    walk(p, st.from, st.n, st.home);
  },
  lunch(st) { stage(0); say(st.sum ? `Drept acasă, la masă! Mama îi dă în plus *${lei(st.sum)}*.` : "Drept acasă, la masă!"); play("cash"); fly(plates[0], st.p, 6); },
  visit(st) { say(`*${who(st)}* trece pe lângă coadă. Doar se uită.`); },
  pot(st) { stage(15); say(`Tombola! *${who(st)}* câștigă *${lei(st.sum)}*`); hold[st.p] = st.sum; play("pot"); at(900, () => { fly(plates[15], st.p, 16); }); at(1700, () => release(st.p)); confetti(); },
  check(st) { stage(25); say(`Controlul! *${who(st)}* n-are bilet.`); play("check"); },
  sent(st) { const w = pawn(P(st.p)); w.busy = true; put(w, spotOf(P(st.p), 10), born > 900 ? 0 : 1000); if (born < 200 && !calm) w.j.animate([{ transform: "none" }, { transform: "translateY(-14rem) rotate(200deg)", offset: .5 }, { transform: "rotate(360deg)" }], { duration: 1000, easing: "ease-in-out" }); at(1050, () => { w.busy = false; settle(200); play("bad"); }); full(1000); say(`*${who(st)}* merge la coadă, la ghișeu.`); },
  queue(st) { stage(10); side(); say(`*${who(st)}* stă la coadă. Plătește sau așteaptă?`); play("turn"); mark(st.p); },
  stand(st) { say(st.q ? `*${who(st)}* mai stă la coadă.` : `*${who(st)}* e următorul la ghișeu!`); play("tick"); },
  metro(st) { stage(P(st.p).at); say(`*${who(st)}*, unde mergi cu metroul?`); play("metro"); mark(st.p); },
  ride(st) {
    const p = P(st.p), w = pawn(p), [x, y] = xy(st.to), [X, Y] = at3(x, y, .3); side();
    if (st.home) hold[p.i] = st.home;
    w.busy = true; say(`*${who(st)}* ia metroul spre *${TILES[st.to].n}*`);
    if (born < 200 && !calm) w.j.animate([{ transform: "none", opacity: 1 }, { transform: "scale(.1)", opacity: 0 }], { duration: 380, easing: "ease-in", fill: "forwards" });
    at(420, () => { put(w, spotOf(p, p.at), 0); cam(1.28, X, Y, 60 + (x - 5.5) * 2.2, 36 - (y - 3) * 1.5, 1300); play("metro"); });
    at(1700, now => { w.j.getAnimations ? w.j.getAnimations().forEach(a => a.cancel()) : 0; w.j.animate([{ transform: "scale(.1)", opacity: 0 }, { transform: "scale(1.15)", opacity: 1, offset: .6 }, { transform: "none", opacity: 1 }], { duration: now ? 1 : 420, fill: "forwards" }); w.busy = false; settle(0); play("hop", 5); if (st.home) { release(p.i); fly(plates[0], p.i, 7); aside(`Mama îi dă ${lei(st.home)}`); } });
  },
  luck(st) { const t = P(st.p).at; stage(t, 1); say(`*${who(st)}* a pățit ceva…`); play("luck"); side("luck", e => { e.append(make("h2", "", LUCK[st.c].s), make("p", "", fate(LUCK[st.c]))); }); },
  buy(st) { stage(st.tile, 1); say(`*${who(st)}*, cumperi *${TILES[st.tile].n}*?`); mark(st.p); side("deed", e => deed(e, st.tile, P(st.p).m < TILES[st.tile].p ? "N-are destui bani. Poate la licitație?" : "")); },
  sold(st) { stage(st.tile, 1); const T = TILES[st.tile]; side("stamp", e => { e.style.setProperty("--c", TOKENS[P(st.p).k][2]); const m = make("img"); m.src = token(P(st.p).k); m.alt = ""; e.append(m, make("h2", T.n.length > 11 ? "long" : "", T.n), make("p", "", st.bid ? `Adjudecat cu ${lei(st.sum)}` : `Cumpărat cu ${lei(st.sum)}`)); }); say(`*${who(st)}* ia *${T.n}*!`); play(st.bid ? "hammer" : "buy"); fly(st.p, plates[st.tile], 7); glow(st.tile); mark(); const g = T.t === "hood" ? inGroup(S, st.p, T.g) : 0; if (g === 2) at(900, () => aside("Are două din grupă: poate ridica etaje!", 2400)); if (g === 3) at(900, () => aside("Are toată grupa!", 2400)); },
  nobody(st) { side(); say(`Nu vrea nimeni *${TILES[st.tile].n}*. Rămâne de vânzare.`); play("tick"); },
  bid(st) { stage(st.tile, 1); mark(); say(`Licitație: *${TILES[st.tile].n}*`); bidSeen = -1; side("bid", e => { const h = make("div", "left"); h.append(make("i")); e.append(make("p", "k"), make("strong"), make("div", "lead"), h, make("div", "in")); }); play("hammer"); },
  mine(st) { stage(st.tile); say(`*${who(st)}* e la el acasă, în *${TILES[st.tile].n}*.`.replace("la el acasă, în", TILES[st.tile].t === "kiosk" ? "la chioșcul propriu:" : "pe terenul propriu, în")); },
  idle(st) { stage(st.tile); say(`*${TILES[st.tile].n}* e la amanet. Nu se plătește nimic.`); },
  gratis(st) { stage(st.tile); say(`*${who(st)}* are chirie gratis! *${name(st.o)}* oftează.`); play("good"); },
  bill(st) {
    stage(st.tile, 1); say(`*${who(st)}* stă la *${name(st.o)}* în *${TILES[st.tile].n}*`.replace(/stă la (.*) în \*(Covrig|Shaorm|Gogoș)/, "mănâncă la $1, la *$2"));
    side("bon", e => {
      const b = make("div", "paper"), T = TILES[st.tile]; b.append(make("h3", "", T.t === "kiosk" ? "Bon fiscal" : "Chitanță"), make("p", "", T.n));
      st.rows.forEach(([a, n]) => { const r = make("div"); r.append(make("span", "", a), make("b", "", nr(n))); b.append(r); });
      const r = make("div", "sum"); r.append(make("span", "", "Total"), make("b", "", lei(st.sum))); b.append(r, make("p", "", T.t === "kiosk" ? "Poftă bună!" : "Vă mulțumim, vecine!")); e.append(b);
      const n = b.children.length;
      for (let i = 0; i < n; i++) at(350 + i * 260, now => { b.style.transform = `translateY(${i === n - 1 ? 0 : b.children[i].offsetTop / rem + b.children[i].offsetHeight / rem + .8 - b.offsetHeight / rem}rem)`; if (!now) play("print"); });
    });
  },
  paid(st) {
    const a = st.all ? S.pl.filter(p => !p.out && p.i !== st.p).map(p => p.i) : st.o ? [st.o] : [];
    say(st.pot ? `*${who(st)}* plătește *${lei(st.sum)}* la Tombolă.` : st.all ? `*${who(st)}* face cinste cu *${lei(st.sum)}*.` : `*${name(st.o)}* încasează *${lei(st.sum)}*`);
    if (a.length) a.forEach(i => { if (!st.all) hold[i] = st.sum; fly(st.p, i, st.all ? 3 : 9); }); else fly(st.p, plates[15], 6);
    at(820, () => { a.forEach(release); play("cash"); });
  },
  gain(st) {
    say(st.from === "all" ? `Toți îi dau bani. *${who(st)}* strânge *${lei(st.sum)}*!` : st.from ? `*${name(st.from)}* îi dă *${lei(st.sum)}* lui *${who(st)}*`.replace(" lui *", ", iar cel care zâmbește e *") : `*${who(st)}* primește *${lei(st.sum)}*`);
    hold[st.p] = st.sum;
    if (st.from === "all") S.pl.filter(p => !p.out && p.i !== st.p).forEach(p => fly(p.i, st.p, 3)); else fly(st.from || $("side"), st.p, 7);
    at(820, () => { release(st.p); play("coin"); });
  },
  keep(st) { say(`*${who(st)}* păstrează chiria gratis pentru data viitoare.`); play("good"); },
  phew(st) { say(`*${who(st)}* scapă: n-are pentru ce.`); play("good"); },
  drop(st) { stage(st.tile); side(); say(`Jos un etaj în *${TILES[st.tile].n}*!`); play("fall"); },
  grow(st) { stage(st.tile); side(); say(`Etaj gratis în *${TILES[st.tile].n}*!`); play("build"); },
  chip(st) { side(); stage(15); S.pl.filter(p => !p.out).forEach(p => fly(p.i, plates[15], 3)); say(`Toți pun bani: *${lei(st.sum)}* la Tombolă.`); at(700, () => play("coin")); },
  pick(st) { full(); say(`*${who(st)}*, alege pe cineva de la masă!`); mark(st.p); },
  swap(st) { side(); full(); say(`*${who(st)}* și *${name(st.o)}* fac schimb de loc!`); play("luck"); [st.p, st.o].forEach(i => { const w = pawn(P(i)); put(w, spotOf(P(i), P(i).at), born > 900 ? 0 : 1000); w.busy = true; at(1050, () => { w.busy = false; settle(200); }); }); },
  fine(st) { stage(st.tile); say(`Inspecție în *${TILES[st.tile].n}*! *${name(st.o)}* plătește *${lei(st.sum)}* la Tombolă.`); play("check"); fly(st.o, plates[15], 5); },
  debt(st) { side(); full(); say(`*${who(st)}* trebuie să mai strângă *${lei(Math.max(0, st.sum - P(st.p).m))}*`); play("bad"); mark(st.p); },
  more(st) { full(); side(); say(`*${who(st)}* poate ridica etaje.`); mark(st.p); },
  bust(st) { full(1400); side("bust", e => { const m = make("img"); m.src = token(P(st.p).k); m.alt = ""; e.append(m, make("h2", "", "Faliment!"), make("p", "", `${who(st)} dă cheile înapoi. De acum umblă prin oraș ca inspector și dă amenzi.`)); }); say(""); play("bust"); tv.classList.add("dim"); mark(); },
  final() { final(); }
};
const fate = L => L.get ? `Primești ${lei(L.get)}.` : L.lose ? `Plătești ${lei(L.lose)}.` : L.each > 0 ? `Fiecare îți dă ${lei(L.each)}.` : L.each < 0 ? `Dai fiecăruia câte ${lei(-L.each)}.` : L.bill ? (L.bill[1] ? "Plătești pentru tot ce ai." : `Plătești ${lei(L.bill[0])} de fiecare cartier.`) : L.bonus ? `Primești ${lei(L.bonus)} de fiecare cartier.` : L.free ? "O păstrezi pentru data viitoare." : L.to === 0 ? "Du-te acasă." : L.to ? `Mergi în ${TILES[L.to].n}.`.replace("în Shaormeria", "la Shaormerie") : L.hop > 0 ? "Înaintezi cinci căsuțe." : L.hop ? "Te întorci patru căsuțe." : L.jail ? "Mergi la coadă, la ghișeu." : L.pick === "money" ? `Îți dă ${lei(L.sum)}.` : L.pick ? "Schimbați locurile pe tablă." : L.chip ? `Câte ${lei(L.chip)} de fiecare.` : L.rich ? `Dă câte ${lei(L.rich)} fiecăruia.` : L.poor ? `Primește ${lei(L.poor)}.` : L.drop ? "Pierzi un etaj." : "";
// Săgeata de deasupra celui care e la rând
function mark(id) { pawns.forEach((w, i) => w.e.classList.toggle("turn", i === id)); }

const SIDE = ["buy", "bid", "bill", "luck", "sold", "bust", "paid", "gain", "keep", "phew"];
// ce se schimbă în timpul aceluiași pas
function live(st) {
  if (st.t === "bid") {
    const e = $("side"), b = e.querySelector("strong"); if (!b) return;
    text(e.querySelector(".k"), st.by ? "Oferta" : "Cine dă primul?"); text(b, st.top ? lei(st.top) : "de la 10 lei");
    const l = e.querySelector(".lead"); if (l._k !== st.by) { l._k = st.by; l.textContent = ""; if (st.by) { const m = make("img"); m.src = token(P(st.by).k); m.alt = ""; l.append(m, make("b", "", name(st.by))); } }
    if (st.top > bidSeen) { if (st.top && bidSeen >= 0) { play("bid", Math.round(st.top / 20)); anim(b, [{ transform: "scale(1.18)" }, { transform: "none" }], 260); } bidSeen = st.top; }
    const n = e.querySelector(".in"), k = st.in.join(); if (n._k !== k) { n._k = k; n.textContent = ""; S.pl.filter(p => !p.out).forEach(p => { const m = make("img", st.in.indexOf(p.i) < 0 ? "no" : ""); m.src = token(p.k); m.alt = ""; n.append(m); }); }
  }
  if (st.t === "debt") say(`*${who(st)}* trebuie să mai strângă *${lei(Math.max(0, st.sum - P(st.p).m))}*`);
}
const goods = (m, ts) => [m ? lei(m) : "", ...ts.map(t => TILES[t].n)].filter(Boolean).join(" + ") || "nimic";
const news = {
  build(n) { play("build"); glow(n.tile); aside(`${name(n.p)} ridică etajul ${n.l} în ${TILES[n.tile].n}`, 3000); },
  unbuild(n) { play("fall"); aside(`${name(n.p)} vinde un etaj din ${TILES[n.tile].n}`, 3000); },
  pawn(n) { play("coin"); aside(`${name(n.p)} amanetează ${TILES[n.tile].n}`, 3000); },
  redeem(n) { play("cash"); aside(`${name(n.p)} scoate de la amanet ${TILES[n.tile].n}`, 3000); },
  offer(n) { play("offer"); card("Ofertă", n, 5200); },
  deal(n) { play("deal"); card("S-a făcut schimbul!", n, 3600); },
  no(n) { $("over").querySelectorAll(".trade").forEach(e => e.remove()); aside(`${name(n.q)} a zis nu.`); },
  nudge(n) { play("nudge"); aside(`${name(n.p)}, te așteptăm!`); const c = chips.get(n.p); if (c) anim(c.e, [{ transform: "none" }, { transform: "translateY(-1.4rem) rotate(-2deg)" }, { transform: "none" }, { transform: "translateY(-1rem) rotate(2deg)" }, { transform: "none" }], 700); },
  last() { play("nudge"); big("Ultima tură!", "Apoi se numără averile."); },
  up(n) { play("bad"); big("S-au scumpit chiriile!", `Acum sunt cu ${n.n * 35}% mai mari.`); },
  dry() { play("bad"); big("Mama nu mai dă bani!", "Zice că v-ați făcut mari. Și chiriile iar au crescut."); },
  join(n) { play("join"); aside(`${name(n.p)} s-a așezat la masă`); }
};
function card(title, n, ms) {
  const o = $("over"); o.querySelectorAll(".trade").forEach(e => e.remove());
  const e = make("div", "trade"), half = (id, m, ts) => { const d = make("div"), i = make("img"); i.src = token(P(id).k); i.alt = ""; d.append(i, make("b", "", name(id)), make("span", "", "dă " + goods(m, ts))); return d; };
  e.append(make("h3", "", title), half(n.p, n.dm, n.dt), half(n.q, n.cm, n.ct)); o.append(e);
  anim(e, [{ transform: "translateY(-14rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 420); setTimeout(() => { const a = anim(e, [{ opacity: 1 }, { opacity: 0 }], 260); a.onfinish = () => e.remove(); }, ms);
}
function big(a, b) { const e = make("div", "big"); e.append(make("h2", "", a), make("p", "", b)); $("over").append(e); anim(e, [{ transform: "scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }], 420); setTimeout(() => { const x = anim(e, [{ opacity: 1 }, { opacity: 0 }], 300); x.onfinish = () => e.remove(); }, 2800); }
function confetti() {
  if (calm || born > 400) return;
  for (let i = 0; i < 46; i++) {
    const c = make("i", "conf"), x = 8 + Math.random() * 104, d = Math.random() * 900; c.style.background = TOKENS[i % 8][2]; $("over").append(c);
    anim(c, [{ transform: `translate(${x}rem,-4rem) rotate(0)` }, { transform: `translate(${x + (Math.random() - .5) * 18}rem,72rem) rotate(${(Math.random() - .5) * 1400}deg)` }], 2200 + Math.random() * 1600, "cubic-bezier(.3,.3,.6,1)", d).onfinish = () => c.remove();
  }
}

// ---------- finalul ----------
function final() {
  full(1400); side(); nodice(); say(""); mark(); tv.classList.add("ended");
  const e = $("end"), R = S.rank, n = R.length, top = Math.max(1, R[0].w); e.textContent = "";
  e.append(make("h2", "", "Cine e șeful orașului?")); const box = make("div", n > 6 ? "rank many" : n < 5 ? "rank few" : "rank"); e.append(box);
  R.forEach((r, k) => {
    const p = P(r.i), row = make("div", "row"), m = make("img"), bar = make("div", "bar"), f = make("i"), v = make("strong", "", "0");
    m.src = token(p.k); m.alt = ""; f.style.background = TOKENS[p.k][2]; bar.append(f);
    const t = make("div", "t"); t.append(make("b", "", p.n), make("span", "", S.ti[p.i])); row.append(m, t, bar, v); box.append(row);
    const wait = 700 + (n - 1 - k) * 900 + (k === 0 ? 900 : 0);
    row.style.opacity = 0;
    at(wait, now => {
      row.style.opacity = 1; if (!now) { anim(row, [{ transform: "translateY(3rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 420); play(k ? "coin" : "win"); }
      f.style.transition = now ? "none" : "transform 1.1s cubic-bezier(.2,.7,.2,1)"; void f.offsetWidth; f.style.transform = `scaleX(${Math.max(.015, r.w / top)})`;
      if (r.out) { v.className = "word"; v.textContent = r.fine ? `amenzi de ${nr(r.fine)}` : "faliment"; }
      else if (now) v.textContent = nr(r.w); else { const t0 = performance.now(), g = t => { const q = Math.min(1, (t - t0) / 1100); v.textContent = nr(Math.round(r.w * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(g); }; requestAnimationFrame(g); }
      if (k === 0) { row.classList.add("first"); e.firstChild.textContent = whole(`${p.n} e șeful orașului!`); confetti(); }
    });
  });
}

// ---------- starea nouă ----------
function render(N) {
  S = N; const st = S.st, key = S.ph + st.id;
  tv.dataset.ph = S.ph;
  text($("code"), "Cod " + code);
  const min = Math.ceil((S.time || 0) / 60000); text($("clock"), S.ph !== "play" ? "" : S.pause ? "Pauză" : S.last ? "Ultima tură" : S.len ? (min > 0 ? many(min) : "Se termină tura") : `Tura ${S.round}`);
  const fresh = key !== was;
  if (fresh) {
    clear(); was = key; hold = {}; tv.classList.remove("dim"); if (S.ph !== "final") { tv.classList.remove("ended"); $("end").textContent = ""; }
    if (S.ph === "play" && st.t === "move" && st.home) hold[st.p] = st.home;
    if (st.t !== "dice" && st.t !== "move") nodice();
    pawns.forEach(w => { w.busy = false; });
  }
  TILES.forEach((_, t) => plate(t));
  if (S.ph === "lobby") { lobby(); if (fresh) settle(0); huds(); return; }
  if (fresh && SIDE.indexOf(st.t) < 0) side(); // panoul din dreapta rămâne doar la pașii care îl folosesc sau îl continuă
  if (fresh && enter[st.t]) { const before = ["move", "ride", "sent", "swap"].indexOf(st.t) >= 0; if (!before) settle(); enter[st.t](st); } else settle();
  live(st); huds();
  S.news.forEach(n => { if (n.id > newsId) { newsId = n.id; if (news[n.t] && born < 400) news[n.t](n); } });
  tv.classList.toggle("paused", !!S.pause);
}
const many = n => n === 1 ? "1 minut" : n < 20 ? n + " minute" : n + " de minute";
function lobby() {
  cam(.595, 90, 50.625, 82.6, 31, 1200); side(); say(""); tv.classList.remove("ended"); $("end").textContent = "";
}

// ---------- pornirea ----------
function size() {
  rem = Math.min(innerWidth / 120, innerHeight / 67.5); root.style.fontSize = rem + "px";
  tv.style.width = rem * 120 + "px"; tv.style.height = rem * 67.5 + "px"; tv.style.left = (innerWidth - rem * 120) / 2 + "px"; tv.style.top = (innerHeight - rem * 67.5) / 2 + "px";
}
function qr() {
  const q = qrcode(0, "M"), url = location.href.replace(/[?#].*$/, "") + "#" + code; q.addData(url); q.make();
  const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  $("qr").innerHTML = `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}"/></svg>`; $("qr").href = url;
  text($("bigcode"), code); text($("addr"), (location.host + location.pathname).replace(/\/(index\.html)?$/, ""));
}
function open(old) {
  code = old ? old.code : String(1000 + Math.floor(Math.random() * 9000)); qr();
  game = window.game = new Game({ publish: v => { if (net) net.send("s", v); save(); render(v); }, tell: (id, m) => net && net.send("p/" + id, m) }, old);
  newsId = game.S.news.reduce((n, x) => Math.max(n, x.id), 0);
  net = window.net = new Net({ game: "bloc ", onData: (sub, m) => { if (sub === "h") game.msg(m); }, onChange: up => { downSince = up ? 0 : Date.now(); if (up) net.send("s", game.view()); } });
  downSince = Date.now(); net.start(code, ["h"]);
  // după o reîncărcare intrăm în mijlocul pasului, nu de la capăt
  const X = game.X, left = X.then ? X.at - Date.now() : 0; born = old ? (X.then ? Math.max(1, 1e5 - left) : 1e5) : 0; if (old && X.then) born = 1e5;
  render(game.view()); born = 0;
}
const save = () => disk.set("bloc-host", { code, at: Date.now(), S: game.S, X: game.X });

export function startTv(isTv) {
  tv.hidden = false; document.body.className = "tvmode"; size(); addEventListener("resize", size); build();
  const me = tab.get("bloc-tvid") || newId(), old = disk.get("bloc-host"), beat = disk.get("bloc-tvlive"); tab.set("bloc-tvid", me);
  const busy = beat && beat.id !== me && Date.now() - beat.at < 2600;
  if (old && beat) old.at = Math.max(old.at, beat.at);
  open(old && old.S && old.X && old.X.ver === VER && !busy && Date.now() - old.at < 12 * 3600e3 ? old : null);
  disk.set("bloc-tvlive", { id: me, at: Date.now() });
  // pozele etajelor de sus se aduc din timp, pe rând
  const later = []; [1, 2, 3].forEach(l => TILES.forEach(T => { if (T.t === "hood") later.push(T.id + "-" + l); })); ["zar", "zaruri"].concat(later).reduce((q, n) => q.then(() => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = img(n); })), Promise.resolve());
  let n = 0;
  setInterval(() => {
    const t = Date.now(); if (t - lastBeat > 5000) net.wake(); lastBeat = t;
    if (net.up || !game.S.pl.some(p => !p.bot)) game.tick(); else game.slide(200);
    if (++n % 5 === 0) disk.set("bloc-tvlive", { id: me, at: t });
    if (n % 20 === 0) net.send("s", game.view());
    if (n % 25 === 0) { const min = Math.ceil(game.view().time / 60000); if (S.ph === "play" && !S.pause && !S.last && S.len) text($("clock"), min > 0 ? many(min) : "Se termină tura"); }
    if (S.ph === "play" && S.st.t === "bid") { const left = Math.max(0, game.X.at - t), i = $("side").querySelector(".left i"); if (i) i.style.transform = `scaleX(${Math.min(1, left / 9000)})`; const s = Math.ceil(left / 1000); if (s !== said && s <= 3 && s > 0) play("tick"); said = s; }
    const off = !net.up && downSince && t - downSince > 4000; $("net").hidden = !off;
    if (off) text($("net"), navigator.onLine === false ? "Televizorul nu are internet. Jocul așteaptă." : t - downSince > 20000 ? "Nu mă pot conecta. Verifică netul televizorului." : "Se conectează…");
  }, 200);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { net.wake(); awake(); } });
  addEventListener("online", () => net.wake()); awake();
  const fs = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const press = e => { unlock(); awake(); if (e.target && e.target.closest && e.target.closest("a")) return; if (fs && !isFull() && !tv.classList.contains("pressed")) try { const r = fs.call(root); if (r && r.catch) r.catch(() => {}); } catch (x) {} tv.classList.add("pressed"); };
  addEventListener("click", press); addEventListener("keydown", e => { if (e.target && e.target.id === "altjoc") return; if (e.key === "Enter" || e.key === " " || e.keyCode === 13) { e.preventDefault(); press(e); } });
  document.addEventListener("fullscreenchange", () => { if (!isFull()) tv.classList.remove("pressed"); });
  let idle; const cursor = () => { tv.classList.remove("idle"); clearTimeout(idle); idle = setTimeout(() => tv.classList.add("idle"), 2500); }; addEventListener("mousemove", cursor); cursor();
  if (isTv) $("qr").removeAttribute("href"); else text($("hint"), "Dă un click pentru sunet și ecran complet");
}
