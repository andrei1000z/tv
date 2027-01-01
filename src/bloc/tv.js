// Ecranul de televizor: tabla, clădirile, pionii, zarurile și tot ce se întâmplă. Aici rulează și regulile (Game).
import { ART } from "./art.js";
import { DECKS, FACTS, GROUP, GROUPS, RAIL, SETS, SIZE, TILES, UTIL } from "./board.js";
import { Game, HOP, VER, full as whole3, mates, price, supply } from "./game.js";
import { BASE, COS, FL, GF, HT, SIN, TOKENS, brief, fate, img, ink, lei, note, nr, split, tint, token, tower } from "./look.js";
import { Net } from "../net.js";
import { qrcode } from "../qrcode.js";
import { $, awake, calm, disk, list, make, many, newId, tab, text, whole } from "../util.js";
import { play, unlock } from "./sound.js";

const root = document.documentElement, tv = $("tv"), world = $("world"), over = $("over");
// Lumea e desenată de o dată și jumătate mai mare decât ecranul, ca să rămână clară când camera se apropie.
// 1 unitate = o căsuță; colțurile au C × C, toată tabla L × L. Aceleași numere ca în art/tabla.py.
const K = 1.5, U = 10.5, C = 1.7, L = 12.4;
const at3 = (x, y, z) => [90 + (x - L / 2) * U, 50.625 + (4.32 - y * SIN - (z || 0) * COS) * U];
const side = t => t % 10 === 0 ? "c" : t < 10 ? "s" : t < 20 ? "w" : t < 30 ? "n" : "e", k1 = t => t % 10 - .5;
// unde stă scrisul (și pionul), unde stă clădirea
const spot = t => ({ c: [[11.5, .72], [.3, .3], [.95, 11.05], [11.3, 11.1]][t / 10 | 0], s: [L - C - k1(t), .58], w: [.52, C + k1(t)], n: [C + k1(t), L - 1.13], e: [L - .52, L - C - k1(t)] }[side(t)]);
const lot = t => ({ s: [L - C - k1(t), 1.4], n: [C + k1(t), L - .3], w: [1.345, C + k1(t) + .03], e: [L - 1.345, L - C - k1(t) + .03] }[side(t)] || spot(t));
let rem = 16, game, net, code = "", S = null, was = "", timers = [], born = 0, lastBeat = Date.now(), downSince = 0, newsId = 0, hold = {}, said = 0, bidSeen = 0;
// ce nu s-a văzut încă la pasul de acum: căsuțe pe tablă, cărți la jucători
let dark = [], owed = [];
const plates = [], towers = {}, pawns = new Map(), seats = new Map(), shown = {};

const P = id => S.pl.find(p => p.i === id), name = id => { const p = P(id); return p ? p.n : "Cineva"; }, who = st => name(st.p), col = p => TOKENS[p.k][2];
const clear = () => { timers.forEach(clearTimeout); timers = []; };
// Face ceva la ms de la începutul pasului; dacă pagina tocmai s-a reîncărcat, momentele trecute se fac pe loc
const at = (ms, fn) => { const d = ms - born; if (d <= 0) fn(true); else timers.push(setTimeout(() => fn(false), d)); };
// Browserele vechi cer ca primul și ultimul cadru să aibă toate proprietățile; ce lipsește se ia de la cadrul vecin
function whole2(F) { const ks = {}; F.forEach(f => Object.keys(f).forEach(k => { if (k !== "offset" && k !== "easing") ks[k] = 1; })); [F, F.slice().reverse()].forEach(G => Object.keys(ks).forEach(k => { if (G[0][k] === undefined) G[0][k] = G.find(f => f[k] !== undefined)[k]; })); return F; }
const anim = (e, frames, ms, ease, delay) => e.animate(whole2(frames), { duration: calm ? 1 : ms, easing: ease || "cubic-bezier(.2,.8,.2,1)", delay: calm ? 0 : delay || 0, fill: "backwards" });
const pic = (src, cls) => { const i = make("img", cls); i.src = src; i.alt = ""; return i; };

// ---------- camera ----------
// zoom q; punctul (X, Y) din lume ajunge pe ecran la (x, y)
let camKey = "";
function cam(q, X, Y, x, y, ms) {
  if (calm && q !== 1) return;
  const s = q / K, v = `translate3d(${(x - X * s).toFixed(3)}rem,${(y - Y * s).toFixed(3)}rem,0) scale(${s.toFixed(4)})`;
  if (v === camKey) return;
  camKey = v; world.style.transition = born > 200 || ms === 0 ? "none" : `transform ${ms || 900}ms cubic-bezier(.45,.05,.2,1)`; world.style.transform = v;
}
const full = ms => cam(1, 90, 50.625, 60, 33.75, ms);
const scr = (x, y, z) => { const [X, Y] = at3(x, y, z); return [60 + (X - 90) / K, 33.75 + (Y - 50.625) / K]; };

// ---------- tabla ----------
function build() {
  $("town").style.backgroundImage = `url(${img("tabla")})`;
  TILES.forEach((T, t) => {
    const s = side(t), [x, y] = s === "c" ? [[11.74, .35], [1.08, .2], [.62, 11.1], [11.84, 11.0]][t / 10] : spot(t), [X, Y] = at3(x, y), w = s === "c" ? [1.25, 1.2, 1.12, 1.1][t / 10] : .95, h = s === "c" ? .66 : s === "s" || s === "n" ? 1.07 : .93, e = make("div", `plate ${T.t} ${s}`);
    e.style.left = X - w / 2 * U + "rem"; e.style.top = Y - h / 2 * SIN * U + "rem"; e.style.width = w * U + "rem"; e.style.height = h * SIN * U + "rem";
    e.append(make("b", "", { start: "START", jail: "în vizită", control: "Control" }[T.t] || brief(t)), make("i")); $("plates").append(e); plates[t] = e;
  });
  // întâi clădirile din spate, apoi cele din față
  TILES.map((T, t) => t).filter(t => TILES[t].t === "hood").sort((a, b) => lot(b)[1] - lot(a)[1]).forEach(t => {
    const [X, Y] = at3(...lot(t)), e = make("div", "lot"), sh = pic(img("umbra-0"), "off"), fig = piece("f-" + TILES[t].id, BASE); e.style.left = X + "rem"; e.style.top = Y + "rem"; e.append(sh, fig); $("lots").append(e);
    towers[t] = { e, sh, fig, l: -1, z: BASE, base: null, fl: [], hotel: null };
  });
  // gratiile stau peste cel închis, dar sub cei aflați în vizită
  const g = piece("gratii", 0), [gx, gy] = at3(0, 0); g.style.left = parseFloat(g.style.left) + gx + "rem"; g.style.top = parseFloat(g.style.top) + gy + "rem"; g.style.zIndex = 956; $("pawns").append(g);
  // mașinile de pe bulevard și barca de pe lac
  const [x0, yd] = at3(C + .03, 8.18), [x1, yu] = at3(L - C - .03, 8.42), life = $("life"), h = 6; life.style.cssText = `left:${x0}rem;top:${yu - h}rem;width:${x1 - x0}rem;height:${yd - yu + h + 1}rem`;
  if (!calm) [["tramvai", 1, 21, 1], ["taxi", 1, 21, 7], ["albastra", 1, 21, 15], ["autobuz", 0, 18, 2], ["rosie", 0, 18, 7.4], ["taxi", 0, 18, 13]].forEach(([n, right, s, d]) => {
    const i = piece(`m-${n}-${right ? "d" : "s"}`, 0); i.className = "car " + (right ? "right" : "left"); i.style.left = "0"; i.style.top = parseFloat(i.style.top) + (right ? yd - yu : 0) + h + "rem"; i.style.zIndex = right ? 2 : 1; i.style.animationDuration = s + "s"; i.style.animationDelay = -d + "s"; life.append(i);
  });
  const b = piece("m-barca", 0), [bx, by] = at3(3.15, 4.12); b.className = "boat"; b.style.left = parseFloat(b.style.left) + bx + "rem"; b.style.top = parseFloat(b.style.top) + by + "rem"; $("sail").append(b);
  [[4.9, 3.5], [7.5, 3.5], [4.85, 5.55], [7.6, 5.55], [2.2, 7.72], [4.2, 7.72], [8.2, 7.72], [10.2, 7.72], [6.2, 9.1], [9.45, 9.2], [3, 9.1], [9.3, 4.4], [1.1, .9], [11.7, 1]].forEach(([x, y]) => { const [X, Y] = at3(x, y, .36), g = make("i", "glow"); g.style.left = X + 12 + "rem"; g.style.top = Y + 6 + "rem"; $("night").append(g); });
  fitPlates(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPlates);
}
// Numele prea lungi se scriu mai mic, nu se taie
function fit(b) { b.style.fontSize = ""; let f = parseFloat(getComputedStyle(b).fontSize) / rem; for (let k = 0; k < 9 && b.scrollWidth > b.clientWidth + 1; k++) { f *= .94; b.style.fontSize = f + "rem"; } }
const fitPlates = () => plates.forEach(e => fit(e.firstChild));
function piece(n, z) { const [w, h, ax, ay, px] = ART[n], f = U / px, i = pic(img(n)); i.style.cssText = `left:${-ax * f}rem;top:${-ay * f - z * COS * U}rem;width:${w * f}rem;height:${h * f}rem`; return i; }
// Bloc cu bloc: nivelul −1 = liber, 0 = cumpărat, 1–4 etaje, 5 hotel. Etajele cad de sus, figura sare pe acoperiș.
function raise(t, l, now) {
  const w = towers[t]; if (!w || w.l === l) return; const up = l > w.l, g = TILES[t].g, old = w.z, still = now || calm || born > 200; w.l = l; let k = 0;
  const drop = (e, h) => { if (!still) anim(e, [{ transform: `translateY(-${h}rem)`, opacity: 0 }, { transform: "translateY(0)", opacity: 1, offset: .6 }, { transform: "translateY(0) scaleY(.9)", offset: .74 }, { transform: "none" }], 560, "ease-in", k++ * 130); };
  const gone = e => { if (still) return e.remove(); anim(e, [{ transform: "none", opacity: 1 }, { transform: "translate(1.5rem,-5rem) rotate(14deg)", opacity: 0 }], 420, "ease-out").onfinish = () => e.remove(); };
  w.e.style.transformOrigin = "0 0";
  if (l >= 0 && !w.base) { w.base = piece("parter-" + g, 0); w.e.insertBefore(w.base, w.sh.nextSibling); w.base.style.transformOrigin = "50% 100%"; drop(w.base, 7); } else if (l < 0 && w.base) { gone(w.base); w.base = null; }
  const n = Math.max(0, Math.min(4, l)); while (w.fl.length < n) { const j = w.fl.length, e = piece(`etaj-${g}-${j % 2}`, GF + j * FL); w.e.insertBefore(e, w.hotel || w.fig); w.fl.push(e); drop(e, 9); } while (w.fl.length > n) gone(w.fl.pop());
  if (l === 5 && !w.hotel) { w.hotel = piece("hotel", GF + 4 * FL); w.e.insertBefore(w.hotel, w.fig); drop(w.hotel, 11); } else if (l !== 5 && w.hotel) { gone(w.hotel); w.hotel = null; }
  w.z = l < 0 ? BASE : GF + n * FL + (l === 5 ? HT : 0); w.sh.className = l < 0 ? "off" : ""; if (l >= 0) { const [sw, sh, ax, ay, px] = ART["umbra-" + l], f = U / px; w.sh.src = img("umbra-" + l); w.sh.style.cssText = `left:${-ax * f}rem;top:${-ay * f}rem;width:${sw * f}rem;height:${sh * f}rem`; }
  const [, , , ay, px] = ART["f-" + TILES[t].id]; w.fig.style.top = -ay * U / px - w.z * COS * U + "rem";
  if (!still) { const d = (w.z - old) * COS * U; anim(w.fig, up ? [{ transform: `translateY(${d}rem)` }, { transform: `translateY(${-9 - Math.abs(d)}rem) rotate(8deg)`, offset: .45 }, { transform: "translateY(0)", offset: .8 }, { transform: "translateY(-1rem)", offset: .9 }, { transform: "none" }] : [{ transform: `translateY(${d}rem)` }, { transform: "none" }], up ? 820 + k * 90 : 420, up ? "ease-in-out" : "ease-in"); if (up) puff(w.e, 380); }
}
function puff(e, wait) { for (let i = 0; i < 5; i++) { const c = make("i", "puff"), a = (i - 2) * 2.1; e.append(c); anim(c, [{ transform: `translate(${a}rem,.5rem) scale(.3)`, opacity: .9 }, { transform: `translate(${a * 2.2}rem,${-.6 - (i % 2)}rem) scale(1.3)`, opacity: 0 }], 620, "ease-out", wait).onfinish = () => c.remove(); } }
// Scrisul de pe căsuță: prețul cât e liberă; după aceea, al cui e și cât e chiria
function plate(t) {
  const T = TILES[t], e = plates[t], o = S.own[t], p = o && P(o[0]), i = e.lastChild, n = T.p && o && !o[2] ? price(S, t) : 0, key = JSON.stringify([o, p && p.k, n, T.t === "park" ? [S.pk, S.pot] : 0]);
  if (e._k === key) return; const first = e._k === undefined; e._k = key;
  if (T.t === "park") i.textContent = S.pk ? nr(S.pot) : ""; else if (T.t === "start") i.textContent = "iei 200"; else if (T.t === "tax") i.textContent = nr(T.sum); else if (T.t === "control") i.textContent = "la închisoare!"; else if (T.p) {
    i.textContent = ""; i.className = o ? "own" : ""; i.style.background = p ? col(p) : ""; i.style.color = p ? TOKENS[p.k][3] : "";
    if (p) i.classList.toggle("wide", n >= 1000), i.append(pic(token(p.k)), make("span", o[2] ? "word" : "", o[2] ? "amanet" : T.t === "util" ? "zar ×" + n : nr(n))); else i.textContent = nr(T.p); e.classList.toggle("lien", !!(o && o[2])); if (p && !first && born < 200) anim(i, [{ transform: "scale(.4)" }, { transform: "scale(1.15)", offset: .6 }, { transform: "none" }], 420);
  }
  if (T.t === "hood") raise(t, o ? o[1] : -1, first);
}
const glow = (t, ms) => { if (!calm) anim(plates[t], [{ background: "rgba(255,201,60,.95)" }, { background: "rgba(255,201,60,0)" }], ms || 480, "ease-out"); };

// ---------- pionii ----------
const PAWN = 17.6; // cât e de mare un pion, în rem de lume pentru o unitate de randare
const FREE = { 1: [[0, 0]], 2: [[-.2, .02], [.2, -.02]], 3: [[-.26, .1], [.26, .1], [0, -.16]], 4: [[-.23, .17], [.23, .17], [-.23, -.17], [.23, -.17]] }, MANY = [[-.31, .2], [0, .2], [.31, .2], [-.31, -.2], [0, -.2], [.31, -.2], [-.15, 0], [.15, 0]];
const START8 = [[11.0, .42], [11.42, .5], [11.84, .42], [12.18, .62], [11.0, .96], [11.36, 1.28], [11.0, 1.46], [11.72, .86]], VISIT = [[.26, .24], [.66, .2], [1.06, .2], [1.46, .2], [.26, .62], [.26, .98], [.26, 1.34], [.44, .4]], INSIDE = [[1.02, .78], [.78, .92], [1.28, .9], [.74, .64], [1.38, .62], [1.06, .6], [.94, 1.02], [1.2, 1.04]], PARK = [[1.16, 11.66], [.5, 11.1], [.9, 11.05], [1.3, 11.15], [.3, 11.35], [1.18, 12.05], [.75, 11.4], [1.45, 11.45]], CTRL = [[11.35, 11.1], [11.7, 11.0], [12.05, 11.05], [11.0, 11.5], [11.4, 11.4], [11.9, 11.2], [12.2, 11.3], [11.0, 11.0]];
function spotOf(p, t) {
  const here = S.pl.filter(q => !q.out && q.at === t && !q.q === !p.q), n = here.length || 1, k = Math.max(0, here.indexOf(p)) % 8, [x, y] = spot(t);
  if (t % 10 === 0) { const s = (t === 0 ? START8 : t === 10 ? p.q ? INSIDE : VISIT : t === 20 ? PARK : CTRL)[k]; return { x: s[0], y: s[1], z: n > 3 ? .74 : t === 10 && !p.q ? .8 : .86 }; }
  const s = (FREE[n] || MANY)[k], wide = side(t) === "w" || side(t) === "e"; return { x: x + s[0] * (wide ? .92 : 1), y: y + s[1] * (wide ? .8 : 1.1), z: n > 4 ? .66 : n > 2 ? .76 : n > 1 ? .86 : 1 };
}
function pawn(p) {
  let w = pawns.get(p.i);
  if (!w) { const e = make("div", "pawn"), j = make("div", "jump"), m = pic(token(p.k)); j.append(m); e.append(make("i"), j); $("pawns").append(e); w = { e, j, m, k: -1, busy: false }; pawns.set(p.i, w); }
  if (w.k !== p.k) { w.k = p.k; const [pw, ph, ax, ay, px] = ART["p-" + TOKENS[p.k][0]], f = PAWN / px; w.m.src = token(p.k); w.m.style.cssText = `width:${pw * f}rem;height:${ph * f}rem;left:${-ax * f}rem;top:${-ay * f}rem`; }
  return w;
}
const depth = y => Math.round(1000 - y * 100);
function put(w, s, ms) { const [X, Y] = at3(s.x, s.y); w.e.style.transition = ms ? `transform ${ms}ms cubic-bezier(.4,.1,.3,1)` : "none"; w.e.style.transform = `translate(${X.toFixed(2)}rem,${Y.toFixed(2)}rem) scale(${s.z})`; w.e.style.zIndex = depth(s.y); }
function settle(ms) { S.pl.forEach(p => { const w = pawn(p); w.e.classList.toggle("gone", !!p.out); if (!w.busy && !p.out) put(w, spotOf(p, p.at), ms == null ? 320 : ms); }); pawns.forEach((w, i) => { if (!P(i)) { w.e.remove(); pawns.delete(i); } }); }
const jump = (w, h, ms) => { if (!calm) w.j.animate([{ transform: "translateY(0) scale(1.06,.92)" }, { transform: `translateY(-${h}rem) scale(.95,1.06)`, offset: .45 }, { transform: "translateY(0) scale(1,1)" }], { duration: ms, easing: "ease-in-out" }); };
// Merge n căsuțe, sărind din una în alta
function walk(p, from, n, home, now) {
  const w = pawn(p), dir = n < 0 ? -1 : 1, steps = Math.abs(n), hop = HOP * (steps > 12 ? .55 : 1);
  if (now) { w.busy = false; return settle(0); }
  w.busy = true;
  for (let i = 1; i <= steps; i++) at((i - 1) * hop + 120, () => {
    const t = (from + dir * i + SIZE) % SIZE, [x, y] = spot(t), last = i === steps;
    put(w, last ? spotOf(p, t) : { x, y, z: .95 }, hop - 16); w.e.style.zIndex = 1200; jump(w, 2.6, hop - 16);
    timers.push(setTimeout(() => { play("hop", i - 1); glow(t, last ? 900 : 380); if (home && t === 0) { free(p.i); pay(plates[0], p.i, home); aside(`Start: mama îi dă ${lei(home)}`); play("coin"); } if (last) { w.busy = false; settle(200); } }, hop - 30));
  });
}
// pionul zboară în altă parte (la închisoare, la schimb de locuri)
function leap(p, ms, spin) { const w = pawn(p); if (born > ms) { w.busy = false; return settle(0); } w.busy = true; put(w, spotOf(p, p.at), ms); w.e.style.zIndex = 1200; if (!calm) w.j.animate([{ transform: "none" }, { transform: `translateY(-16rem) rotate(${spin ? 200 : 0}deg)`, offset: .5 }, { transform: `rotate(${spin ? 360 : 0}deg)` }], { duration: ms, easing: "ease-in-out" }); at(ms + 40, () => { w.busy = false; settle(150); }); }
// Săgeata de deasupra celui care e la rând
function mark(id) { pawns.forEach((w, i) => w.e.classList.toggle("turn", i === id)); }

// ---------- jucătorii, așezați în jurul mesei ----------
function table() {
  const n = S.pl.length, half = Math.ceil(n / 2), W = $("west"), E = $("east"); tv.classList.toggle("crowd", half > 3);
  S.pl.forEach((p, i) => {
    let c = seats.get(p.i), box = i < half ? W : E;
    if (!c) { const e = make("div", "seat"), r = make("div", "purse"), b = make("b"), v = make("span"), m = pic(token(p.k)), g = make("div", "sets"), tag = make("div", "tags"); r.append(m, v); e.append(b, r, g, tag); SETS.forEach(ts => { const d = make("div"); ts.forEach(t => { const q = make("i"); q.style.setProperty("--g", tint(t)); d.append(q); }); g.append(d); }); c = { e, b, m, v, g, tag, k: -1 }; seats.set(p.i, c); if (born < 200) { anim(e, [{ transform: `translateX(${i < half ? -16 : 16}rem)` }, { transform: "none" }], 560); play("join"); } }
    // ordinea de la masă: pe stânga în sus, pe dreapta în jos, cum merg și pionii
    const k = i < half ? half - 1 - i : i - half; if (box.children[k] !== c.e) box.insertBefore(c.e, box.children[k] || null);
    if (c.k !== p.k) { c.k = p.k; c.m.src = token(p.k); c.e.style.setProperty("--p", col(p)); }
    text(c.b, p.n); c.b.className = p.n.length > 9 ? "long" : ""; c.e.classList.toggle("on", S.ph === "play" && S.turn === p.i); c.e.classList.toggle("off", !p.on); c.e.classList.toggle("out", !!p.out);
    if (S.ph === "lobby") { c.v.textContent = TOKENS[p.k][1]; c.v.className = "word"; shown[p.i] = null; } else if (p.out) { c.v.textContent = "faliment"; c.v.className = "word"; } else { c.v.classList.remove("word"); money(p.i, p.m - (hold[p.i] || 0)); }
    const won = S.ph === "lobby" ? wins(p.n) : 0, tags = [won ? many(won, "victorie", "victorii") : "", p.q ? "la închisoare" : "", p.c ? (p.c > 1 ? p.c + " cărți de ieșire" : "carte de ieșire") : "", !p.on ? "a plecat" : ""].filter(Boolean).join("|"); if (c.tag._k !== tags) { c.tag._k = tags; c.tag.textContent = ""; if (tags) tags.split("|").forEach(s => c.tag.append(make("span", "", s))); }
    const own = SETS.map(ts => ts.map(t => S.own[t] && S.own[t][0] === p.i && owed.indexOf(t) < 0 ? S.own[t][2] ? 2 : 1 : 0)), gk = JSON.stringify(own); if (c.g._k !== gk) { const fresh = c.g._k !== undefined; c.g._k = gk; own.forEach((r, j) => { const d = c.g.children[j]; d.className = r.every(Boolean) ? "all" : ""; r.forEach((v, q) => { const e = d.children[q], on = !!e.className; e.className = v === 2 ? "on lien" : v ? "on" : ""; if (v && !on && fresh && born < 200) anim(e, [{ transform: "scale(2.6)" }, { transform: "none" }], 520); }); }); }
  });
  seats.forEach((c, i) => { if (!P(i)) { c.e.remove(); seats.delete(i); } });
}
// Cine a câștigat serile trecute, la televizorul ăsta
const evenings = () => { const v = disk.get("bloc-seri"); return v && Array.isArray(v.l) ? v : { l: [] }; }, champ = (V, n) => V.l.find(x => x[0].toLowerCase() === n.toLowerCase()), wins = n => (champ(evenings(), n) || [0, 0])[1];
// Banii urcă și coboară numărând
function money(id, to) {
  const c = seats.get(id); if (!c) return; const from = shown[id]; if (from === to && c.v.textContent) return; shown[id] = to; cancelAnimationFrame(c.raf); c.v.classList.toggle("lots", to >= 10000); c.v.classList.toggle("more", to >= 1000);
  if (from == null || calm || born > 200) { c.v.textContent = nr(to); return; }
  c.v.classList.remove("up", "down"); void c.v.offsetWidth; c.v.classList.add(to > from ? "up" : "down");
  const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / 650), q = 1 - Math.pow(1 - k, 3); c.v.textContent = nr(Math.round(from + (to - from) * q)); if (k < 1) c.raf = requestAnimationFrame(f); };
  c.raf = requestAnimationFrame(f);
}
const free = id => { if (hold[id]) { delete hold[id]; const p = P(id); if (p && !p.out) money(id, p.m); } };
const center = e => { const r = e.getBoundingClientRect(), b = tv.getBoundingClientRect(); return [(r.left - b.left + r.width / 2) / rem, (r.top - b.top + r.height / 2) / rem]; };
const spotEl = x => x === "bank" ? $("bank") : typeof x === "string" ? seats.get(x) && seats.get(x).m : x;
// Bancnote care zboară dintr-un loc în altul; se văd chiar cele care fac suma
function pay(a, b, sum, max, delay) {
  if (calm || born > 200) return; const A = spotEl(a), B = spotEl(b); if (!A || !B || !sum) return;
  const [x0, y0] = center(A), [x1, y1] = center(B), up = Math.min(y0, y1) - 7; play("notes");
  split(sum, max || 6).forEach((v, i) => { const c = note(v), r = (i * 47 % 30) - 15, k = (i % 3 - 1) * 1.6; over.append(c); anim(c, [{ transform: `translate(${x0 + k}rem,${y0}rem) rotate(${r}deg) scale(.4)`, opacity: 0 }, { transform: `translate(${x0 + k}rem,${y0 - 1.6}rem) rotate(${r}deg) scale(1)`, opacity: 1, offset: .14 }, { transform: `translate(${(x0 + x1) / 2 + k}rem,${up}rem) rotate(${-r * 2}deg) scale(1.15)`, opacity: 1, offset: .52 }, { transform: `translate(${x1}rem,${y1}rem) rotate(${r}deg) scale(.7)`, opacity: 1 }], 820, "ease-in-out", (delay || 0) + i * 85).onfinish = () => c.remove(); });
}

// ---------- textele ----------
function say(s) { const e = $("line"); if (e._s === s) return; e._s = s; e.textContent = ""; whole(s || "").split(/(\*[^*]+\*)/).forEach(x => x && e.append(x[0] === "*" ? make("em", "", x.slice(1, -1)) : x)); e.className = s.length > 44 ? "long" : ""; $("say").classList.toggle("empty", !s); if (s && born < 200) anim(e, [{ transform: "translateY(-1.2rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 340); aside(""); }
let asideT = 0;
function aside(s, ms) { const e = $("aside"); clearTimeout(asideT); if (e._s !== s) { e._s = s; text(e, s || ""); $("say").classList.toggle("two", !!s); if (s) anim(e, [{ transform: "translateY(-1rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 300); } if (s) asideT = setTimeout(() => aside(""), ms || 2600); }
// Cartea din mijlocul mesei
function card(kind, fill, frames, ms) {
  const e = $("card"); e.getAnimations && e.getAnimations().forEach(a => a.cancel()); tv.classList.toggle("focus", !!kind);
  if (!kind) { if (e.className) { e.className = ""; e.textContent = ""; e._t = null; e.removeAttribute("style"); } return e; }
  e.removeAttribute("style"); e.className = kind; e.textContent = ""; e._t = null; fill(e); e.querySelectorAll("header h2").forEach(fit);
  if (born < 200) anim(e, frames || [{ transform: "translateY(5rem) scale(.86)", opacity: 0 }, { transform: "none", opacity: 1 }], ms || 420); return e;
}
const rents = T => T.t === "rail" ? RAIL.slice(1).map((x, i) => [["o legătură", "două", "trei", "toate patru"][i], nr(x)]) : T.t === "util" ? [["o factură", "zaruri × " + UTIL[1]], ["amândouă", "zaruri × " + UTIL[2]]] : T.r.map((x, i) => [["chirie", "cu un etaj", "cu două etaje", "cu trei etaje", "cu patru etaje", "cu hotel"][i], nr(x)]);
// Cartea de proprietate
function deed(t, why, story) {
  return e => {
    const T = TILES[t], o = S.own[t], h = make("header"), b = make("div", "body"), ul = make("ul"); e._t = t; e.style.setProperty("--g", tint(t)); e.style.setProperty("--i", ink(t));
    h.append(make("h2", T.n.length > 11 ? "long" : "", T.n), make("strong", "", lei(T.p))); const art = tower(t, T.t === "hood" ? (o ? o[1] : 0) : 0, T.t === "hood" ? 12 : 13, "rem"); art.className += " art"; e.append(h, art, b);
    const twice = o && T.t === "hood" && whole3(S, o[0], T.g); rents(T).forEach(([a, n], i) => { const li = make("li", o && T.t === "hood" && i === o[1] ? "now" : ""); if (twice && !i) { a = "chirie, toată grupa"; n = nr(T.r[0] * 2); } li.append(make("span", "", a), make("b", "", n)); ul.append(li); }); b.append(ul);
    const row = make("div", "mates"); mates(t).forEach(x => { const q = S.own[x], d = make("div", x === t ? "this" : ""), m = make("i"); m.style.background = q ? col(P(q[0])) : ""; if (q) m.append(pic(token(P(q[0]).k))); d.append(m, make("span", "", brief(x))); row.append(d); }); b.append(row); if (why) b.append(make("p", "", why)); if (story) e.append(tale(t));
  };
}

// Povestea locului, pe un bilet lângă carte
const tale = t => { const e = make("div", "tale"); e.append(make("h3", "", "Știai?"), make("p", "", FACTS[TILES[t].id])); if (born < 200) anim(e, [{ transform: "translateX(-9rem) rotate(-4deg)", opacity: 0 }, { transform: "rotate(3deg)", opacity: 1 }], 480, "", 420); return e; };

// ---------- zarurile ----------
const DIE = 13;
// un zar care se învârte pe loc și se oprește pe v
function spin(e, v, k, D, now) {
  const rest = () => { e.style.backgroundImage = `url(${img("zar")})`; e.style.backgroundSize = `${D * 6}rem ${D * 2}rem`; e.style.backgroundPosition = `-${(v - 1) * D}rem -${k * D}rem`; }; if (now || calm) return rest();
  e.style.backgroundImage = `url(${img("zaruri")})`; e.style.backgroundSize = `${D * 15}rem ${D * 12}rem`; const t0 = performance.now(), T = 720 + k * 90;
  const f = t => { const q = Math.min(1, Math.max(0, (t - t0) / T)); if (q >= 1) return rest(); e.style.backgroundPosition = `-${Math.min(14, Math.floor(q * 15)) * D}rem -${(k * 6 + v - 1) * D}rem`; requestAnimationFrame(f); }; f(t0);
  anim(e, [{ transform: "translateY(0)" }, { transform: "translateY(-3rem)", offset: .35 }, { transform: "translateY(0)", offset: .7 }, { transform: "translateY(-.7rem)", offset: .85 }, { transform: "none" }], T, "ease-in-out");
}
function dice(st, now) {
  nodice(1); const s = seats.get(st.p), from = s ? center(s.m) : [60, 80];
  [[st.a, 0, 51.5, 37], [st.b, 1, 68, 41]].forEach(([v, k, x1, y1]) => {
    const e = make("div", "die"), sh = make("div", "dieshade"); over.append(sh, e);
    const rest = () => { e.style.backgroundImage = `url(${img("zar")})`; e.style.backgroundSize = `${DIE * 6}rem ${DIE * 2}rem`; e.style.backgroundPosition = `-${(v - 1) * DIE}rem -${k * DIE}rem`; e.style.transform = `translate(${x1 - DIE / 2}rem,${y1 - DIE / 2}rem)`; sh.style.transform = `translate(${x1 - 5}rem,${y1 + 1.6}rem)`; };
    if (now || calm) return rest();
    e.style.backgroundImage = `url(${img("zaruri")})`; e.style.backgroundSize = `${DIE * 15}rem ${DIE * 12}rem`;
    const x0 = from[0], y0 = from[1] + (k ? 3 : -3), t0 = performance.now(), T = k ? 1180 : 1060;
    const f = t => {
      const q = Math.min(1, Math.max(0, (t - t0) / T)), m = 1 - Math.pow(1 - q, 1.9), n = Math.min(14, Math.floor(q * 15)), z = Math.abs(Math.cos(Math.pow(q, .8) * Math.PI * 2.5)) * 14 * Math.pow(1 - q, 1.5);
      if (q >= 1) return rest();
      const x = x0 + (x1 - x0) * m, y = y0 + (y1 - y0) * m;
      e.style.backgroundPosition = `-${n * DIE}rem -${(k * 6 + v - 1) * DIE}rem`; e.style.transform = `translate(${x - DIE / 2}rem,${y - z - DIE / 2}rem)`; sh.style.transform = `translate(${x - 5}rem,${y + 1.6}rem) scale(${1 + z * .03})`; sh.style.opacity = Math.max(.25, 1 - z * .05);
      requestAnimationFrame(f);
    };
    f(t0);
  });
}
function nodice(now) { over.querySelectorAll(".die,.dieshade").forEach(e => { if (calm || now) return e.remove(); anim(e, [{ opacity: 1 }, { opacity: 0 }], 260).onfinish = () => e.remove(); }); }

// ---------- pașii ----------
const arrive = t => { const T = TILES[t]; if (T.t === "rail") play(T.id); };
const enter = {
  open(st) { if (born < 200 && !calm) { const [X, Y] = at3(6.2, 7.6, .4); cam(2.4, X, Y, 60, 35, 0); void world.offsetWidth; full(2400); } else full(); card(); say("Bine ați venit în *București*!"); play("good"); S.pl.forEach((p, i) => { const w = pawn(p); if (born < 200 && !calm) w.j.animate([{ transform: "translateY(-70rem)" }, { transform: "translateY(0)", offset: .7 }, { transform: "translateY(-2rem)", offset: .84 }, { transform: "none" }], { duration: 900, delay: 1500 + i * 150, easing: "ease-in", fill: "backwards" }); }); },
  // startul rapid: cărțile pleacă pe rând din mijloc spre fiecare
  gift(st) {
    full(); say("Fiecare primește *două proprietăți*!");
    st.g.forEach(([id, a, b], i) => at(500 + i * 620, now => {
      const c = seats.get(id), show = t => { dark = dark.filter(x => x !== t); owed = owed.filter(x => x !== t); plate(t); }; if (now || calm || !c) { [a, b].forEach(show); free(id); return table(); }
      play("card"); [a, b].forEach((t, k) => { const e = make("div", "gift"), [x1, y1] = center(c.g), x0 = 60 + (k ? 7 : -7); e.style.setProperty("--g", tint(t)); e.style.setProperty("--i", ink(t)); e.append(make("b", "", brief(t)), tower(t, 0, 7, "rem"), make("span", "", nr(TILES[t].p))); over.append(e); anim(e, [{ transform: `translate(${x0}rem,38rem) rotate(${k ? 20 : -20}deg) scale(.2)`, opacity: 0 }, { transform: `translate(${x0}rem,37rem) rotate(${k ? 5 : -5}deg) scale(1)`, opacity: 1, offset: .32 }, { transform: `translate(${x0}rem,37rem) rotate(${k ? 5 : -5}deg) scale(1)`, opacity: 1, offset: .6 }, { transform: `translate(${x1}rem,${y1}rem) scale(.12)`, opacity: .9 }], 1250, "ease-in-out", k * 70).onfinish = () => { e.remove(); show(t); if (k) { free(id); play("buy"); table(); } }; });
    }));
  },
  // cine începe: fiecare își aruncă zarurile, toți odată
  first(st) {
    full(); mark(); say(st.n ? `Egalitate! Mai aruncă ${list(st.in.map(i => `*${name(i)}*`))}.` : "Cine dă cel mai mult începe. *Aruncați toți!*"); play("turn");
    card("toss" + (st.in.length > 4 ? " eight" : ""), e => st.in.forEach(i => { const d = make("div", "thrower"), r = make("div", "pair"); d._i = i; r.append(make("i"), make("i")); d.append(pic(token(P(i).k)), make("b", "", name(i)), r, make("strong", "", "")); e.append(d); }));
  },
  begins(st) { full(); mark(st.p); const e = $("card"); Array.prototype.forEach.call(e.children, d => { if (d._i) d.classList.add(d._i === st.p ? "win" : "lose"); }); say(`Începe *${who(st)}*!`); play("set"); },
  roll(st) { full(); card(); say(st.again ? `Dublă! *${who(st)}* mai dă o dată.` : `*${who(st)}*, aruncă zarurile!`); play("turn"); mark(st.p); },
  dice(st) { full(); card(); mark(); say(""); dice(st, born > 1200); if (born < 300) play("dice"); at(1230, now => { const d = st.a === st.b; say(st.cell ? (d ? `Dublă! *${who(st)}* e liber!` : `*${who(st)}* n-a dat dublă.`) : `*${who(st)}* a dat *${st.a + st.b}*${d ? st.n === 3 ? ". A treia dublă!" : ", dublă!" : ""}`); if (d && !now) play("double"); }); },
  move(st) {
    nodice(); card(); const p = P(st.p), n = Math.abs(st.n), ms = n * HOP * (n > 12 ? .55 : 1) + 300; if (born > ms) { delete hold[p.i]; return settle(0); } walk(p, st.from, st.n, st.home);
  },
  home(st) { full(); say(`*${who(st)}* e la Start, la mama.`); },
  visit(st) { full(); say(`*${who(st)}* e doar în vizită la închisoare.`); },
  park(st) { full(); say(st.sum ? `Loc de parcare și *${lei(st.sum)}* pe jos! Norocosul e *${who(st)}*.` : `*${who(st)}* a găsit loc de parcare.`); if (!st.sum) return play("good"); play("pot"); at(900, () => pay(plates[20], st.p, st.sum, 9)); at(1900, () => free(st.p)); confetti(); },
  control(st) { full(); say(`Control! *${who(st)}* merge la închisoare.`); play("siren"); siren(); },
  speed(st) { full(); say(`Trei duble la rând: *${who(st)}* merge prea repede!`); play("siren"); siren(); },
  sent(st) { card(); full(); leap(P(st.p), 1100, 1); say(`*${who(st)}* intră la închisoare.`); at(1120, now => { if (!now) play("door"); }); },
  jail(st) { full(); card(); say(`*${who(st)}*, cum ieși din închisoare?`); aside(st.n === 1 ? "Ultima încercare" : `Mai are ${st.n} încercări`, 6000); play("turn"); mark(st.p); },
  stay(st) { nodice(); full(); say(`*${who(st)}* mai stă la închisoare.`); play("bad"); },
  free(st) { full(); mark(); say(st.sum ? `*${who(st)}* plătește *${lei(st.sum)}* și iese din închisoare.` : `*${who(st)}* folosește cartea și iese din închisoare.`); play("good"); if (st.sum) pay(st.p, S.pk ? plates[20] : "bank", st.sum); },
  buy(st) { full(700); const T = TILES[st.tile]; say(`*${who(st)}*, cumperi *${T.n}*?`); arrive(st.tile); mark(st.p); card("deed", deed(st.tile, P(st.p).m < T.p ? `Costă ${lei(T.p)}, dar are doar ${nr(P(st.p).m)}.` : "", 1)); },
  sold(st) {
    full(); nodice(); mark(); const T = TILES[st.tile], e = $("card"), p = P(st.p); if (e._t !== st.tile || !e.classList.contains("deed")) card("deed", deed(st.tile)); tv.classList.add("focus"); say(`*${who(st)}* ia *${T.n}* cu *${lei(st.sum)}*!`);
    const s = make("div", "stamp"); s.style.setProperty("--c", col(p)); s.append(pic(token(p.k)), make("b", "", st.bid ? "Adjudecat" : "Cumpărat")); e.append(s); if (born < 200) anim(s, [{ transform: "rotate(-9deg) scale(2.6)", opacity: 0 }, { transform: "rotate(-9deg) scale(1)", opacity: 1 }], 260, "ease-in", 120); play(st.bid ? "hammer" : "stamp"); pay(st.p, "bank", st.sum, 6, 250);
    const seen = () => { owed = []; table(); }; at(650, now => { dark = []; plate(st.tile); if (!now) play("buy"); });
    at(1550, now => { const c = seats.get(st.p); if (now || !c || calm) { seen(); return card(); } const [x0, y0] = center(e), [x1, y1] = center(c.g); anim(e, [{ transform: "none", opacity: 1 }, { transform: `translate(${x1 - x0}rem,${y1 - y0}rem) scale(.1)`, opacity: .9 }], 560, "cubic-bezier(.5,0,.8,.6)").onfinish = () => { seen(); if (e._t === st.tile) card(); }; });
  },
  nobody(st) { card(); say(`Nu vrea nimeni *${TILES[st.tile].n}*. Rămâne de vânzare.`); play("tick"); },
  bid(st) { full(); mark(); say(`Licitație: *${TILES[st.tile].n}*`); bidSeen = -1; card("bid", e => { const T = TILES[st.tile], h = make("header"), b = make("div", "body"), l = make("div", "left"); e.style.setProperty("--g", tint(st.tile)); e.style.setProperty("--i", ink(st.tile)); h.append(make("h2", T.n.length > 11 ? "long" : "", T.n), make("span", "", `preț întreg: ${lei(T.p)}`)); const a = tower(st.tile, 0, 12, "rem"); a.className += " art"; l.append(make("i")); b.append(make("p", "k"), make("strong"), make("div", "lead"), l, make("div", "in")); e.append(h, a, b, tale(st.tile)); }); play("hammer"); },
  mine(st) { full(); arrive(st.tile); const T = TILES[st.tile]; say(T.t === "hood" ? `*${who(st)}* e acasă, în *${T.n}*.` : `*${who(st)}* are deja *${T.n}*.`); },
  idle(st) { full(); say(`*${TILES[st.tile].n}* e la amanet. Nu se plătește nimic.`); play("good"); },
  bill(st) {
    full(700); mark(st.p); const T = TILES[st.tile]; arrive(st.tile); say(T.ia ? `*${who(st)}* ${T.ia}.${st.o ? ` Încasează *${name(st.o)}*.` : ""}` : `*${who(st)}* stă la *${name(st.o)}*, în *${T.n}*.`);
    card("bon", e => {
      const b = make("div", "paper"); b.append(make("h3", "", T.t === "tax" ? "Înștiințare" : T.t === "hood" ? "Chitanță" : "Bon fiscal"), make("p", "", T.n)); st.rows.forEach(([a, n]) => { const r = make("div"); r.append(make("span", "", a), make("b", "", nr(n))); b.append(r); });
      const r = make("div", "sum"); r.append(make("span", "", "Total"), make("b", "", lei(st.sum))); b.append(r, make("p", "", st.o ? "Vă mulțumim, vecine!" : S.pk ? "Banii merg la Parcare." : "Vă mulțumim!")); e.append(b); const n = b.children.length;
      for (let i = 0; i < n; i++) at(250 + i * 190, now => { b.style.transform = `translateY(${i === n - 1 ? 0 : b.children[i].offsetTop / rem + b.children[i].offsetHeight / rem + .8 - b.offsetHeight / rem}rem)`; if (!now) play("print"); });
    }, [{ opacity: 0 }, { opacity: 1 }]);
  },
  paid(st) {
    mark(); const a = st.all ? S.pl.filter(p => !p.out && p.i !== st.p).map(p => p.i) : st.o ? [st.o] : []; if (st.why === "bail" || st.all) card();
    say(st.why === "bail" ? `*${who(st)}* plătește *${lei(st.sum)}* și iese din închisoare.` : st.all ? `*${who(st)}* face cinste cu *${lei(st.sum)}*.` : st.o ? `*${name(st.o)}* încasează *${lei(st.sum)}*!` : `*${who(st)}* plătește *${lei(st.sum)}*.`);
    if (a.length) a.forEach(i => { pay(st.p, i, st.all ? st.sum / a.length : st.sum, st.all ? 2 : 7); }); else pay(st.p, st.pot ? plates[20] : "bank", st.sum); const c = seats.get(st.p); if (st.sum >= 400 && c && born < 200 && !calm) anim(c.e, [0, -.9, .9, -.7, .5, 0].map(x => ({ transform: `translateX(${x}rem)` })), 520);
    at(900, now => { a.forEach(free); if (!now) play(st.o && st.sum >= 300 ? "pot" : "cash"); });
  },
  card(st) {
    const L1 = DECKS[st.d][st.c], n = ["Noroc", "Pățanie"][st.d], [x, y] = scr(st.d ? 9.85 : 2.55, 6.35, .3), d = `translate(${x - 60}rem,${y - 36}rem) rotate(${st.d ? 7 : -7}deg) scale(.24)`; full(700); say(st.d ? `*${who(st)}* a pățit ceva…` : `*${who(st)}* trage o carte de noroc!`); play("card");
    card("luck d" + st.d, e => { const f = make("div", "face"), b = make("div", "back"); f.append(make("h3", "", n), make("h2", L1.s.length > 44 ? "long" : "", L1.s), make("p", "", fate(L1))); b.append(pic(img(st.d ? "o-patanie" : "o-noroc")), make("h2", "", n)); e.append(f, b); if (born > 700 || calm) return b.remove(); anim(f, [{ transform: "scaleX(0)" }, { transform: "scaleX(0)", offset: .76, easing: "ease-out" }, { transform: "none" }], 900, "linear"); anim(b, [{ transform: "none" }, { transform: "none", offset: .58, easing: "ease-in" }, { transform: "scaleX(0)", offset: .76 }, { transform: "scaleX(0)" }], 900, "linear"); at(900, () => b.remove()); }, [{ transform: d }, { transform: "none" }], 520);
  },
  gain(st) {
    say(st.from === "all" ? `Fiecare îi dă ceva. *${who(st)}* strânge *${lei(st.sum)}*!` : st.from ? `*${name(st.from)}* plătește pentru *${who(st)}*: *${lei(st.sum)}*` : `*${who(st)}* primește *${lei(st.sum)}*`);
    if (st.from === "all") { card(); S.pl.filter(p => !p.out && p.i !== st.p).forEach(p => pay(p.i, st.p, 30, 2)); } else pay(st.from || "bank", st.p, st.sum); at(900, now => { free(st.p); if (!now) play("coin"); });
  },
  keep(st) { say(`*${who(st)}* păstrează cartea de ieșire.`); play("good"); }, phew(st) { say(`*${who(st)}* scapă: n-are pentru ce.`); play("good"); },
  drop(st) { card(); full(); say(`Jos un etaj în *${TILES[st.tile].n}*!`); play("fall"); }, grow(st) { card(); full(); say(`Etaj gratis în *${TILES[st.tile].n}*!`); play("build"); },
  chip(st) { card(); full(); S.pl.filter(p => !p.out).forEach(p => pay(p.i, S.pk ? plates[20] : "bank", 30, 2)); say(S.pk ? `Toți pun bani la Parcare: *${lei(st.sum)}*.` : `Toți pun bani: *${lei(st.sum)}*.`); at(800, () => play("coin")); },
  pick(st) { full(); say(st.k === "swap" ? `*${who(st)}*, cu cine schimbi locul?` : `*${who(st)}*, cine plătește pentru tine?`); mark(st.p); },
  swap(st) { card(); full(); say(`*${who(st)}* și *${name(st.o)}* fac schimb de loc!`); play("luck"); leap(P(st.p), 1100); leap(P(st.o), 1100); },
  debt(st) { card(); full(); debt(st); play("bad"); mark(st.p); },
  more(st) { full(); card(); nodice(); const [f, h] = supply(S); say(`*${who(st)}* poate ridica etaje.`); aside(`La bancă: ${many(f, "etaj", "etaje")} și ${many(h, "hotel", "hoteluri")}`, 25000); mark(st.p); },
  bust(st) { full(); over.querySelectorAll(".big").forEach(e => e.remove()); mark(); say(""); play("bust"); card("broke", e => { const p = P(st.p); e.append(pic(token(p.k)), make("h2", "", "Faliment!"), make("p", "", st.o ? `Tot ce avea ${p.n} trece la ${name(st.o)}: ${[st.got.length ? (st.got.length === 1 ? "o proprietate" : st.got.length + (st.got.length > 19 ? " de" : "") + " proprietăți") : "", lei(st.sum)].filter(Boolean).join(" și ")}.` : `${p.n} iese din joc, iar proprietățile se întorc la vânzare.`)); }); if (st.o && st.sum) { at(1500, () => pay(st.p, st.o, st.sum, 8)); at(2500, () => { free(st.o); play("cash"); }); } },
  final() { final(); }
};
const debt = st => say(`*${who(st)}* trebuie să mai strângă *${lei(Math.max(0, st.sum - P(st.p).m))}*`);
// Cartea din mijloc rămâne doar la pașii care o folosesc sau o continuă
const KEEP = ["first", "begins", "buy", "sold", "bid", "bill", "paid", "card", "gain", "keep", "phew", "bust", "pick"];
// ce se schimbă în timpul aceluiași pas
function live(st) {
  if (st.t === "bid") {
    const e = $("card"), b = e.querySelector("strong"); if (!b) return;
    text(e.querySelector(".k"), st.by ? "Oferta cea mai mare" : "Cine dă primul?"); text(b, st.top ? lei(st.top) : "de la 10 lei"); b.className = st.top >= 1000 ? "long" : "";
    const l = e.querySelector(".lead"); if (l._k !== st.by) { l._k = st.by; l.textContent = ""; if (st.by) l.append(pic(token(P(st.by).k)), make("b", "", name(st.by))); }
    if (st.top > bidSeen) { if (st.top && bidSeen >= 0) { play("bid", Math.round(st.top / 25)); anim(b, [{ transform: "scale(1.18)" }, { transform: "none" }], 260); } bidSeen = st.top; }
    const n = e.querySelector(".in"), k = st.in.join(); if (n._k !== k) { n._k = k; n.textContent = ""; S.pl.filter(p => !p.out).forEach(p => n.append(pic(token(p.k), st.in.indexOf(p.i) < 0 ? "no" : ""))); }
  }
  if (st.t === "debt") debt(st);
  if (st.t === "first") Array.prototype.forEach.call($("card").children, d => {
    const r = st.r[d._i]; if (!r || d._r) return; d._r = 1; const [a, b] = d.querySelector(".pair").children, now = born > 200, done = () => { text(d.lastChild, String(r[0] + r[1])); if (!now) anim(d.lastChild, [{ transform: "scale(.3)" }, { transform: "scale(1.2)", offset: .6 }, { transform: "none" }], 320); };
    d.classList.add("thrown"); spin(a, r[0], 0, 5.2, now); spin(b, r[1], 1, 5.2, now); if (now || calm) return done(); play("dice"); timers.push(setTimeout(done, 830));
  });
}
const goods = (m, ts, c) => [m ? lei(m) : "", ...ts.map(t => TILES[t].n), c ? (c > 1 ? c + " cărți de ieșire" : "cartea de ieșire") : ""].filter(Boolean);
const LEVEL = ["", "primul etaj", "al doilea etaj", "al treilea etaj", "al patrulea etaj"];
const news = {
  build(n) {
    // mai multe etaje deodată în aceeași grupă: un singur anunț, la ultimul
    const g = TILES[n.tile].g, same = S.news.filter(x => x.t === "build" && x.p === n.p && x.l === n.l && TILES[x.tile].g === g && Math.abs(x.id - n.id) < 3), last = same[same.length - 1] === n, everywhere = same.length === GROUP[g].length, where = everywhere ? `în toată grupa ${GROUPS[g].n}` : "în " + list(same.map(x => TILES[x.tile].n)); glow(n.tile, 1100);
    if (!last) return; if (n.l < 5) { play("build"); return aside(`${name(n.p)} ridică ${LEVEL[n.l]} ${where}`, 3200); }
    play("hotel"); big(same.length > 1 ? `Hoteluri ${where}!` : `Hotel ${where}!`, same.length > 1 ? `De acum, la ${name(n.p)} se doarme scump.` : `${name(n.p)} cere acum ${lei(price(S, n.tile))} pe noapte.`, tint(n.tile), ink(n.tile));
  },
  unbuild(n) { play("fall"); aside(`${name(n.p)} vinde un etaj din ${TILES[n.tile].n}`, 3000); }, pawn(n) { play("coin"); aside(`${name(n.p)} amanetează: ${TILES[n.tile].n}`, 3000); pay("bank", n.p, TILES[n.tile].p / 2, 3); }, redeem(n) { play("cash"); aside(`${name(n.p)} scoate de la amanet: ${TILES[n.tile].n}`, 3000); },
  offer(n) { play("offer"); trade("Ofertă", n, 6500); }, deal(n) { play("deal"); trade("Bat palma!", n, 2700, 1); bigAt = Date.now() + 2800; }, no(n) { over.querySelectorAll(".trade").forEach(e => e.remove()); aside(`${name(n.q)} a zis nu.`); },
  set(n) { big(`${name(n.p)} are toată grupa ${GROUPS[n.g].n}!`, "Chiria s-a dublat. De acum poate ridica etaje.", GROUPS[n.g].c, GROUPS[n.g].i, { bust: 5000, sold: 1500 }[S.st.t], () => { play("set"); GROUP[n.g].forEach((t, i) => { glow(t, 1600); const w = towers[t]; if (!calm) anim(w.e, [{ transform: "none" }, { transform: "translateY(-2.4rem)" }, { transform: "none" }, { transform: "translateY(-1.2rem)" }, { transform: "none" }], 800, "ease-in-out", i * 120); }); }); },
  few(n) { aside(`La bancă mai ${n.n === 1 ? "e doar un etaj" : `sunt doar ${n.n} etaje`}`, 4200); }, wet(n) { play("good"); aside(`Banca are din nou ${n.n === 1 ? "un etaj" : many(n.n, "etaj", "etaje")}`, 4200); },
  dry() { big("S-au terminat etajele!", "Banca mai dă doar când vinde cineva sau trece la hotel.", "", "", 900, () => play("bad"), () => !supply(S)[0]); },
  nudge(n) { play("nudge"); aside(`${name(n.p)}, te așteptăm!`); const c = seats.get(n.p); if (c) anim(c.e, [{ transform: "none" }, { transform: "translateY(-1.2rem) rotate(-2deg)" }, { transform: "none" }, { transform: "translateY(-.8rem) rotate(2deg)" }, { transform: "none" }], 700); },
  last(n) { play("nudge"); big(n.p ? `${name(n.p)} zice că gata!` : "Ultima tură!", n.p ? "Terminăm tura asta, apoi numărăm averile." : "Mai joacă fiecare o dată, apoi numărăm averile."); },
  join(n) { play("join"); aside(`${name(n.p)} s-a așezat la masă`); },
  noise(n) { play("noise", n.x); const c = seats.get(n.p); if (!c) return; const b = make("div", "bubble", ["Bravooo!", "Huooo!", "Ta-daaa!", "Fiu-fiu!"][n.x]); c.e.append(b); anim(b, [{ transform: "scale(0)" }, { transform: "scale(1.15)", offset: .2 }, { transform: "scale(1)", offset: .3 }, { transform: "scale(1)", offset: .85 }, { transform: "scale(0)" }], 2000).onfinish = () => b.remove(); }
};
// Oferta: cine ce dă, cu cărțile la vedere
function trade(title, n, ms, done) {
  over.querySelectorAll(".trade").forEach(e => e.remove()); const e = make("div", "trade" + (done ? " done" : "")), half = (id, m, ts, c) => { const d = make("div"), h = make("header"), u = make("div", "chips"); h.append(pic(token(P(id).k)), make("b", "", name(id))); ts.forEach(t => { const q = make("span", "", brief(t)); q.style.background = tint(t); q.style.color = ink(t); u.append(q); }); if (m) u.append(make("span", "cash", lei(m))); if (c) u.append(make("span", "key", goods(0, [], c)[0])); if (!ts.length && !m && !c) u.append(make("span", "none", "nimic")); d.append(h, make("p", "", done ? "a dat" : "dă"), u); return d; };
  const r = make("div", "halves"); r.append(half(n.p, n.dm, n.dt, n.dc), half(n.q, n.cm, n.ct, n.cc)); e.append(make("h3", "", title), r); over.append(e); anim(e, [{ transform: "translateY(4rem) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], 420); setTimeout(() => { anim(e, [{ opacity: 1 }, { opacity: 0 }], 260).onfinish = () => e.remove(); }, ms);
}
// Anunțurile mari vin pe rând, unul după altul
let bigAt = 0;
function big(a, b, c, i, wait, then, still) { const n = Date.now(), t = Math.max(n + (wait || 0), bigAt); bigAt = t + 3200; if (t - n < 30) return banner(a, b, c, i, then); setTimeout(() => { if (S.ph === "play" && (!still || still())) banner(a, b, c, i, then); else bigAt = Date.now(); }, t - n); }
function banner(a, b, c, i, then) { if (then) then(); over.querySelectorAll(".big").forEach(e => e.remove()); const e = make("div", "big"); if (c) { e.style.background = c; e.style.color = i; } e.append(make("h2", a.length > 26 ? "long" : "", a), make("p", "", b)); over.append(e); anim(e, [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.04)", opacity: 1, offset: .7 }, { transform: "none", opacity: 1 }], 460); setTimeout(() => { anim(e, [{ opacity: 1 }, { opacity: 0 }], 300).onfinish = () => e.remove(); }, 2900); }
function siren() { if (calm || born > 400) return; const e = make("div", "siren"); over.append(e); setTimeout(() => e.remove(), 1500); }
function confetti() {
  if (calm || born > 400) return;
  for (let i = 0; i < 46; i++) { const c = make("i", "conf"), x = 8 + Math.random() * 104, d = Math.random() * 900; c.style.background = TOKENS[i % 8][2]; over.append(c); anim(c, [{ transform: `translate(${x}rem,-4rem) rotate(0)` }, { transform: `translate(${x + (Math.random() - .5) * 18}rem,72rem) rotate(${(Math.random() - .5) * 1400}deg)` }], 2200 + Math.random() * 1600, "cubic-bezier(.3,.3,.6,1)", d).onfinish = () => c.remove(); }
}

// ---------- finalul ----------
function final() {
  full(1400); card(); nodice(); say(""); mark(); tv.classList.add("ended"); const e = $("end"), R = S.rank, n = R.length, top = Math.max(1, R[0].w); e.textContent = "";
  e.append(make("h2", "", "Cine e șeful orașului?")); const box = make("div", n > 5 ? "rank many" : n < 4 ? "rank few" : "rank"), two = make("div", "two"); two.append(box); e.append(two); const right = make("div", "right"); if (S.line) right.append(graph(R, 700 + n * 900)); right.append(records(R)); two.append(right);
  R.forEach((r, k) => {
    const p = P(r.i), row = make("div", "row"), bar = make("div", "bar"), f = make("i"), v = make("strong", "", "0"), t = make("div", "t"), d = make("div", "d"); f.style.background = col(p); bar.append(f); t.append(make("b", "", p.n), make("span", "", S.ti[p.i])); d.append(t, bar); row.append(pic(token(p.k)), d, v); box.append(row); row.style.opacity = 0;
    at(700 + (n - 1 - k) * 900 + (k === 0 ? 900 : 0), now => {
      row.style.opacity = 1; if (!now) { anim(row, [{ transform: "translateY(3rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 420); play(k ? "coin" : "win"); }
      f.style.transition = now ? "none" : "transform 1.1s cubic-bezier(.2,.7,.2,1)"; void f.offsetWidth; f.style.transform = `scaleX(${Math.max(.015, r.w / top)})`;
      if (r.out) { v.className = "word"; v.textContent = "faliment"; } else if (now) v.textContent = nr(r.w); else { const t0 = performance.now(), g = t => { const q = Math.min(1, (t - t0) / 1100); v.textContent = nr(Math.round(r.w * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(g); }; requestAnimationFrame(g); }
      if (k === 0) { row.classList.add("first"); e.firstChild.textContent = whole(`${p.n} e șeful orașului!`); confetti(); }
    });
  });
}
// Recordurile partidei și cine a câștigat serile trecute
function records(R) {
  const B = S.best || {}, e = make("ul", "recs"), li = (a, b) => { const x = make("li"); x.append(make("span", "", a), make("b", "", b)); e.append(x); }, V = evenings(), first = P(R[0].i), now = game.X.t0;
  if (now && V.last !== now) { const c = champ(V, first.n); if (c) c[1]++; else V.l.push([first.n, 1]); V.last = now; disk.set("bloc-seri", V); }
  if (B.peak) li("Cea mai mare chirie", `${lei(B.peak[1])}, la ${brief(B.peak[0])}`); if (B.cash) li("Cel mai bănos loc", `${brief(B.cash[0])}, ${lei(B.cash[1])}`); if (B.hot && B.hot[1] > 2) li("Cel mai călcat loc", `${brief(B.hot[0])}, de ${many(B.hot[1], "oară", "ori")}`);
  const top = V.l.slice().sort((a, b) => b[1] - a[1]); if (top.reduce((s, x) => s + x[1], 0) > 1) li("Victorii până azi", top.slice(0, 3).map(x => `${x[0]} ${x[1]}`).join(", "));
  return e;
}
// Cum au crescut averile, tură cu tură
function graph(R, wait) {
  const W = 430, H = 330, A = S.line, top = Math.max(1, ...A.map(l => Math.max(...l))), n = A[0].length, X = i => 8 + (W - 52) * i / Math.max(1, n - 1), Y = v => H - 10 - (H - 40) * v / top, box = make("div", "graph"), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); box.append(make("h3", "", "Averile, tură cu tură"), svg);
  for (let k = 0; k < 4; k++) { const g = document.createElementNS(NS, "line"), y = Y(top * k / 3); g.setAttribute("x1", 8); g.setAttribute("x2", W - 44); g.setAttribute("y1", y); g.setAttribute("y2", y); g.setAttribute("class", "grid"); svg.append(g); }
  const ends = S.pl.map((p, i) => ({ p, l: A[i], y: Y(A[i][n - 1]) })).sort((a, b) => a.y - b.y); ends.forEach((q, i) => { q.ty = i ? Math.max(q.y, ends[i - 1].ty + 30) : Math.max(18, q.y); }); for (let i = ends.length - 1, m = H - 16; i >= 0; i--) { ends[i].ty = Math.min(ends[i].ty, m); m = ends[i].ty - 30; }
  ends.reverse().forEach(({ p, l, ty }, i) => {
    const s = document.createElementNS(NS, "path"); s.setAttribute("d", l.map((v, j) => (j ? "L" : "M") + X(j).toFixed(1) + " " + Y(v).toFixed(1)).join("")); s.setAttribute("stroke", col(p)); svg.append(s); const len = s.getTotalLength ? s.getTotalLength() : 0, im = document.createElementNS(NS, "image"); im.setAttributeNS("http://www.w3.org/1999/xlink", "href", token(p.k)); im.setAttribute("x", W - 40); im.setAttribute("y", ty - 17); im.setAttribute("width", 36); im.setAttribute("height", 34); svg.append(im);
    if (len && born < 200 && !calm) { s.style.strokeDasharray = len; anim(s, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], 2400, "ease-in-out", wait * .35 + i * 60); setTimeout(() => { s.style.strokeDasharray = ""; }, wait * .35 + 2600 + i * 60); }
  });
  return box;
}

// ---------- starea nouă ----------
function render(N) {
  S = N; const st = S.st, key = S.ph + st.id, fresh = key !== was; tv.dataset.ph = S.ph;
  text($("code"), "Cod " + code); const min = Math.ceil((S.time || 0) / 60000); text($("clock"), S.ph !== "play" ? "" : S.pause ? "Pauză" : S.last ? "Ultima tură" : S.len ? (min > 0 ? mins(min) : "Se termină tura") : `Tura ${S.round}`);
  if (fresh) {
    clear(); was = key; hold = {}; dark = []; owed = []; if (S.ph !== "final") { tv.classList.remove("ended"); $("end").textContent = ""; }
    if (S.ph === "play") { const [to, x] = { move: [st.p, st.home], paid: [st.o, st.sum], gain: [st.p, st.sum], park: [st.p, st.sum], bust: [st.o, st.sum] }[st.t] || []; if (to && x && (st.t === "move" || born < 200)) hold[to] = x; if (born < 200 && st.t === "sold") dark = owed = [st.tile]; if (born < 200 && st.t === "gift") { dark = owed = [].concat(...st.g.map(g => [g[1], g[2]])); st.g.forEach(([i, a, b]) => { hold[i] = -TILES[a].p - TILES[b].p; }); } } if (["dice", "move", "stay"].indexOf(st.t) < 0) nodice(); pawns.forEach(w => { w.busy = false; });
  }
  TILES.forEach((_, t) => { if (dark.indexOf(t) < 0) plate(t); });
  tv.classList.toggle("eve", S.ph === "play" && !!S.last); tv.classList.toggle("paused", !!S.pause);
  if (S.ph === "lobby") { full(1200); card(); say(""); tv.classList.remove("ended"); $("end").textContent = ""; if (fresh) settle(0); else settle(); table(); return; }
  if (fresh && KEEP.indexOf(st.t) < 0) card();
  if (fresh && enter[st.t]) { table(); if (["move", "sent", "swap"].indexOf(st.t) < 0) settle(); enter[st.t](st); } else settle();
  live(st); table();
  S.news.forEach(n => { if (n.id > newsId) { newsId = n.id; if (news[n.t] && born < 400) news[n.t](n); } });
}
const mins = n => many(n, "minut", "minute");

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
  born = old ? 1e5 : 0; render(game.view()); born = 0; // după o reîncărcare intrăm în mijlocul pasului, nu de la capăt
}
const save = () => disk.set("bloc-host", { code, at: Date.now(), S: game.S, X: game.X });

export function startTv(isTv) {
  tv.hidden = false; document.body.className = "tvmode"; size(); addEventListener("resize", size); build();
  const me = tab.get("bloc-tvid") || newId(), old = disk.get("bloc-host"), beat = disk.get("bloc-tvlive"); tab.set("bloc-tvid", me);
  const busy = beat && beat.id !== me && Date.now() - beat.at < 2600;
  if (old && beat) old.at = Math.max(old.at, beat.at);
  open(old && old.S && old.X && old.X.ver === VER && !busy && Date.now() - old.at < 12 * 3600e3 ? old : null);
  disk.set("bloc-tvlive", { id: me, at: Date.now() });
  // restul pozelor se aduc din timp, pe rând
  ["zar", "zaruri", "hotel", "o-noroc", "o-patanie"].concat(...[0, 1, 2, 3, 4, 5, 6, 7].map(g => ["parter-" + g, `etaj-${g}-0`, `etaj-${g}-1`]), [0, 1, 2, 3, 4, 5].map(l => "umbra-" + l), TILES.filter(T => T.t === "rail" || T.t === "util").map(T => "o-" + T.id)).reduce((q, n) => q.then(() => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = img(n); })), Promise.resolve());
  let n = 0;
  setInterval(() => {
    const t = Date.now(); if (t - lastBeat > 5000) net.wake(); lastBeat = t;
    if (net.up || !game.S.pl.some(p => !p.bot)) game.tick(); else game.slide(200);
    if (++n % 5 === 0) disk.set("bloc-tvlive", { id: me, at: t });
    if (n % 20 === 0) net.send("s", game.view());
    if (n % 25 === 0 && S.ph === "play" && !S.pause && !S.last && S.len) { const min = Math.ceil(game.view().time / 60000); text($("clock"), min > 0 ? mins(min) : "Se termină tura"); }
    if (S.ph === "play" && S.st.t === "bid") { const left = Math.max(0, game.X.at - t), i = $("card").querySelector(".left i"); if (i) i.style.transform = `scaleX(${Math.min(1, left / 9000)})`; const s = Math.ceil(left / 1000); if (s !== said && s <= 3 && s > 0) play("tick"); said = s; }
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
