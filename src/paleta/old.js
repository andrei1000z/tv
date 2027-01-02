// Browserele vechi de televizor: puținul care le lipsește. Se încarcă înaintea oricărui alt modul.
const W = window;
if (!W.globalThis) W.globalThis = W;
if (!W.WeakRef) W.WeakRef = class { constructor(o) { this.o = o; } deref() { return this.o; } };
if (!W.FinalizationRegistry) W.FinalizationRegistry = class { register() {} unregister() {} };
if (!Object.entries) Object.entries = o => Object.keys(o).map(k => [k, o[k]]);
if (!Object.values) Object.values = o => Object.keys(o).map(k => o[k]);
if (!Object.fromEntries) Object.fromEntries = L => { const o = {}; for (const [k, v] of L) o[k] = v; return o; };
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, "flatMap", { value(f) { return [].concat(...this.map(f)); } });
if (!Element.prototype.replaceWith) Element.prototype.replaceWith = function (e) { this.parentNode.replaceChild(e, this); };
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(+r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
if (!Promise.prototype.finally) Promise.prototype.finally = function (f) { return this.then(v => { f(); return v; }, e => { f(); throw e; }); };
// Televizor: cip slab, ecran mare
export const TV = /Web0S|webOS|SMART-?TV|SmartTV|Tizen|NetCast|BRAVIA|AFT[A-Z]|GoogleTV|HbbTV/i.test(navigator.userAgent);
