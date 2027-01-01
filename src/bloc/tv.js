// Ecranul de televizor: tabla cât tot ecranul, pionii pe marginea ei și un singur lucru odată în mijloc.
// Aici rulează și regulile (Game); telefoanele trimit doar ce apasă fiecare.
import { CELL, DECKS, GROUP, GROUPS, PARK, SIZE, TILES, TOP } from "./board.js";
import { Game, HOP, VER, mates, price, supply } from "./game.js";
import { TOKENS, built, disc, dress, face, fate, icon, lei, nr, tint } from "./look.js";
import { Net } from "../net.js";
import { qrcode } from "../qrcode.js";
import { $, awake, calm, disk, list, make, many, newId, tab, text, whole } from "../util.js";
import { play, unlock } from "./sound.js";

const root = document.documentElement, tv = $("tv"), over = $("over");
let game, net, code = "", S = null, was = "", timers = [], born = 0, lastBeat = Date.now(), downSince = 0, newsId = 0, hold = {}, said = 0;
// căsuțe cumpărate care încă nu s-au colorat pe tablă la pasul de acum
let dark = [];
const P = id => S.pl.find(p => p.i === id), name = id => { const p = P(id); return p ? p.n : "Cineva"; }, who = st => name(st.p);
const clear = () => { timers.forEach(clearTimeout); timers = []; };
// Face ceva la ms de la începutul pasului; dacă pagina tocmai s-a reîncărcat, momentele trecute se fac pe loc
const at = (ms, fn) => { const d = ms - born; if (d <= 0) fn(true); else timers.push(setTimeout(() => fn(false), d)); };
const fresh = () => born < 200 && !calm;
// Browserele vechi cer ca primul și ultimul cadru să aibă toate proprietățile; ce lipsește se ia de la cadrul vecin
function frames(F) { const ks = {}; F.forEach(f => Object.keys(f).forEach(k => { if (k !== "offset" && k !== "easing") ks[k] = 1; })); [F, F.slice().reverse()].forEach(G => Object.keys(ks).forEach(k => { if (G[0][k] === undefined) G[0][k] = G.find(f => f[k] !== undefined)[k]; })); return F; }
const anim = (e, F, ms, ease, delay) => e.animate(frames(F), { duration: calm ? 1 : ms, easing: ease || "cubic-bezier(.2,.8,.2,1)", delay: calm ? 0 : delay || 0, fill: "backwards" });
const pop = (e, ms) => anim(e, [{ transform: "scale(.7)", opacity: 0 }, { transform: "scale(1.04)", opacity: 1, offset: .6 }, { transform: "scale(1)", opacity: 1 }], ms || 340);
// Cât de lat iese un text, în em
const ruler = document.createElement("canvas").getContext("2d");
const wide = (s, w, f) => { ruler.font = `${w} 100px ${f}`; return ruler.measureText(whole(s)).width / 100; };

// ---------- mărimea și locurile ----------
// Tot ecranul are cel puțin 120 × 67,5 rem; tabla se întinde cât e el, deci nu rămân benzi goale pe margini.
const COLS = 14, ROWS = 8, MX = 2.2, MY = 1.8, LANE = 7.6, D = 5.2, TIP = 3.45;
let rem = 16, W = 120, H = 67.5, tw = 8, th = 8;
const cell = t => t <= 13 ? [13 - t, 7, "s"] : t < 20 ? [0, 20 - t, "w"] : t <= 33 ? [t - 20, 0, "n"] : [13, t - 33, "e"];
const CORNER = { 0: [1, 1], 13: [-1, 1], 20: [-1, -1], 33: [1, -1] }, SIDE = { s: [0, 1], n: [0, -1], w: [-1, 0], e: [1, 0] };
const way = t => CORNER[t] || SIDE[cell(t)[2]];
const mid = t => { const [c, r] = cell(t); return [MX + (c + .5) * tw, MY + (r + .5) * th]; };
// punctul căsuței dinspre mijlocul ecranului; spre el arată vârful pionului
const edge = t => { const [x, y] = mid(t), [a, b] = way(t); return [x - a * tw / 2, y - b * th / 2]; };
function size() {
  rem = Math.min(innerWidth / 120, innerHeight / 67.5); root.style.fontSize = rem + "px"; W = innerWidth / rem; H = innerHeight / rem; tw = (W - 2 * MX) / COLS; th = (H - 2 * MY) / ROWS;
  tiles.forEach((e, t) => { const [x, y] = mid(t), s = e.style; s.left = x - tw / 2 + .17 + "rem"; s.top = y - th / 2 + .17 + "rem"; s.width = tw - .34 + "rem"; s.height = th - .34 + "rem"; });
  const box = (e, x, y) => { const s = $(e).style; s.left = x + "rem"; s.top = y + "rem"; s.width = W - 2 * x + "rem"; s.height = H - 2 * y + "rem"; };
  box("mid", MX + tw + LANE, MY + th + LANE); box("lob", MX + tw, MY + th); box("halt", MX + tw, MY + th);
  names(); if (S) { settle(0); title(); }
}

// ---------- tabla ----------
const tiles = [];
function build() {
  TILES.forEach((T, t) => {
    const e = make("div", `tile ${T.t} ${CORNER[t] ? "c" : cell(t)[2]}`), b = make("div", "body"); e.style.setProperty("--g", tint(t));
    if (T.t === "hood") e.append(make("div", "band")); b.append(make("i", "fill")); if (T.t !== "hood") b.append(icon(T.id)); b.append(make("b", "", T.n), make("span")); e.append(b); $("board").append(e); tiles[t] = e;
  });
}
// Numele se scriu cât încap de mari pe căsuță, pe un rând; „Drumul Taberei” pe două
function names() {
  tiles.forEach((e, t) => {
    const T = TILES[t], b = e.querySelector("b"), s = cell(t)[2], room = tw - .34 - (T.t === "hood" && (s === "w" || s === "e") ? 1.75 : 0) - 1, two = T.id === "taberei" && room < 8, w = two ? Math.max(wide("Drumul", 900, "X"), wide("Taberei", 900, "X")) : wide(T.n, 900, "X");
    b.className = two ? "two" : ""; b.style.fontSize = Math.min(T.t === "hood" ? 2.15 : 1.9, room / w, two ? 1.85 : 9).toFixed(3) + "rem";
  });
}
// Ce scrie pe căsuță: prețul cât e liberă, apoi chiria, pe culoarea celui care o are. Casele stau pe dunga grupei.
function plate(t) {
  const T = TILES[t], e = tiles[t], o = S.own[t], p = o && P(o[0]), v = T.p ? (!o ? nr(T.p) : o[2] ? "amanet" : T.t === "util" ? "zar x" + price(S, t) : nr(price(S, t))) : T.t === "park" ? (S.pk ? nr(S.pot) : "") : T.sum ? nr(T.sum) : "", key = JSON.stringify([o, p && p.k, v]);
  if (e._k === key) return; const old = e._o, first = e._k === undefined; e._k = key; e._o = o ? o.slice() : null;
  const s = e.querySelector("span"), live = !first && fresh(); text(s, v); s.className = o && o[2] ? "word" : ""; e.classList.toggle("own", !!p); e.classList.toggle("lien", !!(o && o[2])); if (p) dress(e, p.k);
  if (live && p && (!old || old[0] !== o[0])) { const [a, b] = way(t); anim(e.querySelector(".fill"), [{ transform: `translate(${-a * 102}%,${-b * 102}%)` }, { transform: "none" }], 420, "cubic-bezier(.3,.7,.3,1)"); bump(t); } else if (live && o && old && old[1] === o[1]) pop(s);
  const d = e.querySelector(".band"), l = o ? o[1] : 0; if (!d || (d._l || 0) === l) return; const n = d._l || 0; d._l = l; d.textContent = "";
  if (l === TOP) d.append(make("b", "", "HOTEL")); else for (let i = 0; i < l; i++) d.append(icon("casa"));
  if (live && l > n) { Array.prototype.slice.call(d.children, l === TOP ? 0 : n).forEach((h, i) => anim(h, [{ transform: "scale(0)" }, { transform: "scale(1.7)", offset: .55 }, { transform: "scale(1)" }], 420, "ease-out", i * 110)); bump(t); }
}
const bump = (t, d) => { if (!calm) anim(tiles[t], [{ transform: "scale(1)" }, { transform: "scale(1.12)", offset: .4 }, { transform: "scale(1)" }], 420, "ease-out", d); };
const pass = t => { if (!calm) anim(tiles[t].querySelector(".body"), [{ filter: "brightness(1.5)" }, { filter: "brightness(1)" }], 420, "ease-out"); };
// Căsuța unde stă cel care joacă; „goal” e cea unde urmează să ajungă
function ring(t, goal) { tiles.forEach((e, i) => { e.classList.toggle("here", i === t && !goal); e.classList.toggle("goal", i === t && !!goal); }); }

// ---------- pionii ----------
// Un pion e un ac de hartă: stă în afara căsuței, cu vârful spre ea, deci nu acoperă nimic și se vede mereu.
const pins = new Map(), SPIN = { s: -45, w: 45, n: 135, e: 225 }, CSPIN = { 0: -90, 13: 0, 20: 90, 33: 180 }, heading = t => CORNER[t] ? CSPIN[t] : SPIN[cell(t)[2]];
const near = (a, from) => a + 360 * Math.round((from - a) / 360), put = (x, y, z) => `translate(${x.toFixed(3)}rem,${y.toFixed(3)}rem) scale(${z.toFixed(3)})`;
const home = (t, z) => { const [x, y] = edge(t), [a, b] = way(t), m = CORNER[t] ? .35 + D / 2 * z : .4 + TIP * z; return [x - a * m, y - b * m]; };
// Locurile tuturor: cei de pe aceeași căsuță se strâng în jurul ei, iar cine nu încape se dă mai încolo
function spots() {
  const res = {}, q = [], seat = {}, inn = S.pl.filter(p => !p.out && p.q), lead = S.ph === "play" ? S.turn : null;
  inn.forEach((p, i) => { const [x, y] = mid(p.at), n = inn.length, c = n > 4 ? 3 : 2, r = Math.ceil(n / c), z = [.95, .68, .6, .6, .44, .44, .42, .42][n - 1], g = D * z * 1.06, k = i / c | 0; res[p.i] = { x: x + (n > 1 ? i % c - (Math.min(c, n - k * c) - 1) / 2 : 0) * g, y: y + (k - (r - 1) / 2) * g, z, a: -45, inn: 1 }; });
  S.pl.forEach(p => { if (!p.out && !p.q) (seat[p.at] = seat[p.at] || []).push(p); });
  Object.keys(seat).forEach(k => {
    const t = +k, ps = seat[k], n = ps.length, [a, b] = way(t), c = CORNER[t], side = { 1: [-1, 0], 39: [0, -1], 12: [1, 0], 14: [0, -1], 19: [0, 1], 21: [1, 0], 32: [-1, 0], 34: [0, 1] }[t];
    ps.forEach((p, i) => { const z = (n < 2 ? 1 : n < 3 ? .94 : n < 5 ? .84 : n < 7 ? .74 : .68) * (p.i === lead ? 1.22 : 1), [x, y] = home(t, z), f = (i - (n - 1) / 2) * .9, ux = c ? -b * .7 : b, uy = c ? a * .7 : a; q.push({ p, t, z, c, x: x + ux * f + (side ? side[0] * .5 : 0), y: y + uy * f + (side ? side[1] * .5 : 0), w: p.i === lead ? .12 : 1 }); });
  });
  const x0 = MX + tw, y0 = MY + th;
  for (let k = 0; k < 160; k++) {
    let moved = 0;
    for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
      const A = q[i], B = q[j], need = (A.z + B.z) * D / 2 * 1.09; let dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy); if (d >= need) continue;
      if (d < .01) { dx = .1; dy = .07 * (j - i); d = Math.sqrt(dx * dx + dy * dy); } const s = (need - d) / d * .55, f = A.w / (A.w + B.w); A.x -= dx * s * f; A.y -= dy * s * f; B.x += dx * s * (1 - f); B.y += dy * s * (1 - f); moved = 1;
    }
    q.forEach(o => { const m = o.c ? .35 + D / 2 * o.z : .4 + TIP * o.z; o.x = Math.max(x0 + m, Math.min(W - x0 - m, o.x)); o.y = Math.max(y0 + m, Math.min(H - y0 - m, o.y));
      // nimeni nu intră peste listă sau peste titlu: rămâne pe culoarul de lângă căsuțe
      const g = LANE - D / 2 * o.z + .25, a = [o.x - x0 - g, W - x0 - g - o.x, o.y - y0 - g, H - y0 - g - o.y], d = Math.min(...a); if (d > 0) { moved = 1; const i = a.indexOf(d); if (i < 2) o.x += i ? d : -d; else o.y += i > 2 ? d : -d; } });
    if (!moved) break;
  }
  // vârful arată mereu spre căsuța lui
  q.forEach(o => { const [x, y] = edge(o.t), [a, b] = way(o.t), tx = x + a * .6, ty = y + b * .6; res[o.p.i] = { x: o.x, y: o.y, z: o.z, a: Math.atan2(ty - o.y, tx - o.x) * 180 / Math.PI - 135 }; });
  return res;
}
function pin(p) {
  let w = pins.get(p.i);
  if (!w) { const e = make("div", "pin"), d = make("i", "drop"); e.append(d); $("pins").append(e); w = { e, d, a: heading(p.at), k: -1, busy: false }; pins.set(p.i, w); }
  if (w.k !== p.k) { w.k = p.k; dress(w.e, p.k); if (w.f) w.f.remove(); w.f = face(p.k); w.e.append(w.f); }
  return w;
}
function set(w, s, ms) {
  w.a = near(s.a, w.a); const t = ms ? `transform ${ms}ms cubic-bezier(.3,.8,.3,1)` : "none"; w.e.style.transition = w.d.style.transition = t; w.e.style.transform = put(s.x, s.y, s.z); w.d.style.transform = `rotate(${w.a.toFixed(1)}deg)`; w.e.classList.toggle("inn", !!s.inn);
}
function settle(ms) {
  if (S.ph === "lobby") { pins.forEach((w, i) => { w.e.remove(); pins.delete(i); }); return; }
  const at = spots(); S.pl.forEach(p => { const w = pin(p); w.e.classList.toggle("gone", !!p.out); if (!w.busy && !p.out) set(w, at[p.i], ms == null ? 300 : ms); });
  pins.forEach((w, i) => { if (!P(i)) { w.e.remove(); pins.delete(i); } }); $("bars").classList.toggle("on", S.pl.some(p => p.q && !p.out)); const [x, y] = mid(13), b = $("bars").style; b.left = x - tw / 2 + .17 + "rem"; b.top = y - th / 2 + .17 + "rem"; b.width = tw - .34 + "rem"; b.height = th - .34 + "rem"; tiles[CELL].classList.toggle("full", S.pl.some(p => p.q && !p.out)); glow();
}
// Merge n căsuțe, sărind din una în alta
function walk(p, from, n, gift) {
  const w = pin(p), dir = n < 0 ? -1 : 1, steps = Math.abs(n), hop = HOP * (steps > 12 ? .55 : 1), T0 = 90, z = 1.22, K = [], A = [], total = T0 + steps * hop, last = spots()[p.i];
  if (calm) { w.busy = false; return settle(0); }
  w.busy = true; w.e.classList.add("walk"); glow(); let a = w.a, prev = home(from, z); K.push({ transform: w.e.style.transform || put(prev[0], prev[1], z), offset: 0 }); A.push({ transform: `rotate(${a}deg)`, offset: 0 });
  for (let i = 1; i <= steps; i++) {
    const t = (from + dir * i + SIZE * 2) % SIZE, end = i === steps && last && !last.inn ? last : null, [x, y] = end ? [end.x, end.y] : home(t, z), q = (T0 + (i - .5) * hop) / total, r = (T0 + i * hop) / total, [ox, oy] = way(t); a = near(end ? end.a : heading(t), a);
    K.push({ transform: put((prev[0] + x) / 2 - ox * 1.1, (prev[1] + y) / 2 - oy * 1.1, z * 1.16), offset: q, easing: "ease-in" }, { transform: put(x, y, end ? end.z : z), offset: Math.min(1, r), easing: "ease-out" }); A.push({ transform: `rotate(${a}deg)`, offset: Math.min(1, r) }); prev = [x, y];
    at(T0 + i * hop - 20, now => { if (now) return; play("hop", i - 1); pass(t); if (gift && t === 0) { free(p.i); play("coin"); } if (i === steps) ring(t); });
  }
  set(w, { x: prev[0], y: prev[1], z: last && !last.inn ? last.z : z, a }, 0); w.a = a; w.e.animate(K, { duration: total, easing: "linear" }); w.d.animate(A, { duration: total, easing: "linear" });
  at(total + 20, () => { w.busy = false; w.e.classList.remove("walk"); settle(240); });
}
// pionul zboară în altă parte: la închisoare, la schimb de locuri
function leap(p, ms) {
  const w = pin(p), s = spots()[p.i]; if (!fresh() || !s) { w.busy = false; return settle(0); } const from = w.e.style.transform, a0 = w.a, m = from.match(/translate\(([-\d.]+)rem,([-\d.]+)rem\)/), [x0, y0] = m ? [+m[1], +m[2]] : [W / 2, H / 2];
  w.busy = true; w.e.classList.add("walk"); glow(); set(w, s, 0); w.e.animate([{ transform: from }, { transform: put((x0 + s.x) / 2, (y0 + s.y) / 2 - 3, 1.9), offset: .5 }, { transform: put(s.x, s.y, s.z) }], { duration: ms, easing: "ease-in-out" }); w.d.animate([{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${w.a}deg)` }], { duration: ms, easing: "ease-in-out" });
  at(ms + 20, () => { w.busy = false; w.e.classList.remove("walk"); settle(200); });
}
let marked = null;
const halo = make("i", "halo"); $("pins").append(halo);
function mark(id) { marked = id; pins.forEach((w, i) => w.e.classList.toggle("on", i === id)); glow(); }
// Inelul care pulsează stă sub toți pionii, ca să nu-i păteze pe vecini
function glow() { const w = marked && pins.get(marked), p = w && P(marked), on = !!w && !!p && !w.busy && !p.q && !p.out; halo.classList.toggle("on", on); if (on) { halo.style.transform = w.e.style.transform; dress(halo, p.k); } }

// ---------- lista jucătorilor ----------
const rows = new Map(), shown = {};
// Un nume lung sau o notă lungă se micșorează cât să încapă lângă bani
function squeeze(c) {
  const box = c.b.parentNode, tight = $("rows").className, W = box.clientWidth, k = [c.b.textContent, c.s.textContent, W, c.e.offsetHeight, tight].join(); if (c._q === k || !W) return;
  c._q = k; const E = [[c.b, tight ? .56 : .4], [c.s, tight ? .4 : .25]]; E.forEach(([e]) => { e.style.fontSize = ""; });
  E.forEach(([e, f]) => { const w = tight ? c.b.offsetWidth + c.s.offsetWidth * 1.3 : e.offsetWidth; if (w > W) e._w = f * Math.max(.5, W / w - .015); else e._w = 0; }); E.forEach(([e]) => { if (e._w) e.style.fontSize = e._w.toFixed(3) + "em"; });
}
function table() {
  const end = S.ph === "final", order = end ? S.rank.map(r => r.i) : S.pl.map(p => p.i), n = order.length, room = H - 2 * (MY + th + LANE) - 2.6, h = Math.min(end ? 7.4 : 6.8, room / n * .92), tight = h < 5, gap = Math.min(1, room / n * .08), top = (room - n * h - (n - 1) * gap) / 2, Y = k => `translateY(${(top + k * (h + gap)).toFixed(2)}rem)`, first = S.st.t === "first" || S.st.t === "begins", lit = S.ph !== "play" ? null : S.st.t === "bid" ? S.st.by : S.turn; // la licitație, pastila merge la cine conduce
  $("rows").style.setProperty("--h", h.toFixed(3)); $("rows").className = tight ? "tight" : "";
  S.pl.forEach(p => {
    let c = rows.get(p.i); const k = order.indexOf(p.i);
    if (!c) { const e = make("div", "row"), b = make("div", "nm"), v = make("strong"); b.append(make("b"), make("span")); e.append(b, v); $("rows").append(e); c = { e, b: b.firstChild, s: b.lastChild, v, k: -1 }; rows.set(p.i, c); c.e.style.transform = Y(k); if (born < 200 && S.round > 1) play("join"); }
    if (c.k !== p.k) { c.k = p.k; if (c.d) c.d.remove(); c.d = disc(p.k); c.e.insertBefore(c.d, c.e.firstChild); dress(c.e, p.k); }
    c.e.style.transform = Y(k); text(c.b, p.n); c.e.classList.toggle("on", lit === p.i && !p.out); c.e.classList.toggle("off", !p.on); c.e.classList.toggle("out", !!p.out); c.e.classList.toggle("pass", S.st.t === "bid" && S.st.in.indexOf(p.i) < 0);
    const note = end ? S.ti[p.i] : p.q ? (tight ? "închis" : "la închisoare") : !p.on ? (tight ? "plecat" : "a plecat") : ""; text(c.s, note); c.e.classList.toggle("sub", !!note);
    if (end) return;
    if (first && S.ph === "play") { const r = S.st.r ? S.st.r[p.i] : c.r; if (S.st.t === "first" && S.st.in.indexOf(p.i) < 0) c.r = null; if (S.st.t === "first") throwIn(c, r, S.st.in.indexOf(p.i) >= 0); return; }
    c.r = null; if (c.v.className === "pair") { c.v.className = ""; c.v.textContent = ""; c._t = ""; shown[p.i] = null; }
    if (p.out) { c.v.className = "word"; text(c.v, "faliment"); } else { c.v.className = ""; money(p.i, p.m - (hold[p.i] || 0)); }
  });
  rows.forEach((c, i) => { if (!P(i)) { c.e.remove(); rows.delete(i); } else squeeze(c); });
  const cur = lit && P(lit), k = end ? 0 : cur && !cur.out ? order.indexOf(lit) : -1, o = $("on"); o.classList.toggle("hide", k < 0); if (k >= 0) { o.style.setProperty("--h", h.toFixed(3)); o.style.transform = Y(k); dress(o, P(order[k]).k); if (end) rows.get(order[0]).e.classList.add("on"); }
}
// La „cine începe”, în dreptul fiecăruia apar zarurile lui
function throwIn(c, r, inn) {
  const key = inn ? (r ? r.join() : "…") : "–"; if (c._t === key && c.v.className === "pair") return; c._t = key; c.v.className = "pair"; c.v.textContent = ""; if (!r) { c.v.append(make("em", "", key)); return; }
  c.r = r; const a = die(r[0]), b = die(r[1]); c.v.append(a, b); if (fresh() || born < 200) { play("dice"); tumble(a, r[0], 0, 1); tumble(b, r[1], 1, 1); }
}
// Banii urcă și coboară numărând; alături apare cât a venit sau a plecat
function money(id, to) {
  const c = rows.get(id); if (!c) return; const from = shown[id]; if (from === to && c.v.textContent) return; shown[id] = to; cancelAnimationFrame(c.raf);
  if (from == null || calm || born > 200) { c.v.textContent = nr(to); return squeeze(c); }
  const d = to - from, t = make("em", "delta" + (d < 0 ? " minus" : ""), (d > 0 ? "+" : "−") + nr(Math.abs(d))); c.e.querySelectorAll(".delta").forEach(x => x.remove()); c.e.append(t);
  anim(t, [{ transform: "translateX(-1.5rem)", opacity: 0 }, { transform: "none", opacity: 1, offset: .12 }, { transform: "none", opacity: 1, offset: .82 }, { transform: "none", opacity: 0 }], 2000, "ease-out").onfinish = () => t.remove();
  const t0 = performance.now(), f = x => { const k = Math.min(1, Math.max(0, (x - t0) / 600)), q = 1 - Math.pow(1 - k, 3); c.v.textContent = nr(Math.round(from + d * q)); if (k < 1) c.raf = requestAnimationFrame(f); else squeeze(c); }; c.raf = requestAnimationFrame(f);
}
const free = id => { if (hold[id]) { delete hold[id]; const p = P(id); if (p && !p.out) money(id, p.m); } };

// ---------- mijlocul: titlul, explicația și un singur obiect ----------
function line(e, s) { s = s || ""; if (e._s === s) return false; e._s = s; text(e, s); if (s && fresh()) anim(e, [{ transform: "translateY(.9rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 260); return true; }
// Titlul încape mereu: se micșorează, iar dacă tot e lung trece pe două rânduri
function title() { [$("say"), $("fsay")].forEach(e => { const room = $("stage").clientWidth / rem, f = Math.min(6, room / Math.max(1, wide(e._s || "", 900, "X"))); e.className = f < 3.9 ? "two" : ""; e.style.fontSize = (f < 3.9 ? 3.9 : f) + "rem"; }); }
function say(h, n) { if (line($("say"), h)) title(); line($("note"), n); }
function prop(key, fill) {
  const e = $("prop"); if (e._k === key) return e.firstChild; e._k = key; e.textContent = ""; if (!key) return null; const x = make("div", key.split(":")[0]); fill(x); e.append(x); if (fresh()) pop(x); return x;
}
let newsT = 0;
function tell(s, ms) { clearTimeout(newsT); line($("news"), s); newsT = setTimeout(() => line($("news"), ""), ms || 3600); }

// Un zar: șapte puncte, din care se văd câte trebuie
function die(v) { const d = make("i", "die f" + v); for (let i = 0; i < 7; i++) d.append(make("u")); return d; }
function tumble(d, v, k, small) {
  if (calm) { d.className = "die f" + v; return; } const T = (small ? 620 : 880) + k * 90, h = small ? .7 : 8, r = k ? 5 : -6; let prev = 0;
  [0, .1, .2, .3, .41, .53, .66].forEach((q, i) => { let x = i === 6 ? v : 1 + Math.floor(Math.random() * 6); if (x === prev && i < 6) x = x % 6 + 1; prev = x; const go = () => { d.className = "die f" + x; }; if (!i) go(); else timers.push(setTimeout(go, q * T)); });
  timers.push(setTimeout(() => { d.className = "die f" + v; }, T));
  anim(d, [{ transform: `translateY(0) rotate(${r}deg) scale(1)` }, { transform: `translateY(-${h}rem) rotate(${380 + r}deg) scale(1.12)`, offset: .38, easing: "ease-in" }, { transform: `translateY(0) rotate(${700 + r}deg) scale(1)`, offset: .7, easing: "ease-out" }, { transform: `translateY(-${h * .18}rem) rotate(${715 + r}deg) scale(1)`, offset: .83, easing: "ease-in" }, { transform: `translateY(0) rotate(${720 + r}deg) scale(1)` }], T, "linear");
}
const dice = (a, b) => prop("dice", e => e.append(die(a || 3), die(b || 4)));
const wait = on => { const e = $("prop").firstChild; if (e && e.className.indexOf("dice") === 0) e.className = "dice" + (on ? " wait" : ""); };
// Cartea unei proprietăți: numele pe culoarea grupei, prețul și cât aduce
const earns = T => T.t === "rail" ? `Chirie de la ${nr(25)} la ${lei(200)}` : T.t === "util" ? "Chirie: de 4 sau 10 ori zarurile" : `Chirie ${lei(T.r[0])}, cu hotel ${nr(T.r[TOP])}`;
function deed(t, sum) { const T = TILES[t], e = prop("deed:" + t, x => { x.style.setProperty("--g", tint(t)); x.append(make("i", "fill"), make("header", "", T.n), make("strong", "", lei(T.p)), make("span", "", earns(T))); }); if (sum) text(e.querySelector("strong"), lei(sum)); return e; }
// Cine plătește, cât, cui
const token = (id, cls) => { const p = P(id); return disc(p ? p.k : 0, cls); }, mark2 = n => { const e = make("i", "disc plain"); e.append(icon(n)); return e; };
const payer = (key, a, sum, b) => prop("pay:" + key, e => { e.append(a || make("i"), make("strong", "", nr(sum)), b || make("i")); });
const sign = n => prop("who:" + n, e => e.append(mark2(n)));
const center = e => { const r = e.getBoundingClientRect(); return [(r.left + r.width / 2) / rem, (r.top + r.height / 2) / rem]; };
// Bancnote care trec de la unul la altul
function notes(A, B, n) {
  if (!fresh() || !A || !B) return; const [x0, y0] = center(A), [x1, y1] = center(B); play("notes");
  for (let i = 0; i < n; i++) { const c = make("i", "bill"), r = (i * 47 % 30) - 15; over.append(c); anim(c, [{ transform: `translate(${x0}rem,${y0}rem) rotate(${r}deg) scale(.3)`, opacity: 0 }, { transform: `translate(${x0 + (x1 - x0) * .18}rem,${y0 - 3}rem) rotate(${r}deg) scale(1)`, opacity: 1, offset: .2 }, { transform: `translate(${(x0 + x1) / 2}rem,${Math.min(y0, y1) - 5 - i % 3}rem) rotate(${-r}deg) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(${x1}rem,${y1}rem) rotate(${r}deg) scale(.5)`, opacity: 1 }], 760, "ease-in-out", i * 70).onfinish = () => c.remove(); }
}
const flow = (rev, n) => { const e = $("prop").firstChild; if (!e || e.className !== "pay") return; const a = e.firstChild, b = e.lastChild; if (rev) notes(b, a, n || 6); else notes(a, b, n || 6); };

// Anunțurile mari iau locul mijlocului pentru câteva secunde, pe rând
let queue = [], flashT = 0;
function flash(ms, h, n, fill, then) { queue.push({ ms, h, n, fill, then }); if (!flashT) next(); }
function next() {
  const q = queue.shift(), e = $("flash"); clearTimeout(flashT); flashT = 0; if (!q) { e.hidden = true; return; }
  e.hidden = false; line($("fsay"), q.h); title(); line($("fnote"), q.n); const b = $("fprop"); b.textContent = ""; if (q.fill) { const x = make("div"); q.fill(x); b.append(x); pop(x); } if (q.then) q.then(); anim(e, [{ opacity: 0 }, { opacity: 1 }], 160); flashT = setTimeout(next, q.ms);
}
const unflash = () => { queue = []; if (flashT) next(); };

// ---------- pașii ----------
const arrive = t => { if (TILES[t].t === "rail") play(TILES[t].id); };
// Ce înseamnă pentru grupă dacă o cumpără
function stake(st) {
  const p = P(st.p), T = TILES[st.tile], rest = mates(st.tile).filter(t => t !== st.tile).map(t => S.own[t] && S.own[t][0]), miss = T.p - p.m; if (miss > 0) return `Îi lipsesc ${lei(miss)}.`;
  if (T.t !== "hood" || !rest[0] || !rest.every(i => i === rest[0])) return ""; return rest[0] === p.i ? `Ar avea toată grupa ${GROUPS[T.g].n}!` : `Restul grupei e la ${name(rest[0])}.`;
}
// de unde pornește orice pas: cine e la rând și unde stă
const base = st => { const p = P(S.turn); if (!p || p.out || S.ph !== "play") { ring(); mark(); } else { ring(p.at, st.t === "move"); mark(p.i); } };
const enter = {
  open() { ring(); mark(); prop(""); say("Bun venit în București!"); play("good"); if (!fresh()) return; tiles.forEach((e, t) => anim(e, [{ transform: "scale(0)" }, { transform: "scale(1.08)", offset: .7 }, { transform: "scale(1)" }], 420, "ease-out", 100 + t * 22)); S.pl.forEach((p, i) => anim(pin(p).e, [{ transform: put(W / 2, H / 2, 0), opacity: 0 }, { transform: put(W / 2, H / 2, 1.8), opacity: 1, offset: .35 }, { transform: pin(p).e.style.transform, opacity: 1 }], 900, "ease-in-out", 900 + i * 70)); },
  // startul rapid: căsuțele se colorează pe rând, direct pe tablă
  gift(st) { prop(""); say("Start rapid", "Fiecare primește și plătește două proprietăți."); st.g.forEach(([id, a, b], i) => at(600 + i * 520, now => { dark = dark.filter(x => x !== a && x !== b); [a, b].forEach(plate); free(id); if (!now) play("buy"); })); },
  // cine începe: fiecare își aruncă zarurile, toți odată; se văd în listă, în dreptul numelui
  first(st) { mark(); ring(); play("turn"); dice(); wait(1); if (st.n) say("Egalitate!", `Mai aruncă ${list(st.in.map(name))}.`); else say("Cine începe?", "Aruncați toți zarurile. Cine dă cel mai mult pornește primul."); },
  begins(st) { mark(st.p); ring(0); say(`Începe ${who(st)}!`); prop("who:" + st.p, e => e.append(token(st.p))); play("set"); },
  roll(st) { const p = P(st.p); ring(p.at); mark(st.p); dice(); wait(1); say(st.again ? `Dublă! ${p.n} mai aruncă` : `${p.n}, aruncă zarurile!`); play("turn"); },
  dice(st) {
    const p = P(st.p), e = dice(st.a, st.b), d = st.a === st.b; mark(st.p); ring(p.at); wait(0); say(`${p.n} aruncă…`); if (born > 1000 || calm) { [st.a, st.b].forEach((v, k) => { e.children[k].className = "die f" + v; }); } else { play("dice"); [st.a, st.b].forEach((v, k) => tumble(e.children[k], v, k)); }
    at(980, now => { say(st.cell ? (d ? `Dublă! ${p.n} e liber!` : `${p.n} n-a dat dublă`) : `${p.n} a dat ${st.a + st.b}${d ? ", dublă!" : ""}`, d && !st.cell ? (st.n === 3 ? "A treia la rând…" : "Mai aruncă o dată după mutare.") : ""); if (d && !now) play("double"); if (!st.cell && !(d && st.n === 3) || st.cell && d) ring((p.at + st.a + st.b) % SIZE, 1); });
  },
  move(st) { const p = P(st.p), n = Math.abs(st.n), ms = 90 + n * HOP * (n > 12 ? .55 : 1); if (born > ms) { delete hold[p.i]; ring(p.at); return settle(0); } walk(p, st.from, st.n, st.home); },
  home(st) { say(`${who(st)} e la Start`); }, visit(st) { say(`${who(st)} e doar în vizită`, "La închisoare, dar în trecere."); },
  park(st) { if (!st.sum) { say(`${who(st)} stă la Parcare`, "Aici nu se plătește nimic."); return play("good"); } say(`${who(st)} ia banii de la Parcare!`, "Toate taxele strânse până acum."); play("pot"); payer(st.id, token(st.p), st.sum, mark2("park")); at(500, () => flow(1, 8)); at(1150, () => free(st.p)); },
  control(st) { say("Control!", `${who(st)} merge la închisoare.`); sign("control"); play("siren"); },
  speed(st) { wait(0); say("A treia dublă la rând!", `${who(st)} merge la închisoare.`); play("siren"); },
  sent(st) { sign("jail"); say(`${who(st)} intră la închisoare`); leap(P(st.p), 900); at(920, now => { ring(P(st.p).at); if (!now) play("door"); }); },
  jail(st) { mark(st.p); ring(P(st.p).at); dice(); wait(1); say(`${who(st)}, cum ieși?`, st.n === 1 ? "Ultima încercare: dublă, 50 de lei sau cartea de ieșire." : "Cu o dublă, cu 50 de lei sau cu o carte de ieșire."); play("turn"); },
  stay(st) { say(`${who(st)} mai stă la închisoare`, st.n === 1 ? "Mai are o încercare." : `Mai are ${st.n} încercări.`); play("bad"); },
  free(st) { sign("cheie"); say(`${who(st)} iese din închisoare!`, st.sum ? `A plătit ${lei(st.sum)}.` : "A folosit cartea de ieșire."); play("good"); settle(); },
  buy(st) { ring(st.tile); mark(st.p); arrive(st.tile); say(`${who(st)}, cumperi?`, stake(st)); deed(st.tile); },
  sold(st) {
    const p = P(st.p), T = TILES[st.tile], e = deed(st.tile, st.sum); ring(st.tile); dress(e, p.k); e.classList.add("mine"); say(st.bid ? `${p.n} ia ${T.n} cu ${lei(st.sum)}!` : `${p.n} cumpără ${T.n}!`); if (fresh()) anim(e.querySelector(".fill"), [{ transform: "translateY(102%)" }, { transform: "none" }], 420, "cubic-bezier(.3,.7,.3,1)", 120);
    play(st.bid ? "hammer" : "stamp"); at(260, now => { dark = []; plate(st.tile); if (!now) play("buy"); });
  },
  nobody(st) { sign("ciocan"); say(`Nimeni nu vrea ${TILES[st.tile].n}`, "Rămâne de vânzare."); play("tick"); },
  bid(st) { const T = TILES[st.tile]; mark(); ring(st.tile); say("Licitație!", stakeOpen(st.tile)); prop("bid:" + st.id, x => { x.style.setProperty("--g", tint(st.tile)); const l = make("div", "left"), h = make("header", "", T.n); h.append(make("small", "", `preț ${nr(T.p)}`)); l.append(make("i")); x.append(h, make("strong"), make("div", "lead"), l); }); play("hammer"); },
  mine(st) { ring(st.tile); arrive(st.tile); say(`${who(st)} stă gratis`, `Are deja ${TILES[st.tile].n}.`); }, idle(st) { ring(st.tile); say(`${who(st)} stă gratis`, `${TILES[st.tile].n}: la amanet, fără chirie.`); play("good"); },
  bill(st) { const T = TILES[st.tile]; ring(st.tile); mark(st.p); arrive(st.tile); say(`${who(st)} ${T.do || "plătește chirie"}`, T.t === "hood" ? T.n + (st.l ? ", cu " + built(st.l) : "") : T.t === "tax" ? (S.pk ? "Banii merg la Parcare." : "") : T.n); payer(st.id, token(st.p), st.sum, st.o ? token(st.o) : mark2(T.id)); },
  paid(st) {
    const e = $("prop").firstChild, same = e && e.className === "pay", a = st.all ? S.pl.filter(p => !p.out && p.i !== st.p).map(p => p.i) : st.o ? [st.o] : []; mark();
    if (st.why === "bail") { payer(st.id, token(st.p), st.sum, mark2("jail")); say(`${who(st)} plătește și iese`, "Trei încercări fără dublă."); } else if (st.all) { payer(st.id, token(st.p), st.sum, mark2("palma")); say(`${who(st)} face cinste!`, `Fiecare primește ${lei(Math.round(st.sum / Math.max(1, a.length)))}.`); } else if (!same) { payer(st.id, token(st.p), st.sum, st.o ? token(st.o) : mark2(st.pot ? "park" : "impozit")); say(`${who(st)} plătește`, st.pot ? "Banii merg la Parcare." : ""); }
    flow(0, st.sum >= 300 ? 10 : 6); at(820, now => { a.forEach(free); if (!now) play(st.o && st.sum >= 300 ? "pot" : "cash"); });
  },
  card(st) { const L = DECKS[st.d][st.c], n = ["Noroc", "Pățanie"][st.d]; mark(st.p); ring(P(st.p).at); say(`${who(st)}: ${n}`); prop("fate:" + st.id, e => { e.className += " d" + st.d; const x = make("div"); x.append(make("p", "", L.s), make("span", "", fate(L))); e.append(icon(["noroc", "patanie"][st.d]), x); }); play("card"); },
  gain(st) {
    const all = st.from === "all", one = st.from && !all; payer(st.id, token(st.p), st.sum, one ? token(st.from) : mark2(all ? "palma" : "noroc")); say(one ? `${name(st.from)} plătește` : `${who(st)} primește bani!`, one ? `Banii merg la ${who(st)}.` : all ? "Câte ceva de la fiecare." : ""); flow(1, 6); at(820, now => { free(st.p); if (!now) play("coin"); });
  },
  keep(st) { sign("cheie"); say(`${who(st)} păstrează cartea`, "Iese din închisoare când vrea."); play("good"); }, phew(st) { say(`${who(st)} scapă`, "N-are pentru ce plăti."); play("good"); },
  drop(st) { sign("casa"); ring(st.tile); say(`Pică o casă în ${TILES[st.tile].n}`); play("fall"); }, grow(st) { sign("casa"); ring(st.tile); say(`Casă gratis în ${TILES[st.tile].n}!`); play("build"); },
  chip(st) { payer(st.id, mark2("palma"), st.sum, mark2(S.pk ? "park" : "impozit")); say("Toți pun bani", S.pk ? "Se strâng la Parcare." : ""); flow(0, 8); at(700, () => play("coin")); },
  pick(st) { sign(st.k === "swap" ? "schimb" : "palma"); mark(st.p); say(st.k === "swap" ? `${who(st)}, cu cine schimbi locul?` : `${who(st)}, cine plătește?`, "Alege de pe telefon."); },
  swap(st) { prop("pay:" + st.id, e => { const c = icon("schimb"); e.append(token(st.p), c, token(st.o)); }); say(`${who(st)} și ${name(st.o)} schimbă locul!`); play("card"); leap(P(st.p), 900); leap(P(st.o), 900); at(920, () => ring(P(st.p).at)); },
  debt(st) { mark(st.p); debt(st); play("bad"); },
  more(st) { const [f, h] = supply(S); mark(st.p); sign("unelte"); say(`${who(st)} poate construi`, `Banca are ${many(f, "casă", "case")} și ${many(h, "hotel", "hoteluri")}.`); },
  bust(st) { const p = P(st.p); mark(); ring(); prop("who:" + st.id, e => e.append(token(st.p))); const d = $("prop").firstChild; d.className += " lost"; if (fresh()) anim(d, [{ transform: "none", opacity: 1 }, { transform: "rotate(-8deg)", opacity: 1, offset: .3 }, { transform: "translateY(2rem) rotate(14deg)", opacity: .45 }], 1300, "ease-in-out", 300); say(`${p.n} a dat faliment`, st.o ? `Tot ce avea trece la ${name(st.o)}.` : "Proprietățile se întorc la vânzare."); play("bust"); at(1500, () => free(st.o)); },
  final() { final(); }
};
const stakeOpen = t => { const T = TILES[t], rest = mates(t).filter(x => x !== t).map(x => S.own[x] && S.own[x][0]); return T.t === "hood" && rest[0] && rest.every(i => i === rest[0]) ? `Restul grupei e la ${name(rest[0])}.` : ""; };
const debt = st => { const miss = Math.max(0, st.sum - P(st.p).m); say(`${who(st)} strânge bani`, "Vinde case, amanetează sau face un schimb."); const e = prop("need:" + st.id, x => x.append(make("span", "", "Mai trebuie"), make("strong"))); text(e.lastChild, lei(miss)); };
// ce se schimbă în timpul aceluiași pas
function live(st) {
  if (st.t === "bid") {
    const e = $("prop").firstChild; if (!e || e.className !== "bid") return; const b = e.querySelector("strong"), l = e.querySelector(".lead"); if (b._v !== st.top) { const old = b._v; b._v = st.top; text(b, st.top ? lei(st.top) : "de la 10 lei"); if (old != null && st.top) { play("bid", Math.round(st.top / 25)); pop(b, 260); } }
    if (l._k !== (st.by || "-")) { l._k = st.by || "-"; l.textContent = ""; const b = e.querySelector(".left"); if (st.by) dress(b, P(st.by).k); if (st.by) l.append(token(st.by), make("b", "", name(st.by))); else l.append(make("b", "", "Cine dă primul?")); }
  }
  if (st.t === "debt") debt(st);
}
const goods = (m, ts, c) => { const u = make("ul"); ts.forEach(t => { const q = make("li", "", TILES[t].n); q.style.setProperty("--g", tint(t)); u.append(q); }); if (m) u.append(make("li", "cash", lei(m))); if (c) u.append(make("li", "cash", c > 1 ? c + " cărți de ieșire" : "cartea de ieșire")); if (!u.children.length) u.append(make("li", "none", "nimic")); return u; };
const news = {
  build(n) {
    // mai multe case deodată în aceeași grupă: un singur anunț, la ultima
    const g = TILES[n.tile].g, same = S.news.filter(x => x.t === "build" && x.p === n.p && x.l === n.l && TILES[x.tile].g === g && Math.abs(x.id - n.id) < 3), where = same.length === GROUP[g].length ? `toată grupa ${GROUPS[g].n}` : list(same.map(x => TILES[x.tile].n)); if (same[same.length - 1] !== n) return;
    if (n.l < TOP) { play("build"); return tell(`${name(n.p)} construiește: ${built(n.l)} în ${where}`); }
    play("hotel"); flash(2600, same.length > 1 ? "Hoteluri noi!" : "Hotel nou!", `${name(n.p)}, în ${where}`, e => { e.className = "who"; const d = token(n.p); d.textContent = ""; d.append(icon("hotel")); e.append(d); });
  },
  unbuild(n) { play("fall"); tell(`${name(n.p)} vinde ${n.l === TOP - 1 ? "hotelul" : "o casă"} din ${TILES[n.tile].n}`); }, pawn(n) { play("coin"); tell(`${name(n.p)} amanetează ${TILES[n.tile].n}`); }, redeem(n) { play("cash"); tell(`${name(n.p)} scoate de la amanet ${TILES[n.tile].n}`); },
  offer(n) { play("offer"); tell(`${name(n.p)} propune un schimb. Răspunde ${name(n.q)}.`, 6000); }, no(n) { tell(`${name(n.q)} nu vrea schimbul`); },
  deal(n) { play("deal"); tell(""); flash(4200, "S-a bătut palma!", "", e => { e.className = "deal"; [[n.p, n.cm, n.ct, n.cc], [n.q, n.dm, n.dt, n.dc]].forEach(([id, m, ts, c]) => { const d = make("div", ts.length > 4 ? "many" : ""), h = make("header"); h.append(token(id), make("span", "", `${name(id)} primește`)); d.append(h, goods(m, ts, c)); e.append(d); }); }); },
  set(n) { const w = { bust: 2600, sold: 1000 }[S.st.t] || 0; setTimeout(() => flash(2800, `Toată grupa ${GROUPS[n.g].n}!`, `${name(n.p)} ia chirie dublă și poate construi.`, e => { e.className = "trio"; GROUP[n.g].forEach(t => { const q = make("b", "", TILES[t].n); q.style.setProperty("--g", tint(t)); e.append(q); }); }, () => { play("set"); GROUP[n.g].forEach((t, i) => bump(t, i * 120)); }), w); },
  few(n) { tell(n.n === 1 ? "La bancă mai e o singură casă" : `La bancă mai sunt ${many(n.n, "casă", "case")}`, 4500); }, wet(n) { tell(`Banca are din nou case: ${n.n}`, 4500); }, dry() { setTimeout(() => { if (!supply(S)[0]) { play("bad"); tell("Banca nu mai are case. Așteptați să vândă cineva.", 6000); } }, 900); },
  nudge(n) { play("nudge"); tell(`${name(n.p)}, te așteptăm!`); const c = rows.get(n.p); if (c) anim(c.d, [0, -9, 9, -6, 6, 0].map(x => ({ transform: `rotate(${x}deg)` })), 600); },
  last(n) { play("nudge"); flash(3000, "Ultima tură!", n.p ? `${name(n.p)} vrea să încheiem. Apoi numărăm averile.` : "Apoi numărăm averile.", e => { e.className = "who"; e.append(mark2("start")); }); }, join(n) { play("join"); tell(`${name(n.p)} s-a așezat la masă`); },
  noise(n) { play("noise", n.x); tell(`${name(n.p)}: ${["Bravooo!", "Huooo!", "Ta-daaa!", "Fiu-fiu!"][n.x]}`, 2400); }
};

// ---------- finalul ----------
// Cine a câștigat serile trecute, la televizorul ăsta
const evenings = () => { const v = disk.get("bloc-seri"); return v && Array.isArray(v.l) ? v : { l: [] }; }, champ = (V, n) => V.l.find(x => x[0].toLowerCase() === n.toLowerCase());
function final() {
  const R = S.rank, n = R.length, p = P(R[0].i), V = evenings(), now0 = game.X.t0; mark(); ring(); unflash(); prop(""); say("Numărăm averile…"); line($("news"), ""); clearTimeout(newsT);
  if (now0 && V.last !== now0) { const c = champ(V, p.n); if (c) c[1]++; else V.l.push([p.n, 1]); V.last = now0; disk.set("bloc-seri", V); }
  R.forEach((r, k) => { const c = rows.get(r.i); cancelAnimationFrame(c.raf); c.v.className = r.out ? "word" : ""; c.v.textContent = r.out ? "faliment" : "…"; at(900 + (n - 1 - k) * 420, now => { if (r.out) return; if (now || calm) { c.v.textContent = nr(r.w); return; } play("coin"); const t0 = performance.now(), f = t => { const q = Math.min(1, Math.max(0, (t - t0) / 700)); c.v.textContent = nr(Math.round(r.w * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); });
  at(1500 + n * 420, now => {
    say(`${p.n} a câștigat!`, `O avere de ${lei(R[0].w)}.`); prop("who:win", e => { e.className += " win"; e.append(icon("coroana"), token(p.i)); }); if (!now) { play("win"); confetti(); }
    const top = V.l.slice().sort((a, b) => b[1] - a[1]); if (top.reduce((s, x) => s + x[1], 0) > 1) line($("news"), "Victorii până azi: " + top.slice(0, 3).map(x => `${x[0]} ${x[1]}`).join(", "));
  });
}
function confetti() { if (!fresh()) return; for (let i = 0; i < 40; i++) { const c = make("i", "conf"), x = Math.random() * W; c.style.background = TOKENS[i % 8][2]; over.append(c); anim(c, [{ transform: `translate(${x}rem,-3rem) rotate(0deg)` }, { transform: `translate(${x + (Math.random() - .5) * 14}rem,${H + 4}rem) rotate(${(Math.random() - .5) * 1200}deg)` }], 2200 + Math.random() * 1500, "cubic-bezier(.3,.3,.6,1)", Math.random() * 800).onfinish = () => c.remove(); } }

// ---------- starea nouă ----------
function lobby() {
  const g = $("guests"), ids = S.pl.map(p => p.i); Array.prototype.slice.call(g.children).forEach(e => { if (ids.indexOf(e._i) < 0) e.remove(); });
  S.pl.forEach(p => { let e = Array.prototype.find.call(g.children, x => x._i === p.i); if (!e) { e = make("div"); e._i = p.i; e.append(make("b"), make("span")); g.append(e); if (born < 200) { pop(e); play("join"); } } if (e._k !== p.k) { e._k = p.k; if (e.children.length > 2) e.firstChild.remove(); e.insertBefore(disc(p.k), e.firstChild); } const c = champ(evenings(), p.n); text(e.children[1], p.n); text(e.children[2], c ? many(c[1], "victorie", "victorii") : ""); e.className = p.on ? "" : "off"; });
  text($("ready"), S.pl.length < 2 ? "Intrați cel puțin doi." : "Porniți de pe orice telefon.");
}
function render(N) {
  S = N; const st = S.st, key = S.ph + st.id, isNew = key !== was; tv.dataset.ph = S.ph; const min = Math.ceil((S.time || 0) / 60000); text($("code"), "Cod " + code); text($("clock"), S.ph !== "play" ? "" : S.last ? "Ultima tură" : S.len ? (min > 0 ? many(min, "minut", "minute") : "Se termină tura") : `Tura ${S.round}`);
  if (isNew) {
    clear(); was = key; hold = {}; dark = []; pins.forEach(w => { w.busy = false; w.e.classList.remove("walk"); });
    if (["dice", "buy", "bid", "bill", "card", "sent", "bust", "final"].indexOf(st.t) >= 0) unflash();
    if (S.ph === "play") { const [to, x] = { move: [st.p, st.home], paid: [st.o, st.sum], gain: [st.p, st.sum], park: [st.p, st.sum], bust: [st.o, st.sum] }[st.t] || []; if (to && x && born < 200) hold[to] = x; if (born < 200 && st.t === "sold") dark = [st.tile]; if (born < 200 && st.t === "gift") { dark = [].concat(...st.g.map(g => [g[1], g[2]])); st.g.forEach(([i, a, b]) => { hold[i] = -TILES[a].p - TILES[b].p; }); } }
  }
  TILES.forEach((_, t) => { if (dark.indexOf(t) < 0) plate(t); }); tv.classList.toggle("paused", !!S.pause);
  if (S.ph === "lobby") { if (isNew) { unflash(); prop(""); say(""); line($("news"), ""); rows.forEach(c => c.e.remove()); rows.clear(); Object.keys(shown).forEach(k => delete shown[k]); ring(); } settle(0); return lobby(); }
  table(); if (isNew) base(st); if (isNew && ["move", "sent", "swap"].indexOf(st.t) >= 0 && born < 200) enter[st.t](st); else { settle(isNew ? 300 : null); if (isNew && enter[st.t]) enter[st.t](st); }
  live(st); S.news.forEach(n => { if (n.id > newsId) { newsId = n.id; if (news[n.t] && born < 400) news[n.t](n); } });
}

// ---------- pornirea ----------
function qr() {
  const q = qrcode(0, "M"), url = location.href.replace(/[?#].*$/, "") + "#" + code; q.addData(url); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  $("qr").innerHTML = `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}"/></svg>`; $("qr").href = url; text($("bigcode"), code); text($("addr"), (location.host + location.pathname).replace(/\/(index\.html)?$/, ""));
}
function open(old) {
  code = old ? old.code : String(1000 + Math.floor(Math.random() * 9000)); qr();
  game = window.game = new Game({ publish: v => { if (net) net.send("s", v); save(); render(v); }, tell: (id, m) => net && net.send("p/" + id, m) }, old); newsId = game.S.news.reduce((n, x) => Math.max(n, x.id), 0);
  net = window.net = new Net({ game: "bloc ", onData: (sub, m) => { if (sub === "h") game.msg(m); }, onChange: up => { downSince = up ? 0 : Date.now(); if (up) net.send("s", game.view()); } });
  downSince = Date.now(); net.start(code, ["h"]); born = old ? 1e5 : 0; render(game.view()); born = 0; // după o reîncărcare intrăm în mijlocul pasului, nu de la capăt
}
const save = () => disk.set("bloc-host", { code, at: Date.now(), S: game.S, X: game.X });

export function startTv(isTv) {
  tv.hidden = false; document.body.className = "tvmode"; build(); size(); addEventListener("resize", size); if (document.fonts && document.fonts.load) Promise.all(["900 20px X", "700 20px X", "600 20px C", "800 20px C"].map(f => document.fonts.load(f, "aășțî"))).then(() => { names(); title(); rows.forEach(c => { c._q = ""; squeeze(c); }); }, () => {});
  const me = tab.get("bloc-tvid") || newId(), old = disk.get("bloc-host"), beat = disk.get("bloc-tvlive"); tab.set("bloc-tvid", me);
  const busy = beat && beat.id !== me && Date.now() - beat.at < 2600; if (old && beat) old.at = Math.max(old.at, beat.at);
  open(old && old.S && old.X && old.X.ver === VER && !busy && Date.now() - old.at < 12 * 3600e3 ? old : null); disk.set("bloc-tvlive", { id: me, at: Date.now() }); let n = 0;
  setInterval(() => {
    const t = Date.now(); if (t - lastBeat > 5000) net.wake(); lastBeat = t; if (net.up || !game.S.pl.some(p => !p.bot)) game.tick(); else game.slide(200);
    if (++n % 5 === 0) disk.set("bloc-tvlive", { id: me, at: t }); if (n % 20 === 0) net.send("s", game.view());
    if (n % 25 === 0 && S.ph === "play" && !S.pause && !S.last && S.len) { const min = Math.ceil(game.view().time / 60000); text($("clock"), min > 0 ? many(min, "minut", "minute") : "Se termină tura"); }
    if (S.ph === "play" && S.st.t === "bid") { const left = Math.max(0, game.X.at - t), i = $("prop").querySelector(".left i"); if (i) i.style.transform = `scaleX(${Math.min(1, left / 9000)})`; const s = Math.ceil(left / 1000); if (s !== said && s <= 3 && s > 0) play("tick"); said = s; }
    const off = !net.up && downSince && t - downSince > 4000; $("net").hidden = !off; if (off) text($("net"), navigator.onLine === false ? "Televizorul nu are internet. Jocul așteaptă." : t - downSince > 20000 ? "Nu mă pot conecta. Verifică netul televizorului." : "Se conectează…");
  }, 200);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { net.wake(); awake(); } }); addEventListener("online", () => net.wake()); awake();
  const fs = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const press = e => { unlock(); awake(); if (e.target && e.target.closest && e.target.closest("a")) return; if (fs && !isFull() && !tv.classList.contains("pressed")) try { const r = fs.call(root); if (r && r.catch) r.catch(() => {}); } catch (x) {} tv.classList.add("pressed"); };
  addEventListener("click", press); addEventListener("keydown", e => { if (e.target && e.target.id === "altjoc") return; if (e.key === "Enter" || e.key === " " || e.keyCode === 13) { e.preventDefault(); press(e); } }); document.addEventListener("fullscreenchange", () => { if (!isFull()) tv.classList.remove("pressed"); });
  let idle; const cursor = () => { tv.classList.remove("idle"); clearTimeout(idle); idle = setTimeout(() => tv.classList.add("idle"), 2500); }; addEventListener("mousemove", cursor); cursor(); if (isTv) $("qr").removeAttribute("href"); else text($("hint"), "Dă un click pentru sunet și ecran complet");
}
