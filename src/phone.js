// Ecranul de telefon. Arată starea primită de la televizor și trimite înapoi răspunsul, votul și butonul „mai departe”.
import { MIN, ROUNDS, revealTimes } from "./game.js";
import { Net } from "./net.js";
import { pad } from "./sketch.js";
import { $, awake, calm, disk, list, make, many, newId, num, quote, ranked, tab, text } from "./util.js";

let net = null, room = "", S = null, Q = null, view = "", me = { id: "", name: "" };
let heard = 0, born = 0, lastHi = 0, lastBeat = Date.now(), downSince = 0, openAt = 0, typed = "", mine = null, myVote = null, seq = 0, pressed = "", endAt = 0, sheet = null, sheetK = 0;

const toTv = m => { if (net) net.send("h", { ...m, i: me.id }); };
const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const player = id => S.pl.find(p => p.i === id);
const nameOf = id => { const p = player(id); return p ? p.n : "Cineva"; };
const online = () => S.pl.filter(p => p.on);
const show = x => S.y === "d" ? "" : S.y === "o" ? nameOf(x) : typeof x === "number" ? num(x) : x;

// Redesenează o listă doar când i s-au schimbat datele
const draw = (e, data, fn) => { const k = JSON.stringify(data); if (e._k === k) return; e._k = k; e.textContent = ""; fn().forEach(x => e.append(x)); };

function go(name) {
  if (view === name) return;
  view = name;
  document.querySelectorAll("#phone>section").forEach(s => { s.classList.toggle("on", s.id === "p-" + name); });
  $("phone").dataset.view = name;
  scrollTo(0, 0);
}

// ---------- intrarea ----------
function home(note) {
  document.body.classList.remove("hotbody"); document.body.classList.remove("night");
  pulse.forEach(clearTimeout);
  if (net) net.close();
  net = null; S = Q = null; room = "";
  tab.del("room");
  history.replaceState(null, "", location.pathname + location.search);
  join(""); text($("joinnote"), note || "");
}
function join(code) {
  $("codebox").hidden = !!code; $("codein").value = code;
  $("namein").value = me.name;
  text($("joinnote"), code ? "" : `Deschide ${(location.host + location.pathname).replace(/\/(index\.html)?$/, "")} pe televizor sau pe laptop. Acolo apare codul.`);
  $("astv").hidden = !!code;
  go("join");
}
function enter(code) {
  if (net) net.close();
  room = code; S = Q = null; mine = myVote = null; born = heard = Date.now();
  identity(code);
  tab.set("room", code);
  history.replaceState(null, "", "#" + code);
  const own = net = new Net({ onData: (sub, m) => { if (net === own) receive(sub, m); }, onChange: up => { downSince = up ? 0 : Date.now(); if (up) hello(); } });
  downSince = Date.now();
  text($("waittitle"), "Te așez la masă…"); text($("waitnote"), ""); $("waitback").hidden = true;
  go("wait");
  awake();
  own.start(code, ["s", "p/" + me.id]);
}
// Același telefon își păstrează locul și după o reîncărcare; două taburi deschise sunt doi jucători
function identity(code) {
  const own = tab.get("me"), old = disk.get("me"), live = id => { const t = disk.get("live-" + id); return t && Date.now() - t < 2600; };
  me.id = own && own.code === code ? own.id : old && old.code === code && !live(old.id) ? old.id : newId();
  tab.set("me", { id: me.id, code }); disk.set("me", { id: me.id, code });
  if (old && old.id !== me.id && !live(old.id)) disk.del("live-" + old.id);
}
function hello() { lastHi = Date.now(); toTv({ t: "hi", n: me.name, v: S ? S.v : 0, k: Q ? Q.k : 0 }); }

function receive(sub, m) {
  if (!m || typeof m !== "object") return;
  if (sub === "s") state(m);
  else if (m.t === "s") state(m.s);
  else if (m.t === "q") { if (!Q || Q.k !== m.k) { Q = m; typed = ""; mine = null; myVote = null; render(); } }
  else if (m.t === "full") home("Masa e plină: încap cel mult 12 jucători.");
}
function state(N) {
  if (!N || !Array.isArray(N.pl)) return;
  heard = Date.now();
  if (S && N.h === S.h && N.v < S.v) return;
  const fresh = !S || S.ph !== N.ph || S.k !== N.k;
  S = N;
  endAt = N.ph === "ask" && N.left ? Date.now() + N.left : 0;
  if (fresh) { pressed = ""; openAt = N.wait ? Date.now() + N.wait : 0; if (N.ph === "ask") buzz(60); suspense(); }
  render();
}

// La dezvăluire se întunecă și telefoanele și bat în mână odată cu inima de pe televizor (vibrează doar cele cu Android)
let pulse = [];
function suspense() {
  pulse.forEach(clearTimeout); pulse = [];
  if (S.ph !== "reveal" || !S.wait || S.in.indexOf(me.id) < 0) return;
  const T = revealTimes(Object.keys(S.a).length, S.all ? (S.two ? 2 : 1) : S.imps.length, !!S.all), start = S.wait - T.open;
  const at = (ms, fn) => { if (start + ms > -300) pulse.push(setTimeout(fn, start + ms)); };
  if (start + T.dark <= 0) document.body.classList.add("night"); else at(T.dark, () => document.body.classList.add("night"));
  T.beats.forEach(ms => at(ms, () => buzz([45, 145, 30])));
  [...T.wrong, ...T.back.slice(0, 1)].forEach(ms => at(ms, () => buzz(170)));
}

// ---------- ecranele ----------
function which() {
  if (!player(me.id)) return "wait";
  if (S.ph === "lobby" || S.ph === "final") return S.ph;
  const inside = S.in && S.in.indexOf(me.id) >= 0;
  if (!inside) return "late";
  if (S.ph === "ask") return mine && mine.k === S.k ? "sent" : Q && Q.k === S.k ? "ask" : "wait";
  if (Date.now() < openAt) return "look";
  return S.ph === "talk" ? "vote" : "result";
}
function render() {
  if (!S) return;
  // Televizorul are deja răspunsul meu de dinainte de reîncărcare
  if (S.ph === "ask" && !mine && S.done.indexOf(me.id) >= 0) mine = { k: S.k, x: null, old: true };
  const v = which(), p = player(me.id), playing = S.ph !== "lobby" && S.ph !== "final";
  text($("pround"), !playing ? "" : S.x2 ? "Ultima rundă, puncte duble" : `Runda ${S.r} din ${S.R}`);
  corner(v, p);
  if (v === "late") {
    text($("waittitle"), "Intri de la runda următoare"); text($("waitnote"), "Până atunci, uită-te la televizor."); $("waitback").hidden = true;
    return go("wait");
  }
  const first = view !== v;
  if (v !== "look") document.body.classList.remove("night");
  document.body.classList.toggle("hotbody", v === "result" && (S.imps.indexOf(me.id) >= 0 || !!S.all));
  go(v);
  if (draws[v]) draws[v](p, first);
}
// Colțul din dreapta sus: scorul, iar spre final, cât timp mai ai
function corner(v, p) {
  const s = v === "ask" && endAt ? Math.ceil((endAt - Date.now()) / 1000) : 99;
  // cât ține dezvăluirea rămâne scorul vechi, ca să nu strice surpriza
  text($("pscore"), s <= 0 ? "Gata timpul" : s <= 15 ? `Mai ai ${s} s` : p && S.ph !== "lobby" && S.ph !== "final" ? many(p.s - (v === "look" && S.gain && S.gain[me.id] || 0), "punct", "puncte") : "");
}
const draws = {
  lobby() {
    const others = S.pl.filter(p => p.i !== me.id).map(p => p.n), miss = MIN - S.pl.length, bots = S.pl.filter(p => p.bot).length;
    text($("lobtitle"), "Bine ai venit, " + nameOf(me.id) + "!");
    text($("lobnote"), others.length ? "La masă: " + list(others) + "." : "Ești primul om la masă.");
    draw($("rounds").querySelector(".seg"), S.R, () => ROUNDS.map(r => {
      const b = make("button", r === S.R ? "on" : "", String(r));
      b.type = "button"; b.setAttribute("aria-pressed", r === S.R);
      b.onclick = () => toTv({ t: "opt", R: r });
      return b;
    }));
    $("start").disabled = miss > 0 || pressed === "lobby";
    text($("start"), miss > 0 ? (miss === 1 ? "Mai trebuie un jucător" : `Mai trebuie ${miss} jucători`) : "Începem");
    $("robots").hidden = !bots && miss <= 0;
    text($("robots"), miss > 0 ? "Adaugă un robot" : "Scoate roboții");
  },
  ask(p, first) {
    text($("qtext"), Q.x);
    $("qtext").className = Q.x.length > 46 ? "long" : "";
    $("typed").hidden = Q.y !== "n"; $("keys").hidden = Q.y !== "n";
    $("people").hidden = Q.y !== "o";
    $("word").hidden = $("sendword").hidden = Q.y !== "c";
    $("p-ask").dataset.y = Q.y;
    $("qcard").hidden = Q.y === "d"; $("sketch").hidden = Q.y !== "d";
    if (Q.y === "d") {
      text($("task"), Q.x);
      if (sheetK !== Q.k) { sheetK = Q.k; sheet.clear(); }
      if (first) {
        sheet.fit();
        if (!calm) $("sheet").animate([{ transform: "translateY(40vh) rotate(7deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,.8,.25,1)" });
      }
      return;
    }
    if (Q.y === "o") draw($("people"), [S.k, S.in], () => S.in.map(id => { const b = make("button", "", id === me.id ? "Eu" : nameOf(id)); b.onclick = () => send(id); return b; }));
    if (first) {
      typed = ""; $("word").value = ""; number();
      if (!calm) $("qcard").animate([{ transform: "translateY(40vh) rotate(7deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,.8,.25,1)" });
      if (Q.y === "c" && matchMedia("(pointer:fine)").matches) $("word").focus();
    }
  },
  sent() {
    const wait = S.in.filter(id => S.done.indexOf(id) < 0 && id !== me.id && player(id).on).map(nameOf);
    const own = mine.old || Q.y === "d" ? "" : `Ai răspuns ${quote(Q.y === "o" ? (mine.x === me.id ? "Eu" : nameOf(mine.x)) : typeof mine.x === "number" ? num(mine.x) : mine.x)}. `;
    text($("sentnote"), own + (wait.length > 3 ? `Mai așteptăm ${wait.length} jucători.` : wait.length ? "Mai așteptăm după " + list(wait) + "." : "Gata toți!"));
  },
  vote() {
    const same = Q && Q.k === S.k && Q.x === S.q;
    text($("own"), Q && Q.k === S.k ? (same ? (S.y === "d" ? "Tu ai desenat ce scrie pe televizor. " : "Tu ai avut întrebarea de pe televizor. ") + (S.two ? "Doi au avut altceva: găsește unul." : S.y === "d" ? "Cineva a avut altceva." : "Găsește omul care n-a avut-o.") : `Tu ai avut ${S.y === "d" ? "altceva" : "altă întrebare"}: ${quote(Q.x)} ` + (S.two ? "Mai e un impostor ca tine. Nu te da de gol!" : "Nu te da de gol!")) : "");
    text($("votetitle"), S.y === "d" ? "Cine a desenat altceva?" : "Cine a avut altă întrebare?");
    const rows = S.in.filter(id => S.a[id] !== undefined && id !== me.id);
    $("votes").className = S.y === "d" ? "duo" : ""; // doar numele: încap două pe rând
    draw($("votes"), [S.k, rows, rows.map(nameOf), myVote && myVote.x], () => rows.map(id => {
      const on = myVote && myVote.x === id, b = make("button", on ? "on" : ""), v = make("span", "", show(S.a[id]));
      b.append(make("b", "", nameOf(id)), v);
      b.setAttribute("aria-pressed", !!on);
      b.onclick = () => { myVote = { k: S.k, x: id, z: ++seq, at: Date.now() }; buzz(20); toTv({ t: "v", k: S.k, x: id, z: seq }); render(); };
      return b;
    }));
    const left = S.in.filter(id => !(id in S.vo) && player(id).on && id !== me.id).length;
    text($("votenote"), !myVote ? "Apasă pe un nume." : left ? "Poți schimba până votează toți." : "Gata voturile!");
  },
  result(p) {
    if (S.all) {
      const got = S.gain[me.id] || 0, by = S.in.filter(id => S.votes[id] === me.id).length;
      text($("restitle"), "Toți ați fost impostori!");
      text($("resnote"), "Fiecare a avut altă întrebare. " + (by ? `Pe tine ${by === 1 ? "te-a bănuit un om" : "te-au bănuit " + by}.` : "Pe tine nu te-a bănuit nimeni!"));
      return this.tail(p, got);
    }
    const bad = id => S.imps.indexOf(id) >= 0, imp = bad(me.id), g = S.gain[me.id] || 0, v = S.votes[me.id], [f, all] = S.fooled, pal = S.imps.filter(id => id !== me.id).map(nameOf);
    text($("restitle"), imp ? (f === all ? (pal.length ? "I-ați păcălit pe toți!" : "I-ai păcălit pe toți!") : f ? `${pal.length ? "Ați" : "Ai"} păcălit ${f} din ${all}!` : pal.length ? "V-au prins toți!" : "Te-au prins toți!") : v && bad(v) ? "Ai ghicit!" : v ? "Nu e " + nameOf(v) + "!" : "N-ai votat");
    text($("resnote"), !imp ? (pal.length > 1 ? "Impostorii sunt " : "Impostorul e ") + list(pal) + "." : !pal.length ? S.y === "d" ? "Tu ai avut altceva de desenat." : "Tu ai avut altă întrebare." : v && bad(v) ? `L-ai găsit și pe celălalt impostor: ${pal[0]}.` : `Celălalt impostor: ${pal[0]}.`);
    this.tail(p, g);
  },
  tail(p, g) {
    text($("respts"), g ? "+" + many(g, "punct", "puncte") : "0 puncte");
    text($("resrank"), `Ai ${many(p.s, "punct", "puncte")}, locul ${ranked(S.pl).find(x => x.i === me.id).rank}.`);
    const last = S.r >= S.R, few = online().length < MIN;
    text($("next"), last || few ? "Vezi clasamentul" : "Runda următoare");
    $("next").disabled = pressed === "reveal";
  },
  final(p) {
    const r = ranked(S.pl), m = r.find(x => x.i === me.id), first = r.filter(x => x.rank === 1).length;
    text($("finpts"), String(p.s));
    text($("fintitle"), m.rank === 1 ? (first > 1 ? "Egalitate pe primul loc!" : "Ai câștigat!") : "Locul " + m.rank);
    text($("finnote"), `Ai strâns ${many(p.s, "punct", "puncte")} în ${many(S.r, "rundă", "runde")}.`);
    text($("mytitle"), S.ti && S.ti[me.id] || "");
    $("again").disabled = pressed === "final";
  }
};

// ---------- răspunsul ----------
function number() { $("typed").textContent = typed === "" ? "" : num(+typed); $("typed").classList.toggle("empty", typed === ""); $("keys").querySelector(".ok").disabled = typed === ""; }
function key(k) {
  if (view !== "ask" || Q.y !== "n") return;
  if (k === "ok") { if (typed !== "") send(+typed); return; }
  const next = k === "del" ? typed.slice(0, -1) : typed === "0" ? k : typed + k;
  if (k !== "del" && +next > Q.m) { const c = $("typed"); c.classList.remove("no"); void c.offsetWidth; c.classList.add("no"); return; }
  typed = next; buzz(8); number();
}
function send(x) {
  if (mine || !Q) return;
  mine = { k: Q.k, x, at: Date.now() };
  toTv({ t: "a", k: Q.k, x });
  buzz(30);
  if (document.activeElement) document.activeElement.blur();
  if (calm) return render();
  // Cartea zboară spre televizor și aterizează acolo
  const a = $(Q.y === "d" ? "sheet" : "qcard").animate([{ transform: "none" }, { transform: "translateY(2vh) scale(.97)", offset: .25 }, { transform: "translateY(-110vh) rotate(9deg) scale(.8)" }], { duration: 430, easing: "cubic-bezier(.5,0,.75,.4)", fill: "forwards" });
  a.onfinish = () => { a.cancel(); render(); };
}
const sendSketch = () => { if (!sheet.empty) send(sheet.data); };
function change() {
  toTv({ t: "a", k: S.k, x: null });
  mine = null;
  if (S.done) S.done = S.done.filter(id => id !== me.id);
  render();
}
function next(ph) { pressed = ph; toTv({ t: "go", ph, k: S.k }); render(); setTimeout(() => { if (pressed === ph) { pressed = ""; render(); } }, 2500); }

// ---------- ceasul ----------
function beat() {
  const t = Date.now();
  if (!net) return;
  if (t - lastBeat > 4000) net.wake();
  lastBeat = t;
  disk.set("live-" + me.id, t);
  if (t - lastHi > (S && player(me.id) ? 3000 : 1000)) hello();
  if (S) {
    if (S.ph === "ask" && mine && !mine.old && mine.k === S.k && S.done.indexOf(me.id) < 0 && t - mine.at > 1300) { mine.at = t; toTv({ t: "a", k: mine.k, x: mine.x }); }
    if (S.ph === "talk" && myVote && myVote.k === S.k && S.vo[me.id] !== myVote.z && t - myVote.at > 1300) { myVote.at = t; toTv({ t: "v", k: myVote.k, x: myVote.x, z: myVote.z }); }
    if (view === "look" && t >= openAt) render();
    if (view === "ask" && endAt) {
      corner(view, player(me.id));
      // la desen, când se termină timpul pleacă ce ai apucat să desenezi
      if (Q.y === "d" && endAt - t < 1300 && !sheet.empty) sendSketch();
    }
  } else if (t - born > 9000 && net.up) {
    text($("waittitle"), "Nu găsesc televizorul"); text($("waitnote"), `Verifică dacă pe el scrie codul ${room} și dacă jocul e deschis.`); $("waitback").hidden = false;
  }
  const off = !net.up && downSince && t - downSince > 3500, lost = S && !off && t - heard > 11000;
  $("net").hidden = !off && !lost;
  text($("net"), off ? (navigator.onLine === false ? "Nu ai internet." : "Se reconectează…") : lost ? "Televizorul nu mai răspunde. Deschide din nou jocul pe el." : "");
}

export function startPhone(code, toTvMode) {
  $("phone").hidden = false;
  document.body.className = "phonemode";
  me.name = disk.get("name") || "";
  const keys = $("keys");
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"].forEach(k => {
    const b = make("button", k === "ok" ? "ok" : k === "del" ? "del" : "", k === "ok" || k === "del" ? null : k);
    b.type = "button";
    if (k === "del") { b.setAttribute("aria-label", "Șterge"); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/></svg>'; }
    if (k === "ok") { b.setAttribute("aria-label", "Pune cartea pe masă"); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20V5M5 12l7-7 7 7"/></svg>'; }
    b.onclick = () => key(k);
    keys.append(b);
  });
  addEventListener("keydown", e => { if (view !== "ask" || !Q || Q.y !== "n") return; if (/^\d$/.test(e.key)) key(e.key); else if (e.key === "Backspace") key("del"); else if (e.key === "Enter") { e.preventDefault(); key("ok"); } });
  const word = () => { const x = $("word").value.replace(/\s+/g, " ").trim(); if (x) send(x); else $("word").focus(); };
  $("sendword").onclick = word;
  $("word").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); word(); } };
  sheet = pad($("canvas"), () => { $("undo").disabled = $("wipe").disabled = $("sendsketch").disabled = sheet.empty; });
  $("undo").disabled = $("wipe").disabled = $("sendsketch").disabled = true;
  $("undo").onclick = () => { buzz(8); sheet.undo(); };
  $("wipe").onclick = () => { buzz(8); sheet.clear(); };
  $("sendsketch").onclick = sendSketch;
  addEventListener("resize", () => { if (view === "ask" && Q && Q.y === "d") sheet.fit(); });
  $("change").onclick = change;
  $("start").onclick = () => next("lobby");
  $("next").onclick = () => next("reveal");
  $("again").onclick = () => next("final");
  $("robots").onclick = () => toTv({ t: "bot", on: S.pl.length < MIN });
  $("waitback").onclick = () => home();
  $("rename").onclick = () => { const old = net, c = room; toTv({ t: "bye" }); net = null; setTimeout(() => old.close(), 600); S = Q = null; tab.del("room"); join(c); $("namein").focus(); };
  $("astv").onclick = () => { $("phone").hidden = true; toTvMode(); };
  $("joinform").onsubmit = e => {
    e.preventDefault();
    const c = $("codein").value.replace(/\D/g, ""), n = $("namein").value.replace(/\s+/g, " ").trim();
    if (c.length !== 4) { text($("joinnote"), "Scrie cele 4 cifre de pe televizor."); return $("codein").focus(); }
    if (!n) { text($("joinnote"), "Scrie-ți numele, ca să te vadă ceilalți."); return $("namein").focus(); }
    me.name = n; disk.set("name", n);
    $("namein").blur();
    enter(c);
  };
  $("codein").oninput = () => { const c = $("codein"); c.value = c.value.replace(/\D/g, "").slice(0, 4); if (c.value.length === 4) $("namein").focus(); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && net) { net.wake(); awake(); } });
  addEventListener("online", () => { if (net) net.wake(); });
  addEventListener("pagehide", () => { if (S && S.ph === "lobby") toTv({ t: "bye" }); });
  addEventListener("click", awake);
  addEventListener("hashchange", () => { const c = location.hash.slice(1); if (/^\d{4}$/.test(c) && c !== room) { if (net) net.close(); net = null; S = Q = null; join(c); } });
  setInterval(beat, 250);
  // S-a reîncărcat pagina în timpul jocului: intră direct înapoi
  if (code && tab.get("room") === code && me.name) enter(code); else join(code);
}
