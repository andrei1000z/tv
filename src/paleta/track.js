// Găsirea telefonului în imagine. Doar calcule pe pixeli, fără cameră și fără pagină, ca să poată fi testate singure.
// Portocaliul e primul; dacă în cameră e deja ceva portocaliu, se ia altă culoare.
export const GLOWS = [["#ff5a00", [255, 90, 0]], ["#ff00c8", [255, 0, 200]], ["#00ff3c", [0, 255, 60]], ["#0050ff", [0, 80, 255]]];

// Cea mai bună pată dintr-o mască; bucățile apropiate (despărțite de un deget) se socotesc una
export function blobs(mask, w, h, min = 8) {
  const seen = new Uint8Array(mask.length), out = [], stack = [];
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue; let n = 0, sx = 0, sy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; stack.push(s); seen[s] = 1;
    while (stack.length) { const i = stack.pop(), x = i % w, y = (i / w) | 0; n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; const go = j => { if (mask[j] && !seen[j]) { seen[j] = 1; stack.push(j); } }; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (y) go(i - w); if (y < h - 1) go(i + w); }
    if (n >= min) out.push({ n, x: sx / n, y: sy / n, x0, x1, y0, y1 });
  }
  return out.sort((a, b) => b.n - a.n);
}
const join = (a, L) => { for (const b of L) { if (b === a) continue; const r = Math.max(a.x1 - a.x0, a.y1 - a.y0) * .5 + 3; if (b.x1 > a.x0 - r && b.x0 < a.x1 + r && b.y1 > a.y0 - r && b.y0 < a.y1 + r && b.n > a.n * .08) { const n = a.n + b.n; a = { n, x: (a.x * a.n + b.x * b.n) / n, y: (a.y * a.n + b.y * b.n) / n, x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) }; } } return a; };

// Câți pixeli din cameră seamănă deja cu fiecare culoare
export function pickGlow(px) {
  const hit = GLOWS.map(() => 0);
  for (let i = 0; i < px.length; i += 16) { const r = px[i], g = px[i + 1], b = px[i + 2], m = (r + g + b) / 3, a = [r - m, g - m, b - m], l = Math.hypot(...a); if (l < 45) continue; GLOWS.forEach(([, c], k) => { const q = (c[0] + c[1] + c[2]) / 3, d = [c[0] - q, c[1] - q, c[2] - q]; if ((a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / l / Math.hypot(...d) > .93) hit[k]++; }); }
  const lim = px.length / 16 * .004; let best = hit.findIndex(n => n < lim); if (best < 0) best = hit.indexOf(Math.min(...hit)); return best;
}
// Telefonul a clipit: ce s-a colorat între cele două cadre e el
export function flash(off, on, k, w, h) {
  const c = GLOWS[k][1], q = (c[0] + c[1] + c[2]) / 3, l = Math.hypot(c[0] - q, c[1] - q, c[2] - q), d = c.map(v => (v - q) / l), mask = new Uint8Array(w * h), S = new Float32Array(w * h);
  for (let i = 0, j = 0; j < mask.length; i += 4, j++) { const s = S[j] = (on[i] - off[i]) * d[0] + (on[i + 1] - off[i + 1]) * d[1] + (on[i + 2] - off[i + 2]) * d[2]; mask[j] = s > 26 ? 1 : 0; }
  const L = blobs(mask, w, h, 12); if (!L.length) return null; const b = join(L[0], L);
  // miezul petei, fără aureola din jur: din el se învață culoarea
  const in_ = []; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const j = y * w + x; if (mask[j]) in_.push(S[j]); } in_.sort((a, c) => a - c); const lim = in_[Math.floor(in_.length * .8)] * .6, core = new Uint8Array(w * h);
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const j = y * w + x; if (S[j] > lim) core[j] = 1; } return { ...b, mask: core };
}
// Cum arată culoarea prin camera asta, în lumina asta
export function learn(px, mask, b, w) {
  let n = 0, R = 0, G = 0, Y = 0, RR = 0, GG = 0; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { const j = y * w + x; if (!mask[j]) continue; const i = j * 4, s = px[i] + px[i + 1] + px[i + 2] + 1, r = px[i] / s, g = px[i + 1] / s; n++; R += r; G += g; Y += s; RR += r * r; GG += g * g; }
  R /= n; G /= n; return { r: R, g: G, y: Y / n, vr: Math.min(.005, Math.max(.0008, RR / n - R * R) * 1.5), vg: Math.min(.005, Math.max(.0008, GG / n - G * G) * 1.5), r0: R, g0: G, y0: Y / n };
}
// Modelul se probează pe imaginea cu telefonul stins: dacă găsește ceva acolo, se strânge
export function tighten(px, M) {
  for (let k = 0; k < 8; k++) { let n = 0; for (let i = 0; i < px.length; i += 8) if (like(px, i, M)) n++; if (n < px.length / 8 * .002) return true; M.vr *= .7; M.vg *= .7; } return false;
}
const like = (px, i, M) => { const s = px[i] + px[i + 1] + px[i + 2] + 1; if (s < M.y * .3) return false; const r = px[i] / s - M.r, g = px[i + 1] / s - M.g; return r * r / M.vr + g * g / M.vg < 8; };
// near = unde îl așteptăm (din senzori), ca alt obiect colorat să nu-l fure
export function find(px, w, h, M, near) {
  const mask = new Uint8Array(w * h);
  for (let i = 0, j = 0; j < mask.length; i += 4, j++) if (like(px, i, M)) mask[j] = 1;
  const L = blobs(mask, w, h); if (!L.length) return null; let best = null, top = 0;
  for (const b of L.slice(0, 12)) { if (near && b.n > near.n * 5) continue; const d = near ? Math.hypot(b.x - near.x, b.y - near.y) / w : 0, fit = near ? Math.min(b.n, near.n * 1.6) / near.n : b.n, s = fit * Math.exp(-((d / .2) ** 2)); if (s > top) { top = s; best = b; } }
  if (!best || near && top < .04) return null; best = { ...join(best, L) };
  // culoarea se schimbă încet cu lumina; modelul merge după ea
  if (best.n > 30 && (!near || best.n < near.n * 2)) { const N = learn(px, mask, best, w), c = (v, o, d) => Math.max(o - d, Math.min(o + d, v)); M.r = c(M.r + (N.r - M.r) * .02, M.r0, .05); M.g = c(M.g + (N.g - M.g) * .02, M.g0, .05); M.y = c(M.y + (N.y - M.y) * .02, M.y0, M.y0 * .4); }
  best.cut = best.x0 < 2 || best.y0 < 2 || best.x1 > w - 3 || best.y1 > h - 3; return best;
}
