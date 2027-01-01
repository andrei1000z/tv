// Sunetele orașului, făcute pe loc, fără fișiere
import { hiss, ready, tone } from "../sound.js";
export { unlock } from "../sound.js";
const knock = (at, v, f) => { tone(f || 420, at, .07, .3 * v, "triangle", 120); hiss(at, .04, .5 * v, 1900); };
const SOUNDS = {
  turn() { tone(659, 0, .16, .16, "triangle"); tone(880, .1, .28, .16, "triangle"); },
  shake() { for (let i = 0; i < 7; i++) knock(i * .07, .28 + (i % 3) * .1, 700 + (i * 173) % 400); },
  dice() { [[.32, .9], [.56, .7], [.72, .5], [.84, .36], [.92, .26], [.44, .5], [.66, .4], [.79, .3]].forEach(([t, v], i) => knock(t, v, 520 + (i * 97) % 260)); },
  hop(i) { tone(392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][(i || 0) % 12] / 12), 0, .12, .17, "triangle"); hiss(0, .03, .2, 1400); },
  coin() { for (let i = 0; i < 5; i++) { tone(1319, i * .07, .07, .1, "triangle"); tone(1976, i * .07 + .035, .12, .09, "sine"); } },
  cash() { hiss(0, .08, .4, 3200); tone(1568, .06, .1, .16, "triangle"); tone(2093, .15, .42, .17, "triangle"); tone(3136, .15, .3, .06, "sine"); },
  print() { for (let i = 0; i < 4; i++) { hiss(i * .06, .05, .22, 2600); tone(190, i * .06, .045, .06, "square"); } },
  buy() { knock(0, 1, 300); [523, 659, 784].forEach((f, i) => tone(f, .1 + i * .09, .24, .18, "triangle")); },
  hammer() { knock(0, 1.1, 340); knock(.2, 1.1, 340); knock(.48, 1.3, 260); },
  bid(i) { tone(523 * Math.pow(2, Math.min(i || 0, 20) / 12), 0, .1, .18, "square"); tone(1046 * Math.pow(2, Math.min(i || 0, 20) / 12), .05, .12, .1, "triangle"); },
  build() { [0, .13, .26].forEach((t, i) => knock(t, .7 + i * .15, 620 + i * 90)); tone(330, .42, .22, .2, "triangle", 880); hiss(.42, .12, .25, 2400); },
  fall() { hiss(0, .5, .6, 420); tone(220, 0, .5, .25, "sawtooth", 60); },
  luck() { tone(330, 0, .32, .18, "triangle", 990); tone(990, .32, .16, .12, "triangle", 740); },
  good() { [587, 740, 880, 1175].forEach((f, i) => tone(f, i * .08, .22, .16, "triangle")); },
  bad() { [392, 370, 349].forEach((f, i) => tone(f, i * .17, .22, .17, "sawtooth")); tone(311, .51, .6, .18, "sawtooth", 277); },
  metro() { tone(784, 0, .3, .18, "sine"); tone(659, .2, .45, .18, "sine"); hiss(.4, 1.1, .35, 700); },
  check() { tone(1760, 0, .1, .14, "square"); tone(1760, .16, .1, .14, "square"); tone(1760, .32, .3, .14, "square"); },
  pot() { for (let i = 0; i < 10; i++) tone(523 * Math.pow(2, [0, 4, 7, 12][i % 4] / 12 + (i >> 2) / 12 * 2), i * .1, .14, .15, "triangle"); [1047, 1319, 1568].forEach(f => tone(f, 1.05, .8, .12, "triangle")); },
  deal() { tone(523, 0, .14, .16, "triangle"); tone(698, .1, .14, .16, "triangle"); tone(880, .2, .3, .16, "triangle"); },
  offer() { tone(740, 0, .12, .15, "triangle"); tone(988, .12, .2, .15, "triangle"); },
  nudge() { [0, .14, .28].forEach(t => tone(988, t, .1, .16, "triangle")); },
  tick() { tone(1100, 0, .05, .14, "square"); },
  join() { tone(523, 0, .14, .2, "triangle"); tone(784, .09, .2, .2, "triangle"); },
  bust() { [[294, 0, .3], [277, .32, .3], [262, .64, .3], [247, .96, 1]].forEach(([f, t, l]) => { tone(f, t, l, .2, "sawtooth", f * .97); tone(f / 2, t, l, .16, "triangle"); }); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .12, i === 6 ? 1.1 : .2, .2, "triangle")); [262, 330, 392].forEach(f => tone(f, .72, 1.1, .1, "triangle")); }
};
export function play(name, arg) { if (ready()) try { SOUNDS[name](arg); } catch (e) {} }
