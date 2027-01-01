// Fără WebGL (calculatoare cu accelerarea oprită, televizoare mai vechi) aceeași scenă se desenează plat, pe un canvas obișnuit.
// Mișcările, camera și culorile vin tot din scene.js; aici se schimbă doar pensula.
import * as T from "three";
import { HL, HW, NET, R, TOP } from "./physics.js";

const css = (c, k = 1, a = 1) => { const f = v => Math.round(Math.max(0, Math.min(1, v * k)) ** (1 / 2.2) * 255); return `rgba(${f(c.r)},${f(c.g)},${f(c.b)},${a})`; };
const ROUND = Array.from({ length: 40 }, (_, i) => { const t = i / 40 * Math.PI * 2, y = Math.sin(t); return [.076 * Math.cos(t), .079 * y]; });

export class Flat {
  constructor(canvas, scene) { this.c = canvas; this.x = canvas.getContext("2d"); if (!this.x) throw new Error("fără canvas"); this.S = scene; this.shadowMap = {}; this.k = 1; this.flat = true; }
  setPixelRatio(k) { this.k = Math.min(1.5, k); }
  setSize(w, h) { this.c.width = this.W = Math.round(w * this.k); this.c.height = this.H = Math.round(h * this.k); }
  render(scene, cam) {
    scene.updateMatrixWorld();
    const { x, W, H, S } = this, n = S.now, v = new T.Vector3(), dim = 1 - S.shade * .4;
    const at = (a, b, c) => { v.set(a, b, c).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }, size = (a, b, c, r) => { const d = v.set(a, b, c).distanceTo(cam.position); return r / d / Math.tan(cam.fov * Math.PI / 360) * H / 2; };
    const poly = (P, fill, line, w) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = w; x.stroke(); } };
    const dot = (p, r, fill) => { x.beginPath(); x.arc(p[0], p[1], Math.max(0, r), 0, 7); x.fillStyle = fill; x.fill(); }, box = (x0, x1, z0, z1, y, fill) => poly([at(x0, y, z0), at(x1, y, z0), at(x1, y, z1), at(x0, y, z1)], fill);
    // sala
    const wall = at(0, .9, -3.4)[1] / H, near = at(0, 0, .6)[1] / H, g = x.createLinearGradient(0, 0, 0, H), stop = a => Math.max(0, Math.min(1, a)); g.addColorStop(0, css(n.room, .62 * dim)); g.addColorStop(stop(wall), css(n.room, .68 * dim)); g.addColorStop(Math.max(stop(wall), stop(near)), css(n.room, 1.16 * dim)); g.addColorStop(1, css(n.room, 1.06 * dim)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // scorul
    x.textAlign = "center"; x.textBaseline = "alphabetic";
    (S.digits || []).forEach((d, i) => { if (d.mat.opacity < .02 || !d.b) return; const m = d.m.position, h = d.m.geometry.parameters.height, p = at(m.x, m.y - h / 2, m.z), q = at(m.x, m.y + h / 2, m.z), t = p[1] - q[1]; x.globalAlpha = d.mat.opacity; x.fillStyle = css(n.print, .8 * dim); x.font = i > 2 ? `850 ${t * .8}px ${d.font[1]}` : `900 ${t * 1.26}px ${d.font[0]}`; x.fillText(d.b, p[0], p[1] - t * (i > 2 ? .22 : .055)); });
    x.globalAlpha = 1; if (S.server && S.server.visible) { const m = S.server.position; dot(at(m.x, m.y, m.z), size(m.x, m.y, m.z, .055), "#fff"); }
    this.paddle(S.them, at, n, true);
    // masa
    for (const z of [-.92, .92]) for (const a of [-.56, .56]) poly([at(a - .022, TOP - .05, z), at(a + .022, TOP - .05, z), at(a + .022, 0, z), at(a - .022, 0, z)], css(n.leg, .7));
    poly([at(-HW, TOP, HL), at(HW, TOP, HL), at(HW - .05, TOP - .078, HL), at(-HW + .05, TOP - .078, HL)], css(n.leg, .5)); box(-HW, HW, -HL, HL, TOP, css(n.table, 1.25));
    const w = .02; box(-HW, HW, HL - w, HL, TOP, "#fff"); box(-HW, HW, -HL, -HL + w, TOP, "#fff"); box(-HW, -HW + w, -HL, HL, TOP, "#fff"); box(HW - w, HW, -HL, HL, TOP, "#fff"); box(-.0035, .0035, -HL, HL, TOP, "#fff");
    if (S.spot.visible) { const p = S.spot.position, r = S.spot.scale.x * .36; poly(ROUND.map(([a, b]) => at(p.x + a / .076 * r, p.y, p.z + b / .079 * r)), `rgba(0,0,0,${S.spot.material.opacity * .8})`); }
    for (const { m } of S.waves) if (m.visible) poly(ROUND.map(([a, b]) => { const q = v.set(a / .076, b / .079, 0).applyMatrix4(m.matrixWorld); return at(q.x, q.y, q.z); }), null, `rgba(255,255,255,${m.material.opacity})`, H / 260);
    const ball = S.ball.position, rope = () => { const nw = HW + .1525; poly([at(-nw, TOP, 0), at(nw, TOP, 0), at(nw, TOP + NET, 0), at(-nw, TOP + NET, 0)], css(n.print, 1, .34)); poly([at(-nw, TOP + NET - .014, 0), at(nw, TOP + NET - .014, 0), at(nw, TOP + NET, 0), at(-nw, TOP + NET, 0)], "#fff"); };
    const round = () => { if (!S.ball.visible) return; const P = S.past; for (let i = Math.min(P.length - 1, 12); i > 0; i--) { const q = P[i]; dot(at(q[1], q[2], q[3]), size(q[1], q[2], q[3], R * 1.1 * (1 - i / 16)), `rgba(255,255,255,${.16 * (1 - i / 13)})`); } dot(at(ball.x, ball.y, ball.z), size(ball.x, ball.y, ball.z, R * 1.28), "#fff"); };
    if (ball.z < 0) { round(); rope(); } else { rope(); round(); }
    this.paddle(S.you, at, n, false);
    if (S.ring.visible) { const p = S.ring.position; x.beginPath(); x.arc(...at(p.x, p.y, p.z), size(p.x, p.y, p.z, S.ring.scale.x), 0, 7); x.strokeStyle = `rgba(255,255,255,${S.ring.material.opacity})`; x.lineWidth = H / 300; x.stroke(); }
    if (S.drops) for (const d of S.drops) if (d.t > 0 && d.t < d.life + .4) dot(at(d.p.x, d.p.y, d.p.z), size(d.p.x, d.p.y, d.p.z, d.r), typeof d.c === "string" ? d.c : css(d.c));
  }
  paddle(o, at, n, bot) {
    const { x, S } = this, v = new T.Vector3(), M = o.matrixWorld; o.updateMatrixWorld(); const local = (a, b, c = 0) => { v.set(a, b, c).applyMatrix4(M); return at(v.x, v.y, v.z); };
    const mid = new T.Vector3().setFromMatrixPosition(M), facing = new T.Vector3(0, 0, 1).transformDirection(M).dot(S.cam.position.clone().sub(mid)) > 0, s = facing ? 1 : -1, white = !bot && S.blank;
    const shape = (P, fill) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = fill; x.fill(); };
    shape([local(-.0135, -.055), local(.0135, -.055), local(.017, -.163), local(-.017, -.163)], "#cf9f6a"); shape(ROUND.map(([a, b]) => local(a, b, -s * .005)), "#dcb37c"); shape(ROUND.map(([a, b]) => local(a, b, s * .005)), "#c9985f");
    shape(ROUND.map(([a, b]) => local(a * .985, Math.max(-.061, b * .985), s * .006)), white && facing ? "#f4f4fa" : css(bot === facing ? n.bot : n.you));
    shape([local(-.0135, -.055, s * .008), local(.0135, -.055, s * .008), local(.017, -.163, s * .008), local(-.017, -.163, s * .008)], "#d9aa74");
    if (!bot && S.code && S.code.visible && facing) { const k = S.code.scale.x / 2, a = local(-k, k + .002, .006), b = local(k, k + .002, .006), c = local(-k, -k + .002, .006), im = S.code.material.map.image; x.save(); x.transform((b[0] - a[0]) / im.width, (b[1] - a[1]) / im.width, (c[0] - a[0]) / im.height, (c[1] - a[1]) / im.height, a[0], a[1]); x.drawImage(im, 0, 0); x.restore(); }
    if (bot && facing) for (const e of [-1, 1]) {
      const E = S.eye, cx = e * .0325, cy = .014, rx = .0305, ry = .0365, shut = E.blink < 0 ? 1 - Math.abs(E.blink + .065) / .065 : 0, ring = (a, b, c, d) => ROUND.map(([u, w]) => local(a + u / .076 * c, b + w / .079 * d, .012)), l = Math.hypot(E.x, E.y), k = l > .46 ? .46 / l : 1;
      x.save(); x.beginPath(); ring(cx, cy, rx, ry).forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.clip();
      const top = lerp(Math.sin(Math.min(1.5, E.open)), -.5, shut) * ry, low = -lerp(Math.sin(Math.min(1.5, E.squint)), .5, shut) * ry, tl = E.tilt * e * rx; shape([local(cx - rx, cy + top - tl, .012), local(cx + rx, cy + top + tl, .012), local(cx + rx, cy + low, .012), local(cx - rx, cy + low, .012)], "#fff"); x.beginPath(); const C = ring(cx + E.x * k * rx, cy + E.y * k * ry, rx * .5, ry * .46);
      x.save(); x.beginPath(); [local(cx - rx, cy + top - tl, .012), local(cx + rx, cy + top + tl, .012), local(cx + rx, cy + low, .012), local(cx - rx, cy + low, .012)].forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.clip(); shape(C, "#08090c"); shape(ring(cx + E.x * k * rx - .005, cy + E.y * k * ry + .006, rx * .14, ry * .12), "#fff"); x.restore(); x.restore();
    }
  }
}
const lerp = (a, b, k) => a + (b - a) * k;
