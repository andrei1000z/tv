import test from "node:test";
import assert from "node:assert/strict";
import { SH, SMAX, SW, curve, doodle, isSketch, pack, squeeze, thin, unpack } from "../src/sketch.js";

let x = 5; const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
const scribble = (n, m) => Array.from({ length: n }, () => { let a = rnd() * SW, b = rnd() * SH; const l = [a, b]; for (let i = 1; i < m; i++) { a = Math.max(0, Math.min(SW, a + (rnd() - .5) * 60)); b = Math.max(0, Math.min(SH, b + (rnd() - .5) * 60)); l.push(a, b); } return l; });

test("un desen ajunge dincolo exact cum a plecat", () => {
  for (let i = 0; i < 300; i++) {
    const lines = scribble(1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 12)), s = pack(lines), back = unpack(s);
    assert.ok(isSketch(s), s); assert.equal(back.length, lines.length); assert.equal(JSON.parse(JSON.stringify(s)), s);
    lines.forEach((l, j) => {
      const r = l.map(v => Math.round(v * 2) / 2), b = back[j];
      assert.deepEqual(b.slice(0, 2), r.slice(0, 2)); assert.deepEqual(b.slice(-2), r.slice(-2));
      // fiecare colț al liniei e păstrat, în ordine
      let at = 0; for (let p = 0; p < r.length; p += 2) { while (at < b.length && !(b[at] === r[p] && b[at + 1] === r[p + 1])) at += 2; assert.ok(at < b.length); }
    });
  }
});
test("o linie lungă și dreaptă rămâne dreaptă", () => {
  for (let i = 0; i < 400; i++) {
    const a = [rnd() * SW, rnd() * SH, rnd() * SW, rnd() * SH], b = unpack(pack([a]))[0], dx = a[2] - a[0], dy = a[3] - a[1], len = Math.hypot(dx, dy) || 1;
    for (let j = 0; j < b.length; j += 2) assert.ok(Math.abs((b[j] - a[0]) * dy - (b[j + 1] - a[1]) * dx) / len < .8, JSON.stringify([a, b]));
  }
});
test("desenele uriașe se strâng, prostiile sunt refuzate", () => {
  for (const [n, m] of [[1, 3000], [60, 120], [150, 200], [150, 1]]) { const s = squeeze(scribble(n, m)); assert.ok(s.length <= SMAX && isSketch(s), `${n}×${m}: ${s.length}`); }
  ["", "abc", "PP", "!!", "PP!P", "PP! ", "<svg>", "PP!\\\\", 5, null, "PP!" + "PP".repeat(4000)].forEach(s => assert.ok(!isSketch(s), String(s).slice(0, 20)));
  assert.deepEqual(thin([0, 0, 1, 0, 2, 0, 50, 0], .5), [0, 0, 50, 0]);
  assert.match(curve([10, 20]), /^M10 20/);
});
test("roboții desenează în foaie", () => { for (let i = 0; i < 200; i++) { const s = doodle(rnd); assert.ok(isSketch(s)); unpack(s).forEach(l => l.forEach((v, j) => assert.ok(v >= 0 && v <= (j % 2 ? SH : SW)))); } });
