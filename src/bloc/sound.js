// Sunetele orașului, făcute pe loc, fără fișiere
import { hiss, ready, tone } from "../sound.js";
export { unlock } from "../sound.js";
const knock = (at, v, f) => { tone(f || 420, at, .07, .3 * v, "triangle", 120); hiss(at, .04, .5 * v, 1900); };
const chord = (fs, at, d, v) => fs.forEach(f => tone(f, at, d, v, "triangle"));
const SOUNDS = {
  turn() { tone(659, 0, .16, .16, "triangle"); tone(880, .1, .28, .16, "triangle"); },
  dice() { [[.3, .9], [.54, .7], [.7, .5], [.82, .36], [.9, .26], [.42, .5], [.64, .4], [.77, .3]].forEach(([t, v], i) => knock(t, v, 520 + (i * 97) % 260)); },
  double() { chord([784, 988, 1175], 0, .2, .1); chord([988, 1175, 1568], .14, .42, .1); },
  hop(i) { tone(392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][(i || 0) % 12] / 12), 0, .12, .17, "triangle"); hiss(0, .03, .2, 1400); },
  coin() { for (let i = 0; i < 5; i++) { tone(1319, i * .07, .07, .1, "triangle"); tone(1976, i * .07 + .035, .12, .09, "sine"); } },
  notes() { for (let i = 0; i < 6; i++) hiss(i * .075, .05, .34, 2600 + i * 180); },
  cash() { hiss(0, .08, .4, 3200); tone(1568, .06, .1, .16, "triangle"); tone(2093, .15, .42, .17, "triangle"); tone(3136, .15, .3, .06, "sine"); },
  print() { for (let i = 0; i < 4; i++) { hiss(i * .06, .05, .22, 2600); tone(190, i * .06, .045, .06, "square"); } },
  stamp() { knock(0, 1.3, 210); hiss(.02, .12, .4, 500); }, buy() { chord([523], .1, .24, .18); chord([659], .19, .24, .18); chord([784], .28, .34, .18); },
  hammer() { knock(0, 1.1, 340); knock(.2, 1.1, 340); knock(.48, 1.3, 260); },
  bid(i) { tone(523 * Math.pow(2, Math.min(i || 0, 20) / 12), 0, .1, .18, "square"); tone(1046 * Math.pow(2, Math.min(i || 0, 20) / 12), .05, .12, .1, "triangle"); },
  build() { [0, .13, .26].forEach((t, i) => knock(t, .7 + i * .15, 620 + i * 90)); tone(330, .42, .22, .2, "triangle", 880); hiss(.42, .12, .25, 2400); },
  hotel() { [0, .1, .2, .3].forEach((t, i) => knock(t, .6 + i * .15, 560 + i * 90)); chord([523, 659, 784], .5, .18, .13); chord([523, 659, 784], .7, .18, .13); chord([698, 880, 1047], .9, .7, .13); },
  set() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .2, .17, "triangle")); chord([784, 988, 1319], .42, .7, .12); },
  fall() { hiss(0, .5, .6, 420); tone(220, 0, .5, .25, "sawtooth", 60); },
  card() { hiss(0, .16, .3, 1500); tone(440, .14, .16, .14, "triangle", 880); tone(1175, .5, .3, .13, "triangle"); },
  good() { [587, 740, 880, 1175].forEach((f, i) => tone(f, i * .08, .22, .16, "triangle")); },
  bad() { [392, 370, 349].forEach((f, i) => tone(f, i * .17, .22, .17, "sawtooth")); tone(311, .51, .6, .18, "sawtooth", 277); },
  siren() { for (let i = 0; i < 3; i++) { tone(880, i * .44, .22, .13, "square"); tone(660, i * .44 + .22, .22, .13, "square"); } },
  door() { knock(0, 1.3, 180); tone(150, 0, .5, .26, "square", 90); hiss(.02, .3, .5, 800); tone(2100, .03, .35, .06, "triangle", 1500); },
  gara() { chord([311, 392, 466], 0, .28, .1); chord([311, 392, 466], .36, .6, .1); hiss(0, .9, .16, 900); }, metrou() { tone(784, 0, .3, .18, "sine"); tone(659, .22, .45, .18, "sine"); hiss(.5, .9, .3, 700); },
  tramvai() { [0, .16, .5, .66].forEach(t => { tone(1865, t, .22, .13, "triangle"); tone(2794, t, .12, .06, "sine"); }); }, aeroport() { [659, 831, 988, 1319].forEach((f, i) => tone(f, i * .2, .5, .14, "sine")); hiss(.9, 1.2, .3, 500); },
  pot() { for (let i = 0; i < 10; i++) tone(523 * Math.pow(2, [0, 4, 7, 12][i % 4] / 12 + (i >> 2) / 12 * 2), i * .1, .14, .15, "triangle"); [1047, 1319, 1568].forEach(f => tone(f, 1.05, .8, .12, "triangle")); },
  deal() { tone(523, 0, .14, .16, "triangle"); tone(698, .1, .14, .16, "triangle"); tone(880, .2, .3, .16, "triangle"); }, offer() { tone(740, 0, .12, .15, "triangle"); tone(988, .12, .2, .15, "triangle"); },
  nudge() { [0, .14, .28].forEach(t => tone(988, t, .1, .16, "triangle")); }, tick() { tone(1100, 0, .05, .14, "square"); }, join() { tone(523, 0, .14, .2, "triangle"); tone(784, .09, .2, .2, "triangle"); },
  bust() { [[294, 0, .3], [277, .32, .3], [262, .64, .3], [247, .96, 1]].forEach(([f, t, l]) => { tone(f, t, l, .2, "sawtooth", f * .97); tone(f / 2, t, l, .16, "triangle"); }); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .12, i === 6 ? 1.1 : .2, .2, "triangle")); [262, 330, 392].forEach(f => tone(f, .72, 1.1, .1, "triangle")); },
  // galeria: aplauze, huiduieli, tobe, fluierat
  noise(k) { if (k === 0) for (let i = 0; i < 26; i++) hiss(i * .05 + (i * 37 % 10) / 400, .03, .2 + (i * 13 % 10) / 50, 1300 + (i * 211) % 1100); else if (k === 1) { tone(196, 0, .9, .2, "sawtooth", 130); tone(147, .05, .9, .16, "sawtooth", 98); } else if (k === 2) { for (let i = 0; i < 16; i++) hiss(i * .055, .05, .12 + i * .02, 320); knock(.95, 1.3, 220); tone(1568, .95, .5, .08, "triangle"); } else { tone(1400, 0, .22, .16, "sine", 2300); tone(1700, .3, .5, .16, "sine", 1100); } }
};
export function play(name, arg) { if (ready()) try { SOUNDS[name](arg); } catch (e) {} }
