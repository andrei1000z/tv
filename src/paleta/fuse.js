// Camera știe unde e telefonul, dar cu întârziere și de 30 de ori pe secundă. Senzorii știu imediat cum se mișcă, dar alunecă.
// Aici senzorii duc paleta, iar camera o ține la locul ei, comparată cu locul de la momentul imaginii.
export class Fuse {
  constructor() { this.lag = .08; this.err = new Float64Array(20); this.reset(); }
  reset() { this.S = [0, 0, 0]; this.O = [0, 0, 0]; this.B = [0, 0, 0]; this.H = []; this.C = []; this.t = 0; this.seen = -9; this.far = 0; }
  get p() { return this.S.map((s, i) => s + this.O[i]); }
  push(t, v) {
    const dt = this.t ? Math.min(.1, t - this.t) : 0; if (dt < 0) return; this.t = t; const blind = t - this.seen;
    for (let i = 0; i < 3; i++) { this.S[i] += v[i] * dt * (blind > .5 ? Math.exp(-(blind - .5) * 3) : 1); if (blind < .25) this.O[i] += this.B[i] * dt; }
    this.H.push([t, this.S.slice()]); while (t - this.H[0][0] > .7) this.H.shift();
  }
  at(t) { const H = this.H; if (!H.length) return this.S; let i = H.length - 1; while (i > 0 && H[i][0] > t) i--; const a = H[i], b = H[i + 1]; if (!b || t <= a[0]) return a[1]; const k = (t - a[0]) / (b[0] - a[0]); return a[1].map((v, j) => v + (b[1][j] - v) * k); }
  // m = locul văzut; sure = [x, y, z], cât de sigur pe fiecare axă (0–1)
  measure(t, m, sure) {
    const C = this.C, old = C.find(c => t - c[0] < .13);
    // întârzierea camerei se află singură: la care mișcarea văzută seamănă cel mai bine cu cea simțită
    if (old && t - old[0] > .06 && sure[0] > .5) {
      const dx = m[0] - old[1][0], dy = m[1] - old[1][1]; if (Math.hypot(dx, dy) > .035) { let k = 0; for (let i = 0; i < 20; i++) { const a = this.at(t - i * .01), b = this.at(old[0] - i * .01); this.err[i] = this.err[i] * .97 + Math.hypot(a[0] - b[0] - dx, a[1] - b[1] - dy); if (this.err[i] < this.err[k]) k = i; } this.lag += (k * .01 - this.lag) * .04; }
    }
    C.push([t, m]); while (t - C[0][0] > .3) C.shift();
    const s = this.at(t - this.lag), e = m.map((c, i) => c - s[i] - this.O[i]), d = Math.hypot(e[0], e[1]), back = t - this.seen > .4; this.seen = t;
    this.far = d > .3 ? this.far + 1 : 0;
    if (back || this.far > 4) { for (let i = 0; i < 3; i++) if (sure[i] > .05) this.O[i] += e[i] * (back ? .6 : 1); this.B = [0, 0, 0]; this.far = 0; return; }
    for (let i = 0; i < 3; i++) { this.O[i] += e[i] * .42 * sure[i]; this.B[i] = Math.max(-.8, Math.min(.8, this.B[i] * .98 + e[i] * 1.6 * sure[i])); }
  }
}
