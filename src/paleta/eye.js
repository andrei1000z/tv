// Ochiul: camera laptopului. AI-ul găsește corpul, iar de aici se alege mâna cu telefonul și se duce în joc.
// Imaginea nu pleacă din calculator.
import { Body } from "./body.js";
const now = () => performance.now();

export class Eye {
  // hand = paleta; ea știe ceasul telefonului, iar locul mâinii se socotește în clipele lui
  // change() = s-a schimbat starea; frame() = a venit o imagine nouă; file = adresa firului AI
  constructor(video, file, on, hand) { this.video = video; this.file = file; this.on = on; this.state = "off"; this.ai = ""; this.hand = hand; this.fuse = hand.fuse; this.body = new Body(); this.man = null; this.manAt = this.frameAt = -9e9; this.ms = 0; this.fps = 0; }
  // on: camera merge și AI-ul e pornit. live: mâna cu telefonul se vede acum.
  get open() { return this.state === "on" && this.ai === "gata"; }
  get live() { return this.open && this.hand.when(now()) - this.fuse.seen < .5; }
  get person() { return now() - this.manAt < 700; }
  // se pornește din timp, cât oamenii scanează codul
  warm() {
    if (this.ai) return; this.ai = "vine"; try { this.w = new Worker(this.file); } catch (e) { this.ai = "nu"; return; }
    this.w.onerror = () => { if (this.ai === "vine") { this.ai = "nu"; this.on.change(); } };
    this.w.onmessage = e => { const m = e.data; if (m.k === "gata" || m.k === "nu") { this.ai = m.k; if (m.e) console.warn("AI:", m.e); this.on.change(); } else if (m.k === "liber") this.idle = true; else if (m.k === "lumina") this.light = m.v; else if (m.k === "rastoarna") { this.turned = m.v; this.wait = now() + 600; this.on.change(); } else if (m.k === "om") this.take(m); };
    this.w.postMessage({ k: "start" });
  }
  // id = o anumită cameră; fără el, cea din față
  async start(id) {
    if (this.state === "on" || this.state === "ask") return; this.warm(); if (this.ai === "nu" || !navigator.mediaDevices) { this.state = "no"; return this.on.change(); }
    this.state = "ask"; this.on.change();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 30 }, ...(id ? { deviceId: { ideal: id } } : { facingMode: "user" }) } });
      if (this.state !== "ask") return s.getTracks().forEach(t => t.stop());
      this.stream = s; const v = this.video, track = s.getVideoTracks()[0]; v.muted = true; v.playsInline = true; v.srcObject = s; v.play().catch(() => {}); track.onended = () => this.stop("no");
      let direct = false; if (self.MediaStreamTrackProcessor) try { const p = new MediaStreamTrackProcessor({ track }); this.w.postMessage({ k: "flux", flux: p.readable }, [p.readable]); direct = true; } catch (e) {}
      if (!direct) this.feed(v); this.state = "on"; this.id = (track.getSettings ? track.getSettings().deviceId : "") || ""; this.fuse.forget(); this.fuse.center(); navigator.mediaDevices.enumerateDevices().then(L => { this.all = L.filter(d => d.kind === "videoinput").map(d => d.deviceId); }).catch(() => {});
    } catch (e) { this.state = "no"; }
    this.on.change();
  }
  // Browserele fără flux direct: pagina îi dă AI-ului câte o imagine, când e liber
  feed(v) {
    this.idle = true; const tick = async () => { if (!this.stream) return; next(); if (!this.idle || !v.videoWidth || this.ai !== "gata") return; this.idle = false; const t = performance.timeOrigin + now(); try { const f = await createImageBitmap(v); this.w.postMessage({ k: "cadru", f, t }, [f]); } catch (e) { this.idle = true; } }, next = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : setTimeout(() => requestAnimationFrame(tick), 20); next();
  }
  // Laptopul are mai multe camere: trece la următoarea
  async next() { const L = this.all || []; if (L.length < 2 || this.state !== "on") return; const id = L[(L.indexOf(this.id) + 1) % L.length]; this.stop(); await this.start(id); return id; }
  stop(state = "off") { if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; this.video.srcObject = null; this.state = state; this.man = null; this.on.change(); }
  // când telefonul se vede singur cu camera lui, AI-ul poate lucra mai rar
  rest(on) { if (this.w && this.resting !== on) { this.resting = on; this.w.postMessage({ k: "rar", n: on ? 4 : 1 }); } }
  take(m) {
    const t = m.t - performance.timeOrigin; this.ms += (m.ms - this.ms) * .1; if (t > this.frameAt) this.fps += (1000 / Math.max(8, t - this.frameAt) - this.fps) * .1; this.frameAt = t;
    if (this.wait) { if (now() < this.wait) return; this.wait = 0; this.fuse.forget(); this.fuse.center(); } // imaginea tocmai s-a întors: o ia de la capăt
    if (m.l) { const h = this.body.read(m.l, m.w, m.W, m.H); if (h) { this.manAt = now(); this.man = { l: m.l, h }; this.fuse.see(this.hand.when(t), h); } } else this.man = null;
    this.on.frame();
  }
}
