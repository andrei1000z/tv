// Sunetele, calculate pe loc: fiecare e o sumă de vibrații care se sting, plus puțin zgomot la impact.
// Schimbul lung devine melodie: fiecare lovitură cântă nota următoare.
const RATE = 44100;
function strike({ modes, noise = 0, hush = .002, secs = .25, soft = 0 }) {
  const n = Math.floor(RATE * secs), out = new Float32Array(n); let low = 0, seed = 1;
  for (let i = 0; i < n; i++) {
    const t = i / RATE; let v = 0;
    for (const [f, d, a] of modes) v += a * Math.sin(6.28318 * f * t) * Math.exp(-t / d);
    seed = (seed * 16807) % 2147483647; const w = seed / 1073741823.5 - 1; low += (w - low) * (soft || 1);
    out[i] = (v + noise * low * Math.exp(-t / hush)) * Math.min(1, t / .0004) * Math.min(1, (n - i) / 400);
  }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) out[i] /= top || 1; return out;
}
const RECIPES = {
  // paleta: lemn plin și burete; masa: mai sec și mai subțire; podeaua: înfundat
  pad: { modes: [[415, .020, .55], [930, .016, 1], [1480, .010, .6], [2650, .005, .35], [5200, .002, .25]], noise: .5, hush: .0016, secs: .16 },
  bot: { modes: [[360, .022, .55], [820, .017, 1], [1310, .010, .55], [2300, .005, .3], [4600, .002, .2]], noise: .45, hush: .0016, secs: .16 },
  smash: { modes: [[165, .05, .9], [390, .03, .8], [900, .020, 1], [1450, .012, .7], [2600, .006, .5], [5200, .003, .4]], noise: .9, hush: .004, secs: .3 },
  table: { modes: [[690, .012, .5], [1720, .011, 1], [2540, .008, .7], [4100, .004, .4], [7300, .0016, .3]], noise: .3, hush: .001, secs: .12 },
  floor: { modes: [[240, .018, .9], [610, .012, 1], [1250, .006, .5]], noise: .25, hush: .0014, secs: .12, soft: .4 },
  net: { modes: [[150, .05, .5], [330, .03, .3]], noise: 1, hush: .035, secs: .28, soft: .12 }
};
// lamelă de lemn: nota, apoi armonicile ei a patra și a zecea, care se sting repede
const note = f => strike({ modes: [[f, .34, 1], [f * 2, .1, .1], [f * 3.98, .09, .32], [f * 9.6, .025, .12]], noise: .1, hush: .001, secs: 1.1 });
const SCALE = [0, 2, 4, 7, 9], TUNE = [0, 2, 4, 3, 5, 4, 2, 1, 3, 5, 7, 6, 5, 7, 8, 9];
const pitch = (k, root) => root * 2 ** ((SCALE[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5)) / 12);

export class Sound {
  constructor() { this.on = true; this.bank = {}; this.root = 293.66; }
  // Browserul dă voie la sunet abia după o atingere, un click sau o tastă. Orice ar păți sunetul, jocul merge mai departe.
  wake() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A || this.broken) return;
    try { if (!this.ctx) { this.ctx = new A({ latencyHint: "interactive" }); this.build(this.ctx); } if (this.ctx.state !== "running") this.ctx.resume().catch(() => {}); } catch (e) { this.broken = true; this.ctx = null; }
  }
  build(c) {
    const master = this.out = c.createGain(), squeeze = c.createDynamicsCompressor();
    squeeze.threshold.value = -12; squeeze.ratio.value = 5; squeeze.attack.value = .002; squeeze.release.value = .12; master.gain.value = this.on ? .9 : 0; master.connect(squeeze); squeeze.connect(c.destination);
    // ecoul sălii; trebuie făcut la frecvența plăcii de sunet, care diferă de la un aparat la altul
    const hz = c.sampleRate, n = Math.floor(hz * .9), b = c.createBuffer(2, n, hz), k = RATE / hz; for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const t = i / hz; low += (Math.random() * 2 - 1 - low) * (.5 * Math.exp(-t * 3) + .05) * Math.min(1, k); d[i] = t < .012 ? 0 : low * Math.exp(-t / .16); } }
    const room = c.createConvolver(); room.buffer = b; this.room = c.createGain(); this.room.gain.value = .5; this.room.connect(room); room.connect(master);
  }
  get ready() { return !!this.ctx && this.ctx.state === "running"; }
  mute(off) { this.on = !off; if (this.ctx) this.out.gain.setTargetAtTime(off ? 0 : .9, this.ctx.currentTime, .02); }
  buffer(key, make) { let b = this.bank[key]; if (!b) { const d = make(); b = this.bank[key] = this.ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); } return b; }
  hit(key, { gain = 1, rate = 1, pan = 0, echo = .22, delay = 0, make } = {}) {
    if (!this.ready || !this.on) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + delay; s.buffer = this.buffer(key, make || (() => strike(RECIPES[key]))); s.playbackRate.value = rate; g.gain.value = gain;
    let end = g; if (c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(end); }
    const wet = c.createGain(); wet.gain.value = echo; s.connect(g); end.connect(this.out); end.connect(wet); wet.connect(this.room); s.start(t);
  }
  ring(k, gain, delay = 0, pan = 0) { const f = pitch(k, this.root); this.hit("n" + k + "/" + this.root, { gain, delay, pan, echo: .5, make: () => note(f) }); }

  // Un eveniment din joc, același pe ecran și pe telefon
  play(name, d) { try { this.sing(name, d); } catch (e) {} }
  sing(name, d = {}) {
    const pan = (d.x || 0) * .6, r = .97 + Math.random() * .06;
    if (name === "hit") {
      const hard = d.power || 0, mine = !d.who; this.hit(mine ? "pad" : "bot", { gain: (mine ? .55 : .36) + .35 * hard, rate: r * (.96 + hard * .1), pan });
      if (hard > .7) this.hit("smash", { gain: mine ? .8 : .5, rate: r, pan });
      const k = TUNE[((d.rally || 1) - 1) % TUNE.length] + 5 * Math.min(2, Math.floor(((d.rally || 1) - 1) / TUNE.length)); this.ring(mine ? k + 5 : k, (mine ? .16 : .12) + Math.min(.1, (d.rally || 0) * .008), .004, pan);
    } else if (name === "bounce") this.hit("table", { gain: Math.min(.5, .12 + (d.v || 2) * .07), rate: r, pan });
    else if (name === "floor") this.hit("floor", { gain: Math.min(.35, (d.v || 1) * .08), rate: r, pan, echo: .35 });
    else if (name === "net" || name === "clip") this.hit("net", { gain: name === "net" ? .5 : .3, rate: name === "net" ? 1 : 1.4, pan });
    else if (name === "juggle") this.hit("bot", { gain: .1, rate: r * 1.06, pan: -.2 });
    else if (name === "point") (d.who ? [[3, 0], [0, .13]] : [[5, 0], [7, .1], [9, .2]]).forEach(([k, t]) => this.ring(k, .3, t));
    else if (name === "over") (d.who ? [[5, 0], [3, .2], [2, .4], [0, .62]] : [[5, 0], [7, .11], [8, .22], [10, .33], [12, .5], [10, .62], [12, .74], [15, .9]]).forEach(([k, t]) => this.ring(k, .34, t));
    else if (name === "join") [[5, 0], [9, .09], [12, .18]].forEach(([k, t]) => this.ring(k, .3, t));
    else if (name === "tap") this.ring(9, .2);
  }
  mood(id) { this.root = { usor: 329.63, mediu: 293.66, greu: 261.63 }[id] || 293.66; }
}
