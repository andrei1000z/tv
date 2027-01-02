// Din punctele de pe corp (MediaPipe Pose), mâinile în metri. Oglinda nu se socotește aici: x e dreapta jucătorului doar dacă imaginea e dreaptă.
// l = punctele în imagine, n × [x, y, z, cât de sigur], între 0 și 1; w = aceleași puncte în metri, n × [x, y, z], cum și le închipuie modelul
const PAIRS = [[11, 12], [11, 23], [12, 24], [11, 13], [12, 14], [23, 24]], HAND = [[15, 17, 19, 21], [16, 18, 20, 22]], SHARE = [.5, .25, .25, 0], out = .08; // out: cât poate ieși mâna din cadru până să n-o mai cred
export class Body {
  constructor() { this.scale = 0; }
  read(l, w, W, H) {
    let a = 0, b = 0; for (const [i, j] of PAIRS) { if (l[i * 4 + 3] < .5 || l[j * 4 + 3] < .5) continue; const p = Math.hypot((l[i * 4] - l[j * 4]) * W, (l[i * 4 + 1] - l[j * 4 + 1]) * H), m = Math.hypot(w[i * 3] - w[j * 3], w[i * 3 + 1] - w[j * 3 + 1]); a += p * m; b += p * p; }
    if (!b) return null; const s = a / b, mid = (w[35] + w[38]) / 2, Z = (this.scale = this.scale ? this.scale + (s - this.scale) * .03 : s) * .77 * W; this.far = Z;
    // mâna întinsă spre cameră pare mai mare și mai departe de mijloc; adâncimea din model scoate efectul ăsta
    return HAND.map(I => { let x = 0, y = 0, z = 0, v = 0; I.forEach((i, k) => { x += l[i * 4] * SHARE[k]; y += l[i * 4 + 1] * SHARE[k]; z += w[i * 3 + 2] * SHARE[k]; v += l[i * 4 + 3] * SHARE[k]; }); const near = Math.max(.35, 1 + (z - mid) / Z) * this.scale; return { x: -(x - .5) * W * near, y: -(y - .5) * H * near, u: x, v: y, ok: v > .35 && x > -out && x < 1 + out && y > -out && y < 1 + out, w: x < 0 || x > 1 || y < 0 || y > 1 ? .3 : v > .8 ? 1 : .6 }; });
  }
}
