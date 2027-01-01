// Telefonul: arunci zarurile spre televizor, cumperi, licitezi, plătești cu bancnote, ridici etaje și faci schimburi.
import { BAIL, FACTS, GROUP, GROUPS, RAIL, SETS, TILES, TOP, UTIL } from "./board.js";
import { LENGTHS, MAX, MIN, VER, bare, canBuild, canPawn, canSell, floorCost, full, has, mates, nextUp, ownedBy, pawnSum, price, redeemSum, supply } from "./game.js";
import { TOKENS, brief, img, ink, lei, note, nr, place as at, split, tint, token, tower } from "./look.js";
import { Net } from "../net.js";
import { $, awake, calm, disk, make, many, newId, tab, text, whole } from "../util.js";

let net = null, room = "", S = null, view = "", me = { id: "", name: "" }, heard = 0, born = 0, lastHi = 0, lastBeat = Date.now(), downSince = 0, openAt = 0, leftAt = 0, z = 0, queue = [], open = null, trade = null, waitAt = 0, seenOffer = 0, had = null;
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
  room = code; S = null; queue = []; had = null; born = heard = Date.now();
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
// Televizorul și telefonul au versiuni diferite (o pagină rămasă deschisă de ieri): telefonul se reîncarcă o dată
function stale(v) {
  if (window.name !== "bloc-nou") { window.name = "bloc-nou"; return location.reload(); }
  text($("waittitle"), "Jocul s-a schimbat"); text($("waitnote"), v < VER ? "Reîncarcă pagina pe televizor, apoi scanează din nou codul." : "Închide pagina asta și scanează din nou codul."); go("wait");
}
function state(N) {
  if (!Array.isArray(N.pl)) return; heard = Date.now();
  if (N.ver !== VER) return stale(N.ver || 0); window.name = "";
  if (S && N.h === S.h && N.v < S.v) return;
  const fresh = !S || S.st.id !== N.st.id || S.ph !== N.ph, was = S; S = N; const p = my();
  openAt = Date.now() + (N.wait || 0); leftAt = N.left ? Date.now() + N.left : 0;
  if (p) queue = queue.filter(q => q.x.z > p.z);
  if (fresh) { waitAt = Date.now(); if (p && mine() && ["roll", "buy", "jail", "bill", "pick", "debt", "more"].indexOf(N.st.t) >= 0) buzz(70); if (N.st.t === "bid") buzz(40); if (throwing(N.st)) buzz(70); }
  const nud = N.news[N.news.length - 1]; if (was && nud && nud.t === "nudge" && nud.p === me.id && !(was.news.some(x => x.id === nud.id))) buzz([90, 60, 90, 60, 200]);
  paint();
}
const mine = () => S.st.p === me.id, throwing = st => st.t === "first" && st.in.indexOf(me.id) >= 0 && !st.r[me.id];

// ---------- ecranele ----------
function paint() {
  if (!S || !net) return; const p = my();
  if (!p) { if (S.ph !== "lobby" && view !== "wait") go("wait"); return; }
  if (S.ph === "lobby") { shut(); had = null; go("lobby"); lobby(p); } else if (S.ph === "final") { shut(); go("final"); final(p); }
  else { go("play"); header(p); act(p); nav(p); sheet(); pop(); }
}
function lobby(p) {
  text($("lobtitle"), `Bun venit, ${p.n}!`);
  fill($("toks"), [S.pl.map(q => [q.i, q.k]), p.k], e => TOKENS.forEach((T, k) => { const q = S.pl.find(x => x.k === k), b = btn(k === p.k ? "on" : "", null, () => send({ t: "tok", x: k }), q && q !== p); b.style.setProperty("--c", T[2]); b.append(pic(token(k)), make("span", "", q && q !== p ? q.n : T[1])); b.setAttribute("aria-pressed", k === p.k); e.append(b); }));
  fill($("lens").querySelector(".seg"), S.len, e => LENGTHS.forEach(n => { const b = btn(n === S.len ? "on" : "", n ? n + " min" : "Până rămâne unul", () => send({ t: "len", x: n })); b.setAttribute("aria-pressed", n === S.len); e.append(b); }));
  fill($("rule"), [S.pk, S.qk], e => [["qk", "Start rapid: fiecare primește și plătește două proprietăți."], ["pk", "Taxele se strâng la Parcare. Cine ajunge acolo ia tot."]].forEach(([k, s]) => { const b = btn("switch" + (S[k] ? " on" : ""), null, () => send({ t: k, x: S[k] ? 0 : 1 })); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", !!S[k]); b.append(make("span", "", s), make("i")); e.append(b); }));
  const miss = MIN - S.pl.length, bots = S.pl.filter(q => q.bot).length;
  $("start").disabled = miss > 0; text($("start"), miss > 0 ? "Mai trebuie cineva" : S.pl.length === 2 ? "Începem în doi" : `Începem, suntem ${S.pl.length}`);
  text($("robot"), bots ? "Scoate roboții" : "Adaugă un robot"); $("robot").onclick = () => send({ t: bots ? "nobot" : "bot" }); $("robot2").hidden = !bots || S.pl.length >= MAX; $("robot2").onclick = () => send({ t: "bot" });
}
function header(p) {
  fill($("me"), [p.n, p.k, p.out, S.pause], e => { const t = make("div"); t.append(make("span", "", p.n), make("strong", "", "")); e.append(pic(token(p.k)), t, btn("round", null, () => send({ t: "pause", k: null }))); e.lastChild.innerHTML = S.pause ? '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>'; e.lastChild.setAttribute("aria-label", S.pause ? "Continuă" : "Pauză"); });
  const v = $("me").querySelector("strong"); text(v, p.out ? "Faliment" : lei(p.m)); v.className = p.m >= 10000 ? "lots" : "";
  if (had != null && p.m !== had && !p.out) flow(p.m - had); had = p.m;
}
// Banii care vin cad de sus, dinspre televizor; cei care pleacă zboară spre el
function flow(d) {
  const v = $("me").querySelector("strong"); if (d > 0) buzz([25, 30, 25]); if (calm) return;
  v.animate([{ transform: "scale(1.18)" }, { transform: "none" }], { duration: 340, easing: "ease-out" });
  const t = make("em", "delta" + (d < 0 ? " minus" : ""), (d > 0 ? "+" : "−") + nr(Math.abs(d))); v.parentNode.querySelectorAll(".delta").forEach(e => e.remove()); v.parentNode.append(t); t.animate([{ transform: "translateY(10px)", opacity: 0 }, { transform: "none", opacity: 1, offset: .15 }, { transform: "none", opacity: 1, offset: .8 }, { transform: "translateY(-8px)", opacity: 0 }], 1700).onfinish = () => t.remove();
  split(Math.abs(d), 5).forEach((b, i) => { const n = note(b), x = innerWidth / 2 - 60 + (i * 53 % 130) - 40, r = (i * 41 % 36) - 18; n.className += " fall"; document.body.append(n); const A = `translate(${x}px,-80px) rotate(${r}deg)`, B = `translate(${x * .7 + 30}px,${d > 0 ? 54 : 190}px) rotate(${-r}deg)`; n.animate(d > 0 ? [{ transform: A, opacity: 1 }, { transform: B, opacity: 1, offset: .75 }, { transform: B, opacity: 0 }] : [{ transform: B, opacity: 1 }, { transform: A, opacity: 1 }], { duration: d > 0 ? 900 : 560, delay: i * 90, easing: d > 0 ? "cubic-bezier(.2,.7,.3,1)" : "ease-in", fill: "both" }).onfinish = () => n.remove(); });
}

// Partea din mijloc: ce ai de făcut acum
function act(p) {
  const e = $("act"), st = S.st, m = mine(), ready = Date.now() >= openAt, k = busy() ? 1 : 0;
  if (S.pause) return fill(e, ["pauza", S.pause, S.last, k], x => x.append(el("div", "mid", make("h2", "", "Pauză"), make("p", "", "Jocul așteaptă. Nu se pierde nimic."), btn("main", "Continuăm", () => send({ t: "pause", k: null }), k), btn("link", "Regulile, pe scurt", () => { open = "rules"; sheet(); }), S.last ? make("p", "small", "E ultima tură.") : btn("link", "Terminăm după tura asta", () => sure("Terminăm?", "Se mai joacă până la capătul turei, apoi numărăm averile.", "Da, terminăm", () => send({ t: "stop", k: null })), k))));
  if (p.out) return fill(e, ["afara", k], x => { const g = el("div", "noises"); ["Aplauze", "Huiduială", "Tobe", "Fluierat"].forEach((n, i) => g.append(btn("second", n, () => send({ t: "noise", x: i, k: null }), k))); x.append(el("div", "mid", pic(token(p.k), "flat"), make("h2", "", "Ești în galerie"), make("p", "", "Nu mai ai bani, dar ai gură. Se aude pe televizor:"), g)); });
  const f = acts[st.t];
  if (f && (m || st.t === "bid" || throwing(st)) && ready) return f(e, p, st, k);
  // nu e rândul tău: pe scurt, ce se întâmplă
  const turn = S.turn === me.id, cur = P(S.turn), r = st.r && st.r[me.id], slow = st.p && !m && Date.now() - waitAt > 14000 && P(st.p) && !P(st.p).bot && acts[st.t];
  fill(e, ["w", st.id, turn, !!slow, k, r], x => {
    const d = el("div", "mid watch", pic(token((cur || p).k)), make("h2", "", r ? `Ai dat ${r[0] + r[1]}` : turn || !cur ? "Ochii pe televizor" : `Acum joacă ${cur.n}`), make("p", "", line(st)));
    if (slow) d.append(btn("second", `Hai mai repede, ${name(st.p)}!`, () => send({ t: "nudge", k: null }), k));
    x.append(d);
  });
}
const T = t => TILES[t], where = t => T(t).n;
const line = st => {
  const t = { first: () => "Cine dă cel mai mult începe.", begins: () => st.p === me.id ? "Începi tu!" : `Începe ${name(st.p)}.`, gift: () => { const g = st.g.filter(x => x[0] === me.id)[0]; return g ? `Ai primit ${where(g[1])} și ${where(g[2])}.` : ""; }, buy: () => `Cumpără ${where(st.tile)}?`, sold: () => st.p === me.id ? `${where(st.tile)}: e a ta!` : `${name(st.p)} a luat ${where(st.tile)}.`, bill: () => st.o === me.id ? `A ajuns la tine, ${at(st.tile)}. Încasezi ${lei(st.sum)}!` : `Plătește ${lei(st.sum)}, ${at(st.tile)}.`, paid: () => st.o === me.id ? `Ai încasat ${lei(st.sum)}!` : "", jail: () => "Încearcă să iasă din închisoare.", more: () => "Se gândește dacă mai construiește.", debt: () => "Strânge bani pentru o datorie.", pick: () => "Alege pe cineva de la masă.", card: () => "A tras o carte…", roll: () => my().q ? "Ești la închisoare." : `Ești ${at(my().at)}.` }[st.t];
  return t ? t() : "";
};
// Cartea unei proprietăți: numele pe culoarea grupei, prețul, clădirea. Cea mare își umple locul cu clădirea, desenată mai fin.
function pcard(t, l, grand) {
  const q = el("div", "shelf"), c = el("div", "pcard" + (grand ? " grand" : ""), el("header", "", make("h2", "", where(t)), make("strong", "", lei(T(t).p))), q); c.style.setProperty("--g", tint(t)); c.style.setProperty("--i", ink(t));
  if (!grand) q.append(tower(t, l, 72)); else setTimeout(() => { const probe = tower(t, l, 100), k = Math.min((q.clientHeight - 14) / parseFloat(probe.style.height), q.clientWidth * .8 / parseFloat(probe.style.width), 3.1); q.append(tower(t, l, Math.max(40, 100 * k), "px", "mare/")); });
  return c;
}
const cells = (a, on) => { const u = make("ul", "rentrow"); a.forEach(([x, y], i) => u.append(el("li", i === on ? "on" : "", make("span", "", x), make("b", "", y)))); return u; };
const rents = (t, on) => T(t).t === "rail" ? cells(RAIL.slice(1).map((x, i) => [["una", "două", "trei", "patru"][i], nr(x)]), on) : T(t).t === "util" ? cells([["una", "zar ×" + UTIL[1]], ["amândouă", "zar ×" + UTIL[2]]], on) : cells(T(t).r.map((x, i) => i || !S.own[t] || !full(S, S.own[t][0], T(t).g) ? [["chirie", "1 etaj", "2", "3", "4", "hotel"][i], nr(x)] : ["dublă", nr(2 * x)]), on);
// Cine are restul grupei
const gang = t => { const d = make("div", "gang"); mates(t).forEach(x => { const o = S.own[x], r = make("div", x === t ? "this" : ""); r.style.setProperty("--g", tint(x)); if (o) r.append(pic(token(P(o[0]).k))); else r.append(make("i")); r.append(make("span", "", brief(x))); d.append(r); }); return d; };

const acts = {
  first(e, p, st, k) { fill(e, ["first", st.id, k], x => { const go = () => send({ t: "roll" }), [pad, d] = throwPad(k ? "Zboară…" : st.n ? "Egalitate! Mai dai o dată" : "Cine începe?", "Aruncă-le cu degetul spre televizor. Cine dă cel mai mult pornește primul.", go); x.append(pad, btn("main", "Aruncă zarurile", () => toss(d, 0, go), k)); }); },
  roll(e, p, st, k) {
    fill(e, ["roll", st.id, k], x => { const [pad, d] = throwPad(k ? "Zboară…" : st.again ? "Dublă! Mai dai o dată" : "E rândul tău", "Aruncă-le cu degetul spre televizor", () => send({ t: "roll" })); x.append(pad, btn("main", "Aruncă zarurile", () => toss(d, 0, () => send({ t: "roll" })), k)); });
  },
  jail(e, p, st, k) {
    fill(e, ["jail", st.id, k, p.c, p.m >= BAIL], x => {
      const go = () => send({ t: "bail", x: "dice" }), [pad, d] = throwPad("Ești la închisoare", st.n === 1 ? "Ultima încercare: dacă nu dai dublă, plătești 50 și pleci." : "Dacă dai dublă, ieși pe loc.", go);
      x.append(pad, btn("main", "Încerc o dublă", () => toss(d, 0, go), k)); if (p.c) x.append(btn("second", "Folosesc cartea de ieșire", () => send({ t: "bail", x: "card" }), k)); x.append(btn("second", `Plătesc ${lei(BAIL)} și ies`, () => send({ t: "bail", x: "pay" }), k || p.m < BAIL));
    });
  },
  buy(e, p, st, k) {
    const t = st.tile, can = p.m >= T(t).p;
    fill(e, ["buy", st.id, k, can, can ? 0 : p.m], x => x.append(pcard(t, 0, 1), rents(t), gang(t), btn("main", can ? `Cumpăr cu ${lei(T(t).p)}` : `Îți lipsesc ${lei(T(t).p - p.m)}`, () => send({ t: "buy", x: 1 }), k || !can), btn("second", "Nu, la licitație", () => send({ t: "buy", x: 0 }), k)));
  },
  bid(e, p, st, k) {
    const t = st.tile, top = st.top, lead = st.by === p.i, inn = st.in.indexOf(p.i) >= 0;
    fill(e, ["bid", st.id, top, st.by, inn, k, p.m >= top + 10], x => {
      x.append(pcard(t, 0), gang(t), el("div", "bidnow" + (lead ? " mine" : ""), make("span", "", st.by ? (lead ? "Conduci cu" : `${name(st.by)} dă`) : "Nicio ofertă încă"), make("strong", "", st.by ? lei(top) : "de la 10 lei")), el("div", "timebar", make("i")));
      if (!inn) return x.append(make("p", "center", "Te-ai retras. Uită-te cine ia."));
      const r = el("div", "steps"); [10, 30, 100].forEach(n => r.append(btn("main", nr(top + n), () => send({ t: "bid", x: top + n }), k || lead || p.m < top + n))); x.append(r, btn("second", "Mă las", () => send({ t: "fold" }), k || lead));
    });
  },
  bill(e, p, st, k) {
    const can = p.m >= st.sum, go = () => send({ t: "pay" });
    fill(e, ["bill", st.id, k, can], x => {
      const pad = el("div", "throw", make("h2", "", st.o ? `Plătești la ${name(st.o)}` : where(st.tile)), make("p", "", st.o ? T(st.tile).tu || `Ești ${at(st.tile)}${st.l ? st.l === TOP ? ", la hotel" : `, la etajul ${st.l}` : ""}.` : "De la asta nu scapă nimeni.")), d = make("div", "stack"); split(st.sum, 7).forEach((b, i, a) => { const n = note(b); n.style.transform = `translate(-50%,-50%) translate(${(i - (a.length - 1) / 2) * 16}px,${(i - (a.length - 1) / 2) * 13}px) rotate(${(i * 7 % 13) - 6}deg)`; d.append(n); });
      pad.append(d, make("strong", "sumbig", lei(st.sum)), make("p", "", can ? "Dă-i cu degetul spre televizor" : `Îți lipsesc ${lei(st.sum - p.m)}. Vinzi sau amanetezi ceva.`)); x.append(pad, el("div", "timebar", make("i")), btn("main", can ? "Plătesc" : "Strâng banii", () => toss(d, 0, go), k)); swipe(pad, d, v => toss(d, v, go));
    });
  },
  pick(e, p, st, k) { fill(e, ["p", st.id, k], x => { const g = make("div", "who"); S.pl.filter(q => q !== p && !q.out).forEach(q => g.append(person(q, st.k === "swap" ? where(q.at) : lei(q.m), () => send({ t: "pick", x: q.i }), k))); x.append(make("h2", "", st.k === "swap" ? "Cu cine schimbi locul?" : "Cine plătește pentru tine?"), el("div", "scroll", g)); }); },
  more(e, p, st, k) {
    const gs = GROUP.map((_, g) => g).filter(g => GROUP[g].some(t => canBuild(S, p.i, t)));
    fill(e, ["more", st.id, k, p.m, gs.map(g => GROUP[g].map(t => S.own[t]))], x => { const d = make("div", "ups"); gs.forEach(g => d.append(groupRow(g, k))); x.append(make("h2", "", gs.length ? "Ridici etaje?" : "Gata construcția!"), el("div", "scroll", d), btn("main", "Gata, mai departe", () => send({ t: "end" }), k)); });
  },
  debt(e, p, st, k) {
    const miss = Math.max(0, st.sum - p.m), o = ownedBy(S, p.i);
    fill(e, ["debt", st.id, k, p.m, o.map(t => S.own[t]), st.can], x => {
      const g = make("div", "ups"); o.forEach(t => { if (canSell(S, p.i, t)) g.append(cell(t, S.own[t][1] === TOP ? "Vinde hotelul" : "Vinde un etaj", "+" + nr(floorCost(t) / 2), () => send({ t: "sell", x: t }), k)); else if (canPawn(S, p.i, t)) g.append(cell(t, `Amanetează, pierzi chiria de ${T(t).t === "util" ? "zar ×" : ""}${nr(price(S, t))}`, "+" + nr(pawnSum(t)), () => send({ t: "pawn", x: t }), k)); });
      x.append(make("h2", "", `Îți mai trebuie ${lei(miss)}`), make("p", "", st.can ? `Ai de plătit ${lei(st.sum)}${st.o ? ` la ${name(st.o)}` : ""}. Alege ce vinzi.` : "Nici dacă vinzi tot nu ajunge. Mai poți propune un schimb."), el("div", "scroll", g), btn(st.can ? "link" : "main", "Dau faliment", () => sure("Dai faliment?", st.o ? `Tot ce ai trece la ${name(st.o)}, iar tu ieși din joc.` : "Tot ce ai se întoarce la vânzare, iar tu ieși din joc.", "Da, faliment", () => send({ t: "bust" })), k));
    });
  }
};
const person = (q, note, fn, off) => { const b = btn("", null, fn, off); b.append(pic(token(q.k)), make("b", "", q.n), make("span", "", note)); return b; };
function cell(t, a, b, fn, off) { const x = btn("cell", null, fn, off); x.style.setProperty("--g", tint(t)); x.append(el("div", "thumb", tower(t, S.own[t] ? S.own[t][1] : 0, 50)), el("div", "what", make("b", "", where(t)), make("span", "", a)), make("strong", "", b)); return x; }
// O grupă întreagă: un etaj pe rând, peste tot
function groupRow(g, k) {
  const ts = GROUP[g], low = Math.min(...ts.map(t => S.own[t][1])), next = nextUp(S, g), cost = next.length * floorCost(ts[0]), x = el("div", "grow-row"), b = btn("raise", null, () => send({ t: "raise", x: g }), k || cash() < cost || !next.every(t => canBuild(S, me.id, t))); x.style.setProperty("--g", GROUPS[g].c);
  const row = btn("towers", null, () => show(g, ts[0])); ts.forEach(t => row.append(tower(t, S.own[t][1], 58))); b.append(make("b", "", low === TOP - 1 ? "Hoteluri" : next.length === ts.length ? `Etajul ${low + 1} peste tot` : `Încă ${next.length === 1 ? "un etaj" : next.length + " etaje"}`), make("span", "", "−" + nr(cost))); x.append(row, b); return x;
}

// Ce arunci (zaruri, bancnote) pleacă în sus, spre televizor
function throwPad(title, hint, go) { const pad = el("div", "throw"), d = el("div", "pair"); [1, 0].forEach((_, i) => { const q = make("i"); q.style.backgroundImage = `url(${img("zar")})`; q.style.backgroundPosition = `${-(i ? 5 : 2) * 100}% ${-i * 100}%`; d.append(q); }); pad.append(make("h2", "", title), d, make("p", "", hint)); swipe(pad, d, v => toss(d, v, go)); return [pad, d]; }
let tossed = 0;
function toss(d, v, go) {
  if (Date.now() - tossed < 700 || busy()) return; tossed = Date.now(); const id = S.st.id; buzz([20, 40, 20]); const fire = () => { if (S && S.st.id === id) go(); }; if (calm) return fire();
  Array.prototype.forEach.call(d.children, (q, i) => q.animate([{ transform: getComputedStyle(q).transform }, { transform: `translate(${(i % 2 ? 1 : -1) * 20 + (v || 0) * 60}px,-120vh) rotate(${(i % 2 ? 1 : -1) * 420}deg)` }], { duration: 420, delay: i > 1 ? i * 40 : 0, easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" })); setTimeout(fire, 260);
}
function swipe(pad, d, go) {
  let s = null; const pt = e => e.touches && e.touches[0] || e.changedTouches && e.changedTouches[0] || e;
  const down = e => { const p = pt(e); s = { x: p.clientX, y: p.clientY }; d.classList.add("held"); };
  const move = e => { if (!s) return; const p = pt(e), x = p.clientX - s.x, y = p.clientY - s.y; e.preventDefault(); d.style.transform = `translate(${x}px,${Math.min(40, y)}px) rotate(${x * .12}deg)`; s.lx = x; s.ly = y; if (Math.abs(x) + Math.abs(y) > 24 && Date.now() - (s.b || 0) > 130) { s.b = Date.now(); buzz(12); } };
  const end = () => { if (!s) return; const y = s.ly || 0, x = s.lx || 0, tap = Math.abs(x) + Math.abs(y) < 8; s = null; d.classList.remove("held"); d.style.transform = ""; if (y < -46 || tap) go(x / Math.max(60, -y)); };
  if (window.PointerEvent) { pad.addEventListener("pointerdown", e => { try { pad.setPointerCapture(e.pointerId); } catch (x) {} down(e); }); pad.addEventListener("pointermove", move); ["pointerup", "pointercancel"].forEach(n => pad.addEventListener(n, end)); pad.addEventListener("touchmove", e => e.preventDefault(), { passive: false }); }
  else { pad.addEventListener("touchstart", down); pad.addEventListener("touchmove", move, { passive: false }); pad.addEventListener("touchend", end); }
}

// ---------- jos: cărțile mele, pe culori ----------
const pips = l => l === TOP ? "HOTEL" : "●".repeat(l);
function mini(t, fn, cls) { const w = S.own[t], b = btn("mini" + (w && w[2] ? " lien" : "") + (cls ? " " + cls : ""), null, fn), v = w && price(S, t); b.style.setProperty("--g", tint(t)); b.style.setProperty("--i", ink(t)); b.append(make("i", "", pips(w ? w[1] : 0)), make("b", "", brief(t)), make("span", "", !w ? nr(T(t).p) : w[2] ? "amanet" : T(t).t === "util" ? "zar ×" + v : nr(v))); return b; }
function nav(p) {
  const own = ownedBy(S, p.i), up = GROUP.map((_, g) => g).filter(g => GROUP[g].some(t => canBuild(S, p.i, t) && p.m >= floorCost(t)));
  fill($("mine"), [own.map(t => [t, S.own[t], price(S, t)]), up, p.out, p.c, S.pl.filter(q => !q.out).length, busy() ? 1 : 0], e => {
    if (p.out) return; const r = make("div", "strip"), old = e._x || 0;
    SETS.forEach((ts, g) => { const mineT = ts.filter(t => has(S, p.i, t)); if (!mineT.length) return; const all = mineT.length === ts.length, c = el("div", "clus" + (all ? " all" : "") + (up.indexOf(g) >= 0 ? " up" : "")); c.style.setProperty("--g", tint(ts[0])); ts.forEach(t => { if (has(S, p.i, t)) c.append(mini(t, () => show(g, t))); else { const q = btn("ghost", null, () => show(g, t)); q.setAttribute("aria-label", `Îți lipsește ${where(t)}`); c.append(q); } }); r.append(c); });
    if (p.c) { const c = el("div", "mini key", make("i"), make("b", "", "Carte de ieșire"), make("span", "", p.c > 1 ? "×" + p.c : "")); r.append(el("div", "clus", c)); }
    if (!own.length && !p.c) r.append(make("p", "", "Aici se strâng cartierele tale."));
    e.append(r); r.scrollLeft = old; r.addEventListener("scroll", () => { e._x = r.scrollLeft; }); const bar = el("div", "bar2", btn("wide", "Propune un schimb", () => { trade = blank(); open = "trade"; sheet(); })); if (own.length && GROUP.some((_, g) => full(S, p.i, g))) bar.append(btn("wide" + (up.length ? " hot" : ""), "Ridică etaje", () => { const g = up.length ? up[0] : GROUP.findIndex((_, j) => full(S, p.i, j)); show(g, GROUP[g][0]); })); e.append(bar);
  });
}
const blank = to => ({ to: to || null, dm: 0, dt: [], dc: 0, cm: 0, ct: [], cc: 0 });
function show(g, t) { open = { g, t }; sheet(); }
function shut() { open = null; trade = null; $("sheet").hidden = true; $("sheet")._k = ""; $("pop").hidden = true; asking = null; }
const frame = (e, title, ...kids) => { const b = el("div", "box", btn("x", null, () => { open = null; sheet(); }), title ? make("h2", "", title) : null, ...kids); b.firstChild.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; b.firstChild.setAttribute("aria-label", "Închide"); e.append(b); e.onclick = x => { if (x.target === e) { open = null; sheet(); } }; return b; };
function sheet() {
  const e = $("sheet"), p = my(), k = busy() ? 1 : 0;
  if (open == null || p.out) { open = null; e.hidden = true; e._k = ""; return; }
  const first = e.hidden; e.hidden = false; if (open === "trade") deal(e, p, k); else if (open === "rules") fill(e, "rules", x => { const u = document.querySelector(".rules ul").cloneNode(true), b = frame(x, "Regulile, pe scurt", u); u.className = "rules"; b.classList.add("tall"); }); else group(e, p, k);
  if (first && !calm && e.firstChild) e.firstChild.animate([{ transform: "translateY(60%)" }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
}
// Foaia unei grupe: toate cărțile ei, cine le are, etajele și amanetul
function group(e, p, k) {
  const { g, t } = open, ts = SETS[g], hood = g < GROUP.length, all = ts.every(x => has(S, p.i, x)), moving = ["dice", "move", "bill", "card", "speed", "control", "sent", "bust", "paid"].indexOf(S.st.t) >= 0, off = k || moving;
  fill(e, [g, t, p.m, k, moving, ts.map(x => S.own[x])], x => {
    const u = ts.length > 3 ? 62 : 84, tall = Math.max(...ts.map(c => parseFloat(tower(c, S.own[c] ? S.own[c][1] : 0, u).style.height))), row = el("div", "cards n" + ts.length); ts.forEach(c => {
      const w = S.own[c], l = w ? w[1] : 0, me1 = w && w[0] === p.i, b = btn("gcard" + (c === t ? " on" : "") + (w && w[2] ? " lien" : ""), null, () => show(g, c)), col = el("div", "gcol", b); b.append(make("b", "", brief(c)), el("div", "pic", tower(c, l, u)), make("span", "", !w ? `liber, ${nr(T(c).p)}` : me1 ? (w[2] ? "la amanet" : T(c).t === "util" ? "zar ×" + price(S, c) : "chirie " + nr(price(S, c))) : `la ${name(w[0])}`));
      b.children[1].style.height = tall + "px"; if (hood && all) { const s = el("div", "stepper", btn("", "−", () => send({ t: "sell", x: c }), off || !canSell(S, p.i, c)), make("strong", "", l === TOP ? "H" : String(l)), btn("", "+", () => send({ t: "build", x: c }), off || !canBuild(S, p.i, c) || p.m < floorCost(c))); s.children[0].setAttribute("aria-label", "Vinde un etaj"); s.children[2].setAttribute("aria-label", "Ridică un etaj"); col.append(s); } row.append(col);
    });
    const w = S.own[t], me1 = w && w[0] === p.i, l = w ? w[1] : 0, b = frame(x, hood ? `Grupa ${GROUPS[g].n}` : g === GROUP.length ? "Legăturile" : "Facturile", row); b.style.setProperty("--g", tint(t)); b.style.setProperty("--i", ink(t));
    if (hood && all) { const low = Math.min(...ts.map(c => S.own[c][1])), next = nextUp(S, g), cost = next.length * floorCost(t), lien = ts.some(c => S.own[c][2]), [fl, ho] = supply(S); b.append(low === TOP ? make("p", "", "Ai hoteluri peste tot. Mai sus de atât nu se poate.") : lien ? make("p", "", "Scoate de la amanet toată grupa ca să poți construi.") : !next.length ? make("p", "", low === TOP - 1 ? "Banca nu mai are hoteluri. Așteaptă să vândă cineva." : "Banca nu mai are etaje. Așteaptă să vândă cineva sau să treacă la hotel.") : btn("main", `${low === TOP - 1 ? "Hotel" : "Încă un etaj"} ${next.length === ts.length ? "peste tot" : "unde lipsește"}, ${lei(cost)}`, () => send({ t: "raise", x: g }), off || p.m < cost)); b.append(make("p", "tip", `Un etaj costă ${lei(floorCost(t))}, iar dacă îl vinzi iei jumătate.${fl ? ` Banca mai are ${many(fl, "etaj", "etaje")} și ${many(ho, "hotel", "hoteluri")}.` : ""}`)); }
    b.append(make("h3", "", where(t)), rents(t, !w || w[2] ? -1 : T(t).t === "hood" ? l : ts.filter(c => has(S, w[0], c)).length - 1), make("p", "tip", FACTS[T(t).id]));
    if (hood && me1 && !all) b.append(make("p", "tip", `Cu toată grupa, chiria se dublează și poți ridica etaje.`));
    if (me1) { if (w[2]) b.append(btn("main", `Scoate de la amanet, ${lei(redeemSum(t))}`, () => send({ t: "redeem", x: t }), off || p.m < redeemSum(t))); else if (canPawn(S, p.i, t)) b.append(btn("second", `Amanetează, primești ${lei(pawnSum(t))}`, () => send({ t: "pawn", x: t }), off)); }
    else if (w && !P(w[0]).out) { if (bare(S, t)) b.append(btn("main", `Propune un schimb cu ${name(w[0])}`, () => { trade = { ...blank(w[0]), ct: [t] }; open = "trade"; sheet(); }, k)); else b.append(make("p", "tip", "Are etaje în grupă, deci nu se poate schimba.")); }
    else if (!w) b.append(make("p", "tip", "E liberă. O ia cine ajunge primul pe ea."));
  });
}
// Oferta: cui, ce vrei, ce dai
function deal(e, p, k) {
  const q = trade.to && P(trade.to); if (trade.to && (!q || q.out)) trade.to = null;
  trade.dt = trade.dt.filter(t => has(S, p.i, t) && bare(S, t)); if (q) trade.ct = trade.ct.filter(t => has(S, q.i, t) && bare(S, t));
  fill(e, ["trade", trade, k, p.m, q && q.m, S.own, S.pl.map(o => [o.m, o.c])], x => {
    if (!q) { const g = make("div", "who"); S.pl.filter(o => o !== p && !o.out).forEach(o => { const n = ownedBy(S, o.i).length, b = person(o, lei(o.m), () => { trade.to = o.i; sheet(); }), s = el("div", "setsmini"); SETS.forEach(ts => { const d = make("u", ts.every(t => has(S, o.i, t)) ? "all" : ""); ts.forEach(t => { const i = make("i"); if (has(S, o.i, t)) i.style.background = tint(t); d.append(i); }); s.append(d); }); b.insertBefore(el("div", "whois", b.children[1], s), b.children[1] || null); if (!n) s.remove(); g.append(b); }); return frame(x, "Cu cine faci schimb?", g); }
    const pick = (id, key) => { const g = make("div", "pickrow"); SETS.forEach(ts => ts.filter(t => has(S, id, t)).forEach(t => { const ok = bare(S, t), on = trade[key].indexOf(t) >= 0, b = mini(t, () => { trade[key] = on ? trade[key].filter(y => y !== t) : trade[key].concat(t); sheet(); }, on ? "on" : ""); b.disabled = !ok; b.setAttribute("aria-pressed", on); g.append(b); })); const c = key === "ct" ? "cc" : "dc", n = P(id).c; if (n) { const b = btn("mini key" + (trade[c] ? " on" : ""), null, () => { trade[c] = trade[c] ? 0 : 1; sheet(); }); b.append(make("i"), make("b", "", "Carte de ieșire"), make("span", "", "")); g.append(b); } if (!g.children.length) g.append(make("p", "", id === p.i ? "N-ai încă nicio proprietate." : "N-are nicio proprietate.")); return g; };
    const coins = (key, max) => { const set = v => { trade[key] = Math.max(0, Math.min(max, v)); sheet(); }, b = (s, n) => btn("", s, () => set(trade[key] + n), n < 0 ? !trade[key] : trade[key] >= max); return el("div", "sum", b("−50", -50), b("−10", -10), make("strong", "", nr(trade[key])), b("+10", 10), b("+50", 50)); };
    const ok = trade.dt.length + trade.ct.length + trade.dc + trade.cc > 0, old = e._s || [0, 0];
    const A = pick(q.i, "ct"), B = pick(p.i, "dt"), f = frame(x, null, make("h3", "", `Vrei de la ${q.n}`), A, coins("cm", q.m), make("h3", "", "Dai în schimb"), B, coins("dm", p.m), effects(trade, p.i, q.i), btn("main", ok ? "Trimite oferta" : "Alege măcar o proprietate", () => { send({ t: "offer", to: q.i, dm: trade.dm, dt: trade.dt, dc: trade.dc, cm: trade.cm, ct: trade.ct, cc: trade.cc }); open = null; trade = null; sheet(); toast("Oferta a plecat. Apare și pe televizor."); }, k || !ok));
    f.classList.add("tall"); f.insertBefore(btn("other", "Alt jucător", () => { trade = blank(); sheet(); }), f.children[1]); A.scrollLeft = old[0]; B.scrollLeft = old[1]; [A, B].forEach((r, i) => r.addEventListener("scroll", () => { e._s = e._s || [0, 0]; e._s[i] = r.scrollLeft; }));
  });
}
// Ce grupe s-ar întregi prin schimb, și la cine
function effects(o, a, b) {
  const own = { ...S.own }; o.dt.forEach(t => { own[t] = [b, 0, 0]; }); o.ct.forEach(t => { own[t] = [a, 0, 0]; }); const F = { ...S, own }, d = make("div", "effects");
  GROUP.forEach((ts, g) => [a, b].forEach(i => { if (full(F, i, g) && !full(S, i, g)) { const x = make("p", i === me.id ? "good" : "bad", i === me.id ? `Ai avea toată grupa ${GROUPS[g].n}.` : `${name(i)} ar avea toată grupa ${GROUPS[g].n}.`); x.style.setProperty("--g", GROUPS[g].c); d.append(x); } })); return d.children.length ? d : null;
}
const goods = (m, ts, c) => { const d = make("div", "goods"); ts.forEach(t => { const s = make("b", "", where(t) + (S.own[t] && S.own[t][2] ? " (amanet)" : "")); s.style.background = tint(t); s.style.color = ink(t); d.append(s); }); if (m) d.append(make("b", "cash", lei(m))); if (c) d.append(make("b", "key", "Carte de ieșire")); if (!d.children.length) d.append(make("span", "", "nimic")); return d; };
// O ofertă primită apare peste orice
let asking = null;
function pop() {
  const e = $("pop"), o = S.offers.filter(x => x.b === me.id)[0], k = busy() ? 1 : 0;
  if (asking) { e.hidden = false; return; }
  if (!o || my().out) { e.hidden = true; e._k = ""; return; }
  const moving = ["dice", "move", "bill", "card", "speed", "control", "sent", "bust", "paid"].indexOf(S.st.t) >= 0; e.hidden = false;
  fill(e, [o.id, k, moving, S.own], x => x.append(el("div", "box", pic(token(P(o.a).k), "tok"), make("h2", "", `${name(o.a)} îți propune un schimb`), el("div", "swap", el("div", "", make("span", "", "Primești"), goods(o.dm, o.dt, o.dc)), el("div", "", make("span", "", "Dai"), goods(o.cm, o.ct, o.cc))), effects({ dt: o.dt, ct: o.ct }, o.a, me.id),
    btn("main", "Bat palma", () => send({ t: "deal", x: o.id, yes: 1, k: null }), k || moving), btn("second", "Fac altă ofertă", () => { trade = { to: o.a, dm: o.cm, dt: o.ct.slice(), dc: o.cc, cm: o.dm, ct: o.dt.slice(), cc: o.dc }; open = "trade"; send({ t: "deal", x: o.id, yes: 0, k: null }); }, k), btn("second", "Nu, mulțumesc", () => send({ t: "deal", x: o.id, yes: 0, k: null }), k))));
  if (seenOffer !== o.id) { seenOffer = o.id; buzz([60, 60, 60]); }
}
function sure(title, note, yes, fn) { asking = 1; const e = $("pop"); e._k = ""; e.textContent = ""; e.append(el("div", "box", make("h2", "", title), make("p", "", note), btn("main", yes, () => { asking = null; e.hidden = true; fn(); }), btn("second", "Înapoi", () => { asking = null; e.hidden = true; e._k = ""; pop(); }))); e.hidden = false; }
function toast(s) { const t = make("p", "toast", s); document.body.append(t); setTimeout(() => t.remove(), 2400); }

function final(p) {
  const R = S.rank || [], k = R.findIndex(r => r.i === p.i), r = R[k];
  fill($("p-final"), [S.st.id, k, busy()], e => e.append(pic(token(p.k)), make("h2", "", !r ? "S-a terminat" : k === 0 ? "Ai câștigat!" : `Locul ${k + 1}`), make("p", "title", S.ti && S.ti[p.i] || ""), make("p", "", !r ? "" : r.out ? "Data viitoare, cu noroc la zaruri!" : `Avere: ${lei(r.w)}, cu ${r.h === 1 ? "o proprietate" : r.h + (r.h > 19 ? " de" : "") + " proprietăți"}${r.f ? ` și ${r.f === 1 ? "un etaj" : r.f + (r.f > 19 ? " de" : "") + " etaje"}` : ""}.`), btn("main", "Încă un joc", () => send({ t: "again" }), busy())));
}

// ---------- ceasul ----------
function beat() {
  const t = Date.now(); if (!net) return;
  if (t - lastBeat > 4000) net.wake(); lastBeat = t; disk.set("bloc-live-" + me.id, t);
  if (t - lastHi > (S && my() ? 3000 : 1000)) hello();
  queue.forEach(q => { if (t - q.at > 1200) { q.at = t; raw(q.x); } });
  if (S && S.ph === "play" && my()) { act(my()); const i = $("act").querySelector(".timebar i"); if (i && leftAt) i.style.transform = `scaleX(${Math.max(0, Math.min(1, (leftAt - t) / (S.st.t === "bill" ? 7000 : 9000)))})`; }
  else if (!S && t - born > 9000 && net.up && !/început/.test($("waittitle").textContent)) { text($("waittitle"), "Nu găsesc televizorul"); text($("waitnote"), `Verifică dacă pe el scrie codul ${room} și dacă jocul e deschis.`); $("waitback").hidden = false; }
  const off = !net.up && downSince && t - downSince > 3500, lost = S && !off && t - heard > 12000;
  $("net").hidden = !off && !lost; text($("net"), off ? (navigator.onLine === false ? "Nu ai internet." : "Se reconectează…") : lost ? "Televizorul nu mai răspunde. Deschide din nou jocul pe el." : "");
}
export function startPhone(code, toTv) {
  $("phone").hidden = false; document.body.className = "phonemode"; me.name = disk.get("name") || "";
  const a = document.querySelector(".joinart"); [[21, 2, 92], [39, 5, 108], [18, 1, 92]].forEach(([t, l, u]) => a.append(tower(t, l, u)));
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
