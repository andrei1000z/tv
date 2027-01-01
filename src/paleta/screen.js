// Ecranul mare: leagă telefonul, jocul, scena și sunetul.
import { R, TOP } from "./physics.js";
import { Game, HOME, LEVELS } from "./game.js";
import { ROOMS, Scene } from "./scene.js";
import { newCode, ScreenLink } from "./link.js";
import { qmul, qrot } from "./pose.js";
import { Sound } from "./sound.js";
import { Eye } from "./eye.js";
import qrcode from "../qrcode.js";
import { $, awake, disk, tab, text } from "../util.js";

const ui = $("screen"), sound = new Sound(), now = () => performance.now(), clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
ui.hidden = false;
// ---------- codul camerei ----------
const code = tab.get("paleta-code") || newCode(), base = location.origin + location.pathname.replace(/index\.html$/, ""), url = base + "#" + code;
tab.set("paleta-code", code); text($("addr"), base.replace(/^https?:\/\//, "").replace(/\/$/, "")); text($("code"), code.slice(0, 4) + " " + code.slice(4));
const grid = (() => { const q = qrcode(0, "L"); q.addData(url); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => q.isDark(i, j))); })();

let scene;
try { scene = new Scene($("stage")); } catch (e) { text($("head"), "Browserul ăsta nu poate desena jocul."); text($("lead"), "Încearcă în Chrome, Edge, Firefox sau Safari, la zi."); $("manual").hidden = true; throw e; }

// mode: lobby (aștept telefonul), pick (alege nivelul), play
let mode = "lobby", paused = false, ready = 0, intro = 0, lost = 0, level = clamp(disk.get("paleta-level") ?? 1, 0, 2), cam = false, quiet = false, mouse = null, saved = null, resume = false, hits = 0, served = 0;
const game = new Game({ on: happen, skill: disk.get("paleta-skill") ?? .35 });

// ---------- camera laptopului ----------
let glow = "", noEye = false;
const eye = new Eye({
  change() { const s = eye.state; ui.classList.toggle("seek", s === "search"); $("eye").hidden = s !== "search" && s !== "track"; tell(true); lobby(); },
  glow(c) { glow = c; tell(true); }, lock() { hush(); tell(true); }, turn: () => P ? P.q : [0, 0, 0, 1],
  frame() {
    const c = $("eyeview"), x = c.getContext("2d"), d = eye.dot; if (c.width !== 320 || c.height !== eye.h) { c.width = 320; c.height = eye.h; } x.save(); x.scale(-1, 1); x.drawImage(eye.c, -320, 0); x.restore();
    if (d) { x.beginPath(); x.arc(320 - d.x, d.y, Math.max(12, Math.sqrt(d.n) * .8), 0, 7); x.lineWidth = 5; x.strokeStyle = "#fff"; x.stroke(); }
    $("eye").classList.toggle("lost", eye.live && eye.lost > .6); text($("eyetext"), eye.live && eye.lost > .6 ? "Nu văd telefonul" : "");
  }
});
// ---------- paleta ----------
let P = null, turn = 0, ahead = 0;
// Ceasul telefonului față de al nostru: cel mai rapid pachet arată întârzierea minimă; restul e tremurat al rețelei
function onPose(d, t) {
  if (P && ((d.n - P.n) & 65535) > 32768) return;
  if (P) { let k = d.ms - P.ms; if (k < -32768) k += 65536; if (k < 0) return; turn += k; } else { turn = d.ms; ahead = Infinity; }
  const off = t - turn; if (Math.abs(off - ahead) > 1500) ahead = off; ahead = Math.min(ahead + .02, off);
  P = { ...d, at: turn + ahead }; if (eye.live) eye.fuse.push(P.at / 1000, d.v);
}
const soft = (x, lim) => Math.abs(x) < lim * .7 ? x : Math.sign(x) * lim * (.7 + .3 * Math.tanh((Math.abs(x) / lim - .7) / .3));
function hand(t) {
  if (mouse) return mouse.pose();
  if (!P || t - P.at > 1500) return null;
  // puțin în viitor, cât întârzie drumul și desenul
  const s = clamp((t - P.at + 20) / 1000, 0, .07), seen = eye.live && eye.zero, K = seen ? [1.9, 1.9, 1.3] : cam ? [1.6, 1.6, 1.3] : [1.7, 1.7, 1.25], at = seen ? eye.fuse.p : P.p, a = Math.hypot(...P.w) * s, k = a > 1e-5 ? Math.sin(a / 2) / Math.hypot(...P.w) : 0;
  const q = qmul([P.w[0] * k, P.w[1] * k, P.w[2] * k, Math.cos(a / 2)], P.q), d = at.map((x, i) => (x + P.v[i] * s) * K[i]);
  const p = [HOME[0] + soft(d[0], 1.05), HOME[1] + soft(d[1], d[1] < 0 ? .36 : .75), HOME[2] + soft(d[2], .75)];
  // mijlocul lamei e mai sus de mână decât mijlocul telefonului, deci o mișcare din încheietură îl duce mai repede
  const r = qrot(q, [0, .09, 0]), w = P.w, v = P.v.map(x => x * 1.25);
  return { p, q, v: [v[0] + w[1] * r[2] - w[2] * r[1], v[1] + w[2] * r[0] - w[0] * r[2], v[2] + w[0] * r[1] - w[1] * r[0]] };
}

// ---------- legătura ----------
const link = window.paletaLink = new ScreenLink({
  pose: onPose,
  join() {
    P = null; lost = 0; if (mouse) { mouse = null; ui.classList.remove("mouse"); saved = null; mode = "lobby"; intro = 0; game.idle(); hush(); }
    if (mode === "lobby") { scene.burst(); scene.flip = 0; sound.play("join"); mode = saved ? "play" : "pick"; ready = 0; lobby(); if (!noEye) eye.open(); }
    if (mode === "play") { paused = true; resume = false; ready = 0; say("Meciul te așteaptă.", "Continuă de pe telefon."); }
    tell(true);
  },
  change() { tell(true); },
  msg(m) {
    if (m.c === "beat") return;
    if (m.c === "start") { cam = !!m.cam; const k = clamp(m.l | 0, 0, 2); if (mode === "play" && saved && saved.level === k && paused) ready = 0; else { level = k; begin(); } }
    else if (m.c === "seek") { if (eye.stream) { eye.search(); say("Întoarce ecranul telefonului spre laptop.", "Ține-l drept, în cadru, nemișcat. Clipește ca să-l găsesc."); } }
    else if (m.c === "noeye") { noEye = true; eye.close("no"); hush(); }
    else if (m.c === "ready") { if (!ready) { ready = now(); if (paused && !intro) pause(false); } }
    else if (m.c === "pause") { if (mode === "play") pause(true); }
    else if (m.c === "resume") pause(false);
    else if (m.c === "menu") { mode = "pick"; saved = null; paused = false; game.idle(); hush(); lobby(); }
    else if (m.c === "cam") cam = !!m.v;
    else if (m.c === "mute") { quiet = !!m.v; sound.mute(quiet); }
    else if (m.c === "center") eye.live && eye.center(), scene.wave(game.reach, [0, 0, 1], .2, .5, .9);
    else if (m.c === "away") link.heard = Math.min(link.heard, now() - 2400);
    tell(true);
  }
});
link.open(code);

// Starea, trimisă telefonului când se schimbă și măcar o dată pe secundă
let sent = "", sentAt = 0;
function tell(force) {
  if (!link.peer) return; const t = now(), g = game;
  const since = g.time - (g.t0 || 0), relax = mode !== "play" || intro || g.phase === "point" || g.phase === "over" && !g.again || g.phase === "serve" && g.turn === 1 || g.phase === "rally" && g.turn === 1 && since > .22;
  const s = { ph: mode === "pick" || mode === "lobby" ? "pick" : paused ? "pause" : !ready ? "wait" : g.phase === "over" ? "over" : "play", sc: g.score, lv: level, r: relax ? 1 : 0, w: g.winner, q: quiet ? 1 : 0, rd: ready ? 1 : 0, cm: eye.state, gl: glow }, key = JSON.stringify(s);
  if (!force && key === sent && t - sentAt < 1000) return; sent = key; sentAt = t; link.send({ s });
}

// ---------- mesaje ----------
let sayTimer;
function say(a, b = "", ms = 0, end) { text($("say1"), a); text($("say2"), b); $("say").className = "on" + (end ? " end" : ""); clearTimeout(sayTimer); if (ms) sayTimer = setTimeout(hush, ms); }
function hush() { $("say").classList.remove("on"); clearTimeout(sayTimer); }
function lobby() {
  const L = $("lobby"), on = mode !== "play"; L.classList.toggle("off", !on); if (!on) return; L.classList.toggle("linked", mode === "pick");
  text($("head"), mode === "pick" ? "Alege nivelul pe telefon." : saved ? "Telefonul s-a deconectat." : "Scanează paleta cu telefonul.");
  if (mode === "pick" && eye.state === "ask") text($("head"), "Dă voie la cameră pe laptop."); text($("lead"), saved ? "Redeschide pagina pe telefon sau scanează din nou. Scorul rămâne." : "De aici încolo, telefonul e paleta ta.");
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
const root = document.documentElement, full = () => { try { document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen().catch(() => {}); } catch (e) {} };
ui.addEventListener("dblclick", e => { if (!mouse && !e.target.closest("button")) full(); });
addEventListener("keydown", e => { sound.wake(); if (e.key === "f" || e.key === "F") full(); else if (e.key === " " && mode === "play") { e.preventDefault(); pause(!paused); tell(true); } else if (e.key === "Escape" && mouse) leaveMouse(); });
let curTimer; function wakeCursor() { ui.classList.toggle("still", !!mouse); clearTimeout(curTimer); curTimer = setTimeout(() => ui.classList.add("still"), 2500); } wakeCursor();
function hint() { const s = !sound.ready && !quiet; text($("hint"), "Click pentru sunet, F pentru ecran complet"); $("hint").classList.toggle("on", s && (mode !== "play" || now() - intro < 9000)); }
sound.wake(); setInterval(hint, 500);
// nimeni nu atinge calculatorul cât joacă, deci ecranul trebuie ținut aprins
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && mode !== "lobby") awake(); });

// ---------- bucla ----------
function resize() { scene.pixel = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.9e6 / (innerWidth * innerHeight))); scene.size(innerWidth, innerHeight); } addEventListener("resize", resize);
let last = 0, slow = 0, count = 0, warm = 0, bad = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016), raw = t - last; last = t;
  // dacă placa video nu ține pasul, scade rezoluția, nu fluiditatea
  if (raw < 1000 && !eye.busy) { slow += raw; count++; if (slow > 1500) { const ms = slow / count; if (warm++) { bad = ms > 110 || ms > 42 && scene.q <= .5 ? bad + 1 : 0; if (bad > 1) scene.flatten(); else if (ms > 21 && scene.q > .5) scene.quality(Math.max(.5, scene.q * .8)); } slow = count = 0; } }
  const T = now();
  // Telefonul a tăcut: întâi pauză, poate revine singur; apoi codul iese din nou în față, iar scorul rămâne
  if (!mouse && mode !== "lobby") {
    if (link.alive) { if (lost) { lost = 0; if (mode === "play" && resume) { resume = false; pause(false); } } }
    else if (!lost) { lost = T; if (mode === "play" && !paused) { resume = true; pause(true); say("Aștept telefonul…"); } }
    else if (T - lost > 5500) { lost = 0; resume = false; if (mode === "pick" || intro) saved = null; mode = "lobby"; paused = false; intro = 0; P = null; link.forget(); scene.qr(grid); scene.held = 0; scene.flip = null; game.idle(); hush(); lobby(); }
  }
  game.exact = !mouse && eye.live; if (mouse) mouse.step(dt);
  const h = mode === "play" || P ? hand(T) : null;
  if (h) game.setPad(h.p, qrot(h.q, [0, 0, -1]), h.v, qrot(h.q, [0, 1, 0]), qrot(h.q, [1, 0, 0]));
  if (mode === "play" && intro && ready && T - Math.max(ready, intro) > (mouse ? 900 : 2200)) { intro = 0; game.start(level); }
  if (mode === "play" && intro && ready && !mouse && T - ready < 1900) say("Mișcă telefonul. Paleta te urmează.");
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
Promise.race([Promise.all([document.fonts.load("900 60px Cifre", "0123456789"), document.fonts.load("850 60px Anybody", "TuBotl")]), new Promise(r => setTimeout(r, 2500))]).finally(() => { scene.score(["Cifre", "Anybody"]); scene.write(0, "0", true); scene.write(1, "0", true); scene.write(2, "", true); scene.qr(grid); resize(); lobby(); window.paleta = { eye, game, scene, sound, get mode() { return mode; } }; requestAnimationFrame(frame); });
