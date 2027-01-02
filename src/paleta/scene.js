// Ce se vede: sala dintr-o singură culoare, masa, paletele, mingea și scorul pictat pe perete.
import * as T from "three";
import { HL, HW, NET, R, TOP } from "./physics.js";
import { Flat } from "./flat.js";

const V = (x, y, z) => new T.Vector3(x, y, z), col = c => new T.Color(c), lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);

// O sală pentru fiecare nivel. Totul e în nuanțele aceleiași culori; doar mingea, liniile și paletele ies din ea.
export const ROOMS = {
  usor: { room: "#1d9e74", table: "#0c5646", leg: "#0f7459", print: "#5cc7a1", you: "#ff4a2e", bot: "#101c1a" },
  mediu: { room: "#2b62dc", table: "#143a8c", leg: "#1d48ac", print: "#6b96f4", you: "#ff4a2e", bot: "#10131d" },
  greu: { room: "#cf3350", table: "#6a1230", leg: "#96203f", print: "#ee7288", you: "#ffc229", bot: "#1a0a11" }
};

const YOU = 1.28, THEM = 2.05, BACK = -3.4, WHITE = col("#ffffff");

// Forma adevărată a unei palete: lama aproape rotundă, care se strânge spre mâner
function bladeShape(w, h, neck, cut) {
  const s = new T.Shape(), a = w / 2, b = h / 2, n = 120;
  for (let i = 0; i <= n; i++) {
    const t = -Math.PI / 2 + Math.PI * 2 * i / n, x = Math.cos(t), y = Math.sin(t);
    let px = a * Math.sign(x) * Math.abs(x) ** .94, py = b * y;
    if (y < 0) { const k = (-y) ** 5; px = lerp(px, Math.sign(px || 1) * Math.max(Math.abs(px), neck), k); }
    if (cut != null) py = Math.max(py, cut);
    i ? s.lineTo(px, py) : s.moveTo(px, py);
  }
  s.closePath(); return s;
}
const slab = (shape, depth, bevel, seg = 3) => { const g = new T.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 24 }); g.translate(0, 0, -(depth - 2 * bevel) / 2); return g; };

function woodTexture(a, b) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 512; const x = c.getContext("2d"); x.fillStyle = a; x.fillRect(0, 0, 64, 512); x.globalAlpha = .28; x.strokeStyle = b;
  for (let i = 0; i < 26; i++) { x.lineWidth = .6 + (i * 7 % 5) * .4; x.beginPath(); const u = i * 2.6 + 1; x.moveTo(u, 0); x.bezierCurveTo(u + (i * 13 % 7) - 3, 170, u - (i * 5 % 9) + 4, 340, u + (i * 3 % 5) - 2, 512); x.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

// Paleta: lemn, două fețe de cauciuc, mâner evazat. Originea e în mijlocul lamei; fața roșie e spre +z.
function makePaddle(front, back, scale) {
  const g = new T.Group(), wood = new T.MeshStandardMaterial({ map: woodTexture("#e9c48f", "#a8743c"), roughness: .6 }), edge = new T.MeshStandardMaterial({ color: "#dcb37c", roughness: .7 });
  const core = new T.Mesh(slab(bladeShape(.152, .158, .016), .0062, .0012), edge);
  const face = c => new T.MeshPhysicalMaterial({ color: c, roughness: .46, clearcoat: .25, clearcoatRoughness: .5 });
  const skin = slab(bladeShape(.1505, .1565, .016, -.061), .0024, .0007, 2), A = new T.Mesh(skin, face(front)), B = new T.Mesh(skin, face(back)); A.position.z = .0043; B.position.z = -.0043;
  // mânerul: secțiune ovală, mai lată jos
  const rings = 14, seg = 28, pos = [], idx = [], uv = [];
  for (let i = 0; i <= rings; i++) { const u = i / rings, y = -.058 - u * .106, w = (.0135 + .0036 * Math.max(0, (u - .25) / .75) ** 1.6) * (i === rings ? .9 : 1), d = (.0112 + .0016 * u) * (i === rings ? .86 : 1) * (i === 0 ? .55 : i === 1 ? .9 : 1); for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / (Math.abs(c) ** 2.8 + Math.abs(s) ** 2.8) ** (1 / 2.8); pos.push(c * k * w, y, s * k * d); uv.push(j / seg * 2, u); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const last = rings * (seg + 1), mid = pos.length / 3; pos.push(0, -.0585 - .106, 0); uv.push(.5, 1); for (let j = 0; j < seg; j++) idx.push(last + j, last + j + 1, mid);
  const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); hg.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
  const handle = new T.Mesh(hg, wood);
  for (const m of [core, A, B, handle]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  g.scale.setScalar(scale); g.userData = { front: A, back: B, handle, core }; return g;
}

// Ochii botului: globi turtiți, pupile care urmăresc mingea, pleoape din același cauciuc
function makeEyes(color) {
  const g = new T.Group(), white = new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: .25, clearcoat: 1, clearcoatRoughness: .2, emissive: "#ffffff", emissiveIntensity: .18 }), black = new T.MeshPhysicalMaterial({ color: "#08090c", roughness: .2, clearcoat: 1 }), lid = new T.MeshStandardMaterial({ color, roughness: .62 }), ball = new T.SphereGeometry(1, 40, 28), half = new T.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), glint = new T.MeshBasicMaterial({ color: "#ffffff" });
  const eyes = [-1, 1].map(s => {
    const e = new T.Group(), w = new T.Mesh(ball, white), p = new T.Group(), disc = new T.Mesh(ball, black), spark = new T.Mesh(ball, glint), up = new T.Mesh(half, lid), low = new T.Mesh(half, lid);
    e.position.set(s * .0325, .014, .006); e.scale.set(.0305, .0365, .017);
    disc.scale.set(.5, .46, .06); spark.scale.set(.14, .12, .02); spark.position.set(-.17, .17, .055); p.add(disc, spark);
    for (const l of [up, low]) { l.scale.setScalar(1.09); l.rotation.order = "ZYX"; }
    e.add(w, p, up, low); g.add(e); return { e, p, up, low, s };
  });
  // pupila alunecă pe suprafața globului; top și low = cât de sus, respectiv cât de jos, se trag pleoapele (radiani)
  g.userData.look = (x, y, top, low, tilt) => { for (const e of eyes) { const l = Math.hypot(x, y), k = l > .46 ? .46 / l : 1, a = x * k, b = y * k, z = Math.sqrt(Math.max(.05, 1 - a * a - b * b)); e.p.position.set(a, b, z * .965); e.p.rotation.set(-b * .9, a * .9, 0); e.up.rotation.set(-top, 0, tilt * e.s); e.low.rotation.set(Math.PI + low, 0, 0); } };
  return g;
}

export class Scene {
  constructor(canvas, { pixel = Math.min(devicePixelRatio || 1, 2), tv = false } = {}) {
    this.tv = tv; let r; try { r = new T.WebGLRenderer({ canvas, antialias: !tv, powerPreference: "high-performance" }); }
    // o pânză atinsă de WebGL nu mai poate fi desenată altfel, chiar dacă WebGL a crăpat: e nevoie de una nouă
    catch (e) { this.why = e; const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; r = new Flat(canvas, this); } this.r = r; this.canvas = canvas;
    // placa video a renunțat: dacă nu-și revine repede, desenăm plat
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); this.lost = setTimeout(() => this.flatten(), 1500); }); canvas.addEventListener("webglcontextrestored", () => clearTimeout(this.lost));
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
    this.pixel = pixel; this.q = 1; this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(38, 16 / 9, .05, 40);
    this.fov = 38;
    this.shade = 0; this.time = 0; this.eye = { x: 0, y: 0, open: .7, squint: 1, tilt: 0, blink: 2 };
    this.room(); this.table(); this.actors(); this.lights(); this.setRoom("mediu", true);
  }
  lights() {
    const s = this.s, key = this.key = new T.DirectionalLight("#fff6ea", 2.3); key.position.set(-.9, 5.2, 1.1); key.target.position.set(0, .4, -.2); key.castShadow = true;
    key.shadow.mapSize.set(this.tv ? 1024 : 2048, this.tv ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -2.7, right: 2.7, top: 3.4, bottom: -3.4, near: 1, far: 9 }); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .012;
    this.sky = new T.HemisphereLight("#ffffff", "#ffffff", 1.5); this.rim = new T.DirectionalLight("#ffffff", 1.1); this.rim.position.set(1.8, 2.4, -3.4); this.front = new T.DirectionalLight("#ffffff", .5); this.front.position.set(.6, 1.6, 4);
    s.add(key, key.target, this.sky, this.rim, this.front);
  }
  room() {
    // podeaua urcă lin în perete, fără colț
    const pts = [], r = 1.1, back = BACK; for (let z = 9; z > back + r; z -= .6) pts.push([z, 0]); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI / 2; pts.push([back + r - Math.sin(a) * r, r - Math.cos(a) * r]); } pts.push([back, 9]);
    const pos = [], idx = []; pts.forEach(([z, y]) => { for (const x of [-14, 14]) pos.push(x, y, z); }); for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.hall = new T.Mesh(g, new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide })); this.hall.receiveShadow = true; this.s.add(this.hall);
  }
  table() {
    const g = new T.Group(), top = this.top = new T.MeshStandardMaterial({ roughness: .78 }), leg = this.leg = new T.MeshStandardMaterial({ roughness: .8 }), line = this.line = new T.MeshStandardMaterial({ color: "#ffffff", roughness: .6, emissive: "#ffffff", emissiveIntensity: .12 });
    const box = (w, h, d, m, x, y, z, cast = true) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; g.add(b); return b; };
    box(HW * 2, .028, HL * 2, top, 0, TOP - .014, 0); box(HW * 2 - .1, .05, HL * 2 - .1, leg, 0, TOP - .052, 0);
    const e = .0012, flat = (w, d, x, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), line); m.rotation.x = -Math.PI / 2; m.position.set(x, TOP + e, z); m.receiveShadow = true; g.add(m); };
    flat(HW * 2, .022, 0, HL - .011); flat(HW * 2, .022, 0, -HL + .011); flat(.022, HL * 2 - .044, HW - .011, 0); flat(.022, HL * 2 - .044, -HW + .011, 0); flat(.007, HL * 2 - .044, 0, 0);
    for (const z of [-.92, .92]) { for (const x of [-.56, .56]) box(.045, .7, .045, leg, x, .35, z); box(1.16, .04, .045, leg, 0, .1, z); }
    // fileul: o plasă fină și banda albă
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.clearRect(0, 0, 64, 64); x.fillStyle = "#fff"; for (let i = 0; i < 4; i++) { x.fillRect(i * 16, 0, 3.4, 64); x.fillRect(0, i * 16, 64, 3.4); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(34, 2.6); t.anisotropy = 8; const nw = HW * 2 + .305;
    this.netMat = new T.MeshStandardMaterial({ alphaMap: t, transparent: true, opacity: .85, side: T.DoubleSide, roughness: 1, depthWrite: false });
    const net = new T.Mesh(new T.PlaneGeometry(nw, NET - .012), this.netMat); net.position.set(0, TOP + (NET - .012) / 2, 0); g.add(net); this.net = net;
    this.tape = box(nw, .014, .006, line, 0, TOP + NET - .007, 0); for (const k of [-1, 1]) box(.014, NET + .05, .02, leg, k * nw / 2, TOP + NET / 2 - .02, 0);
    this.s.add(g);
  }
  actors() {
    this.you = makePaddle("#ff4b33", "#15161c", YOU); this.them = makePaddle("#15161c", "#ff4b33", THEM); this.eyes = makeEyes("#15161c"); this.them.add(this.eyes);
    this.ball = new T.Mesh(new T.SphereGeometry(R * 1.28, 32, 24), new T.MeshStandardMaterial({ color: "#ffffff", roughness: .4, emissive: "#fff3e0", emissiveIntensity: .42 })); this.ball.castShadow = true;
    this.s.add(this.you, this.them, this.ball);
    // dâra mingii
    const n = this.trailN = 26, g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 6), 3)); const a = new Float32Array(n * 2), idx = []; for (let i = 0; i < n; i++) { a[i * 2] = a[i * 2 + 1] = (1 - i / (n - 1)) ** 1.6; if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } g.setAttribute("fade", new T.BufferAttribute(a, 1)); g.setIndex(idx);
    this.trailMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: col("#ffffff") }, k: { value: .5 } }, vertexShader: "attribute float fade; varying float f; void main(){ f = fade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform vec3 c; uniform float k; varying float f; void main(){ gl_FragColor = vec4(c, f * k); }" });
    // dâra paletei: se vede doar când dai tare
    const m = this.swishN = 26, h = new T.BufferGeometry(), fade = new Float32Array(m * 2), ix = []; h.setAttribute("position", new T.BufferAttribute(new Float32Array(m * 6), 3)); for (let i = 0; i < m; i++) { fade[i * 2] = (1 - i / (m - 1)) ** 1.5 * Math.min(1, i / (m * .16)); fade[i * 2 + 1] = fade[i * 2] * .55; if (i < m - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } h.setAttribute("fade", new T.BufferAttribute(fade, 1)); h.setIndex(ix);
    this.swishMat = this.trailMat.clone(); this.swish = new T.Mesh(h, this.swishMat); this.swish.frustumCulled = false; this.swish.visible = false; this.swings = []; this.fast = 0; this.s.add(this.swish);
    this.trail = new T.Mesh(g, this.trailMat); this.trail.frustumCulled = false; this.past = []; this.s.add(this.trail);
    // umbra de sub minge, ca să se vadă cât de sus e
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.35, "rgba(255,255,255,.75)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.spot = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: "#000", alphaMap: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .5 })); this.spot.rotation.x = -Math.PI / 2; this.s.add(this.spot);
    // cercul care arată unde și când ajunge mingea la tine
    this.ring = new T.Mesh(new T.RingGeometry(.965, 1, 72), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: T.DoubleSide })); this.s.add(this.ring);
    this.waves = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.RingGeometry(.9, 1, 56), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); m.visible = false; this.s.add(m); return { m, t: 9 }; });
  }
  // Scorul de pe perete: cifrele se rostogolesc când se schimbă
  score(font) {
    const mk = (w, h, px, x, y) => { const c = document.createElement("canvas"); c.width = px; c.height = Math.round(px * h / w); const t = new T.CanvasTexture(c); t.anisotropy = 4; const mat = new T.MeshStandardMaterial({ alphaMap: t, transparent: true, opacity: 0, roughness: 1, depthWrite: false }), m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, BACK + .012); m.receiveShadow = true; this.s.add(m); return { c, t, mat, m, font, a: "", b: "", u: 1 }; };
    this.digits = [mk(2.1, 1.3, 896, -2, 1.98), mk(2.1, 1.3, 896, 2, 1.98), mk(1.3, .52, 512, 0, 2.1), mk(1.2, .2, 512, -2, 1.16), mk(1.2, .2, 512, 2, 1.16)];
    this.write(3, "Tu", true); this.write(4, "Botul", true); this.server = new T.Mesh(new T.CircleGeometry(.055, 40), new T.MeshStandardMaterial({ color: "#fff", roughness: 1, emissive: "#fff", emissiveIntensity: .25, transparent: true })); this.server.position.set(-2, 1.16, BACK + .02); this.s.add(this.server); this.serverAt = 0; this.paint(1);
  }
  write(i, text, now) { const d = this.digits && this.digits[i]; if (!d || d.b === text) return; d.a = now ? text : d.b; d.b = text; d.u = now ? 1 : 0; this.draw(d); }
  draw(d) {
    const x = d.c.getContext("2d"), W = d.c.width, H = d.c.height, small = W / H > 3.5; x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic";
    x.font = small ? `850 ${H * .8}px ${d.font[1]}` : `900 ${H * 1.26}px ${d.font[0]}`; const y = H * (small ? .78 : .945), k = ease(d.u);
    if (d.a !== d.b && k < 1) x.fillText(d.a, W / 2, y - H * 1.05 * k);
    x.fillText(d.b, W / 2, y + H * 1.05 * (d.a === d.b ? 0 : 1 - k)); d.t.needsUpdate = true;
  }

  // Paleta din așteptare poartă codul QR. Fiecare punct al codului e o minge.
  qr(grid) {
    const n = grid.length, px = 24, c = document.createElement("canvas"), pad = 3; c.width = c.height = (n + pad * 2) * px; const x = c.getContext("2d"); x.fillStyle = "#0d1230"; x.translate(pad * px, pad * px);
    const eye = (a, b) => a < 7 && b < 7 || a < 7 && b >= n - 7 || a >= n - 7 && b < 7, round = (u, v, w, r) => { x.beginPath(); x.roundRect(u * px, v * px, w * px, w * px, r * px); x.fill(); };
    this.dots = []; this.dotsN = n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (grid[i][j]) { if (!eye(i, j)) { x.beginPath(); x.arc((j + .5) * px, (i + .5) * px, px * .5, 0, 7); x.fill(); } this.dots.push([(j + .5) / n - .5, .5 - (i + .5) / n]); }
    for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) { round(a, b, 7, .9); x.fillStyle = "#fff"; round(a + 1, b + 1, 5, .5); x.fillStyle = "#0d1230"; round(a + 2, b + 2, 3, .5); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; this.qrSize = .097;
    if (this.code) { this.code.material.map.dispose(); this.code.material.map = t; } else { this.code = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true })); this.you.add(this.code); }
    this.code.scale.setScalar(this.qrSize * (n + pad * 2) / n); this.code.position.set(0, .002, .0058); this.code.visible = true; this.blank = 1;
  }
  // Codul se desprinde de pe paletă: mingile cad, paleta rămâne
  burst() {
    if (!this.code || !this.code.visible) return;
    this.code.visible = false; this.you.updateMatrixWorld(); const out = V(0, 0, 1).applyQuaternion(this.you.quaternion), side = V(1, 0, 0).applyQuaternion(this.you.quaternion), rnd = Math.random, r = this.qrSize / this.dotsN * YOU * .5;
    this.pour(this.dots.map(([x, y]) => ({ p: this.you.localToWorld(V(x * this.qrSize, y * this.qrSize + .002, .006)), v: out.clone().multiplyScalar((.5 + rnd() * 1.1) * .55).addScaledVector(side, x * 1.7 + (rnd() - .5) * .35).add(V(0, y * 1.3 + .35 + rnd() * .6, -.1)), r, t: -rnd() * .12 - (.5 - y) * .1, life: 1.5, c: "#0d1230" })));
  }
  // Ai câștigat: plouă cu mingi
  party() {
    const rnd = Math.random, C = ["#ffffff", "#ffffff", this.want.you, this.want.print];
    this.pour(Array.from({ length: 340 }, (_, i) => ({ p: V((rnd() - .5) * 4.6, 2.9 + rnd() * 1.2, -2.6 + rnd() * 4.4), v: V((rnd() - .5) * .8, -rnd(), (rnd() - .5) * .8), r: R * 1.15, t: -rnd() * 2.6, life: 3.4, c: C[i % 4] })));
  }
  pour(drops) {
    if (!this.rain) { this.rain = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: "#ffffff", roughness: .35 }), 1200); this.rain.castShadow = true; this.rain.frustumCulled = false; this.s.add(this.rain); }
    this.drops = drops.slice(0, 1200); const c = col("#fff"); this.drops.forEach((d, i) => this.rain.setColorAt(i, c.set(d.c))); this.rain.instanceColor.needsUpdate = true; this.rain.count = this.drops.length; this.rain.visible = true;
  }
  fall(dt) {
    if (!this.drops) return; const m = new T.Matrix4(); let live = 0;
    this.drops.forEach((d, i) => {
      d.t += dt; if (d.t > 0) { d.v.y -= 9.81 * dt; d.p.addScaledVector(d.v, dt); const on = Math.abs(d.p.x) < HW && Math.abs(d.p.z) < HL && d.p.y > TOP - .1 ? TOP : 0; if (d.p.y < on + d.r && d.v.y < 0) { d.p.y = on + d.r; d.v.y *= -.66; d.v.x = d.v.x * .85 + (Math.random() - .5) * .25; d.v.z = d.v.z * .85 + (Math.random() - .5) * .25; } }
      const k = d.t < 0 ? 0 : d.t > d.life ? Math.max(0, 1 - (d.t - d.life) / .5) : 1; if (k > 0 || d.t < 0) live++; const s = Math.max(1e-5, d.r * k); m.makeScale(s, s, s).setPosition(d.p); this.rain.setMatrixAt(i, m);
    });
    this.rain.instanceMatrix.needsUpdate = true; if (!live) { this.drops = null; this.rain.visible = false; }
  }
  wave(p, n, size, life, alpha) { const w = this.waves.reduce((a, b) => b.t > a.t ? b : a); w.t = 0; w.size = size; w.life = life; w.alpha = alpha; w.m.position.set(...p); w.m.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2]); w.m.visible = true; }

  setRoom(id, now) { this.want = Object.fromEntries(Object.entries(ROOMS[id] || ROOMS.mediu).map(([k, v]) => [k, col(v)])); if (now || !this.now) this.now = Object.fromEntries(Object.entries(this.want).map(([k, v]) => [k, v.clone()])); this.paint(1); }
  paint(k) {
    const n = this.now, w = this.want; for (const i in w) n[i].lerp(w[i], k);
    const dim = 1 - this.shade * .5; this.hall.material.color.copy(n.room).multiplyScalar(dim); this.top.color.copy(n.table); this.leg.color.copy(n.leg).multiplyScalar(lerp(1, dim, .6)); this.netMat.color.copy(n.print).lerp(col("#ffffff"), .55);
    if (!this.blank) this.you.userData.front.material.color.copy(n.you); this.you.userData.back.material.color.copy(n.bot); this.them.userData.front.material.color.copy(n.bot); this.them.userData.back.material.color.copy(n.you); this.eyes.traverse(o => { if (o.material && o.geometry.parameters.thetaLength < 2) o.material.color.copy(n.bot); });
    if (this.digits) for (const d of this.digits) d.mat.color.copy(n.print).multiplyScalar(dim);
    this.sky.color.copy(n.room).lerp(col("#ffffff"), .72); this.sky.groundColor.copy(n.room).lerp(col("#ffffff"), .35); this.sky.intensity = 1.5 * (1 - this.shade * .25);
  }
  size(w, h) {
    this.w = w; this.h = h; this.r.setPixelRatio(this.pixel * this.q); this.r.setSize(w, h, false); const a = this.cam.aspect = w / h;
    // pe ecrane înguste se vede aceeași lățime de masă, deci mai mult pe înălțime
    this.fov = a > 1.5 ? 38 : 2 * Math.atan(Math.tan(19 * Math.PI / 180) * 1.5 / a) * 180 / Math.PI;
    if (this.digits) { const half = Math.tan(this.fov * Math.PI / 360) * a * 7, x = Math.min(2.05, half - .75); [[0, -1], [1, 1], [3, -1], [4, 1]].forEach(([i, k]) => { this.digits[i].m.position.x = k * x; }); this.wide = x; }
  }
  // placa video nu face față nici la rezoluție mică: trece pe desenul plat, care merge oriunde
  flatten() { if (this.r.flat) return; clearTimeout(this.lost); const c = this.canvas.cloneNode(); this.canvas.replaceWith(c); this.r.dispose(); this.canvas = c; this.r = new Flat(c, this); this.q = 1; this.size(this.w, this.h); }
  quality(q) { if (Math.abs(q - this.q) > .01) { this.q = q; this.size(this.w, this.h); } }

  // mode: "lobby" (paleta cu cod, în față) sau "play". w = ce se întâmplă în joc acum
  update(dt, mode, w) {
    this.time += dt; const s = this.time, go = 1 - Math.exp(-dt * 2.6);
    this.mix = lerp(this.mix ?? (mode === "lobby" ? 0 : 1), mode === "lobby" ? 0 : 1, mode === "lobby" ? go : 1 - Math.exp(-dt * 3.2)); const k = this.mix;
    // camera: piezișă cât aștepți, drept în spatele tău când joci
    const wide = this.cam.aspect > 1.2, A = wide ? [-.95, 1.5, 3.05, .02, .96, -.3] : [-.3, 1.75, 3.6, .1, .6, -.3], B = [0, 1.8, 3.55, 0, 1.03, -.3], c = A.map((a, i) => lerp(a, B[i], k));
    const sway = w.you ? w.you.p[0] * .055 * k : 0, lift = w.you ? (w.you.p[1] - 1) * .04 * k : 0, kick = this.kick = (this.kick || 0) * Math.exp(-dt * 9);
    this.cam.position.set(c[0] + sway + Math.sin(s * .23) * .03 * (1 - k), c[1] + lift + kick * .014 * Math.sin(s * 70), c[2] - kick * .03); this.cam.lookAt(c[3] + sway * .5, c[4], c[5]); this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();

    // paleta ta: în așteptare stă în față, cu codul spre tine; apoi urmează telefonul
    const face = V(), side = V(), up = V(); this.cam.matrixWorld.extractBasis(side, up, face);
    const d = .53, hh = Math.tan(this.fov * Math.PI / 360) * d, hx = wide ? Math.min(hh * this.cam.aspect * .45, .2) : 0, hy = wide ? .012 : -hh * .22, size = Math.min(1, hh * this.cam.aspect / .118 * (wide ? 1 : .8));
    const spot = this.cam.position.clone().addScaledVector(face, -d).addScaledVector(side, hx).addScaledVector(up, hy + Math.sin(s * 1.3) * .0016), still = this.cam.quaternion.clone();
    this.held = lerp(this.held ?? 0, w.you ? 1 : 0, 1 - Math.exp(-dt * (w.you ? 5 : 3))); const e = ease(this.held);
    if (w.you) { this.lastYou = w.you; } const y = this.lastYou;
    if (this.flip != null) { this.flip = Math.min(1, this.flip + dt / .8); }
    const turn = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), (this.flip != null ? ease(this.flip) * Math.PI * 2 : 0)); still.multiply(turn);
    if (y && e > .001) { this.you.position.copy(spot).lerp(V(...y.p), e); this.you.quaternion.copy(still).slerp(new T.Quaternion(...y.q), e); } else { this.you.position.copy(spot); this.you.quaternion.copy(still); }
    this.you.scale.setScalar(YOU * lerp(size, 1, e));
    const white = this.code && this.code.visible ? 1 : this.flip != null && this.flip < .3 ? 1 : 0; this.blank = white; const f = this.you.userData.front.material; f.emissive.copy(white ? WHITE : this.now.you); f.emissiveIntensity = white ? .62 : .1; f.color.copy(white ? WHITE : this.now.you);

    this.sweep(dt, mode !== "lobby" && w.you && e > .9);

    // botul: ochii caută mingea, pleoapele spun ce simte
    const b = w.bot; this.place(this.them, b.p, b.n, [b.lean || 0, 1, b.n[1] > .6 ? -1.2 : 0]);
    const look = V(...w.ball).sub(this.them.position).applyQuaternion(this.them.quaternion.clone().invert()).normalize(), E = this.eye, M = { calm: [.72, 1, 0], focus: [.16, .55, .3], happy: [.95, -.12, 0], sad: [.3, .9, -.42], wow: [1.3, 1.3, 0] }[b.mood] || [.72, 1, 0], q = 1 - Math.exp(-dt * 11);
    E.blink -= dt; if (E.blink < -.13) E.blink = 1.6 + Math.random() * 3.4; const shut = E.blink < 0 ? 1 - Math.abs(E.blink + .065) / .065 : 0;
    E.x = lerp(E.x, look.x * .9, 1 - Math.exp(-dt * 16)); E.y = lerp(E.y, look.y * .75 + .04, 1 - Math.exp(-dt * 16)); E.open = lerp(E.open, M[0], q); E.squint = lerp(E.squint, M[1], q); E.tilt = lerp(E.tilt, M[2], q); this.eyes.userData.look(E.x, E.y, lerp(E.open, -.55, shut), lerp(E.squint, .55, shut), E.tilt);

    // mingea, umbra și dâra ei
    const B3 = w.ball, over = Math.abs(B3[0]) < HW && Math.abs(B3[2]) < HL && B3[1] > TOP - .03, g = over ? TOP : 0, high = B3[1] - g; this.ball.position.set(...B3); this.ball.visible = this.spot.visible = w.show !== false;
    this.spot.position.set(B3[0], g + .0024, B3[2]); this.spot.scale.setScalar(.075 + high * .1); this.spot.material.opacity = Math.max(.12, .62 - high * .55);
    const P = this.past; if (w.cut) P.length = 0; P.unshift([s, B3[0], B3[1], B3[2]]); while (P.length > 2 && s - P[P.length - 1][0] > .2) P.pop(); this.ribbon(w.fast || 0, w.tint);

    // cercul de sosire
    const m = w.meet, o = this.ring.material; if (m && m.alpha > 0) { this.ring.visible = true; this.ring.position.set(...m.p); this.ring.quaternion.copy(this.cam.quaternion); this.ring.scale.setScalar(R * 1.5 + m.left * .3); o.opacity = lerp(o.opacity, m.alpha * (1 - Math.min(1, m.left / .75)) * .9, .3); } else { o.opacity *= Math.exp(-dt * 18); this.ring.visible = o.opacity > .01; }
    for (const v of this.waves) if (v.m.visible) { v.t += dt; const u = v.t / v.life; if (u >= 1) v.m.visible = false; else { v.m.scale.setScalar(v.size * (.25 + .75 * (1 - (1 - u) ** 3))); v.m.material.opacity = v.alpha * (1 - u) ** 1.5; } }
    if (this.digits) { for (const d of this.digits) if (d.u < 1) { d.u = Math.min(1, d.u + dt / .45); this.draw(d); if (d.u >= 1) d.a = d.b; } const a = this.digits[2]; a.mat.opacity = lerp(a.mat.opacity, w.rally >= 5 ? 1 : 0, 1 - Math.exp(-dt * 6)); const sx = (w.server ? 1 : -1) * this.wide; this.server.position.x = sx + (w.server ? -.4 : -.235); this.server.visible = w.server != null && mode !== "lobby"; const on = mode === "lobby" ? 0 : 1; for (const i of [0, 1, 3, 4]) this.digits[i].mat.opacity = lerp(this.digits[i].mat.opacity, on, 1 - Math.exp(-dt * 4)); }
    this.fall(dt); this.shade = lerp(this.shade, w.shade || 0, 1 - Math.exp(-dt * 2.2)); this.key.intensity = 2.3 * (1 + this.shade * .12); this.paint(1 - Math.exp(-dt * 3));
  }
  ribbon(fast, tint) {
    const P = this.past, n = this.trailN, a = this.trail.geometry.attributes.position, to = V(), dir = V(), side = V(), p = V(), q = V(); let j = 0;
    const at = (t, o) => { while (j < P.length - 2 && P[j + 1][0] > t) j++; const u = P[j], v = P[Math.min(j + 1, P.length - 1)], k = u[0] === v[0] ? 0 : Math.max(0, Math.min(1, (u[0] - t) / (u[0] - v[0]))); return o.set(lerp(u[1], v[1], k), lerp(u[2], v[2], k), lerp(u[3], v[3], k)); };
    const life = Math.min(.17, P[0][0] - P[P.length - 1][0]); let prev = null;
    for (let i = 0; i < n; i++) { at(P[0][0] - life * i / (n - 1), p); if (i < n - 1) { at(P[0][0] - life * (i + 1) / (n - 1), q); dir.copy(p).sub(q); } if (dir.lengthSq() > 1e-9) { to.copy(this.cam.position).sub(p); side.crossVectors(dir, to).normalize(); } const w = R * 1.15 * (1 - i / (n - 1) * .85); a.setXYZ(i * 2, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w); a.setXYZ(i * 2 + 1, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w); }
    a.needsUpdate = true; this.trailMat.uniforms.k.value = .28 + .45 * fast; this.trailMat.uniforms.c.value.lerp(fast > .6 && tint ? tint : WHITE, .3); this.trail.visible = life > .02;
  }
  sweep(dt, on) {
    const S = this.swings, s = this.time, k = YOU; if (!on) { S.length = 0; this.swish.visible = false; this.fast = 0; return; }
    const back = this.you.position.clone().sub(this.cam.position).normalize().multiplyScalar(.07).add(this.you.position), top = V(0, .078 * k, 0).applyQuaternion(this.you.quaternion).add(back), low = V(0, -.055 * k, 0).applyQuaternion(this.you.quaternion).add(back), was = S[0]; // puțin în spatele paletei, ca să nu treacă peste ea
    S.unshift([s, top.x, top.y, top.z, low.x, low.y, low.z]); while (S.length > 3 && s - S[S.length - 1][0] > .2) S.pop();
    const v = was ? Math.hypot(top.x - was[1], top.y - was[2], top.z - was[3]) / Math.max(.004, dt) : 0; this.fast = lerp(this.fast, ease((v - 1.7) / 2.6), 1 - Math.exp(-dt * (v > 1.7 ? 34 : 9))); this.swish.visible = this.fast > .02 && S.length > 3; if (!this.swish.visible) return;
    const a = this.swish.geometry.attributes.position, n = this.swishN, life = Math.min(.15, s - S[S.length - 1][0]); let j = 0;
    for (let i = 0; i < n; i++) { const t = s - life * i / (n - 1); while (j < S.length - 2 && S[j + 1][0] > t) j++; const A = S[Math.max(0, j - 1)], B = S[j], C = S[j + 1], D = S[Math.min(S.length - 1, j + 2)], u = Math.max(0, Math.min(1, (B[0] - t) / Math.max(1e-4, B[0] - C[0]))), c = q => .5 * (2 * B[q] + (C[q] - A[q]) * u + (2 * A[q] - 5 * B[q] + 4 * C[q] - D[q]) * u * u + (3 * B[q] - A[q] - 3 * C[q] + D[q]) * u * u * u); a.setXYZ(i * 2, c(1), c(2), c(3)); a.setXYZ(i * 2 + 1, c(4), c(5), c(6)); }
    a.needsUpdate = true; this.swishMat.uniforms.k.value = this.fast * .8; this.swishMat.uniforms.c.value.copy(this.now.you).lerp(WHITE, .5);
  }
  place(o, p, n, up, k = 1) { const z = V(...n).normalize(), y = V(...up), x = V().crossVectors(y, z).normalize(); y.crossVectors(z, x); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); o.position.set(...p); }
  render() { try { this.r.render(this.s, this.cam); } catch (e) { if (this.r.flat) throw e; this.flatten(); } }
}
