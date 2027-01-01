// Sunetele televizorului, făcute pe loc, fără fișiere. Pornesc abia după prima apăsare pe telecomandă (așa cer browserele).
let ctx = null, out = null;
export function unlock() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  if (!ctx) {
    ctx = new A();
    out = ctx.createGain(); out.gain.value = 1.4; out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}
export const ready = () => ctx && ctx.state === "running";
export function tone(f, at, len, vol, type, to) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .03);
}
export function hiss(at, len, vol, freq) {
  const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(out); s.start(ctx.currentTime + at);
}
const SOUNDS = {
  land() { hiss(0, .09, .5, 1500); tone(170, 0, .1, .35, "sine", 90); },
  flip() { hiss(0, .07, .4, 2600); },
  join() { tone(523, 0, .14, .22, "triangle"); tone(784, .09, .2, .22, "triangle"); },
  ask() { tone(392, 0, .16, .2, "triangle"); tone(523, .12, .16, .2, "triangle"); tone(659, .24, .3, .2, "triangle"); },
  vote() { tone(880, 0, .07, .12, "sine"); },
  tick() { tone(1100, 0, .05, .16, "square"); },
  safe() { hiss(0, .07, .35, 2200); tone(330, .02, .12, .14, "triangle"); },
  // Bum-bum. Notele de sus sunt pentru televizoarele cu difuzoare mici, care nu au bas.
  beat() { [[0, 1], [.19, .62]].forEach(([at, v]) => { tone(150, at, .3, .4 * v, "sine", 44); tone(230, at, .12, .2 * v, "triangle", 90); }); },
  wrong() { tone(130, 0, .8, .26, "sine", 36); tone(311, 0, .5, .3, "sawtooth", 294); tone(392, 0, .5, .2, "triangle"); tone(622, .16, .7, .24, "triangle", 587); hiss(0, .5, .35, 500); },
  more(i) { tone(330 * Math.pow(2, Math.min(i, 14) / 12), 0, .22, .26, "triangle"); hiss(0, .06, .3, 2400); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, i === 3 ? .9 : .22, .24, "triangle")); }
};
export function play(name, arg) { if (ready()) try { SOUNDS[name](arg); } catch (e) {} }
