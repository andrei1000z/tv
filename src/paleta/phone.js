// Telefonul: citește mișcarea, o trimite ecranului și arată o față de paletă pe care nu trebuie să te uiți.
import { cleanCode, PhoneLink } from "./link.js";
import { fromAngles, fromEarth, Pose, qinv, qmul, qrot } from "./pose.js";
import { canSee, see } from "./xr.js";
import { Sound } from "./sound.js";
import { $, tab, text } from "../util.js";

const ROOM = { 0: ["#0f8059", "#e63a1e", "#fff"], 1: ["#1450c4", "#e63a1e", "#fff"], 2: ["#b41f3c", "#ffc229", "#3a0a16"] };
const phone = $("phone"), sound = new Sound(), pose = new Pose(), now = () => performance.now() / 1000;
let link, S = { ph: "pick" }, shown = "", level = 1, step = "", sensors = 0, lens = null, want = null, holdAt = 0, steady = 0, sendMotion = 0, gyro = false;
phone.hidden = false;
const view = id => { if (shown === id) return; shown = id; for (const s of phone.querySelectorAll("section")) s.classList.toggle("on", s.id === "p-" + id); };
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const paint = k => { const [room, you, on] = ROOM[k] || ROOM[1], s = document.documentElement.style; s.setProperty("--room", room); s.setProperty("--you", you); s.setProperty("--on", on); document.querySelector("meta[name=theme-color]").content = step ? you : room; };

// ---------- legătura ----------
function connect(code) {
  const id = tab.get("paleta-id"); if (link) link.close();
  link = new PhoneLink({ change: refresh, msg: receive }, id); tab.set("paleta-id", link.id); link.open(code); window.paletaLink = link; refresh();
}
function receive(m) {
  if (m.s) { const was = S; S = m.s; if (want && want.ok(S)) want = null; pose.relax = !!S.r; if (step === "play" && S.ph === "pick" && was.ph !== "pick") stop(); refresh(); }
  if (m.h) mark(m.h);
  if (m.e) sound.play(m.e, m.d);
}
// O comandă se repetă până când ecranul arată că a primit-o
function tell(m, ok) { link.send(m); if (ok) want = { m, ok, at: now() }; }
setInterval(() => { if (want && now() - want.at > 1) { want.at = now(); link.send(want.m); } refresh(); }, 400);

let searching = now();
function refresh() {
  if (!link) return view("code");
  if (link.state === "busy") { text($("waith"), "Paleta e la altcineva."); text($("waitp"), "Pe ecranul ăsta joacă deja un telefon. Când iese, intri tu."); return view("wait"); }
  if (link.state !== "on") { const long = now() - searching > 7; text($("waith"), long ? "Nu găsesc ecranul." : "Caut ecranul…"); text($("waitp"), long ? "Ține jocul deschis pe ecranul mare și verifică netul de pe amândouă." : ""); return view("wait"); }
  searching = now();
  const a = S.sc || [0, 0]; text($("pscore"), step ? a[0] + "–" + a[1] : "");
  if (step === "dead") return view("dead");
  if (step === "glow") { $("p-glow").style.background = S.cm === "search" || S.cm === "track" ? S.gl || "#000" : "#000"; $("p-glow").classList.toggle("bare", S.cm === "search"); text($("glowh"), S.cm === "ask" ? "Dă voie la cameră pe laptop." : "Întoarce-l cu ecranul spre laptop."); return view("glow"); }
  if (step === "hold") return view("hold");
  if (step === "play") {
    if (S.ph === "pause") { text($("menuh"), "Pauză"); text($("menup"), a[0] + a[1] ? "Ești la " + a[0] + "–" + a[1] + "." : ""); text($("resume"), "Continuă"); return view("menu"); }
    text($("tip"), S.ph === "over" ? (S.w ? "A câștigat botul. " : "Ai câștigat! ") + "Servește ca să joci iar." : "Ține degetul apăsat ca să recentrezi paleta."); $("tip").style.opacity = S.ph === "over" || a[0] + a[1] < 3 ? 1 : 0;
    if (pose.free) { $("p-glow").style.background = S.gl; $("p-glow").classList.add("bare"); return view("glow"); }
    return view("play");
  }
  // pagina s-a reîncărcat în mijlocul meciului
  if (S.ph !== "pick") { text($("menuh"), "Meciul te așteaptă."); text($("menup"), "Ești la " + a[0] + "–" + a[1] + "."); paint(S.lv); return view("menu"); }
  view("pick");
}

// ---------- pornirea ----------
$("p-pick").addEventListener("click", e => { const b = e.target.closest(".band"); if (b) begin(+b.dataset.level); });
async function begin(k) {
  level = k; paint(k); sound.wake(); sound.mood(["usor", "mediu", "greu"][k]); sound.play("tap");
  const asks = ["DeviceMotionEvent", "DeviceOrientationEvent"].map(n => window[n]).filter(E => E && E.requestPermission).map(E => E.requestPermission().catch(() => "denied"));
  const root = document.documentElement;
  if ($("lensin").checked && !lens) { try { lens = await see(phone, (p, q, t, sure) => { if (sure) pose.camera(p, q, t); if (t - sendMotion > .05) { pose.relax = !!S.r; push(t); } }, () => { lens = null; link.send({ c: "cam", v: 0 }); }); } catch (e) { lens = null; $("lensin").checked = false; } }
  else if (root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("portrait")).catch(() => {});
  if ((await Promise.all(asks)).some(r => r !== "granted")) return dead("Jocul are nevoie de mișcarea telefonului.", "Închide fila, scanează codul din nou și apasă Permite când te întreabă.");
  listen(); awake(); pose.free = flip = false; step = !lens && S.cm !== "no" && S.cm !== "off" ? "glow" : "hold"; flip = step === "glow"; pose.raw = null; asked = 0; holdAt = now(); steady = 0; paint(k); tell({ c: "start", l: k, cam: !!lens }, s => s.ph !== "pick" && s.lv === k); refresh(); requestAnimationFrame(gauge);
}
// Cu ecranul spre laptop, „înainte” e partea ecranului: axele se întorc cu o jumătate de tură
let flip = false, asked = 0;
const spin = q => flip ? qmul(q, [0, 1, 0, 0]) : q, turnv = v => flip ? [-v[0], v[1], -v[2]] : v;
function shine(t) {
  if (!sensors && t - holdAt > 4) return dead("Telefonul nu trimite mișcarea.", "Apasă iconița de lângă adresă, apoi Permisiuni, și dă voie la senzorii de mișcare.");
  if (S.cm === "no" || S.cm === "off") { flip = false; pose.raw = null; step = "hold"; holdAt = t; refresh(); return requestAnimationFrame(gauge); }
  if (S.cm === "ask") holdAt = t;
  else if (S.cm !== "search" && !(asked && S.cm === "track") && t - holdAt > 2.2 && t - asked > 1.2 || !asked && S.cm === "track" && t - holdAt > 2.2) { asked = t; link.send({ c: "seek" }); }
  else if (asked && t - asked > 1 && S.cm === "track" && Math.hypot(...pose.w) < .9) { pose.center(); pose.free = true; step = "play"; buzz([30, 60, 30]); link.send({ c: "center" }); tell({ c: "ready" }, s => s.rd); return refresh(); }
  requestAnimationFrame(gauge);
}
function dead(a, b) { step = "dead"; text($("deadh"), a); text($("deadp"), b); refresh(); }
$("retry").onclick = () => { step = ""; begin(level); };
function stop() { step = ""; paint(level); if (lens) lens.end(); refresh(); }

let listening = false;
function listen() {
  if (listening) return; listening = true;
  // rotația direct de la sistem, fără unghiurile care sar când telefonul stă drept
  let direct = 0;
  try { const R = new RelativeOrientationSensor({ frequency: 60 }); R.onreading = () => { direct = now(); sensors++; pose.orient(spin(fromEarth(R.quaternion)), direct); }; R.onerror = () => {}; R.start(); } catch (e) {}
  addEventListener("deviceorientation", e => { if (e.beta == null || now() - direct < .3) return; sensors++; const t = clock(e); pose.orient(spin(fromAngles(e.alpha || 0, e.beta, e.gamma || 0)), t); if (t - sendMotion > .05) push(t); });
  addEventListener("devicemotion", e => {
    const g = e.accelerationIncludingGravity, a = e.acceleration, t = clock(e); if (!g || g.x == null || !pose.raw) return;
    if (e.rotationRate && e.rotationRate.alpha != null) gyro = true;
    const full = turnv([g.x, g.y, g.z]), up = qrot(qinv(pose.q), [0, 9.81, 0]), acc = a && a.x != null ? turnv([a.x, a.y, a.z]) : full.map((v, i) => v - up[i]);
    pose.move(acc, full, t); if ((pose.relax || pose.free) && step === "play") pose.settle(Math.min(.05, t - sendMotion)); sendMotion = t; push(t);
  });
}
const clock = e => { const t = e.timeStamp / 1000, n = now(); return Math.abs(t - n) < 1 ? t : n; };
function push(t) { if (step && step !== "dead" && link) link.pose(t, pose.q, pose.p, pose.v, pose.w); }

// Telefonul stă drept și nemișcat o clipă: de acum, direcția asta e „spre masă”
function gauge() {
  if (step === "glow") return shine(now()); if (step !== "hold") return;
  const t = now(), dt = Math.min(.05, t - (gauge.last || t)); gauge.last = t;
  if (!sensors && t - holdAt > 2.5) return dead("Telefonul nu trimite mișcarea.", "Pe Android: apasă iconița de lângă adresă, apoi Permisiuni, și dă voie la senzorii de mișcare. Pe iPhone: reîncarcă pagina și apasă Permite.");
  if (sensors) { const top = qrot(pose.raw || [0, 0, 0, 1], [0, 1, 0]), ok = top[1] > .5 && Math.hypot(...pose.w) < .55; steady = Math.max(0, Math.min(1, steady + (ok ? dt / .75 : -dt * 2))); }
  $("gaugein").style.strokeDashoffset = 289 * (1 - steady);
  if (steady >= 1 || sensors && t - holdAt > 9) { pose.center(); step = "play"; buzz(30); tell({ c: "ready" }, s => s.rd); return refresh(); }
  requestAnimationFrame(gauge);
}

// ---------- cât joci ----------
function mark([x, y, p]) {
  buzz(p > .7 ? 38 : p > .3 ? 20 : 12); const m = $("mark"), w = phone.clientWidth, h = phone.clientHeight, k = w * .42 / .1;
  m.style.left = Math.max(30, Math.min(w - 30, w / 2 + x * k)) + "px"; m.style.top = Math.max(30, Math.min(h - 30, h * .42 - y * k)) + "px"; m.classList.remove("go"); void m.offsetWidth; m.classList.add("go");
}
let press = null; const thumb = $("thumb");
$("p-play").addEventListener("pointerdown", e => {
  if (e.target.closest("#pause") || press) return; thumb.style.left = e.clientX + "px"; thumb.style.top = e.clientY + "px"; thumb.className = ""; void thumb.offsetWidth; thumb.className = "go";
  press = { id: e.pointerId, timer: setInterval(() => { if (Math.hypot(...pose.w) > 1.3) return release(); if ((press.n = (press.n || 0) + 1) < 10) return; clearInterval(press.timer); pose.center(); buzz(30); link.send({ c: "center" }); thumb.className = "done"; press.done = true; }, 50) };
});
const release = () => { if (!press) return; clearInterval(press.timer); if (!press.done) thumb.className = ""; press = null; };
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (press && e.pointerId === press.id) release(); });
// cu ecranul spre laptop, degetele ating marginile fără voie, deci meniul se deschide doar cu două atingeri iuți
let tap = 0; $("p-glow").addEventListener("pointerup", e => { if (e.target.closest("button")) return; const t = now(); if (t - tap < .35 && step === "play") tell({ c: "pause" }, s => s.ph === "pause"); tap = t; });
$("noeye").onclick = () => link.send({ c: "noeye" });
$("recenter").onclick = () => begin(S.lv);
$("pause").onclick = () => tell({ c: "pause" }, s => s.ph === "pause");
$("resume").onclick = () => { if (!step) return begin(S.lv); awake(); tell({ c: "resume" }, s => s.ph !== "pause"); };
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
canSee().then(ok => { $("lens").hidden = !ok; });
if (!fromHash()) view("code");
window.paletaPose = pose;
