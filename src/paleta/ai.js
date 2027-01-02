// Firul separat al AI-ului: primește imaginile camerei și întoarce punctele de pe corp. Jocul se desenează pe alt fir, deci nu sacadează.
// MediaPipe Pose, Google, Apache 2.0. Totul se încarcă de lângă joc, iar imaginile nu pleacă din calculator.
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
// Biblioteca ar trimite la Google statistici despre cât de repede merge. De aici nu pleacă nimic: merg doar cererile spre fișierele jocului.
const real = self.fetch; self.fetch = (u, o) => new URL(typeof u === "string" ? u : u.url || u.href, self.location.href).origin === self.location.origin ? real.call(self, u, o) : Promise.reject(new TypeError("oprit"));
const DIR = new URL("ai", self.location.href).href, now = () => performance.timeOrigin + performance.now();
let set, man = null, kind = "", every = 1, n = 0, off = Infinity, cost = 0, count = 0, last = 0, swapping = false;
// Plase de siguranță: pad = imaginea trecută întâi printr-o pânză (unele plăci video n-o dau bine direct), turned = camera e cu susul în jos
let pad = null, soft = false, turned = false, empty = 0, fails = 0, over = 0;
function view(f) {
  if (!soft && !turned) return f; const W = 640, H = Math.round(W * (f.displayHeight || f.height) / (f.displayWidth || f.width)); if (!pad || pad.canvas.height !== H) pad = new OffscreenCanvas(W, H).getContext("2d");
  turned ? pad.setTransform(-1, 0, 0, -1, W, H) : pad.setTransform(1, 0, 0, 1, 0, 0); pad.drawImage(f, 0, 0, W, H); return pad.canvas;
}

async function load(k) {
  set = set || await FilesetResolver.forVisionTasks(DIR);
  const m = await PoseLandmarker.createFromOptions(set, { baseOptions: { modelAssetPath: `${DIR}/pose_landmarker_${k}.task`, delegate: "CPU" }, runningMode: "VIDEO", numPoses: 1 });
  // prima imagine durează mult; o dau pe una goală, ca jocul să nu aștepte
  const c = new OffscreenCanvas(64, 36); c.getContext("2d").fillRect(0, 0, 64, 36); m.detectForVideo(c, 1); return m;
}
async function start() { for (const k of ["full", "lite"]) try { man = await load(k); kind = k; return postMessage({ k: "gata" }); } catch (e) { if (k === "lite") postMessage({ k: "nu", e: String(e && e.message || e) }); } }

// Cât de luminoasă e camera (0–1), ca să-i putem spune omului să aprindă lumina
let lamp = null, turns = 0;
function light(f) {
  if (turns++ % 30) return;
  try { lamp = lamp || new OffscreenCanvas(16, 9).getContext("2d", { willReadFrequently: true }); lamp.drawImage(f, 0, 0, 16, 9); const d = lamp.getImageData(0, 0, 16, 9).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; postMessage({ k: "lumina", v: s / d.length * 4 / 255 }); } catch (e) {}
}
// t = clipa imaginii, în milisecunde de ceas
function look(f, t) {
  light(f); if (!man || ++n % every) return; const a = performance.now(); last = Math.max(last + 1, Math.round(t - performance.timeOrigin) + 10); let r; try { r = man.detectForVideo(view(f), last); fails = 0; } catch (e) { if (++fails > 2) soft = true; return; }
  const ms = performance.now() - a, l = r.landmarks[0], w = r.worldLandmarks[0]; if (!l || !w) { if (++empty % 75 === 0) soft = !soft; return postMessage({ k: "om", t, ms }); } empty = 0;
  // nasul sub umeri, cadru după cadru: imaginea e răsturnată
  over = l[0].y > (l[11].y + l[12].y) / 2 + .04 ? over + 1 : 0; if (over > 12) { over = 0; turned = !turned; postMessage({ k: "rastoarna", v: turned }); }
  const L = new Float32Array(132), W = new Float32Array(99); for (let i = 0; i < 33; i++) { const p = l[i], q = w[i]; L[i * 4] = p.x; L[i * 4 + 1] = p.y; L[i * 4 + 2] = p.z; L[i * 4 + 3] = p.visibility == null ? 1 : p.visibility; W[i * 3] = q.x; W[i * 3 + 1] = q.y; W[i * 3 + 2] = q.z; }
  postMessage({ k: "om", t, ms, l: L, w: W, W: f.displayWidth || f.width, H: f.displayHeight || f.height }, [L.buffer, W.buffer]);
  // calculator mai lent: trece pe modelul mic
  if (kind === "full" && !swapping) { cost += ms; if (++count >= 25) { if (cost / count > 55) { swapping = true; load("lite").then(m => { const o = man; man = m; kind = "lite"; o.close(); }).catch(() => {}); } cost = count = 0; } }
}
// imaginile vin direct de la cameră aici, fără să treacă prin pagină; cât AI-ul lucrează, rămâne doar cea mai nouă
async function pump(reader) {
  for (;;) {
    const { value: f, done } = await reader.read(); if (done || !f) return;
    const at = now(), ts = f.timestamp / 1000; off = Math.abs(at - ts - off) > 1000 ? at - ts : Math.min(off + .05, at - ts); try { look(f, ts + off); } finally { f.close(); }
  }
}
onmessage = e => {
  const m = e.data; if (m.k === "start") start();
  else if (m.k === "flux") { off = Infinity; pump(m.flux.getReader()); }
  else if (m.k === "cadru") { try { look(m.f, m.t); } finally { m.f.close(); } postMessage({ k: "liber" }); }
  else if (m.k === "rar") every = m.n;
};
