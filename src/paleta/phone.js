// Telefonul: citește mișcarea, o trimite ecranului și arată o față de paletă pe care nu trebuie să te uiți.
import { cleanCode, PhoneLink } from "./link.js";
import { fromAngles, fromEarth, Pose, qinv, qrot } from "./pose.js";
import { canSee, see } from "./xr.js";
import { Sound } from "./sound.js";
import { $, disk, tab, text } from "../util.js";

const ROOM = { 0: ["#0f8059", "#e63a1e", "#fff"], 1: ["#1450c4", "#e63a1e", "#fff"], 2: ["#b41f3c", "#ffc229", "#3a0a16"] };
const phone = $("phone"), sound = new Sound(), pose = new Pose(), now = () => performance.now() / 1000;
// step: "" (meniu), hold (ține-l drept), play, dead. lens = camera telefonului, dacă merge; can = telefonul o poate folosi
let link, S = {}, shown = "", level = 1, step = "", sensors = 0, lens = null, can = false, why = "", want = null, holdAt = 0, steady = 0, sent = 0, pushes = 0, moved = false;
phone.hidden = false;
const view = id => { if (shown === id) return; shown = id; for (const s of phone.querySelectorAll("section")) s.classList.toggle("on", s.id === "p-" + id); };
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const paint = k => { const [room, you, on] = ROOM[k] || ROOM[1], s = document.documentElement.style; s.setProperty("--room", room); s.setProperty("--you", you); s.setProperty("--on", on); document.querySelector("meta[name=theme-color]").content = step ? you : room; };

// ---------- legătura ----------
function connect(code) {
  const id = tab.get("paleta-id"); if (link) link.close(); moved = false;
  link = new PhoneLink({ change: refresh, msg: receive }, id); tab.set("paleta-id", link.id); link.open(code); window.paletaLink = link; if (tabs) tabs.postMessage(1); refresh();
}
// Codul a fost scanat din nou, în altă filă: asta veche se dă la o parte, ca ecranul să n-o creadă alt jucător
const tabs = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("paleta");
if (tabs) tabs.onmessage = () => { if (!link || moved) return; moved = true; step = ""; if (lens) lens.end(); link.send({ c: "bye" }); const old = link; old.closed = true; /* de aici tace, ca locul să fie liber pe loc */ setTimeout(() => old.close(), 400); refresh(); };
function receive(m) {
  if (moved) return;
  if (m.p) return link.send({ c: "p", p: m.p });
  if (m.s) { const was = S; S = m.s; if (want && want.ok(S)) want = null; pose.relax = !!S.r; if (step === "play" && S.ph === "pick" && was.ph !== "pick") stop(); refresh(); }
  if (m.h) mark(m.h);
  if (m.e) sound.play(m.e, m.d);
}
// O comandă se repetă până când ecranul arată că a primit-o
function tell(m, ok) { link.send(m); if (ok) want = { m, ok, at: now() }; }
setInterval(() => { if (want && now() - want.at > 1) { want.at = now(); link.send(want.m); } refresh(); }, 400);
// Ce merge și ce nu pe telefon; ecranul arată asta la pauză
const mobile = () => !!navigator.connection && navigator.connection.type === "cellular";
setInterval(() => { if (link && step && !moved) link.send({ c: "info", v: { l: !can ? "none" : lens ? pose.sees ? "ok" : "blind" : why ? "bad" : "off", why, n: pose.tq - (pose.northAt || -9) < 2 ? 1 : 0, hz: pushes / 2, cell: mobile() ? 1 : 0 } }); pushes = 0; }, 2000);

let searching = now(), linkedAt = 0;
function refresh() {
  if (!link) return view("code");
  if (moved) { text($("waith"), "Jocul e în altă filă."); text($("waitp"), "Pe asta o poți închide."); return view("wait"); }
  if (link.state === "busy") { text($("waith"), "Paleta e la altcineva."); text($("waitp"), "Pe ecranul ăsta joacă deja un telefon. Când iese, intri tu."); return view("wait"); }
  if (link.state !== "on") { const long = now() - searching > 7; linkedAt = 0; text($("waith"), long ? "Nu găsesc ecranul." : "Caut ecranul…"); text($("waitp"), long ? "Ține jocul deschis pe ecranul mare și verifică netul de pe amândouă." : ""); return view("wait"); }
  if (!S.ph) return view("wait");
  searching = now(); linkedAt = linkedAt || now();
  // fără legătură directă, mișcarea face ocol prin internet și paleta rămâne în urmă
  $("wifi").hidden = link.direct && !(S.ms > 80) || now() - linkedAt < 6; text($("wifi"), (mobile() ? "Ești pe date mobile. Pornește Wi-Fi-ul, același cu al ecranului" : "Pune telefonul pe același Wi-Fi cu ecranul") + ", ca paleta să nu rămână în urmă.");
  const a = S.sc || [0, 0]; text($("pscore"), step ? a[0] + "–" + a[1] : "");
  if (step === "dead") return view("dead");
  if (step === "hold") return view("hold");
  if (step === "play") {
    if (S.ph === "pause") { menu("Pauză", a); return view("menu"); }
    const tip = S.tp ? S.tp : S.ph === "over" ? (S.w ? "A câștigat botul. " : "Ai câștigat! ") + "Servește ca să joci iar." : a[0] + a[1] < 4 ? "Paleta nu e la locul ei? Apasă ținta de sus." : "";
    if (tip) text($("tip"), tip); $("tip").style.opacity = tip ? 1 : 0; return view("play");
  }
  // pagina s-a reîncărcat în mijlocul meciului
  if (S.ph !== "pick") { menu("Meciul te așteaptă.", a); paint(S.lv); return view("menu"); }
  view("pick");
}
function menu(title, a) {
  const by = { lens: "Paleta urmează camera telefonului.", eye: "Paleta urmează camera laptopului.", none: "Paleta merge unde îndrepți telefonul." }[S.by];
  text($("menuh"), title); text($("menup"), (a[0] + a[1] ? "Ești la " + a[0] + "–" + a[1] + ". " : "") + (step && by || ""));
  $("lensbtn").hidden = !can || !step; text($("lensbtn"), lens ? "Oprește camera telefonului" : "Pornește camera telefonului");
  $("flip").hidden = S.by !== "eye"; $("eyebtn").hidden = !S.cm || S.cm === "none" || S.by === "lens"; text($("eyebtn"), S.cm === "on" || S.cm === "ask" ? "Oprește camera laptopului" : "Pornește camera laptopului");
}

// ---------- pornirea ----------
$("p-pick").addEventListener("click", e => { const b = e.target.closest(".band"); if (b) begin(+b.dataset.level); });
async function begin(k) {
  level = k; paint(k); guard(); sound.wake(); sound.mood(["usor", "mediu", "greu"][k]); sound.play("tap");
  const asks = ["DeviceMotionEvent", "DeviceOrientationEvent"].map(n => window[n]).filter(E => E && E.requestPermission).map(E => E.requestPermission().catch(() => "denied"));
  await openLens();
  if ((await Promise.all(asks)).some(r => r !== "granted")) return dead("Jocul are nevoie de mișcarea telefonului.", "Închide fila, scanează codul din nou și apasă Permite când te întreabă.");
  listen(); hold({ c: "start", l: k, lens: lens ? 1 : 0 }, s => s.ph !== "pick" && s.lv === k); paint(k);
}
// Camera telefonului își vede singură mișcarea (doar pe Android). Cât merge, e cea mai precisă. Fără ea, jocul trece pe tot ecranul.
async function openLens() {
  if (!lens && can && $("lensin").checked) try { why = ""; lens = await see(phone, seen, () => { lens = null; link.send({ c: "lens", v: 0 }); if (step === "play" && S.ph !== "pause") tell({ c: "pause" }, s => s.ph === "pause"); refresh(); }); // s-a oprit singură (gestul de înapoi): pauză, iar „Continuă” o pornește la loc
    link.send({ c: "lens", v: 1 }); } catch (e) { lens = null; why = (e.name || "") + " " + (e.message || e); $("lensin").checked = false; if (e.name === "NotAllowedError") disk.set("paleta-lens", 0); }
  const root = document.documentElement, up = () => screen.orientation && screen.orientation.lock && screen.orientation.lock("portrait");
  try { await (lens || !root.requestFullscreen || document.fullscreenElement ? 0 : root.requestFullscreen({ navigationUI: "hide" })); await up(); } catch (e) {}
}
// De aici, telefonul trebuie ținut ca o paletă: cum stă o clipă nemișcat, așa înseamnă „drept”
function hold(m, ok) { awake(); guard(); step = "hold"; holdAt = now(); steady = 0; text($("holdp"), lens ? "Apucă-l de jos. Camera din spate trebuie să vadă." : "Apucă-l de jos, ca de un mâner."); tell(m, ok); refresh(); }
const again = () => step ? hold({ c: "hold" }, s => !s.rd) : begin(S.lv);
function dead(a, b) { step = "dead"; text($("deadh"), a); text($("deadp"), b); refresh(); }
$("retry").onclick = () => { step = ""; begin(level); };
function stop() { step = ""; paint(level); if (lens) lens.end(); refresh(); }
// Gestul de „înapoi”, făcut din greșeală cu mâna pe marginea telefonului, pune pauză în loc să iasă din joc
function guard() { try { if (!history.state || !history.state.joc) history.pushState({ joc: 1 }, ""); } catch (e) {} }
addEventListener("popstate", () => { if (step === "play" || step === "hold") { guard(); if (step === "play") tell({ c: "pause" }, s => s.ph === "pause"); } });

function seen(p, q, t, sure) { sensors++; if (sure) pose.camera(p, q, t); else if (t - (pose.tg ?? -9) > .25 || !pose.raw) pose.orient(q, t, false); if (t - sent > .025) push(t); }

let listening = false;
function listen() {
  if (listening) return; listening = true;
  // rotația direct de la sistem, fără unghiurile care sar când telefonul stă drept
  let direct = 0, north = 0;
  try { const R = new RelativeOrientationSensor({ frequency: 60 }); R.onreading = () => { direct = now(); sensors++; pose.orient(fromEarth(R.quaternion), direct); }; R.onerror = () => {}; R.start(); } catch (e) {}
  addEventListener("deviceorientation", e => { if (e.beta == null || now() - direct < .3) return; sensors++; const t = clock(e); pose.orient(fromAngles(e.alpha || 0, e.beta, e.gamma || 0), t); if (t - sent > .05) push(t); });
  // busola, doar ca să țină giroscopul pe direcție
  try { const N = new AbsoluteOrientationSensor({ frequency: 10 }); N.onreading = () => { north = now(); pose.north(fromEarth(N.quaternion), north); }; N.onerror = () => {}; N.start(); } catch (e) {}
  addEventListener("deviceorientationabsolute", e => { if (e.alpha != null && e.beta != null && now() - north > 1) pose.north(fromAngles(e.alpha, e.beta, e.gamma || 0), clock(e)); });
  addEventListener("devicemotion", e => {
    const g = e.accelerationIncludingGravity, a = e.acceleration, t = clock(e); if (!g || g.x == null || !pose.raw) return;
    const full = [g.x, g.y, g.z], up = qrot(qinv(pose.q), [0, 9.81, 0]), acc = a && a.x != null ? [a.x, a.y, a.z] : full.map((v, i) => v - up[i]);
    pose.move(acc, full, t); if (pose.relax && step === "play") pose.settle(Math.min(.05, t - sent)); push(t);
  });
}
const clock = e => { const t = e.timeStamp / 1000, n = now(); return Math.abs(t - n) < 1 ? t : n; };
function push(t) { sent = t; pushes++; if (step && step !== "dead" && link) link.pose(t, pose.state); }

// Telefonul stă drept și nemișcat aproape o secundă: de acum, direcția asta e „spre masă”
setInterval(() => {
  if (step !== "hold") return; const t = now(), dt = .03;
  if (!sensors && t - holdAt > 2.5) return dead("Telefonul nu trimite mișcarea.", "Pe Android: apasă iconița de lângă adresă, apoi Permisiuni, și dă voie la senzorii de mișcare. Pe iPhone: reîncarcă pagina și apasă Permite.");
  if (sensors && pose.raw) { const top = qrot(pose.raw, [0, 1, 0]), ok = top[1] > .7 && Math.hypot(...pose.w) < .6 && t - holdAt > .5; steady = Math.max(0, Math.min(1, steady + (ok ? dt / .8 : -dt * 2))); }
  $("gaugein").style.strokeDashoffset = 289 * (1 - steady);
  if (steady >= 1 || sensors && t - holdAt > 9) { pose.center(); step = "play"; buzz(30); tell({ c: "ready" }, s => s.rd); refresh(); }
}, 30);

// ---------- cât joci ----------
function mark([x, y, p]) {
  buzz(p > .7 ? 38 : p > .3 ? 20 : 12); const m = $("mark"), w = phone.clientWidth, h = phone.clientHeight, k = w * .42 / .1;
  m.style.left = Math.max(30, Math.min(w - 30, w / 2 + x * k)) + "px"; m.style.top = Math.max(30, Math.min(h - 30, h * .42 - y * k)) + "px"; m.classList.remove("go"); void m.offsetWidth; m.classList.add("go");
}
// Cine ține telefonul ca pe o paletă îl atinge tot timpul cu degetele: în joc răspund doar cele două butoane de sus
$("mid").onclick = again;
$("pause").onclick = () => tell({ c: "pause" }, s => s.ph === "pause");
$("resume").onclick = () => { if (step) openLens(); again(); };
$("lensbtn").onclick = () => { const on = !lens; $("lensin").checked = on; disk.set("paleta-lens", on ? 1 : 0); if (on) openLens().then(refresh); else if (lens) lens.end(); };
$("flip").onclick = () => { link.send({ c: "flip" }); buzz(20); $("resume").click(); };
$("eyebtn").onclick = () => link.send({ c: "eye", v: S.cm === "on" || S.cm === "ask" ? 0 : 1 });
$("level").onclick = () => { S.ph = "pick"; stop(); tell({ c: "menu" }, s => s.ph === "pick"); };
$("mute").onclick = () => { S.q = S.q ? 0 : 1; text($("mute"), S.q ? "Pornește sunetul" : "Oprește sunetul"); sound.mute(!!S.q); link.send({ c: "mute", v: S.q }); };

// ---------- telefonul treaz ----------
let lock = null;
async function awake() { try { if (!lock && navigator.wakeLock && document.visibilityState === "visible") { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch (e) { lock = null; } }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { if (link) link.wake(); if (step) awake(); pose.zero(); } else if (link && step) link.send({ c: "away" }); });
addEventListener("pagehide", () => link && link.send({ c: "away" }));
addEventListener("online", () => link && link.net.wake());
document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("gesturestart", e => e.preventDefault());
// pe iPhone pagina tot se poate trage cu degetul; în joc nu trebuie
document.addEventListener("touchmove", e => { if (step) e.preventDefault(); }, { passive: false });

// ---------- codul ----------
text($("paddr"), location.host + location.pathname.replace(/(index\.html)?$/, "").replace(/\/$/, ""));
const fromHash = () => { const c = cleanCode(location.hash.slice(1)); if (c.length === 8) { searching = now(); connect(c); return true; } };
$("codeform").onsubmit = e => { e.preventDefault(); const c = cleanCode($("codein").value); if (c.length < 8) { text($("codebad"), "Codul are 8 litere și cifre. Îl vezi jos, pe ecranul mare."); return; } location.hash = c; };
addEventListener("hashchange", fromHash);
// unde se poate, camera telefonului e pornită din start; cine zice nu, nu mai e întrebat
canSee().then(ok => { can = ok; $("lens").hidden = !ok; $("lensin").checked = ok && disk.get("paleta-lens") !== 0; });
$("lensin").onchange = () => disk.set("paleta-lens", $("lensin").checked ? 1 : 0);
if (!fromHash()) view("code");
window.paletaPose = pose;
