// Ecranul mare: leagă telefonul, jocul, scena și sunetul.
import { TV } from "./old.js";
import { R, TOP } from "./physics.js";
import { Game, HOME, LEVELS } from "./game.js";
import { ROOMS, Scene } from "./scene.js";
import { Hand } from "./hand.js";
import { newCode, ScreenLink } from "./link.js";
import { qmul, qrot } from "./pose.js";
import { Sound } from "./sound.js";
import { Eye } from "./eye.js";
import qrcode from "../qrcode.js";
import { $, awake, disk, make, many, tab, text } from "../util.js";

const ui = $("screen"), sound = new Sound(), now = () => performance.now(), clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
ui.hidden = false;
// ---------- codul camerei ----------
const code = tab.get("paleta-code") || newCode(), base = location.origin + location.pathname.replace(/index\.html$/, ""), url = base + "?3#" + code; // cifra se schimbă cu protocolul, ca telefonul să nu rămână pe o pagină veche
tab.set("paleta-code", code); text($("addr"), base.replace(/^https?:\/\//, "").replace(/\/$/, "")); text($("code"), code.slice(0, 4) + " " + code.slice(4));
const grid = (() => { const q = qrcode(0, "L"); q.addData(url); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => q.isDark(i, j))); })();

let scene;
try { scene = new Scene($("stage"), { tv: TV }); } catch (e) { text($("head"), "Browserul ăsta nu poate desena jocul."); text($("lead"), "Încearcă în Chrome, Edge, Firefox sau Safari, la zi."); text($("manual"), "Motivul, dacă vrei să-l trimiți: " + (e && e.message || e)); throw e; }

// mode: lobby (aștept telefonul), pick (alege nivelul), play
let mode = "lobby", paused = false, ready = 0, intro = 0, lost = 0, level = clamp(disk.get("paleta-level") ?? 1, 0, 2), lens = false, info = {}, tried = 0, aimAt = 0, tip = "", quiet = false, mouse = null, saved = null, resume = false, hits = 0, served = 0;
const game = new Game({ on: happen, skill: disk.get("paleta-skill") ?? .35 });

// ---------- camera laptopului ----------
let eyeOff = disk.get("paleta-eye") === 0, canEye = null, found = 0, asked = false;
const hand = new Hand(disk.get("paleta-mirror") || 1, TV ? .03 : .016), more = () => (eye.all || []).length > 1, pen = $("eyepen").getContext("2d"), eye = new Eye($("eyeview"), "ai.js?v=" + AI_VERSION, { change() { tell(true); lobby(); }, frame: sketch }, hand);
if (disk.get("paleta-flip")) hand.fuse.forced = true; // a ales el partea, din meniu
// Dacă voia la cameră e dată de data trecută, pornește singură; altfel se cere abia când e nevoie de ea
const allowed = async () => { try { return (await navigator.permissions.query({ name: "camera" })).state === "granted"; } catch (e) { return false; } };
(async () => { try { canEye = (await navigator.mediaDevices.enumerateDevices()).some(d => d.kind === "videoinput"); } catch (e) { canEye = false; } if (canEye && !eyeOff) setTimeout(() => eye.warm(), 1200); tell(true); })();
function look() { if (canEye !== false && !eyeOff) { asked = true; eye.start(disk.get("paleta-cam")); } }
$("eye").onclick = e => { e.stopPropagation(); if (more()) eye.next().then(id => id && disk.set("paleta-cam", id)); };
// Pe imagine: brațul, și un cerc pe mâna în care e telefonul
function sketch() {
  const c = pen.canvas, v = eye.video, w = c.width = 480, h = c.height = Math.round(480 * (v.videoHeight || 9) / (v.videoWidth || 16)), m = eye.man, i = eye.fuse.used; if (!m || i == null) return;
  const l = m.l, at = k => [l[k * 4] * w, l[k * 4 + 1] * h], A = [11 + i, 13 + i, 15 + i].map(at), g = m.h[i], R = h * .085, sure = eye.fuse.sure; pen.lineCap = pen.lineJoin = "round"; pen.strokeStyle = "#fff"; pen.globalAlpha = sure ? 1 : .5; pen.lineWidth = 7;
  const d = Math.hypot(A[2][0] - A[1][0], A[2][1] - A[1][1]) || 1, k = Math.max(0, 1 - R / d); pen.beginPath(); pen.moveTo(...at(12 - i)); A.slice(0, 2).forEach(p => pen.lineTo(...p)); pen.lineTo(A[1][0] + (A[2][0] - A[1][0]) * k, A[1][1] + (A[2][1] - A[1][1]) * k); pen.stroke();
  if (g.ok) { pen.beginPath(); pen.arc(g.u * w, g.v * h, R, 0, 7); if (sure) { pen.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--you"); pen.fill(); } pen.stroke(); }
}
// ---------- legătura ----------
const link = window.paletaLink = new ScreenLink({
  pose: (d, t) => hand.packet(d, t),
  join() {
    hand.leave(); lost = 0; asked = false; if (mouse) { mouse = null; ui.classList.remove("mouse"); saved = null; mode = "lobby"; intro = 0; game.idle(); hush(); }
    if (mode === "lobby") { scene.burst(); scene.flip = 0; sound.play("join"); mode = saved ? "play" : "pick"; ready = 0; lobby(); allowed().then(ok => { if (ok) look(); }); }
    if (mode === "play") { paused = true; resume = false; ready = 0; say("Meciul te așteaptă.", "Continuă de pe telefon."); }
    tell(true);
  },
  change() { tell(true); },
  msg(m) {
    if (m.c === "beat") return; if (m.c === "p") return hand.ping(now() - m.p);
    if (m.c === "start") { lens = !!m.lens; found = tried = aimAt = 0; if (!lens) look(); const k = clamp(m.l | 0, 0, 2); if (mode === "play" && saved && saved.level === k && paused) ready = 0; else { level = k; begin(); } }
    else if (m.c === "flip") { eye.fuse.flip(); disk.set("paleta-mirror", eye.fuse.mirror); disk.set("paleta-flip", 1); }
    else if (m.c === "eye") { eyeOff = !m.v; disk.set("paleta-eye", m.v ? 1 : 0); m.v ? look() : eye.stop(); }
    else if (m.c === "hold") { if (mode === "play") { if (!intro) { pause(true); say(...POSE); } ready = 0; } } // recentrare: pauză până când telefonul e ținut iar drept
    else if (m.c === "ready") { if (!ready) { ready = now(); scene.wave(game.reach, [0, 0, 1], .2, .5, .9); if (paused && !intro) pause(false); } }
    else if (m.c === "pause") { if (mode === "play") pause(true); }
    else if (m.c === "resume") pause(false);
    else if (m.c === "menu") { mode = "pick"; saved = null; paused = false; game.idle(); hush(); lobby(); }
    else if (m.c === "lens") { lens = !!m.v; lensAt = now(); }
    else if (m.c === "info") info = m.v || {};
    else if (m.c === "bye") link.heard = 0; // jocul s-a mutat în altă filă a aceluiași telefon
    else if (m.c === "mute") { quiet = !!m.v; sound.mute(quiet); }
    else if (m.c === "away") link.heard = Math.min(link.heard, now() - 2400);
    tell(true);
  }
});
link.open(code);

setInterval(() => { if (link.alive) link.send({ p: Math.round(now() * 10) / 10 }); }, 800);

// Starea, trimisă telefonului când se schimbă și măcar o dată pe secundă
let sent = "", sentAt = 0;
function tell(force) {
  if (!link.peer) return; const t = now(), g = game;
  const since = g.time - (g.t0 || 0), relax = mode !== "play" || intro || g.phase === "point" || g.phase === "over" && !g.again || g.phase === "serve" && g.turn === 1 || g.phase === "rally" && g.turn === 1 && since > .22;
  const s = { ph: mode === "pick" || mode === "lobby" ? "pick" : paused ? "pause" : !ready ? "wait" : g.phase === "over" ? "over" : "play", sc: g.score, lv: level, r: relax ? 1 : 0, w: g.winner, q: quiet ? 1 : 0, rd: ready ? 1 : 0, cm: canEye === false ? "none" : eye.state, by: hand.by, ms: Math.round(hand.delay * 2), tp: mode === "play" && intro && ready ? tip : "" }, key = JSON.stringify(s);
  if (!force && key === sent && t - sentAt < 1000) return; sent = key; sentAt = t; link.send({ s });
}

// ---------- mesaje ----------
let sayTimer;
function say(a, b = "", ms = 0, end) { text($("say1"), a); text($("say2"), b); $("say").className = "on" + (end ? " end" : ""); clearTimeout(sayTimer); if (ms) sayTimer = setTimeout(hush, ms); }
function hush() { $("say").classList.remove("on"); clearTimeout(sayTimer); }
function lobby() {
  const L = $("lobby"), on = mode !== "play"; L.classList.toggle("off", !on); if (!on) return; L.classList.toggle("linked", mode === "pick");
  text($("head"), mode === "pick" ? "Alege nivelul pe telefon." : saved ? "Telefonul s-a deconectat." : "Scanează paleta cu telefonul.");
  text($("lead"), saved ? "Redeschide pagina pe telefon sau scanează din nou. Scorul rămâne." : "De aici încolo, telefonul e paleta ta. Ține-le pe același Wi-Fi.");
}
function pause(on) { if (paused === on) return; paused = on; if (on) say("Pauză", mouse ? "Apasă Spațiu ca să continui." : "Continuă de pe telefon."); else { hush(); if (game.winner != null && game.phase === "idle") begin(); else if (game.phase === "rally" || game.phase === "idle" && !intro) game.setServe(); } }

// ---------- meciul ----------
function begin() {
  awake(); mode = "play"; saved = { level }; paused = false; ready = mouse ? now() : 0; intro = now(); hits = 0; served = 0; disk.set("paleta-level", level); game.setLevel(level); game.score = [0, 0]; game.winner = null; game.idle(); scene.setRoom(LEVELS[level].id); sound.mood(LEVELS[level].id);
  document.documentElement.style.setProperty("--room", ["#0f8059", "#1450c4", "#b41f3c"][level]); hush(); lobby();
}
function happen(name, d = {}) {
  if (!scene) return; const s = name === "hit" ? { who: d.who, power: d.power, rally: d.rally, x: d.p[0] } : { who: d.who, v: d.v, x: d.x };
  if (!d.again) { if (sound.ready) sound.play(name, s); else if (!quiet && link.peer && !["start", "serve", "again"].includes(name)) link.send({ e: name, d: s }); }
  if (name === "hit") {
    const big = d.power > .7; if (d.again) return;
    scene.wave(d.p, d.who ? [0, 0, 1] : [0, 0, -1], big ? .34 : .2, big ? .42 : .3, big ? .95 : .6); if (big) scene.kick = d.who ? .6 : 1;
    if (!d.who) { hits++; link.send({ h: [d.mark[0], d.mark[1], +d.power.toFixed(2)] }); } hush();
  } else if (name === "bounce") scene.wave([d.x, TOP + .004, d.z], [0, 1, 0], .1 + Math.min(.1, d.v * .02), .32, .5);
  else if (name === "serve") { scene.cut = true; if (d.who === 0) { served++; setTimeout(() => { if (mode === "play" && !paused && game.phase === "serve" && game.turn === 0) say("Lovește mingea ca să servești.", "", 0); }, served < 3 ? 350 : 5000); } }
  else if (name === "point") {
    const [a, b] = game.score; disk.set("paleta-skill", game.skill); const tip = !d.who ? "" : d.weak ? (d.flat ? "Ține telefonul drept, cu spatele spre ecran." : "Împinge paleta spre minge.") : d.tilt > .12 ? "Înclină telefonul puțin spre ecran." : d.tilt < -.12 ? "Înclină telefonul puțin spre tine." : "";
    const what = { net: "Fileu", out: "Afară", late: "Pe lângă", winner: "" }[d.why];
    if (!d.last) { const sets = (Math.max(a, b) >= 10 && a !== b); say(d.who ? what || "Punct pentru bot" : d.rally > 11 ? "Ce schimb!" : "Punctul tău", sets ? (a > b ? "Ai minge de meci." : "Botul are minge de meci.") : d.rally > 11 ? `${d.rally} lovituri` + (d.rally > 19 && d.rally % 100 > 19 ? "!" : "") : d.who ? tip : { net: "Botul a dat în fileu.", out: "Botul a dat afară." }[d.why] || "", 1300); }
  } else if (name === "over") {
    const [a, b] = game.score, best = Math.max(game.best, disk.get("paleta-best") || 0), rec = game.best > 4 && game.best > (disk.get("paleta-best") || 0); disk.set("paleta-best", best);
    const many = n => n + (n % 100 < 20 && n % 100 > 0 || n === 0 ? " lovituri" : " de lovituri");
    if (!d.who) scene.party();
    say(d.who ? "A câștigat botul." : "Ai câștigat!", `Cel mai lung schimb: ${many(game.best)}${rec ? ", record" : ""}. Cea mai tare lovitură: ${Math.round(game.top)} km/h.`, 0, true);
  } else if (name === "again") setTimeout(() => { if (game.phase === "over") text($("say2"), "Lovește mingea ca să joci iar."); }, 2600);
}

// ---------- fără telefon: mouse ----------
function leaveMouse() { mouse = null; ui.classList.remove("mouse"); mode = "lobby"; saved = null; paused = false; intro = 0; game.idle(); scene.qr(grid); scene.held = 0; scene.flip = null; hush(); lobby(); }
$("mouse").onclick = e => {
  e.stopPropagation(); sound.wake(); const m = { x: 0, y: 0, p: HOME.slice(), v: [0, 0, 0], down: 0 }; mouse = m; ui.classList.add("mouse"); scene.burst(); scene.flip = 0;
  m.pose = () => { const r = clamp(m.v[0] * .11, -.5, .5), up = .1 + clamp(m.v[1] * .05, -.1, .25), q = qmul([0, Math.sin(-r / 2), 0, Math.cos(r / 2)], [Math.sin(up / 2), 0, 0, Math.cos(up / 2)]); return { p: m.p, q, v: [m.v[0] * .5, .5 + m.v[1] * .3, -2.1 - 3 * m.down] }; };
  m.step = dt => { const k = 1 - Math.exp(-dt * 24), w = scene.wide || 2, to = [m.x * 1.05, TOP + .28 - m.y * .55, HOME[2] - .1 - .22 * m.down - (game.phase === "serve" && game.turn === 0 && m.click ? .4 : 0)]; m.p = m.p.map((a, i) => { const b = a + (to[i] - a) * k; m.v[i] += ((b - a) / dt - m.v[i]) * Math.min(1, dt * 20); return b; }); m.down = Math.max(0, m.down - dt * 2.5); if (m.down === 0) m.click = false; };
  begin();
};
addEventListener("pointermove", e => { if (mouse) { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } wakeCursor(); });
addEventListener("pointerdown", e => { sound.wake(); if (mouse) { mouse.down = 1; mouse.click = true; } });

// ---------- ecran complet, sunet, cursor ----------
const root = document.documentElement, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function full(on) { try { if (on === isFull()) return; const f = on ? root.requestFullscreen || root.webkitRequestFullscreen : document.exitFullscreen || document.webkitExitFullscreen, r = f && f.call(on ? root : document); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
ui.addEventListener("click", e => { if (!mouse && !e.target.closest("button,#eye")) full(true); });
addEventListener("keydown", e => { sound.wake(); if (e.key === "f" || e.key === "F") full(!isFull()); else if (e.key === "Enter" && !mouse && e.target === document.body) full(true); else if (e.key === " " && mode === "play") { e.preventDefault(); pause(!paused); tell(true); } else if (e.key === "Escape" && mouse) leaveMouse(); });
let curTimer; function wakeCursor() { ui.classList.toggle("still", !!mouse); clearTimeout(curTimer); curTimer = setTimeout(() => ui.classList.add("still"), 2500); } wakeCursor();
// Jos, un singur rând: ce strică jocul chiar acum și cum se repară; altfel, cum pornești sunetul
let farAt = 0, lensAt = 0;
function hint() {
  const t = now(), play = mode === "play" && !intro && !paused && !mouse; farAt = link.alive && !mouse && (!link.direct || hand.delay > 40) ? farAt || t : 0;
  const m = farAt && t - farAt > 7000 ? (info.cell ? "Telefonul e pe date mobile. Treci-l pe același Wi-Fi" : "Pune telefonul pe același Wi-Fi") + ", ca paleta să nu rămână în urmă"
    : play && hand.by === "none" && (lens || eye.open) && t - hand.since > 1500 ? (lens ? "Camera telefonului nu vede. Ia degetele de pe ea sau î" : "Nu te mai văd. Î") + "ndreaptă telefonul unde vrei paleta"
    : !sound.ready && !quiet && (mode !== "play" || t - intro < 9000) ? (TV ? "Apasă OK" : "Click") + " pentru sunet și ecran complet" : "";
  if (m) text($("hint"), m); $("hint").classList.toggle("on", !!m); stats();
}
// La pauză, ecranul spune ce merge și ce nu: o poză e de ajuns ca să se vadă unde e problema
const each = (n, one, few) => many(Math.round(n), one, few) + " pe secundă";
function stats() {
  const on = paused && ready && mode === "play" && !mouse && link.alive, L = $("state"); L.classList.toggle("on", on); if (!on) return;
  const eyes = canEye === false ? "" : eye.state === "on" ? eye.ai === "nu" ? "AI-ul nu a pornit" : eye.ai !== "gata" ? "pornește" : (hand.lens ? "în rezervă" : eye.live ? "te vede" : dark() ? "e prea întuneric" : eye.person ? "îți caută mâna" : "nu te vede") + ", " + each(eye.fps, "imagine", "imagini") : eye.state === "ask" ? "așteaptă să-i dai voie" : eye.state === "no" ? "nu are voie sau e ocupată" : "oprită";
  const rows = [["Paleta", { lens: "urmează camera telefonului", eye: "urmează camera laptopului", none: "merge unde îndrepți telefonul" }[hand.by]], ["Mișcarea", each(info.hz || 0, "citire", "citiri") + (info.n ? ", cu busolă" : "")], ["Camera telefonului", { ok: "vede", blind: "pornită, dar nu vede", off: "oprită", bad: "nu a pornit: " + info.why, none: "telefonul nu o poate folosi" }[info.l]], ["Camera laptopului", eyes], ["Legătura", (link.direct ? "directă, " : "prin internet, ") + Math.round(hand.delay * 2) + " ms"], ["Desenul", each(fps, "cadru", "cadre")]].filter(r => r[1]), key = rows.join("|");
  if (L.dataset.k === key) return; L.dataset.k = key; L.textContent = ""; for (const [a, b] of rows) { L.appendChild(make("dt", "", a)); L.appendChild(make("dd", "", b)); }
}
sound.wake(); setInterval(hint, 500);
// nimeni nu atinge calculatorul cât joacă, deci ecranul trebuie ținut aprins
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && mode !== "lobby") awake(); });

// ---------- până la primul serviciu ----------
// Ce mai are de făcut jucătorul; null = poate începe meciul
const POSE = ["Ține telefonul ca pe o paletă.", "Drept, cu spatele spre ecran. Stai o clipă nemișcat."], dark = () => eye.light != null && eye.light < .12;
function greet(T) {
  if (mouse) return T - intro > 900 ? null : [""];
  if (!ready) return POSE;
  const w = T - ready;
  if (hand.by === "lens") { found = found || T; return T - found < 1600 ? ["Mișcă telefonul.", "Paleta te urmează."] : null; }
  if (hand.by === "eye") { if (!found) { found = T; sound.play("join"); disk.set("paleta-mirror", eye.fuse.mirror); } return T - found < 1100 ? ["Te-am prins!"] : null; }
  if (lens && w < 5000) return ["Mișcă puțin telefonul.", "Camera lui se uită în jur, ca să știe unde e."];
  if (!asked) look();
  if (eye.state === "ask" && w < 16000) return ["Dă voie la cameră pe laptop.", "Cu ea văd unde ții mâna. Imaginea nu pleacă de aici."];
  if (eye.state === "on" && w < 15000) {
    if (eye.ai === "vine") return ["Pornesc camera…"];
    if (eye.ai === "gata") {
      if (!eye.person) return dark() ? ["E prea întuneric.", "Aprinde lumina, ca să te vadă camera."] : ["Nu te văd.", "Stai cu fața la laptop, la un pas sau doi, cu lumina aprinsă." + (more() ? " Click pe imagine pentru altă cameră." : "")];
      return ["Mișcă telefonul stânga-dreapta.", "Îți caut mâna."];
    }
  }
  // Nicio cameră nu vede: paleta merge unde îndrepți telefonul. Până n-a dus-o o dată la stânga și o dată la dreapta, n-a înțeles cum merge.
  aimAt = aimAt || T; const u = T - aimAt, a = u > 400 ? hand.aimed[0] : 0; if (a < -.2) tried |= 1; if (a > .2) tried |= 2; if (tried === 3) disk.set("paleta-aim", 1);
  return u < 1500 || tried < 3 && u < (disk.get("paleta-aim") ? 3000 : 9000) ? ["Îndreaptă telefonul unde vrei paleta.", tried === 1 ? "Acum la dreapta." : tried === 2 ? "Acum la stânga." : "Întâi la stânga, apoi la dreapta."] : null;
}
// Paleta a mers după unghi, iar acum o cameră a prins mâna: se schimbă felul în care o duci, deci merită spus
let was = "none", wasAt = 0;
function swap(T) {
  if (hand.by === was) return; if (was === "none" && mode === "play" && !intro && !paused && T - wasAt > 4000) { say("Te-am prins!", "Paleta îți urmează iar mâna.", 1500); sound.play("join"); }
  was = hand.by; wasAt = T;
}
// Imaginea camerei: mare cât te caută, apoi mică, în colț
let gone = 0;
function watch(T) {
  if (hand.lens) lensAt = T; else if (mode === "play" && !intro && !mouse && !asked && T - lensAt > 2500) { asked = true; allowed().then(ok => { if (ok) look(); }); } // camera telefonului s-a pierdut: intră cea a laptopului, dacă are deja voie
  const on = eye.state === "on" && !hand.lens && !mouse && mode !== "lobby", big = on && mode === "play" && !!intro && !!ready && !paused; $("eye").hidden = !on; ui.classList.toggle("seek", big); $("eyebox").classList.toggle("raw", eye.fuse.mirror < 0); $("eyebox").classList.toggle("turn", !!eye.turned); eye.rest(hand.lens && eye.fuse.ready); // întâi află care e mâna, ca să poată prelua oricând
  if (!on || eye.ai !== "gata") return text($("eyetext"), ""); if (eye.live) gone = T;
  text($("eyetext"), big || T - gone < 1300 ? "" : !eye.person ? dark() ? "E prea întuneric" : "Nu te văd" : eye.body.far < .5 ? "Dă-te puțin mai în spate" : "Nu-ți văd mâna");
}

// ---------- bucla ----------
function resize() { scene.pixel = Math.min(devicePixelRatio || 1, 2, Math.sqrt((TV ? 1e6 : 2.6e6) / (innerWidth * innerHeight)));
  /* min() din CSS lipsește pe televizoarele vechi */ ui.style.setProperty("--u", Math.min(innerHeight / 100, innerWidth * .006) + "px"); scene.size(innerWidth, innerHeight); } addEventListener("resize", resize);
// Dacă placa video nu ține pasul, scade rezoluția, nu fluiditatea. La pornire nu se judecă nimic: atunci se încarcă tot.
let last = 0, since = 0, slow = 0, count = 0, drops = 0, rounds = 0, bad = 0, good = 0, ups = 0, fps = 60;
function pace(raw, t) {
  since = since || t; if (t - since < 2500 || raw > 1000) return; slow += raw; count++; if (raw > 24) drops++; if (slow < (rounds < 10 ? 700 : 1500)) return;
  const ms = slow / count, late = drops / count; fps = 1000 / ms; slow = count = drops = 0; rounds++; bad = ms > 120 || ms > (TV ? 45 : 60) && scene.q <= .5 ? bad + 1 : 0; good = ms < 18 && late < .03 ? good + 1 : 0;
  if (bad > 5) scene.flatten(); else if ((ms > 20.5 || late > .2) && scene.q > .5) { scene.quality(Math.max(.5, scene.q * (ms > 30 ? .7 : .85))); if (ups) ups = 9; } else if (good > 4 && scene.q < 1 && ups < 2) { ups++; good = 0; scene.quality(Math.min(1, scene.q * 1.18)); }
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016), raw = t - last; last = t;
  pace(raw, t);
  const T = now();
  // Telefonul a tăcut: întâi pauză, poate revine singur; apoi codul iese din nou în față, iar scorul rămâne
  if (!mouse && mode !== "lobby") {
    if (link.alive) { if (lost) { lost = 0; if (mode === "play" && resume) { resume = false; pause(false); } } }
    else if (!lost) { lost = T; if (mode === "play" && !paused) { resume = true; pause(true); say("Aștept telefonul…"); } }
    else if (T - lost > 5500) { lost = 0; resume = false; if (mode === "pick" || intro) saved = null; mode = "lobby"; paused = false; intro = 0; hand.leave(); link.forget(); scene.qr(grid); scene.held = 0; scene.flip = null; game.idle(); hush(); lobby(); }
  }
  if (mouse) mouse.step(dt); const h = mouse ? mouse.pose() : hand.pose(t, dt, eye.open, mode !== "play" || !!intro || game.phase !== "rally");
  game.slack = mouse || hand.by === "lens" ? 0 : hand.by === "eye" ? .08 : .05; if (h) { const a = h.aim || h.q; game.setPad(h.p, qrot(a, [0, 0, -1]), h.v, qrot(a, [0, 1, 0]), qrot(a, [1, 0, 0])); }
  if (mode === "play" && intro && !paused) { const m = greet(T); tip = m ? m[0] : ""; if (!m) { intro = 0; hush(); game.start(level); } else if (m[0]) say(...m); }
  watch(T); swap(T);
  if (mode !== "play" || !paused || game.phase === "idle") game.update(dt);
  show(dt, h); tell();
}
function show(dt, h) {
  const g = game, b = g.ball.s, f = g.fix, L = g.L, play = mode === "play", [a, c] = g.score, A = g.law;
  const meet = play && g.phase === "rally" && g.turn === 0 && A && A.ok && g.meet && L.ring > .05 ? { p: g.meet.p, left: Math.max(0, (g.meet.t - (g.time - g.t0)) / L.rate), alpha: Math.min(1, L.ring * 1.4) } : null;
  const near = play && Math.max(a, c) >= 10 && Math.abs(a - c) >= 1 && g.phase !== "over";
  if (play) { scene.write(0, String(a)); scene.write(1, String(c)); if (g.rally >= 5) scene.write(2, String(g.rally)); }
  const speed = Math.hypot(b[3], b[4], b[5]);
  scene.update(dt, mode === "play" ? "play" : "lobby", { you: h ? { p: g.reach, q: h.q } : null, bot: g.bot, ball: [b[0] + f[0], b[1] + f[1], b[2] + f[2]], rally: play && !paused && g.phase === "rally" ? g.rally : 0, server: play && !intro && g.phase !== "over" ? g.server : null, shade: play ? clamp((g.rally - 4) / 18, 0, .8) + (near ? .3 : 0) : 0, meet, fast: clamp((speed - 5) / 8, 0, 1), tint: scene.now[g.hitter ? "print" : "you"], cut: scene.cut }); scene.cut = false; scene.render();
}
// Fișierele de font întâi, ca cifrele de pe perete să fie ale noastre
Promise.race([Promise.all([document.fonts.load("900 60px Cifre", "0123456789"), document.fonts.load("850 60px Anybody", "TuBotl")]), new Promise(r => setTimeout(r, 2500))]).finally(() => { scene.score(["Cifre", "Anybody"]); scene.write(0, "0", true); scene.write(1, "0", true); scene.write(2, "", true); scene.qr(grid); resize(); lobby(); window.paleta = { eye, hand, game, scene, sound, get mode() { return mode; } }; requestAnimationFrame(frame); });
