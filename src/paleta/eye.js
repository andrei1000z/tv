// Ochiul: camera laptopului. Telefonul luminează cu ecranul spre ea; aici îl căutăm, îl învățăm și îl urmărim.
// Imaginea nu pleacă din calculator.
import { find, flash, GLOWS, learn, pickGlow, tighten } from "./track.js";
import { Fuse } from "./fuse.js";
import { qrot } from "./pose.js";
const W = 320, TILT = 12 * Math.PI / 180, FOCAL = .74, SIDE = Math.sqrt(.068 * .145), AI = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14", MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export class Eye {
  // glow(culoare) = ce culoare să aprindă telefonul; lock() = l-am găsit; turn() = cum e întors acum
  constructor(on) { this.on = on; this.state = "off"; this.fuse = new Fuse(); this.c = document.createElement("canvas"); this.x = this.c.getContext("2d", { willReadFrequently: true }); this.dot = null; this.gap = null; }
  get live() { return this.state === "track"; }
  get lost() { return performance.now() / 1000 - this.fuse.seen; }
  async open() {
    if (this.state !== "off") return; this.state = "ask"; this.on.change();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 }, facingMode: "user" } });
      if (this.state !== "ask") return s.getTracks().forEach(t => t.stop());
      const v = this.v = document.createElement("video"); v.muted = true; v.playsInline = true; v.srcObject = s; await v.play(); this.stream = s; s.getTracks()[0].onended = () => this.close("no");
      this.h = this.c.height = Math.round(W * v.videoHeight / v.videoWidth); this.c.width = W; this.state = "ready"; this.on.change(); this.loop(); this.brain();
    } catch (e) { this.state = "no"; this.on.change(); }
  }
  close(state = "off") { if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; this.state = state; this.on.change(); }
  search() { if (!this.stream) return; this.state = "search"; this.step = 0; this.stepAt = performance.now(); this.hits = 0; this.pick = -1; this.dot = null; this.on.glow("#000000"); this.on.change(); }
  loop() {
    const v = this.v, tick = (now, meta) => { if (!this.stream) return; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : setTimeout(() => requestAnimationFrame(tick), 20); const t = meta && meta.captureTime > 0 && Math.abs(meta.captureTime - performance.now()) < 500 ? meta.captureTime : performance.now(); try { this.frame(t / 1000); } catch (e) {} };
    v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
  }
  frame(t) {
    if (this.state !== "search" && this.state !== "track") return;
    this.x.drawImage(this.v, 0, 0, W, this.h); const px = this.x.getImageData(0, 0, W, this.h).data;
    this.state === "search" ? this.seek(px) : this.follow(px, t); this.on.frame();
  }
  // stins, aprins, stins, aprins: de două ori în același loc înseamnă că e telefonul, nu altceva care se mișcă
  seek(px) {
    if (performance.now() - this.stepAt < 420) return;
    if (this.step % 2 === 0) { this.dark = px; if (this.pick < 0) this.pick = pickGlow(px); this.on.glow(GLOWS[this.pick][0]); }
    else {
      const b = flash(this.dark, px, this.pick, W, this.h), ok = b && b.n < W * this.h * .3, near = ok && this.last && Math.hypot(b.x - this.last.x, b.y - this.last.y) < W * .12;
      this.hits = ok ? near ? this.hits + 1 : 1 : 0; this.last = ok ? b : null; this.dot = this.last; this.misses = ok ? 0 : (this.misses || 0) + 1; if (this.misses > 2) { this.misses = 0; this.pick = (this.pick + 1) % GLOWS.length; }
      if (this.hits >= 2) this.M = learn(px, b.mask, b, W); if (this.hits >= 2 && !tighten(this.dark, this.M)) { this.hits = 0; this.last = null; this.pick = (this.pick + 1) % GLOWS.length; }
      if (this.hits >= 2) { this.size0 = find(px, W, this.h, this.M, null); if (!this.size0) { this.hits = 0; } else b.n = this.size0.n; }
      if (this.hits >= 2) { this.state = "track"; this.fuse.reset(); this.zero = this.was = this.Z = null; this.size = b.n; this.on.change(); this.on.lock(); return; }
      this.on.glow("#000000");
    }
    this.step++; this.stepAt = performance.now();
  }
  // din pixeli în metri: mărimea petei și unghiul știut din giroscop dau distanța
  place(x, y, n) {
    const q = this.on.turn(), f = W * FOCAL; let Z = this.Z || 1.3;
    if (n) { const a = qrot(q, [0, 0, -1]), u = [(x - W / 2) / f, (y - this.h / 2) / f], l = Math.hypot(u[0], u[1], 1), face = Math.abs(u[0] * a[0] + u[1] * a[1] - a[2]) / l; if (face > .35) { const z = Math.max(.35, Math.min(4, f * SIDE * Math.sqrt(face / n))); this.Z = Z = this.Z ? Z + (z - Z) * .5 : z; } }
    const X = -(x - W / 2) / f * Z, Y = -(y - this.h / 2) / f * Z; return [X, Y * Math.cos(TILT) + Z * Math.sin(TILT), Z * Math.cos(TILT) - Y * Math.sin(TILT)];
  }
  guess() { if (!this.zero || !this.was) return null; const p = this.fuse.p, f = W * FOCAL / (this.Z || 1.3); return { x: this.was.x - (p[0] - this.was.p[0]) * f, y: this.was.y - (p[1] - this.was.p[1]) * f, n: Math.max(20, this.size) }; }
  follow(px, t) {
    const lost = performance.now() / 1000 - (this.sawAt || 0), b = find(px, W, this.h, this.M, lost < .6 ? this.guess() : null);
    if (b && b.n > this.size * .06 && (lost < .6 || b.n > this.size * .15 && b.n < this.size * 4)) {
      this.sawAt = performance.now() / 1000; this.size += (b.n - this.size) * .15; const m = this.place(b.x, b.y, b.cut ? 0 : b.n); if (!this.zero) { this.zero = m; this.fuse.seen = -9; } this.feed(t, m, b.cut ? [.5, .5, 0] : [1, 1, .22]); this.was = { x: b.x, y: b.y, p: this.fuse.p }; this.dot = b;
      if (this.hands && (this.n = (this.n || 0) + 1) % 20 === 0) { const g = this.grab(b); if (g) this.gap = [b.x - g[0], b.y - g[1]]; }
    } else { const g = this.hands && this.gap && lost > .07 && this.grab(this.guess()); this.dot = null; if (g) { const x = g[0] + this.gap[0], y = g[1] + this.gap[1]; this.dot = { x, y, n: this.size, hand: true }; this.feed(t, this.place(x, y, 0), [.35, .35, 0]); this.was = { x, y, p: this.fuse.p }; } }
  }
  feed(t, m, sure) { this.fuse.measure(t, m.map((v, i) => v - this.zero[i]), sure); }
  center() { this.zero = null; this.fuse.reset(); }
  // AI-ul de mâini (MediaPipe): preia când ecranul telefonului nu se mai vede. Dacă nu se încarcă, jocul merge și fără.
  async brain() { this.busy = true; try { const m = await import(AI + "/vision_bundle.mjs"), set = await m.FilesetResolver.forVisionTasks(AI + "/wasm"); this.hands = await m.HandLandmarker.createFromOptions(set, { baseOptions: { modelAssetPath: MODEL, delegate: "GPU" }, runningMode: "VIDEO", numHands: 2, minHandDetectionConfidence: .4, minTrackingConfidence: .4 }); } catch (e) { this.hands = null; } setTimeout(() => { this.busy = false; }, 3000); }
  grab(near) {
    let r; try { r = this.hands.detectForVideo(this.v, performance.now()); } catch (e) { this.hands = null; return null; } let best = null, d0 = W * .3;
    for (const L of r.landmarks || []) { const x = (L[0].x + L[5].x + L[17].x) / 3 * W, y = (L[0].y + L[5].y + L[17].y) / 3 * this.h, d = near ? Math.hypot(x - near.x, y - near.y) : 0; if (d < d0) { d0 = d; best = [x, y]; } } return best;
  }
}
