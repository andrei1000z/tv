// Telefonul: un singur lucru pe ecran. Sus, banii și locul tău; în mijloc, ce ai de făcut acum; restul stă în spatele a două butoane.
import { BAIL, FACTS, GROUP, GROUPS, RAIL, SETS, TILES, TOP, UTIL } from "./board.js";
import { LENGTHS, MAX, MIN, VER, bare, canBuild, canPawn, canSell, floorCost, full, has, mates, nextUp, ownedBy, pawnSum, price, redeemSum, supply } from "./game.js";
import { TOKENS, built, disc, dress, face, icon, lei, nr, place as at, tint } from "./look.js";
import { Net } from "../net.js";
import { $, awake, calm, disk, list, make, many, newId, tab, text, whole } from "../util.js";

let net = null, room = "", S = null, view = "", me = { id: "", name: "" }, heard = 0, born = 0, lastHi = 0, lastBeat = Date.now(), downSince = 0, openAt = 0, leftAt = 0, z = 0, queue = [], open = null, trade = null, waitAt = 0, seenOffer = 0, had = null;
const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const P = id => S.pl.find(p => p.i === id), name = id => { const p = P(id); return p ? p.n : "Cineva"; }, my = () => P(me.id), cash = () => my().m;
const raw = m => { if (net) net.send("h", { ...m, i: me.id }); };
// Fiecare apăsare are un număr și se retrimite până când televizorul confirmă că a primit-o
function send(m) { z = Math.max(z + 1, Date.now()); const x = { ...m, z, k: m.k === undefined ? S.st.id : m.k }; queue.push({ x, at: Date.now() }); raw(x); buzz(18); paint(); }
const busy = () => queue.length > 0;
const btn = (cls, s, fn, off) => { const b = make("button", cls, s); b.type = "button"; b.disabled = !!off; b.onclick = fn; return b; };
const el = (tag, cls, ...kids) => { const e = make(tag, cls); kids.forEach(k => k != null && e.append(typeof k === "string" ? whole(k) : k)); return e; };
const fill = (e, key, fn) => { const k = JSON.stringify(key); if (e._k === k) return false; e._k = k; e.textContent = ""; fn(e); return true; };

const svg = (n, label, fn, cls) => { const b = btn(cls || "round", null, fn); b.append(icon(n)); b.setAttribute("aria-label", label); return b; };
function go(n) { if (view === n) return; view = n; document.querySelectorAll("#phone>section").forEach(s => s.classList.toggle("on", s.id === "p-" + n)); $("phone").dataset.view = n; scrollTo(0, 0); }

// ---------- intrarea ----------
// Telefonul are culoarea jucătorului, aceeași cu a pionului de pe televizor
function paintBg(k) { const e = $("phone"); if (e._p === k) return; e._p = k; if (k == null) { e.style.removeProperty("--p"); e.style.removeProperty("--i"); } else dress(e, k); const m = document.querySelector("meta[name=theme-color]"); if (m) m.content = k == null ? "#151b38" : TOKENS[k][2]; }
function home(note) { if (net) net.close(); net = null; S = null; room = ""; tab.del("bloc-room"); history.replaceState(null, "", location.pathname + location.search); join(""); text($("joinnote"), note || ""); }
function join(code) {
  $("codebox").hidden = !!code; $("codein").value = code; $("namein").value = me.name; $("astv").hidden = !!code; shut(); paintBg(null);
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
  downSince = Date.now(); text($("waittitle"), "Intri în joc…"); text($("waitnote"), ""); $("waitback").hidden = true; go("wait"); awake(); n.start(code, ["s", "p/" + me.id]);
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
const MOVING = ["dice", "move", "bill", "card", "speed", "control", "sent", "bust", "paid"], moving = () => MOVING.indexOf(S.st.t) >= 0;
function paint() {
  if (!S || !net) return; const p = my(); paintBg(p ? p.k : null);
  if (!p) { if (S.ph !== "lobby" && view !== "wait") go("wait"); return; }
  if (S.ph === "lobby") { had = null; if (open !== "opts" && open !== "rules") shut(); go("lobby"); lobby(p); sheet(); } else if (S.ph === "final") { shut(); go("final"); final(p); }
  else { if (open === "opts") shut(); go("play"); header(p); act(p); nav(p); sheet(); pop(); }
}
const length = n => n ? many(n, "minut", "minute") : "până rămâne unul";
function lobby(p) {
  const miss = MIN - S.pl.length, bots = S.pl.filter(q => q.bot).length;
  text($("lobtitle"), `Salut, ${p.n}!`); text($("lobnote"), "Alege-ți pionul. Culoarea lui e a ta tot jocul.");
  fill($("toks"), [S.pl.map(q => [q.i, q.k]), p.k], e => TOKENS.forEach((T, k) => { const q = S.pl.find(x => x.k === k), b = btn(k === p.k ? "on" : "", null, () => send({ t: "tok", x: k }), q && q !== p); b.append(disc(k), make("span", "", q && q !== p ? q.n : T[1])); b.setAttribute("aria-pressed", k === p.k); e.append(b); }));
  $("start").disabled = miss > 0; text($("start"), miss > 0 ? "Mai trebuie cineva" : S.pl.length === 2 ? "Începem în doi" : `Începem, suntem ${S.pl.length}`);
  text($("opts"), `${length(S.len).replace(/^./, c => c.toUpperCase())}${S.qk ? ", start rapid" : ""}${bots ? `, ${many(bots, "robot", "roboți")}` : ""}. Schimbă`);
}
function options(e) {
  const bots = S.pl.filter(q => q.bot).length, k = busy() ? 1 : 0;
  fill(e, ["opts", S.len, S.pk, S.qk, bots, S.pl.length, k], x => {
    const seg = make("div", "seg"), rule = el("div", ""); rule.id = "rule"; LENGTHS.forEach(n => { const b = btn(n === S.len ? "on" : "", n ? n + " min" : "Până rămâne unul", () => send({ t: "len", x: n })); b.setAttribute("aria-pressed", n === S.len); seg.append(b); });
    [["qk", "Start rapid", "Fiecare primește și plătește din prima două proprietăți."], ["pk", "Bani la Parcare", "Taxele se strâng acolo. Cine ajunge primul ia tot."]].forEach(([t, a, s]) => { const b = btn("switch" + (S[t] ? " on" : ""), null, () => send({ t, x: S[t] ? 0 : 1 })); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", !!S[t]); b.append(el("span", "", make("b", "", a), make("small", "", s)), make("i")); rule.append(b); });
    const r = el("div", "steps two", btn("second", "Adaugă un robot", () => send({ t: "bot" }), k || S.pl.length >= MAX), btn("second", "Scoate roboții", () => send({ t: "nobot" }), k || !bots));
    frame(x, "Cum jucați?", seg, rule, r, btn("link", "Regulile, pe scurt", () => { open = "rules"; sheet(); }));
  });
}
function header(p) {
  fill($("me"), [p.n, p.k, S.pause], e => e.append(face(p.k), el("div", "", make("b", "", p.n), make("span")), make("strong"), svg(S.pause ? "hai" : "pauza", S.pause ? "Continuă" : "Pauză", () => send({ t: "pause", k: null }))));
  const v = $("me").querySelector("strong"); text(v, p.out ? "" : nr(p.m)); text($("me").querySelector("span"), p.out ? "faliment" : p.q ? "la închisoare" : at(p.at).replace(/^în vizită .*/, "în vizită"));
  if (had != null && p.m !== had && !p.out) flow(p.m - had); had = p.m;
}
// Cât a venit sau a plecat, lângă bani
function flow(d) {
  const v = $("me").querySelector("strong"); if (d > 0) buzz([25, 30, 25]); $("me").querySelectorAll(".delta").forEach(e => e.remove()); if (calm) return;
  v.animate([{ transform: "scale(1.14)" }, { transform: "none" }], { duration: 320, easing: "ease-out" }); const t = make("em", "delta", (d > 0 ? "+" : "−") + nr(Math.abs(d))); $("me").append(t);
  t.animate([{ transform: "translateY(-8px)", opacity: 0 }, { transform: "none", opacity: 1, offset: .12 }, { transform: "none", opacity: 1, offset: .82 }, { transform: "none", opacity: 0 }], 1900).onfinish = () => t.remove();
}

const T = t => TILES[t], where = t => T(t).n;
// Partea din mijloc: ce ai de făcut acum
function act(p) {
  const e = $("act"), st = S.st, m = mine(), ready = Date.now() >= openAt, k = busy() ? 1 : 0;
  if (S.pause) return fill(e, ["pauza", S.pause, S.last, k], x => x.append(el("div", "mid", make("h2", "", "Pauză"), make("p", "", "Jocul așteaptă. Nu se pierde nimic.")), btn("link", "Regulile, pe scurt", () => { open = "rules"; sheet(); }), S.last ? make("p", "small", "E ultima tură.") : btn("link", "Terminăm după tura asta", () => sure("Terminăm?", "Se mai joacă până la capătul turei, apoi numărăm averile.", "Da, terminăm", () => send({ t: "stop", k: null })), k), btn("main", "Continuăm", () => send({ t: "pause", k: null }), k)));
  if (p.out) return fill(e, ["afara", k], x => { const g = el("div", "steps two"); ["Aplauze", "Huiduială", "Tobe", "Fluierat"].forEach((n, i) => g.append(btn("second", n, () => send({ t: "noise", x: i, k: null }), k))); x.append(el("div", "mid", make("h2", "", "Ești în galerie"), make("p", "", "Nu mai ai bani, dar ai gură. Se aude pe televizor.")), g); });
  const f = acts[st.t]; if (f && (m || st.t === "bid" || throwing(st))) { if (k && e._thrown === st.id && Date.now() - tossed < 4000) return; if (ready) return f(e, p, st, k); if (/^\["w"/.test(e._k || "")) return; }
  // nu e rândul tău: cine joacă și ce se întâmplă, pe scurt
  const turn = S.turn === me.id, cur = P(S.turn), r = st.r && st.r[me.id], slow = st.p && !m && Date.now() - waitAt > 14000 && P(st.p) && !P(st.p).bot && acts[st.t];
  fill(e, ["w", st.id, turn, !!slow, k, r], x => { const d = el("div", "mid watch", cur && !turn ? disc(cur.k) : null, make("h2", "", r ? `Ai dat ${r[0] + r[1]}` : turn || !cur ? "Ochii pe televizor" : `Joacă ${cur.n}`), make("p", "", line(st))); x.append(d); if (slow) x.append(btn("second", `Hai, ${name(st.p)}!`, () => send({ t: "nudge", k: null }), k)); });
}
const line = st => {
  const t = { first: () => "Cine dă cel mai mult începe.", begins: () => st.p === me.id ? "Începi tu!" : `Începe ${name(st.p)}.`, gift: () => { const g = st.g.filter(x => x[0] === me.id)[0]; return g ? `Ai primit ${where(g[1])} și ${where(g[2])}.` : ""; }, buy: () => `Cumpără ${where(st.tile)}?`, sold: () => st.p === me.id ? `Ai luat ${where(st.tile)}!` : `${name(st.p)} a luat ${where(st.tile)}.`, bill: () => st.o === me.id ? `A ajuns la tine, ${at(st.tile)}. Primești ${lei(st.sum)}!` : `Plătește ${lei(st.sum)}, ${at(st.tile)}.`, paid: () => st.o === me.id ? `Ai primit ${lei(st.sum)}!` : st.p === me.id ? `Ai plătit ${lei(st.sum)}.` : "", jail: () => "Încearcă să iasă din închisoare.", more: () => "Se gândește dacă mai construiește.", debt: () => "Strânge bani pentru o datorie.", pick: () => "Alege pe cineva de la masă.", card: () => (st.p === me.id ? "Ai tras o carte." : "A tras o carte.") }[st.t];
  return t ? t() : "";
};
const cells = (a, on) => { const u = make("ul", "rents"); a.forEach(([x, y], i) => u.append(el("li", i === on ? "on" : "", make("span", "", x), make("b", "", y)))); return u; };
const rents = (t, on) => T(t).t === "rail" ? cells(RAIL.slice(1).map((x, i) => [["una", "două", "trei", "patru"][i], nr(x)]), on) : T(t).t === "util" ? cells([["una", "zar x" + UTIL[1]], ["amândouă", "zar x" + UTIL[2]]], on) : cells(T(t).r.map((x, i) => i || !S.own[t] || !full(S, S.own[t][0], T(t).g) ? [["chirie", "1 casă", "2", "3", "4", "hotel"][i], nr(x)] : ["dublă", nr(2 * x)]), on);
// Cine are restul grupei, în cuvinte
function rest(t) {
  const o = mates(t).filter(x => x !== t), got = o.filter(x => S.own[x]); if (T(t).t !== "hood") { const n = o.filter(x => has(S, me.id, x)).length; return n ? `Mai ai ${n} din ${o.length + 1}.` : ""; }
  if (o.every(x => has(S, me.id, x))) return `Cu ea ai toată grupa ${GROUPS[T(t).g].n}!`; if (!got.length) return `Restul grupei (${list(o.map(where))}) e liber.`; return o.map(x => `${where(x)}: ${!S.own[x] ? "liber" : has(S, me.id, x) ? "e a ta" : name(S.own[x][0])}`).join(". ") + ".";
}
const head = (t, note) => { const c = el("header", "", make("b", "", where(t)), note ? make("span", "", note) : null); return c; };
const deed = (t, ...kids) => { const c = el("div", "deed", head(t), ...kids); c.style.setProperty("--g", tint(t)); return c; };

const acts = {
  first(e, p, st, k) { fill(e, ["first", st.id, k], x => { const go = () => send({ t: "roll" }), [pad, d] = throwPad(st.n ? "Egalitate! Încă o dată" : "Cine începe?", "Cine dă cel mai mult pornește primul.", go); x.append(pad, btn("main", "Aruncă zarurile", () => toss(d, 0, go), k)); }); },
  roll(e, p, st, k) { fill(e, ["roll", st.id, k], x => { const go = () => send({ t: "roll" }), [pad, d] = throwPad(st.again ? "Dublă! Încă o dată" : "E rândul tău", "Dă-le cu degetul spre televizor.", go); x.append(pad, btn("main", "Aruncă zarurile", () => toss(d, 0, go), k)); }); },
  jail(e, p, st, k) {
    fill(e, ["jail", st.id, k, p.c, p.m >= BAIL], x => {
      const go = () => send({ t: "bail", x: "dice" }), [pad, d] = throwPad("Cum ieși?", st.n === 1 ? "Ultima încercare: fără dublă, plătești 50 și pleci." : "Cu o dublă ieși pe loc.", go); x.append(pad);
      if (p.c) x.append(btn("second", "Folosesc cartea de ieșire", () => send({ t: "bail", x: "card" }), k)); x.append(btn("second", `Plătesc ${lei(BAIL)}`, () => send({ t: "bail", x: "pay" }), k || p.m < BAIL), btn("main", "Încerc o dublă", () => toss(d, 0, go), k));
    });
  },
  buy(e, p, st, k) {
    const t = st.tile, c = T(t).p, can = p.m >= c;
    fill(e, ["buy", st.id, k, can, can ? 0 : p.m], x => x.append(el("div", "mid", deed(t, make("strong", "", lei(c)), rents(t)), make("p", "", rest(t))), btn("second", "Nu, la licitație", () => send({ t: "buy", x: 0 }), k), btn("main", can ? "Cumpăr" : `Îți lipsesc ${lei(c - p.m)}`, () => send({ t: "buy", x: 1 }), k || !can)));
  },
  bid(e, p, st, k) {
    const t = st.tile, top = st.top, lead = st.by === p.i, inn = st.in.indexOf(p.i) >= 0;
    fill(e, ["bid", st.id, top, st.by, inn, k, p.m >= top + 10], x => {
      const r = el("div", "steps"); [10, 30, 100].forEach(n => r.append(btn("main", nr(top + n), () => send({ t: "bid", x: top + n }), k || lead || p.m < top + n)));
      x.append(el("div", "mid", deed(t, el("span", "", st.by ? (lead ? "Conduci cu" : `${name(st.by)} dă`) : `Licitație, preț ${nr(T(t).p)}`), make("strong", "", st.by ? lei(top) : "de la 10"), el("div", "timebar", make("i"))), make("p", "", inn ? rest(t) : "Te-ai retras. Uită-te cine ia."))); if (inn) x.append(btn("second", "Mă las", () => send({ t: "fold" }), k || lead), r);
    });
  },
  bill(e, p, st, k) {
    const can = p.m >= st.sum, go = () => send({ t: "pay" });
    fill(e, ["bill", st.id, k, can], x => {
      const d = el("div", "stack", make("i"), make("i"), el("i", "", make("b", "", nr(st.sum)))), pad = el("div", "mid throw", make("h2", "", st.o ? `Plătești la ${name(st.o)}` : where(st.tile)), make("p", "", st.o ? where(st.tile) + (st.l ? ", cu " + built(st.l) : "") + "." : "De asta nu scapă nimeni."), d, make("p", "", can ? "Dă banii cu degetul spre televizor." : `Îți lipsesc ${lei(st.sum - p.m)}. Vinzi sau amanetezi ceva.`), el("div", "timebar", make("i")));
      x.append(pad, btn("main", can ? `Plătesc ${lei(st.sum)}` : "Strâng banii", () => toss(d, 0, go), k)); swipe(pad, d, v => toss(d, v, go));
    });
  },
  pick(e, p, st, k) { fill(e, ["p", st.id, k], x => { const g = make("div", "who"); S.pl.filter(q => q !== p && !q.out).forEach(q => g.append(person(q, st.k === "swap" ? where(q.at) : lei(q.m), () => send({ t: "pick", x: q.i }), k))); x.append(make("h2", "", st.k === "swap" ? "Cu cine schimbi locul?" : "Cine plătește pentru tine?"), el("div", "scroll", g)); }); },
  more(e, p, st, k) {
    const gs = GROUP.map((_, g) => g).filter(g => GROUP[g].some(t => canBuild(S, p.i, t)));
    fill(e, ["more", st.id, k, p.m, gs.map(g => GROUP[g].map(t => S.own[t]))], x => { const d = make("div", "ups"); gs.forEach(g => d.append(groupRow(g, k))); x.append(make("h2", "", gs.length ? "Construiești?" : "Gata construcția!"), el("div", "scroll", d), btn("main", "Mai departe", () => send({ t: "end" }), k)); });
  },
  debt(e, p, st, k) {
    const miss = Math.max(0, st.sum - p.m), o = ownedBy(S, p.i);
    fill(e, ["debt", st.id, k, p.m, o.map(t => S.own[t]), st.can], x => {
      const g = make("div", "ups"); o.forEach(t => { if (canSell(S, p.i, t)) g.append(cell(t, S.own[t][1] === TOP ? "Vinde hotelul" : "Vinde o casă", "+" + nr(floorCost(t) / 2), () => send({ t: "sell", x: t }), k)); else if (canPawn(S, p.i, t)) g.append(cell(t, "Amanetează", "+" + nr(pawnSum(t)), () => send({ t: "pawn", x: t }), k)); });
      x.append(make("h2", "", `Îți mai trebuie ${lei(miss)}`), make("p", "", st.can ? "Alege ce vinzi." : "Nici dacă vinzi tot nu ajunge. Mai poți propune un schimb."), el("div", "scroll", g), btn(st.can ? "link" : "main", "Dau faliment", () => sure("Dai faliment?", st.o ? `Tot ce ai trece la ${name(st.o)}, iar tu ieși din joc.` : "Tot ce ai se întoarce la vânzare, iar tu ieși din joc.", "Da, faliment", () => send({ t: "bust" })), k));
    });
  }
};
const person = (q, note, fn, off) => { const b = btn("person", null, fn, off); b.append(disc(q.k), make("b", "", q.n), make("span", "", note)); return b; };
// Casele unei proprietăți, desenate
const roofs = l => { const d = make("div", "roofs"); if (l === TOP) d.append(make("b", "", "HOTEL")); else for (let i = 0; i < l; i++) d.append(icon("casa")); return d; };
function cell(t, a, b, fn, off) { const x = btn("cell", null, fn, off); x.style.setProperty("--g", tint(t)); x.append(make("i"), el("div", "", make("b", "", where(t)), make("span", "", a)), make("strong", "", b)); return x; }
// O grupă întreagă: câte o casă peste tot
function groupRow(g, k) {
  const ts = GROUP[g], low = Math.min(...ts.map(t => S.own[t][1])), nx = nextUp(S, g), cost = nx.length * floorCost(ts[0]), x = el("div", "up"), b = btn("raise", null, () => send({ t: "raise", x: g }), k || cash() < cost || !nx.every(t => canBuild(S, me.id, t))); x.style.setProperty("--g", GROUPS[g].c);
  const row = btn("lots", null, () => show(g, ts[0])); ts.forEach(t => row.append(el("div", "", make("b", "", where(t)), roofs(S.own[t][1])))); b.append(make("b", "", low === TOP - 1 ? (nx.length > 1 ? "Hoteluri" : "Hotel") : nx.length === ts.length ? "Câte o casă la fiecare" : `Încă ${nx.length === 1 ? "o casă" : nx.length + " case"}`), make("span", "", lei(cost))); x.append(row, b); return x;
}

// Ce arunci (zaruri, bancnote) pleacă în sus, spre televizor
const die = v => { const d = make("i", "die f" + v); for (let i = 0; i < 7; i++) d.append(make("u")); return d; };
function throwPad(title, hint, go) { const d = el("div", "pair", die(5), die(2)), pad = el("div", "mid throw", make("h2", "", title), d, make("p", "", hint)); swipe(pad, d, v => toss(d, v, go)); return [pad, d]; }
let tossed = 0;
function toss(d, v, go) {
  if (Date.now() - tossed < 700 || busy()) return false; tossed = Date.now(); const id = $("act")._thrown = S.st.id; buzz([20, 40, 20]); const fire = () => { if (S && S.st.id === id) go(); }; if (calm) { fire(); return true; }
  Array.prototype.forEach.call(d.children, (q, i) => q.animate([{ transform: getComputedStyle(q).transform }, { transform: `translate(${(i % 2 ? 1 : -1) * 20 + (v || 0) * 60}px,-120vh) rotate(${(i % 2 ? 1 : -1) * 420}deg)` }], { duration: 420, delay: i > 1 ? i * 40 : 0, easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" })); setTimeout(fire, 260); return true;
}
function swipe(pad, d, go) {
  let s = null; const pt = e => e.touches && e.touches[0] || e.changedTouches && e.changedTouches[0] || e;
  const down = e => { const p = pt(e); s = { x: p.clientX, y: p.clientY }; d.classList.add("held"); };
  const move = e => { if (!s) return; const p = pt(e), x = p.clientX - s.x, y = p.clientY - s.y; e.preventDefault(); d.style.transform = `translate(${x}px,${Math.min(40, y)}px) rotate(${x * .12}deg)`; s.lx = x; s.ly = y; if (Math.abs(x) + Math.abs(y) > 24 && Date.now() - (s.b || 0) > 130) { s.b = Date.now(); buzz(12); } };
  const end = () => { if (!s) return; const y = s.ly || 0, x = s.lx || 0, tap = Math.abs(x) + Math.abs(y) < 8; s = null; d.classList.remove("held"); if (!(y < -46 || tap) || !go(x / Math.max(60, -y))) d.style.transform = ""; };
  if (window.PointerEvent) { pad.addEventListener("pointerdown", e => { try { pad.setPointerCapture(e.pointerId); } catch (x) {} down(e); }); pad.addEventListener("pointermove", move); ["pointerup", "pointercancel"].forEach(n => pad.addEventListener(n, end)); pad.addEventListener("touchmove", e => e.preventDefault(), { passive: false }); }
  else { pad.addEventListener("touchstart", down); pad.addEventListener("touchmove", move, { passive: false }); pad.addEventListener("touchend", end); }
}

// ---------- jos: două butoane ----------
function nav(p) {
  const own = ownedBy(S, p.i), up = GROUP.map((_, g) => g).filter(g => GROUP[g].some(t => canBuild(S, p.i, t) && p.m >= floorCost(t)));
  fill($("nav"), [own.length, up.length, p.out, p.c], e => {
    if (p.out) return; e.append(btn("", own.length ? `Ale mele (${own.length})` : "Ale mele", () => { open = "mine"; sheet(); }), btn("", "Schimb", () => { trade = blank(); open = "trade"; sheet(); })); if (up.length) e.append(btn("hot", "Construiește", () => show(up[0], GROUP[up[0]][0])));
  });
}
// O proprietate mică, la fel ca pe tablă: dunga grupei, numele, chiria
function mini(t, fn, cls) { const w = S.own[t], b = btn("mini" + (w && w[2] ? " lien" : "") + (cls ? " " + cls : ""), null, fn), v = w && price(S, t); b.style.setProperty("--g", tint(t)); b.append(el("i", "", roofs(w ? w[1] : 0)), make("b", "", where(t)), make("span", "", !w ? "liber" : w[2] ? "amanet" : T(t).t === "util" ? "zar x" + v : nr(v))); return b; }
const blank = to => ({ to: to || null, dm: 0, dt: [], dc: 0, cm: 0, ct: [], cc: 0 });
function show(g, t) { open = { g, t }; sheet(); }
function shut() { open = null; trade = null; $("sheet").hidden = true; $("sheet")._k = ""; $("pop").hidden = true; asking = null; }
const frame = (e, title, ...kids) => { const x = svg("x", "Închide", () => { open = S.ph === "lobby" && open === "rules" ? "opts" : null; sheet(); }, "x"), b = el("div", "box", title ? make("h2", "", title) : null, x, ...kids); e.append(b); e.onclick = y => { if (y.target === e) { open = null; sheet(); } }; return b; };
function sheet() {
  const e = $("sheet"), p = my(), k = busy() ? 1 : 0; if (open == null || p.out) { open = null; e.hidden = true; e._k = ""; return; }
  const first = e.hidden; e.hidden = false; const top = e.firstChild ? e.firstChild.scrollTop : 0, was = e._w, id = typeof open === "string" ? open : "g"; e._w = id;
  if (open === "trade") deal(e, p, k); else if (open === "opts") options(e); else if (open === "mine") collection(e, p); else if (open === "rules") fill(e, "rules", x => frame(x, "Regulile, pe scurt", $("rules").content.querySelector("ul").cloneNode(true)).classList.add("rules")); else group(e, p, k);
  if (!first && was === id && e.firstChild) e.firstChild.scrollTop = top; if (first && !calm && e.firstChild) e.firstChild.animate([{ transform: "translateY(60%)" }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" });
}
// Tot ce am, pe grupe; ce lipsește dintr-o grupă se vede șters
function collection(e, p) {
  fill(e, ["mine", p.m, p.c, S.own], x => {
    const d = make("div", "sets"); SETS.forEach((ts, g) => { if (!ts.some(t => has(S, p.i, t))) return; const r = el("div", "set"); ts.forEach(t => r.append(mini(t, () => show(g, t), has(S, p.i, t) ? "" : "ghost"))); d.append(r); });
    if (!d.children.length) d.append(make("p", "", "N-ai încă nicio proprietate. Când ajungi pe ceva liber, cumperi.")); if (p.c) d.append(make("p", "", p.c > 1 ? `Ai ${p.c} cărți de ieșire din închisoare.` : "Ai o carte de ieșire din închisoare.")); frame(x, "Ale mele", d);
  });
}
// Foaia unei grupe: toate proprietățile ei, cine le are, casele și amanetul
function group(e, p, k) {
  const { g, t } = open, ts = SETS[g], hood = g < GROUP.length, all = ts.every(x => has(S, p.i, x)), off = k || moving();
  fill(e, [g, t, p.m, k, off, ts.map(x => S.own[x])], x => {
    const row = el("div", "cards n" + ts.length); ts.forEach(c => {
      const w = S.own[c], l = w ? w[1] : 0, b = mini(c, () => show(g, c), c === t ? "on" : ""), col = el("div", "col", b); b.append(w ? disc(P(w[0]).k) : make("em")); if (hood && all) { const s = el("div", "stepper", btn("", "−", () => send({ t: "sell", x: c }), off || !canSell(S, p.i, c)), btn("", "+", () => send({ t: "build", x: c }), off || !canBuild(S, p.i, c) || p.m < floorCost(c))); s.children[0].setAttribute("aria-label", "Vinde o casă"); s.children[1].setAttribute("aria-label", "Construiește o casă"); col.append(s); } row.append(col); });
    const w = S.own[t], me1 = w && w[0] === p.i, l = w ? w[1] : 0, b = frame(x, hood ? `Grupa ${GROUPS[g].n}` : g === GROUP.length ? "Transportul" : "Facturile", row);
    if (hood && all) { const low = Math.min(...ts.map(c => S.own[c][1])), nx = nextUp(S, g), cost = nx.length * floorCost(t), lien = ts.some(c => S.own[c][2]), [fl, ho] = supply(S); b.append(low === TOP ? make("p", "", "Ai hoteluri peste tot. Mai mult nu se poate.") : lien ? make("p", "", "Scoate de la amanet toată grupa ca să poți construi.") : !nx.length ? make("p", "", low === TOP - 1 ? "Banca nu mai are hoteluri. Așteaptă să vândă cineva." : "Banca nu mai are case. Așteaptă să vândă cineva.") : btn("main", `${low === TOP - 1 ? (nx.length > 1 ? "Hoteluri" : "Hotel") : nx.length === ts.length ? "Câte o casă la fiecare" : `Încă ${nx.length === 1 ? "o casă" : nx.length + " case"}`}, ${lei(cost)}`, () => send({ t: "raise", x: g }), off || p.m < cost), make("p", "tip", `O casă costă ${lei(floorCost(t))}; dacă o vinzi, iei jumătate.${fl ? ` Banca mai are ${many(fl, "casă", "case")} și ${many(ho, "hotel", "hoteluri")}.` : ""}`)); }
    b.append(make("h3", "", where(t)), rents(t, !w || w[2] ? -1 : hood ? l : ts.filter(c => has(S, w[0], c)).length - 1));
    if (me1) { if (w[2]) b.append(btn("main", `Scoate de la amanet, ${lei(redeemSum(t))}`, () => send({ t: "redeem", x: t }), off || p.m < redeemSum(t))); else if (canPawn(S, p.i, t)) b.append(btn("second", `Amanetează, primești ${lei(pawnSum(t))}`, () => send({ t: "pawn", x: t }), off)); }
    else if (w && !P(w[0]).out) { if (bare(S, t)) b.append(btn("main", `Propune un schimb cu ${name(w[0])}`, () => { trade = { ...blank(w[0]), ct: [t] }; open = "trade"; sheet(); }, k)); else b.append(make("p", "tip", "Are case în grupă, deci nu se poate schimba.")); } else if (!w) b.append(make("p", "tip", `E liberă și costă ${lei(T(t).p)}.`));
    b.append(make("p", "tip", FACTS[T(t).id]));
  });
}
// Oferta: cui, ce vrei, ce dai
function deal(e, p, k) {
  const q = trade.to && P(trade.to); if (trade.to && (!q || q.out)) trade.to = null;
  trade.dt = trade.dt.filter(t => has(S, p.i, t) && bare(S, t)); if (q) trade.ct = trade.ct.filter(t => has(S, q.i, t) && bare(S, t));
  fill(e, ["trade", trade, k, p.m, q && q.m, S.own, S.pl.map(o => [o.m, o.c])], x => {
    if (!q) { const g = make("div", "who"); S.pl.filter(o => o !== p && !o.out).forEach(o => g.append(person(o, many(ownedBy(S, o.i).length, "proprietate", "proprietăți"), () => { trade.to = o.i; sheet(); }))); return frame(x, "Cu cine faci schimb?", g); }
    const pick = (id, key) => { const g = make("div", "pickrow"); SETS.forEach(ts => ts.filter(t => has(S, id, t)).forEach(t => { const on = trade[key].indexOf(t) >= 0, b = mini(t, () => { trade[key] = on ? trade[key].filter(y => y !== t) : trade[key].concat(t); sheet(); }, on ? "on" : ""); b.disabled = !bare(S, t); b.setAttribute("aria-pressed", on); g.append(b); })); const c = key === "ct" ? "cc" : "dc"; if (P(id).c) { const b = btn("mini" + (trade[c] ? " on" : ""), null, () => { trade[c] = trade[c] ? 0 : 1; sheet(); }); b.append(make("i"), make("b", "", "Carte de ieșire"), make("span", "", "")); g.append(b); } if (!g.children.length) g.append(make("p", "", id === p.i ? "N-ai încă nicio proprietate." : "N-are nicio proprietate.")); return g; };
    const coins = (key, max) => { const set = v => { trade[key] = Math.max(0, Math.min(max, v)); sheet(); }, b = (s, n) => btn("", s, () => set(trade[key] + n), n < 0 ? !trade[key] : trade[key] >= max); return el("div", "sum", b("−50", -50), b("−10", -10), make("strong", "", lei(trade[key])), b("+10", 10), b("+50", 50)); };
    const ok = trade.dt.length + trade.ct.length + trade.dc + trade.cc > 0, old = e._s || [0, 0], A = pick(q.i, "ct"), B = pick(p.i, "dt");
    frame(x, `Schimb cu ${q.n}`, make("h3", "", "Primești"), A, coins("cm", q.m), make("h3", "", "Dai"), B, coins("dm", p.m), effects(trade, p.i, q.i), btn("main", ok ? "Trimite oferta" : "Alege măcar o proprietate", () => { send({ t: "offer", to: q.i, dm: trade.dm, dt: trade.dt, dc: trade.dc, cm: trade.cm, ct: trade.ct, cc: trade.cc }); open = null; trade = null; sheet(); toast("Oferta a plecat."); }, k || !ok), btn("link", "Alt jucător", () => { trade = blank(); sheet(); }));
    A.scrollLeft = old[0]; B.scrollLeft = old[1]; [A, B].forEach((r, i) => r.addEventListener("scroll", () => { e._s = e._s || [0, 0]; e._s[i] = r.scrollLeft; }));
  });
}
// Ce grupe s-ar întregi prin schimb, și la cine
function effects(o, a, b) {
  const own = { ...S.own }; o.dt.forEach(t => { own[t] = [b, 0, 0]; }); o.ct.forEach(t => { own[t] = [a, 0, 0]; }); const F = { ...S, own }, d = make("div", "effects");
  GROUP.forEach((ts, g) => [a, b].forEach(i => { if (full(F, i, g) && !full(S, i, g)) { const x = make("p", "", i === me.id ? `Ai avea toată grupa ${GROUPS[g].n}.` : `${name(i)} ar avea toată grupa ${GROUPS[g].n}.`); x.style.setProperty("--g", GROUPS[g].c); d.append(x); } })); return d.children.length ? d : null;
}
const goods = (m, ts, c) => { const d = make("div", "goods"); ts.forEach(t => { const s = make("b", "", where(t) + (S.own[t] && S.own[t][2] ? " (amanet)" : "")); s.style.background = tint(t); d.append(s); }); if (m) d.append(make("b", "", lei(m))); if (c) d.append(make("b", "", "Carte de ieșire")); if (!d.children.length) d.append(make("span", "", "nimic")); return d; };
// O ofertă primită apare peste orice
let asking = null;
function pop() {
  const e = $("pop"), o = S.offers.filter(x => x.b === me.id)[0], k = busy() ? 1 : 0;
  if (asking) { e.hidden = false; return; } if (!o || my().out) { e.hidden = true; e._k = ""; return; }
  const mv = moving(); e.hidden = false;
  fill(e, [o.id, k, mv, S.own], x => x.append(el("div", "box", disc(P(o.a).k), make("h2", "", `${name(o.a)} propune un schimb`), make("h3", "", "Primești"), goods(o.dm, o.dt, o.dc), make("h3", "", "Dai"), goods(o.cm, o.ct, o.cc), effects({ dt: o.dt, ct: o.ct }, o.a, me.id),
    btn("main", "Bat palma", () => send({ t: "deal", x: o.id, yes: 1, k: null }), k || mv), el("div", "steps two", btn("second", "Altă ofertă", () => { trade = { to: o.a, dm: o.cm, dt: o.ct.slice(), dc: o.cc, cm: o.dm, ct: o.dt.slice(), cc: o.dc }; open = "trade"; send({ t: "deal", x: o.id, yes: 0, k: null }); }, k), btn("second", "Nu", () => send({ t: "deal", x: o.id, yes: 0, k: null }), k)))));
  if (seenOffer !== o.id) { seenOffer = o.id; buzz([60, 60, 60]); }
}
function sure(title, note, yes, fn) { asking = 1; const e = $("pop"); e._k = ""; e.textContent = ""; e.append(el("div", "box", make("h2", "", title), make("p", "", note), btn("main", yes, () => { asking = null; e.hidden = true; fn(); }), btn("second", "Înapoi", () => { asking = null; e.hidden = true; e._k = ""; pop(); }))); e.hidden = false; }
function toast(s) { const t = make("p", "toast", s); document.body.append(t); setTimeout(() => t.remove(), 2400); }

function final(p) {
  const R = S.rank || [], k = R.findIndex(r => r.i === p.i), r = R[k];
  fill($("p-final"), [S.st.id, k, busy()], e => e.append(el("div", "mid", face(p.k), make("h2", "", !r ? "S-a terminat" : k === 0 ? "Ai câștigat!" : `Locul ${k + 1}`), make("p", "title", S.ti && S.ti[p.i] || ""), make("p", "", !r ? "" : r.out ? "Data viitoare, cu noroc la zaruri!" : `Avere: ${lei(r.w)}.`)), btn("main", "Încă un joc", () => send({ t: "again" }), busy())));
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
  // pe iPhone, bara browserului acoperă josul paginii; înălțimea adevărată e cea a ferestrei
  const fit = () => { $("phone").style.height = innerHeight + "px"; }; fit(); addEventListener("resize", fit); addEventListener("orientationchange", () => setTimeout(fit, 300));
  [3, 0, 1, 2].forEach(k => document.querySelector(".crew").append(disc(k)));
  $("start").onclick = () => send({ t: "start" }); $("opts").onclick = () => { open = "opts"; sheet(); }; $("waitback").onclick = () => home(); $("astv").onclick = () => { $("phone").hidden = true; toTv(); };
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
