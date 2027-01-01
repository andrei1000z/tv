// Telefonul: arunci zarurile spre televizor, cumperi, licitezi, ridici etaje și faci oferte.
import { FLATS, GROUP, GROUPS, LUCK, RIDE, SKIP, TILES } from "./board.js";
import { LENGTHS, MAX, MIN, canBuild, floorCost, inGroup, ownedBy, pawnSum, price, redeemSum, roof } from "./game.js";
import { TOKENS, brief, house, img, lei, nr, token } from "./look.js";
import { Net } from "../net.js";
import { $, awake, calm, disk, list, make, newId, tab, text, whole } from "../util.js";

let net = null, room = "", S = null, view = "", me = { id: "", name: "" }, heard = 0, born = 0, lastHi = 0, lastBeat = Date.now(), downSince = 0, openAt = 0, leftAt = 0, z = 0, queue = [], open = null, trade = null, waitAt = 0, seenOffer = 0;
const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const P = id => S.pl.find(p => p.i === id), name = id => { const p = P(id); return p ? p.n : "Cineva"; }, my = () => P(me.id), cash = () => my().m;
const raw = m => { if (net) net.send("h", { ...m, i: me.id }); };
// Fiecare apăsare are un număr și se retrimite până când televizorul confirmă că a primit-o
function send(m) { z = Math.max(z + 1, Date.now()); const x = { ...m, z, k: m.k === undefined ? S.st.id : m.k }; queue.push({ x, at: Date.now() }); raw(x); buzz(18); paint(); }
const busy = () => queue.length > 0;
const btn = (cls, s, fn, off) => { const b = make("button", cls, s); b.type = "button"; b.disabled = !!off; b.onclick = fn; return b; };
const pic = (src, cls) => { const i = make("img", cls); i.src = src; i.alt = ""; return i; };
const el = (tag, cls, ...kids) => { const e = make(tag, cls); kids.forEach(k => k != null && e.append(typeof k === "string" ? whole(k) : k)); return e; };
const fill = (e, key, fn) => { const k = JSON.stringify(key); if (e._k === k) return false; e._k = k; e.textContent = ""; fn(e); return true; };

function go(n) { if (view === n) return; view = n; document.querySelectorAll("#phone>section").forEach(s => s.classList.toggle("on", s.id === "p-" + n)); $("phone").dataset.view = n; scrollTo(0, 0); }

// ---------- intrarea ----------
function home(note) { if (net) net.close(); net = null; S = null; room = ""; tab.del("bloc-room"); history.replaceState(null, "", location.pathname + location.search); join(""); text($("joinnote"), note || ""); }
function join(code) {
  $("codebox").hidden = !!code; $("codein").value = code; $("namein").value = me.name; $("astv").hidden = !!code; shut();
  text($("joinnote"), code ? "" : `Deschide ${(location.host + location.pathname).replace(/\/(index\.html)?$/, "")} pe televizor sau pe laptop. Acolo apare codul.`); go("join");
}
function enter(code) {
  if (net) net.close();
  room = code; S = null; queue = []; born = heard = Date.now();
  const own = tab.get("bloc-me"), old = disk.get("bloc-me"), live = id => { const t = disk.get("bloc-live-" + id); return t && Date.now() - t < 2600; };
  me.id = own && own.code === code ? own.id : old && old.code === code && !live(old.id) ? old.id : newId();
  tab.set("bloc-me", { id: me.id, code }); disk.set("bloc-me", { id: me.id, code }); tab.set("bloc-room", code);
  history.replaceState(null, "", "#" + code);
  const n = net = new Net({ game: "bloc ", onData: (sub, m) => { if (net === n) receive(sub, m); }, onChange: up => { downSince = up ? 0 : Date.now(); if (up) hello(); } });
  downSince = Date.now(); text($("waittitle"), "Te duc în oraș…"); text($("waitnote"), ""); $("waitback").hidden = true; go("wait"); awake(); n.start(code, ["s", "p/" + me.id]);
}
const hello = () => { lastHi = Date.now(); raw({ t: "hi", n: me.name, v: S ? S.v : 0 }); };
function receive(sub, m) {
  if (!m || typeof m !== "object") return;
  if (sub === "s") state(m);
  else if (m.t === "full") home(`Masa e plină: încap cel mult ${MAX} jucători.`);
  else if (m.t === "late") { text($("waittitle"), "Jocul a început deja"); text($("waitnote"), "Intri la următorul. Până atunci, uită-te la televizor."); go("wait"); heard = Date.now(); }
}
function state(N) {
  if (!Array.isArray(N.pl)) return; heard = Date.now();
  if (S && N.h === S.h && N.v < S.v) return;
  const fresh = !S || S.st.id !== N.st.id || S.ph !== N.ph, was = S; S = N; const p = my();
  openAt = Date.now() + (N.wait || 0); leftAt = N.left ? Date.now() + N.left : 0;
  if (p) queue = queue.filter(q => q.x.z > p.z);
  if (fresh) { waitAt = Date.now(); if (p && mine() && ["roll", "buy", "queue", "metro", "pick", "debt"].indexOf(N.st.t) >= 0) buzz(70); if (N.st.t === "bid") buzz(40); }
  const nud = N.news[N.news.length - 1]; if (was && nud && nud.t === "nudge" && nud.p === me.id && !(was.news.some(x => x.id === nud.id))) buzz([90, 60, 90, 60, 200]);
  paint();
}
const mine = () => S.st.p === me.id;

// ---------- ecranele ----------
function paint() {
  if (!S || !net) return; const p = my();
  if (!p) { if (S.ph !== "lobby" && view !== "wait") go("wait"); return; }
  if (S.ph === "lobby") { shut(); go("lobby"); lobby(p); } else if (S.ph === "final") { shut(); go("final"); final(p); }
  else { go("play"); header(p); act(p); nav(p); sheet(); pop(); }
}
function lobby(p) {
  text($("lobtitle"), `Bun venit, ${p.n}!`);
  fill($("toks"), [S.pl.map(q => [q.i, q.k]), p.k], e => TOKENS.forEach((T, k) => { const q = S.pl.find(x => x.k === k), b = btn(k === p.k ? "on" : "", null, () => send({ t: "tok", x: k }), q && q !== p); b.style.setProperty("--c", T[2]); b.append(pic(token(k)), make("span", "", q && q !== p ? q.n : T[1])); b.setAttribute("aria-pressed", k === p.k); e.append(b); }));
  fill($("lens").querySelector(".seg"), S.len, e => LENGTHS.forEach(n => { const b = btn(n === S.len ? "on" : "", n ? n + " min" : "Până la faliment", () => send({ t: "len", x: n })); b.setAttribute("aria-pressed", n === S.len); e.append(b); }));
  const miss = MIN - S.pl.length, bots = S.pl.filter(q => q.bot).length;
  $("start").disabled = miss > 0; text($("start"), miss > 0 ? "Mai trebuie cineva" : S.pl.length === 2 ? "Începem în doi" : `Începem, suntem ${S.pl.length}`);
  text($("robot"), bots ? "Scoate roboții" : "Adaugă un robot"); $("robot").onclick = () => send({ t: bots ? "nobot" : "bot" });
}
function header(p) {
  fill($("me"), [p.n, p.k, p.out, S.pause], e => { const t = make("div"); t.append(make("span", "", p.n), make("strong", "", "")); e.append(pic(token(p.k)), t, btn("round", null, () => send({ t: "pause", k: null }))); e.lastChild.innerHTML = S.pause ? '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>'; e.lastChild.setAttribute("aria-label", S.pause ? "Continuă" : "Pauză"); });
  const v = $("me").querySelector("strong"), s = p.out ? "Inspector" : lei(p.m);
  if (v.textContent !== s) { const first = !v.textContent; v.textContent = s; if (!first && !calm) v.animate([{ transform: "scale(1.16)" }, { transform: "none" }], { duration: 320, easing: "ease-out" }); }
}

// Partea din mijloc: ce ai de făcut acum
function act(p) {
  const e = $("act"), st = S.st, m = mine(), ready = Date.now() >= openAt, k = busy() ? 1 : 0;
  if (S.pause) return fill(e, ["pauza", S.pause], x => x.append(el("div", "mid", make("h2", "", "Pauză"), make("p", "", "Jocul așteaptă. Nu se pierde nimic."), btn("main", "Continuăm", () => send({ t: "pause", k: null })))));
  const f = acts[st.t];
  if (f && (m || st.t === "bid") && ready) return f(e, p, st, k);
  // nu e rândul tău: pe scurt, ce se întâmplă
  const turn = S.turn === me.id, slow = st.p && !m && Date.now() - waitAt > 14000 && P(st.p) && !P(st.p).bot && acts[st.t];
  fill(e, ["w", st.id, turn, !!slow, k], x => {
    const d = el("div", "mid watch", pic(token(P(S.turn).k)), make("h2", "", turn ? "Ochii pe televizor" : `Acum joacă ${name(S.turn)}`), make("p", "", line(st)));
    if (slow) d.append(btn("second", `Grăbește-l pe ${name(st.p)}`.replace(/Grăbește-l pe (.*)/, "Hai mai repede, $1!"), () => send({ t: "nudge", k: null }), k));
    x.append(d);
  });
}
const T = t => TILES[t], where = t => T(t).n;
const line = st => {
  const t = { buy: () => `Cumpără ${where(st.tile)}?`, sold: () => st.p === me.id ? `${where(st.tile)} e al tău!` : `${name(st.p)} a luat ${where(st.tile)}.`, bill: () => st.o === me.id ? `Stă la tine în ${where(st.tile)}. Încasezi ${lei(st.sum)}!` : st.p === me.id ? `Plătești ${lei(st.sum)}.` : "", paid: () => st.o === me.id ? `Ai încasat ${lei(st.sum)}!` : "", queue: () => "Stă la coadă, la ghișeu.", metro: () => "Alege unde merge cu metroul.", more: () => "Se gândește dacă mai construiește.", debt: () => "Strânge bani pentru o datorie.", pick: () => "Alege pe cineva de la masă.", luck: () => "A pățit ceva…" }[st.t];
  return t ? t() : "";
};
const groupDots = t => { const d = make("div", "dots"); (T(t).t === "kiosk" ? TILES.map((_, i) => i).filter(i => T(i).t === "kiosk") : GROUP[T(t).g]).forEach(x => { const o = S.own[x], r = make("div", x === t ? "this" : ""); if (o) { r.append(pic(token(P(o[0]).k))); } else r.append(make("i")); r.append(make("span", "", T(x).n)); d.append(r); }); return d; };
const rents = (t, l) => { const u = make("ul", "rents"); if (T(t).t === "kiosk") [["un chioșc", 20], ["două", 45], ["toate trei", 100]].forEach(([a, b]) => u.append(el("li", "", make("span", "", a), make("b", "", nr(b))))); else ["fără etaje", "un etaj", "două etaje", "trei etaje"].forEach((a, i) => { const F = { ...S, own: { ...S.own, [t]: [me.id, i, 0] } }; u.append(el("li", i === l ? "on" : "", make("span", "", a), make("b", "", nr(price(F, t, i))))); }); return u; };
const tint = t => T(t).g < 6 ? GROUPS[T(t).g].c : "#8a5a33";

const acts = {
  roll(e, p, st, k) {
    fill(e, ["roll", st.id, k], x => {
      const pad = el("div", "throw"), d = el("div", "pair"); [1, 0].forEach((_, i) => { const q = make("i"); q.style.backgroundImage = `url(${img("zar")})`; q.style.backgroundPosition = `${-(i ? 5 : 2) * 100}% ${-i * 100}%`; d.append(q); });
      pad.append(make("h2", "", k ? "Zboară…" : st.again ? "Dublă! Mai dai o dată" : p.out ? "Hai la inspecție" : "E rândul tău"), d, make("p", "", "Aruncă-le cu degetul spre televizor"));
      x.append(pad, btn("main", "Aruncă zarurile", () => toss(d), k)); swipe(pad, d);
    });
  },
  buy(e, p, st, k) {
    const t = st.tile, can = p.m >= T(t).p;
    fill(e, ["buy", st.id, k, can], x => {
      const c = el("div", "deed tall", pic(house(t)), el("div", "", make("h2", "", where(t)), make("strong", "", lei(T(t).p)))); c.style.setProperty("--g", tint(t));
      x.append(c, rents(t), groupDots(t), btn("main", can ? `Cumpăr cu ${lei(T(t).p)}` : `Îți lipsesc ${lei(T(t).p - p.m)}`, () => send({ t: "buy", x: 1 }), k || !can), btn("second", "Nu, la licitație", () => send({ t: "buy", x: 0 }), k));
    });
  },
  bid(e, p, st, k) {
    const t = st.tile, top = st.top, lead = st.by === p.i, inn = st.in.indexOf(p.i) >= 0;
    fill(e, ["bid", st.id, top, st.by, inn, k, p.m >= top + 10], x => {
      const c = el("div", "deed", pic(house(t)), el("div", "", make("h2", "", where(t)), make("p", "", `Preț întreg: ${lei(T(t).p)}`))); c.style.setProperty("--g", tint(t));
      x.append(c, el("div", "offer" + (lead ? " mine" : ""), make("span", "", st.by ? (lead ? "Conduci cu" : `${name(st.by)} dă`) : "Nicio ofertă încă"), make("strong", "", st.by ? lei(top) : "de la 10 lei")), el("div", "left", make("i")));
      if (!inn) return x.append(make("p", "center", p.out ? "Inspectorii nu licitează." : "Te-ai retras. Uită-te cine ia."));
      const r = el("div", "steps"); [10, 30, 100].forEach(n => r.append(btn("main", nr(top + n), () => send({ t: "bid", x: top + n }), k || lead || p.m < top + n))); x.append(r, btn("second", "Mă las", () => send({ t: "fold" }), k || lead));
    });
  },
  queue(e, p, st, k) { fill(e, ["q", st.id, k], x => x.append(el("div", "mid grow", make("h2", "", "Ești la coadă"), make("p", "", p.q > 1 ? "Mai ai de stat două ture, sau plătești taxa de urgență." : "Mai ai de stat o tură, sau plătești taxa de urgență.")), btn("main", `Plătesc ${lei(SKIP)} și merg`, () => send({ t: "skip", x: 1 }), k || p.m < SKIP), btn("second", "Aștept la coadă", () => send({ t: "skip", x: 0 }), k))); },
  metro(e, p, st, k) {
    fill(e, ["m", st.id, k], x => {
      const free = TILES.map((_, i) => i).filter(i => T(i).p && !S.own[i] && p.m - RIDE >= T(i).p).sort((a, b) => inGroup(S, p.i, T(b).g) - inGroup(S, p.i, T(a).g) || a - b), mineT = [0].concat(ownedBy(S, p.i)), g = make("div", "go"), add = (t, note) => { const b = btn("", null, () => send({ t: "ride", x: t }), k || p.m < RIDE); b.style.setProperty("--g", T(t).p ? tint(t) : "#3f9d5a"); b.append(make("b", "", where(t)), make("span", "", note)); g.append(b); };
      free.forEach(t => add(t, lei(T(t).p))); mineT.forEach(t => add(t, t ? "e al tău" : "la mama"));
      x.append(make("h2", "", "Unde mergi?"), make("p", "", `Biletul costă ${lei(RIDE)}.`), el("div", "scroll", g), btn("second", "Rămân aici", () => send({ t: "ride", x: -1 }), k));
    });
  },
  pick(e, p, st, k) { fill(e, ["p", st.id, k], x => { const g = make("div", "who"); S.pl.filter(q => q !== p && !q.out).forEach(q => { const b = btn("", null, () => send({ t: "pick", x: q.i }), k); b.append(pic(token(q.k)), make("b", "", q.n), make("span", "", st.k === "swap" ? T(q.at).n : lei(q.m))); g.append(b); }); x.append(make("h2", "", st.k === "swap" ? "Cu cine schimbi locul?" : "Cine plătește pentru tine?"), g); }); },
  more(e, p, st, k) {
    const c = ownedBy(S, p.i).filter(t => canBuild(S, p.i, t));
    fill(e, ["more", st.id, k, p.m, c.map(t => S.own[t])], x => { const g = make("div", "ups"); c.forEach(t => g.append(up(t, k))); x.append(make("h2", "", "Ridici etaje?"), el("div", "scroll", g), btn("main", "Gata", () => send({ t: "end" }), k)); });
  },
  debt(e, p, st, k) {
    const miss = Math.max(0, st.sum - p.m), o = ownedBy(S, p.i);
    fill(e, ["debt", st.id, k, p.m, o.map(t => S.own[t]), st.can], x => {
      const g = make("div", "ups"); o.forEach(t => { const w = S.own[t]; if (w[1]) g.append(cell(t, "Vinde un etaj", "+" + nr(floorCost(t) / 2), () => send({ t: "sell", x: t }), k)); else if (!w[2]) g.append(cell(t, "Amanetează", "+" + nr(pawnSum(t)), () => send({ t: "pawn", x: t }), k)); });
      x.append(make("h2", "", `Îți mai trebuie ${lei(miss)}`), make("p", "", st.can ? `Ai de plătit ${lei(st.sum)}${st.o ? ` către ${name(st.o)}` : ""}. Alege ce vinzi.` : "Nici dacă vinzi tot nu ajunge. Mai poți face o ofertă cuiva."), el("div", "scroll", g), btn(st.can ? "link" : "main", "Dau faliment", () => sure("Dai faliment?", "Pierzi toate cartierele și devii inspector.", "Da, faliment", () => send({ t: "bust" })), k));
    });
  }
};
function cell(t, a, b, fn, off) { const x = btn("cell", null, fn, off); x.style.setProperty("--g", tint(t)); x.append(pic(house(t, S.own[t][1])), el("div", "", make("b", "", where(t)), make("span", "", a)), make("strong", "", b)); return x; }
const up = (t, k) => { const l = S.own[t][1], F = { ...S, own: { ...S.own, [t]: [me.id, l + 1, 0] } }; return cell(t, `Etajul ${l + 1}: chiria urcă la ${nr(price(F, t))}`, "−" + nr(floorCost(t)), () => send({ t: "build", x: t }), k || cash() < floorCost(t)); };

// Zarurile se aruncă în sus, spre televizor
let tossed = 0;
function toss(d, v) {
  if (Date.now() - tossed < 900) return; tossed = Date.now(); const id = S.st.id; buzz([20, 40, 20]);
  if (calm) return send({ t: "roll", k: id });
  Array.prototype.forEach.call(d.children, (q, i) => q.animate([{ transform: getComputedStyle(q).transform }, { transform: `translate(${(i ? 1 : -1) * 20 + (v || 0) * 60}px,-120vh) rotate(${(i ? 1 : -1) * 420}deg)` }], { duration: 420, easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" }));
  setTimeout(() => { if (S && S.st.id === id) send({ t: "roll", k: id }); }, 260);
}
function swipe(pad, d) {
  let s = null; const pt = e => e.touches && e.touches[0] || e.changedTouches && e.changedTouches[0] || e;
  const down = e => { const p = pt(e); s = { x: p.clientX, y: p.clientY, t: Date.now() }; d.classList.add("held"); };
  const move = e => { if (!s) return; const p = pt(e), x = p.clientX - s.x, y = p.clientY - s.y; e.preventDefault(); d.style.transform = `translate(${x}px,${Math.min(40, y)}px) rotate(${x * .12}deg)`; s.lx = x; s.ly = y; if (Math.abs(x) + Math.abs(y) > 24 && Date.now() - (s.b || 0) > 130) { s.b = Date.now(); buzz(12); } };
  const end = () => { if (!s) return; const y = s.ly || 0, x = s.lx || 0, tap = Math.abs(x) + Math.abs(y) < 8; s = null; d.classList.remove("held"); d.style.transform = ""; if (y < -46 || tap) toss(d, x / Math.max(60, -y)); };
  if (window.PointerEvent) { pad.addEventListener("pointerdown", e => { try { pad.setPointerCapture(e.pointerId); } catch (x) {} down(e); }); pad.addEventListener("pointermove", move); ["pointerup", "pointercancel"].forEach(n => pad.addEventListener(n, end)); pad.addEventListener("touchmove", e => e.preventDefault(), { passive: false }); }
  else { pad.addEventListener("touchstart", down); pad.addEventListener("touchmove", move, { passive: false }); pad.addEventListener("touchend", end); }
}

// ---------- jos: cartierele mele ----------
function nav(p) {
  const own = ownedBy(S, p.i), can = own.filter(t => canBuild(S, p.i, t) && p.m >= floorCost(t));
  fill($("mine"), [own.map(t => [t, S.own[t], price(S, t)]), can, p.out, S.pl.length], e => {
    const r = make("div", "strip"); own.forEach(t => { const w = S.own[t], b = btn(w[2] ? "pawned" : "", null, () => show(t)); b.style.setProperty("--g", tint(t)); b.append(pic(house(t, w[1])), make("b", "", brief(t)), make("span", "", w[2] ? "amanet" : nr(price(S, t)))); if (can.indexOf(t) >= 0) b.append(make("i", "", "+")); r.append(b); });
    if (!own.length) r.append(make("p", "", p.out ? "Umbli ca inspector: cine are blocul pe care ajungi plătește amendă." : "N-ai încă niciun cartier."));
    e.append(r); if (!p.out) e.append(btn("wide", "Fă o ofertă cuiva", () => { trade = { to: null, dm: 0, dt: [], cm: 0, ct: [] }; open = "trade"; sheet(); }));
  });
}
function show(t) { open = t; sheet(); }
function shut() { open = null; trade = null; $("sheet").hidden = true; $("sheet")._k = ""; $("pop").hidden = true; }
const frame = (e, title, ...kids) => { const b = el("div", "box", btn("x", null, () => { open = null; sheet(); }), title ? make("h2", "", title) : null, ...kids); b.firstChild.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; b.firstChild.setAttribute("aria-label", "Închide"); e.append(b); e.onclick = x => { if (x.target === e) { open = null; sheet(); } }; return b; };
function sheet() {
  const e = $("sheet"), p = my(), k = busy() ? 1 : 0;
  if (open == null || typeof open === "number" && (!S.own[open] || S.own[open][0] !== me.id)) { open = null; e.hidden = true; e._k = ""; return; }
  const first = e.hidden; e.hidden = false;
  if (open === "trade") deal(e, p, k);
  else {
    const t = open, w = S.own[t], l = w[1], can = canBuild(S, p.i, t), moving = ["dice", "move", "bill", "check", "luck"].indexOf(S.st.t) >= 0, n = T(t).t === "hood" ? inGroup(S, p.i, T(t).g) : 0;
    fill(e, [t, w, p.m, k, moving, n], x => {
      const why = T(t).t === "kiosk" ? "Chioșcurile aduc mai mult dacă ai mai multe." : w[2] ? "Cât e la amanet, nu aduce chirie." : l >= 3 ? "Mai sus de atât nu se poate." : n < 2 ? "Îți mai trebuie unul din grupă ca să ridici etaje." : l >= roof(S, p.i, t) ? "Al treilea etaj merge doar dacă ai toată grupa." : "";
      const c = el("div", "deed", pic(house(t, l)), el("div", "", make("h2", "", where(t)), make("strong", "", w[2] ? "la amanet" : `chirie ${nr(price(S, t))}`))); c.style.setProperty("--g", tint(t));
      const b = frame(x, null, c, rents(t, T(t).t === "hood" ? l : -1), groupDots(t), why ? make("p", "", why) : null);
      if (can) b.append(btn("main", `Ridică un etaj, ${lei(floorCost(t))}`, () => send({ t: "build", x: t }), k || moving || p.m < floorCost(t)));
      if (l) b.append(btn("second", `Vinde un etaj, primești ${lei(floorCost(t) / 2)}`, () => send({ t: "sell", x: t }), k || moving));
      if (!l && !w[2]) b.append(btn("second", `Amanetează, primești ${lei(pawnSum(t))}`, () => send({ t: "pawn", x: t }), k || moving));
      if (w[2]) b.append(btn("main", `Scoate de la amanet, ${lei(redeemSum(t))}`, () => send({ t: "redeem", x: t }), k || moving || p.m < redeemSum(t)));
    });
  }
  if (first && !calm) e.firstChild.animate([{ transform: "translateY(60%)" }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
}
// Oferta: cui, ce vrei, ce dai
function deal(e, p, k) {
  const q = trade.to && P(trade.to); if (trade.to && (!q || q.out)) trade.to = null;
  fill(e, ["trade", trade, k, p.m, q && q.m, S.own], x => {
    if (!q) { const g = make("div", "who"); S.pl.filter(o => o !== p && !o.out).forEach(o => { const n = ownedBy(S, o.i).length, b = btn("", null, () => { trade.to = o.i; sheet(); }); b.append(pic(token(o.k)), make("b", "", o.n), make("span", "", n === 1 ? "un loc" : n ? n + " locuri" : "nimic")); g.append(b); }); return frame(x, "Cui îi faci oferta?", g); }
    const pick = (id, key) => { const g = make("div", "pick"); ownedBy(S, id).forEach(t => { const on = trade[key].indexOf(t) >= 0, b = btn(on ? "on" : "", null, () => { trade[key] = on ? trade[key].filter(y => y !== t) : trade[key].concat(t); sheet(); }); b.style.setProperty("--g", tint(t)); b.setAttribute("aria-pressed", on); b.append(pic(house(t, S.own[t][1])), make("span", "", brief(t))); g.append(b); }); if (!g.children.length) g.append(make("p", "", "N-are niciun cartier.")); return g; };
    const coins = (key, max) => { const d = el("div", "sum"), set = v => { trade[key] = Math.max(0, Math.min(max, v)); sheet(); }; d.append(btn("", "−50", () => set(trade[key] - 50), !trade[key]), btn("", "−10", () => set(trade[key] - 10), !trade[key]), make("strong", "", nr(trade[key])), btn("", "+10", () => set(trade[key] + 10), trade[key] >= max), btn("", "+50", () => set(trade[key] + 50), trade[key] >= max)); return d; };
    const ok = trade.dt.length + trade.ct.length > 0;
    const b = frame(x, null, make("h3", "", `Vrei de la ${q.n}`), pick(q.i, "ct"), coins("cm", q.m), make("h3", "", "Dai în schimb"), pick(p.i, "dt"), coins("dm", p.m), btn("main", ok ? "Trimite oferta" : "Alege măcar un cartier", () => { send({ t: "offer", to: q.i, dm: trade.dm, dt: trade.dt, cm: trade.cm, ct: trade.ct }); open = null; trade = null; sheet(); toast("Oferta a plecat. Apare și pe televizor."); }, k || !ok));
    b.classList.add("tall"); b.insertBefore(btn("back", "Alt jucător", () => { trade = { to: null, dm: 0, dt: [], cm: 0, ct: [] }; sheet(); }), b.children[1]);
  });
}
const goods = (m, ts) => [m ? lei(m) : "", ...ts.map(t => T(t).n + (S.own[t] && S.own[t][1] ? ` cu ${S.own[t][1] === 1 ? "un etaj" : S.own[t][1] === 2 ? "două etaje" : "trei etaje"}` : ""))].filter(Boolean);
// O ofertă primită apare peste orice
let asking = null;
function pop() {
  const e = $("pop"), o = S.offers.filter(x => x.b === me.id)[0], k = busy() ? 1 : 0;
  if (asking) { e.hidden = false; return; }
  if (!o) { e.hidden = true; e._k = ""; return; }
  const moving = ["dice", "move", "bill", "check", "luck"].indexOf(S.st.t) >= 0; e.hidden = false;
  fill(e, [o.id, k, moving], x => { const g = goods(o.dm, o.dt), c = goods(o.cm, o.ct); x.append(el("div", "box", pic(token(P(o.a).k), "tok"), make("h2", "", `${name(o.a)} îți face o ofertă`), el("div", "swap", el("div", "", make("span", "", "Primești"), ...(g.length ? g : ["nimic"]).map(s => make("b", "", s))), el("div", "", make("span", "", "Dai"), ...(c.length ? c : ["nimic"]).map(s => make("b", "", s)))), btn("main", "Accept", () => send({ t: "deal", x: o.id, yes: 1, k: null }), k || moving), btn("second", "Nu, mulțumesc", () => send({ t: "deal", x: o.id, yes: 0, k: null }), k))); });
  if (seenOffer !== o.id) { seenOffer = o.id; buzz([60, 60, 60]); }
}
function sure(title, note, yes, fn) { asking = 1; const e = $("pop"); e._k = ""; e.textContent = ""; e.append(el("div", "box", make("h2", "", title), make("p", "", note), btn("main", yes, () => { asking = null; e.hidden = true; fn(); }), btn("second", "Înapoi", () => { asking = null; e.hidden = true; e._k = ""; pop(); }))); e.hidden = false; }
function toast(s) { const t = make("p", "toast", s); document.body.append(t); setTimeout(() => t.remove(), 2400); }

function final(p) {
  const R = S.rank || [], k = R.findIndex(r => r.i === p.i), r = R[k];
  fill($("p-final"), [S.st.id, k, busy()], e => e.append(pic(token(p.k)), make("h2", "", !r ? "S-a terminat" : k === 0 ? "Ai câștigat!" : `Locul ${k + 1}`), make("p", "title", S.ti && S.ti[p.i] || ""), make("p", "", !r ? "" : r.out ? (r.fine ? `Ai dat amenzi de ${lei(r.fine)}.` : "Data viitoare, cu noroc la zaruri!") : `Avere: ${lei(r.w)}, cu ${r.h === 1 ? "un cartier" : r.h + " cartiere"} și ${r.f === 1 ? "un etaj" : r.f + (r.f > 19 ? " de etaje" : " etaje")}.`), btn("main", "Încă un joc", () => send({ t: "again" }), busy())));
}

// ---------- ceasul ----------
function beat() {
  const t = Date.now(); if (!net) return;
  if (t - lastBeat > 4000) net.wake(); lastBeat = t; disk.set("bloc-live-" + me.id, t);
  if (t - lastHi > (S && my() ? 3000 : 1000)) hello();
  queue.forEach(q => { if (t - q.at > 1200) { q.at = t; raw(q.x); } });
  if (S && S.ph === "play" && my()) { act(my()); const i = $("act").querySelector(".left i"); if (i && leftAt) i.style.transform = `scaleX(${Math.max(0, Math.min(1, (leftAt - t) / 9000))})`; }
  else if (!S && t - born > 9000 && net.up && !/început/.test($("waittitle").textContent)) { text($("waittitle"), "Nu găsesc televizorul"); text($("waitnote"), `Verifică dacă pe el scrie codul ${room} și dacă jocul e deschis.`); $("waitback").hidden = false; }
  const off = !net.up && downSince && t - downSince > 3500, lost = S && !off && t - heard > 12000;
  $("net").hidden = !off && !lost; text($("net"), off ? (navigator.onLine === false ? "Nu ai internet." : "Se reconectează…") : lost ? "Televizorul nu mai răspunde. Deschide din nou jocul pe el." : "");
}
export function startPhone(code, toTv) {
  $("phone").hidden = false; document.body.className = "phonemode"; me.name = disk.get("name") || "";
  const a = document.querySelector(".joinart"); ["obor-1", "cotroceni-2", "titan-0"].forEach(n => a.append(pic(img(n))));
  $("start").onclick = () => send({ t: "start" }); $("waitback").onclick = () => home(); $("astv").onclick = () => { $("phone").hidden = true; toTv(); };
  $("joinform").onsubmit = e => {
    e.preventDefault(); const c = $("codein").value.replace(/\D/g, ""), n = $("namein").value.replace(/\s+/g, " ").trim();
    if (c.length !== 4) { text($("joinnote"), "Scrie cele 4 cifre de pe televizor."); return $("codein").focus(); }
    if (!n) { text($("joinnote"), "Scrie-ți numele, ca să te vadă ceilalți."); return $("namein").focus(); }
    me.name = n; disk.set("name", n); $("namein").blur(); enter(c);
  };
  $("codein").oninput = () => { const c = $("codein"); c.value = c.value.replace(/\D/g, "").slice(0, 4); if (c.value.length === 4) $("namein").focus(); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && net) { net.wake(); awake(); } });
  addEventListener("online", () => { if (net) net.wake(); }); addEventListener("pagehide", () => { if (S && S.ph === "lobby") raw({ t: "bye" }); }); addEventListener("click", awake);
  addEventListener("hashchange", () => { const c = location.hash.slice(1); if (/^\d{4}$/.test(c) && c !== room) { if (net) net.close(); net = null; S = null; join(c); } });
  setInterval(beat, 250);
  if (code && tab.get("bloc-room") === code && me.name) enter(code); else join(code);
}
