// Desenele: linii, nu poze. Un desen întreg are 1–3 KB, deci ajunge pe televizor la fel de repede ca un număr.
// Cartea are 300×400 de unități. Fiecare punct e o pereche de semne: cât s-a mișcat degetul față de punctul dinainte, în jumătăți de unitate.
export const SW = 300, SH = 400, SMAX = 6000;
const ZERO = 80, REACH = 45; // semnele de la „#” la „~”, fără „\”; mijlocul e 80
const chr = n => { const c = ZERO + n; return String.fromCharCode(c >= 92 ? c + 1 : c); };
const ord = s => { const c = s.charCodeAt(0); return (c > 92 ? c - 1 : c) - ZERO; };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// Linia care iese din foaie se pierde dincolo de margine, nu se plimbă pe ea
const inX = v => clamp(v, -12, SW + 12), inY = v => clamp(v, -12, SH + 12);

// linii: [[x, y, x, y, ...], ...]
export function pack(lines) {
  let x = 0, y = 0, out = "";
  // Un pas lung se împarte în pași egali, ca linia să rămână dreaptă
  const to = (tx, ty) => {
    const x0 = x, y0 = y, n = Math.max(1, Math.ceil(Math.max(Math.abs(tx - x), Math.abs(ty - y)) / REACH));
    for (let i = 1; i <= n; i++) { const nx = Math.round(x0 + (tx - x0) * i / n), ny = Math.round(y0 + (ty - y0) * i / n); out += chr(nx - x) + chr(ny - y); x = nx; y = ny; }
  };
  lines.forEach((l, i) => {
    if (i) out += " ";
    // drumul până la începutul liniei se face „pe sus”: marcat cu „!”
    const half = j => to(Math.round(inX(l[j]) * 2), Math.round(inY(l[j + 1]) * 2));
    half(0); out += "!";
    for (let j = 2; j < l.length; j += 2) half(j);
  });
  return out;
}
export function unpack(s) {
  let x = 0, y = 0;
  return s.split(" ").map(part => {
    const cut = part.indexOf("!"), line = [];
    for (let i = 0; i + 1 < part.length; i += 2) {
      if (i === cut) { line.push(x / 2, y / 2); i--; continue; }
      x += ord(part[i]); y += ord(part[i + 1]);
      if (i > cut) line.push(x / 2, y / 2);
    }
    if (cut === part.length - 1) line.push(x / 2, y / 2);
    return line;
  }).filter(l => l.length);
}
export const isSketch = s => typeof s === "string" && s.length > 2 && s.length <= SMAX && /^(?:[#-\[\]-~]{2})+!(?:[#-\[\]-~]{2})*(?: (?:[#-\[\]-~]{2})+!(?:[#-\[\]-~]{2})*)*$/.test(s);

// Aceeași linie pe telefon și pe televizor: netedă unde degetul a mers rotund, cu colț unde a cotit brusc
const f = v => Math.round(v * 10) / 10;
export function curve(l) {
  const n = l.length;
  if (n < 4) return `M${f(l[0])} ${f(l[1])}h.01`;
  let d = `M${f(l[0])} ${f(l[1])}`;
  for (let i = 2; i + 3 < n; i += 2) {
    const x = l[i], y = l[i + 1], ax = l[i - 2] - x, ay = l[i - 1] - y, bx = l[i + 2] - x, by = l[i + 3] - y;
    const a = Math.sqrt(ax * ax + ay * ay) || 1, b = Math.sqrt(bx * bx + by * by) || 1;
    // on = 1 la mers drept înainte, 0 la colț drept; r = cât de larg se rotunjește colțul
    const on = -(ax * bx + ay * by) / (a * b), r = on > .8 ? 1e6 : 4 + (on > 0 ? on * on * 30 : 0), p = Math.min(.5, r / a), q = Math.min(.5, r / b);
    d += `L${f(x + ax * p)} ${f(y + ay * p)}Q${f(x)} ${f(y)} ${f(x + bx * q)} ${f(y + by * q)}`;
  }
  return d + `L${f(l[n - 2])} ${f(l[n - 1])}`;
}
// Scoate punctele care nu schimbă forma
export function thin(l, eps) {
  if (l.length < 6) return l;
  const keep = new Uint8Array(l.length / 2), stack = [[0, l.length / 2 - 1]];
  keep[0] = keep[keep.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), ax = l[2 * a], ay = l[2 * a + 1], dx = l[2 * b] - ax, dy = l[2 * b + 1] - ay, len = Math.sqrt(dx * dx + dy * dy) || 1;
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const px = l[2 * i] - ax, py = l[2 * i + 1] - ay, d = dx || dy ? Math.abs(px * dy - py * dx) / len : Math.sqrt(px * px + py * py);
      if (d > far) { far = d; at = i; }
    }
    if (far > eps) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  const out = [];
  keep.forEach((k, i) => { if (k) out.push(l[2 * i], l[2 * i + 1]); });
  return out;
}
// La forme mici (ochi, nasturi) păstrăm mai multe puncte, ca să rămână rotunde
export const tidy = l => {
  let a = SW, b = 0, c = SH, d = 0;
  for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); b = Math.max(b, l[i]); c = Math.min(c, l[i + 1]); d = Math.max(d, l[i + 1]); }
  return thin(l, clamp(Math.max(b - a, d - c) / 90, .25, .7));
};
// Împachetează desenul; dacă e prea încărcat, îl simplifică treptat până încape
export function squeeze(lines) {
  let s = pack(lines);
  if (s.length <= SMAX) return s;
  for (let eps = .7; eps < 30; eps *= 1.5) { s = pack(lines.map(l => thin(l, eps))); if (s.length <= SMAX) return s; }
  for (let n = lines.length - 10; s.length > SMAX; n -= 10) s = pack(lines.slice(0, n).map(l => thin(l, 30)));
  return s;
}

// Foaia de pe telefon: se desenează cu degetul, linie cu linie
export function pad(canvas, changed) {
  let lines = [], cur = null, k = 1, id = null;
  const ctx = canvas.getContext("2d");
  const style = () => { ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineCap = ctx.lineJoin = "round"; ctx.lineWidth = 7; ctx.strokeStyle = "#0f2a22"; };
  const all = () => {
    style(); ctx.clearRect(0, 0, SW, SH + 1);
    lines.forEach(l => ctx.stroke(new Path2D(curve(l))));
  };
  const fit = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    if (!r.width) return;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    k = canvas.width / SW; all();
  };
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SW, (e.clientY - r.top) / r.height * SH]; };
  const add = e => {
    const p = at(e), x = inX(p[0]), y = inY(p[1]), n = cur.length, px = cur[n - 2], py = cur[n - 1];
    if (Math.abs(x - px) + Math.abs(y - py) < 2.2) return;
    cur.push(x, y);
    // desenăm doar bucata nouă, ca linia să stea lipită de deget
    ctx.beginPath();
    if (n >= 4) { ctx.moveTo((cur[n - 4] + px) / 2, (cur[n - 3] + py) / 2); ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); }
    else { ctx.moveTo(px, py); ctx.lineTo((px + x) / 2, (py + y) / 2); }
    ctx.stroke();
  };
  // Linia terminată rămâne exact cum va arăta pe televizor
  const end = e => { if (!cur || e.pointerId !== id) return; lines[lines.length - 1] = tidy(cur); cur = null; id = null; all(); changed(); };
  const start = e => {
    if (cur || e.button > 0 || lines.length >= 150) return;
    id = e.pointerId;
    try { canvas.setPointerCapture(id); } catch (x) {}
    const [x, y] = at(e);
    cur = [x, y]; lines.push(cur); style();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .01, y); ctx.stroke();
    changed();
  };
  const move = e => {
    if (!cur || e.pointerId !== id) return;
    const many = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (many.length ? many : [e]).forEach(add);
  };
  // Telefoanele vechi nu au evenimente „pointer”, doar „touch”. Oricum, degetul pe foaie nu trebuie să miște pagina.
  const old = !window.PointerEvent, touch = fn => e => { e.preventDefault(); if (old) Array.prototype.forEach.call(e.changedTouches, t => fn({ clientX: t.clientX, clientY: t.clientY, pointerId: t.identifier })); };
  [["down", "start", start], ["move", "move", move], ["up", "end", end], ["cancel", "cancel", end]].forEach(([p, t, fn]) => {
    if (!old) canvas.addEventListener("pointer" + p, fn);
    canvas.addEventListener("touch" + t, touch(fn), { passive: false });
  });
  if (!old) canvas.addEventListener("lostpointercapture", end);
  return {
    fit,
    clear() { lines = []; cur = null; all(); changed(); },
    undo() { lines.pop(); cur = null; all(); changed(); },
    get empty() { return !lines.length; },
    get data() { return squeeze(lines); }
  };
}

// Ce „desenează” roboții
const ring = (cx, cy, r, a = 0, b = 6.4) => { const l = []; for (let t = a; t <= b; t += .35) l.push(cx + r * Math.cos(t), cy + r * Math.sin(t)); return l; };
const DOODLES = [
  [ring(150, 190, 95), ring(115, 165, 9), ring(185, 165, 9), ring(150, 195, 52, .4, 2.8)],
  [ring(150, 95, 42), [150, 137, 150, 260], [150, 170, 85, 220], [150, 170, 215, 220], [150, 260, 100, 350], [150, 260, 200, 350]],
  [[70, 200, 150, 110, 230, 200, 230, 330, 70, 330, 70, 200], [135, 330, 135, 265, 168, 265, 168, 330], [70, 200, 230, 200]],
  [ring(150, 200, 58), [150, 120, 150, 75], [150, 280, 150, 325], [70, 200, 28, 200], [230, 200, 272, 200], [93, 143, 62, 112], [207, 143, 238, 112], [93, 257, 62, 288], [207, 257, 238, 288]],
  [[60, 240, 90, 170, 120, 240, 150, 170, 180, 240, 210, 170, 240, 240]],
  [ring(105, 215, 42, 1.4, 5), ring(150, 185, 52, 3, 6.2), ring(200, 215, 40, 4.6, 8), [95, 257, 205, 255]]
];
export const doodle = rnd => { const z = .75 + rnd() * .3, dx = (rnd() - .5) * 40, dy = (rnd() - .5) * 60; return pack(DOODLES[Math.floor(rnd() * DOODLES.length)].map(l => l.map((v, i) => i % 2 ? 200 + (v - 200) * z + dy : 150 + (v - 150) * z + dx))); };
