export const $ = id => document.getElementById(id);
export const calm = !!window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
// Cuvintele cu cratimă („te-a”, „n-ai”) nu se rup la capăt de rând
export const whole = s => String(s).replace(/-(?=[a-zăâîșț])/gi, "-\u2060");
export const text = (e, s) => { s = whole(s); if (e.textContent !== s) e.textContent = s; };
export const make = (tag, cls, s) => { const e = document.createElement(tag); if (cls) e.className = cls; if (s != null) e.textContent = whole(s); return e; };
// 1 punct, 5 puncte, 20 de puncte
export const many = (n, one, few) => n === 1 ? "1 " + one : n + (n === 0 || (n % 100 > 0 && n % 100 < 20) ? " " : " de ") + few;
// Ghilimele românești, cu « » înăuntru dacă textul are deja ghilimele
export const quote = s => "„" + s.replace(/„/g, "«").replace(/”/g, "»") + "”";
export const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " și " + a[a.length - 1];
// Punctul la mii apare abia de la 10.000, ca anii să rămână ani
export const num = n => n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ".") : String(n);
export const ranked = pl => {
  const r = pl.map(p => ({ ...p })).sort((a, b) => b.s - a.s);
  r.forEach((p, i) => { p.rank = i && r[i - 1].s === p.s ? r[i - 1].rank : i + 1; });
  return r;
};
const area = name => ({
  get(k) { try { return JSON.parse(window[name].getItem("tv-" + k)); } catch (e) { return null; } },
  set(k, v) { try { window[name].setItem("tv-" + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { window[name].removeItem("tv-" + k); } catch (e) {} }
});
export const disk = area("localStorage"), tab = area("sessionStorage");
export const newId = () => Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36)).join("").slice(0, 14);
// Ține ecranul aprins cât timp se joacă
let lock = null;
export async function awake() {
  try {
    if (lock || !navigator.wakeLock || document.visibilityState !== "visible") return;
    lock = await navigator.wakeLock.request("screen");
    lock.addEventListener("release", () => { lock = null; });
  } catch (e) { lock = null; }
}
