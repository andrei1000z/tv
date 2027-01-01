// Cum arată lucrurile: pionii, culorile, banii și clădirile făcute din bucăți
import { ART } from "./art.js";
import { GROUPS, TILES } from "./board.js";
import { make } from "../util.js";
// nume, cum îi zicem, culoarea jucătorului, scrisul de pe ea
export const TOKENS = [
  ["ibric", "Ibricul", "#d92f35", "#fff"], ["gaina", "Găina", "#f58a1f", "#2a0a16"], ["cascaval", "Cașcavalul", "#ffc917", "#2a0a16"], ["muraturi", "Murăturile", "#23913f", "#fff"],
  ["radio", "Radioul", "#0d9490", "#fff"], ["porumbel", "Porumbelul", "#2a62d4", "#fff"], ["umbrela", "Umbrela", "#7a42d4", "#fff"], ["papuc", "Papucul", "#e63f86", "#fff"]
];
export const img = name => `img/${name}.webp`, token = k => img("p-" + TOKENS[k][0]);
export const brief = t => TILES[t].id === "taberei" ? "Dr. Taberei" : TILES[t].n;
export const place = t => TILES[t].at || "în " + TILES[t].n;
export const tint = t => { const T = TILES[t]; return T.t === "hood" ? GROUPS[T.g].c : T.t === "util" ? "#2b8a7e" : "#514a73"; };
export const ink = t => TILES[t].t === "hood" ? GROUPS[TILES[t].g].i : "#fff";
export const nr = n => n >= 1000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ".") : String(n);
export const lei = n => nr(n) + (n % 100 > 19 || n % 100 === 0 && n !== 0 ? " de lei" : n === 1 ? " leu" : " lei");

// Clădirile: parterul, etajele grupei, acoperișul de hotel și figura cartierului, una peste alta. Nivelul −1 = doar figura, pe soclu.
export const SIN = .656059, COS = .75471, GF = .31, FL = .155, HT = .05, BASE = .065;
export function parts(t, l) {
  const T = TILES[t]; if (T.t !== "hood") return [["o-" + T.id, 0]];
  const out = []; let z = BASE;
  if (l >= 0) { out.push(["parter-" + T.g, 0]); z = GF; for (let k = 0; k < Math.min(4, l); k++) { out.push([`etaj-${T.g}-${k % 2}`, z]); z += FL; } if (l === 5) { out.push(["hotel", z]); z += HT; } }
  out.push(["f-" + T.id, l < 0 ? 0 : z]); return out;
}
// O clădire de pus oriunde în pagină: u = cât e de lată o căsuță, în unitatea dată; dir = folderul cu pozele mari, pentru telefon
export function tower(t, l, u, unit, dir) {
  const e = make("div", "tower"), q = unit || "px", P = parts(t, l); let w = 0, top = 0, low = 0;
  P.forEach(([n, z]) => { const [W, H, ax, ay, px] = ART[n], f = u / px; w = Math.max(w, 2 * Math.max(ax, W - ax) * f); top = Math.max(top, ay * f + z * COS * u); low = Math.max(low, (H - ay) * f - z * COS * u); });
  P.forEach(([n, z]) => { const [W, H, ax, ay, px] = ART[n], f = u / px, i = make("img"); i.src = img((dir || "") + n); i.alt = ""; i.style.cssText = `left:${(w / 2 - ax * f).toFixed(2)}${q};top:${(top - ay * f - z * COS * u).toFixed(2)}${q};width:${(W * f).toFixed(2)}${q}`; e.append(i); });
  e.style.width = w.toFixed(2) + q; e.style.height = (top + low).toFixed(2) + q; return e;
}

// Banii: bancnote în culorile pe care le știe toată lumea
export const NOTES = { 500: "#8d8398", 200: "#b9793f", 100: "#3f86cf", 50: "#e3b02f", 10: "#d9567a", 5: "#8a6bd1", 1: "#5aa86a" };
const KINDS = [500, 200, 100, 50, 10, 5, 1];
export function split(n, max) { const out = []; KINDS.forEach(b => { while (n >= b && out.length < (max || 6)) { out.push(b); n -= b; } }); return out; }
export function note(b) { const e = make("div", "note"); e.style.background = NOTES[b]; e.append(make("b", "", String(b)), make("i")); return e; }

// Ce face o carte, pe scurt
export function fate(L) {
  return L.get ? `Primești ${lei(L.get)}.` : L.lose ? `Plătești ${lei(L.lose)}.` : L.each > 0 ? `Câte ${lei(L.each)} de la fiecare.` : L.each < 0 ? `Dai fiecăruia câte ${lei(-L.each)}.` : L.bill ? "Plătești pentru tot ce ai ridicat." : L.lamps ? `Plătești câte ${lei(L.lamps)} de fiecare proprietate.` : L.bonus ? `Primești câte ${lei(L.bonus)} de fiecare proprietate.` : L.free ? "Păstrează cartea." : L.to === 0 ? "Mergi la Start și iei 200 de lei." : L.to != null ? `Mergi ${place(L.to)}.` : L.near ? "Dacă e a altcuiva, plătești dublu." : L.hop ? `Te întorci ${-L.hop} căsuțe.` : L.jail ? "Nu treci pe la Start." : L.pick === "money" ? `Îți dă ${lei(L.sum)}.` : L.pick ? "Schimbați locurile pe tablă." : L.chip ? `Câte ${lei(L.chip)} de fiecare.` : L.rich ? `Dă câte ${lei(L.rich)} fiecăruia.` : L.drop ? "Pierzi un etaj." : L.grow ? `Dacă n-ai unde, iei ${lei(L.grow)}.` : "";
}
