// Cum arată lucrurile: culorile jucătorilor, pictogramele, sumele. O culoare înseamnă mereu un jucător; grupele au tonuri mai stinse.
import { GROUPS, TILES } from "./board.js";
import { ICONS } from "./icons.js";
export const INK = "#161c3a";
// pictograma, cum îi zicem, culoarea jucătorului, scrisul de pe ea
export const TOKENS = [
  ["pisica", "Pisica", "#e3242b", "#fff"], ["porumbel", "Porumbelul", "#2468f2", "#fff"], ["cafea", "Cafeaua", "#f7b500", INK], ["umbrela", "Umbrela", "#0e863f", "#fff"],
  ["minge", "Mingea", "#8b3fe8", "#fff"], ["ardei", "Ardeiul", "#ff7a1a", INK], ["peste", "Peștele", "#06809a", "#fff"], ["inghetata", "Înghețata", "#db2b7d", "#fff"]
];
const NS = "http://www.w3.org/2000/svg";
export function icon(n, cls) {
  const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
  s.setAttribute("viewBox", "0 0 256 256"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls);
  p.setAttribute("d", ICONS[n]); s.appendChild(p); return s;
}
export const face = k => icon(TOKENS[k][0]);
// pune pe un element culoarea unui jucător: --p fondul, --i scrisul
export const dress = (e, k) => { e.style.setProperty("--p", TOKENS[k][2]); e.style.setProperty("--i", TOKENS[k][3]); return e; };
// discul unui jucător
export const disc = (k, cls) => { const e = document.createElement("i"); e.className = "disc" + (cls ? " " + cls : ""); e.appendChild(face(k)); return dress(e, k); };
export const place = t => TILES[t].at || "în " + TILES[t].n;
export const tint = t => TILES[t].t === "hood" ? GROUPS[TILES[t].g].c : "#c9d0ea";
export const nr = n => n >= 1000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ".") : String(n);
export const lei = n => nr(n) + (n % 100 > 19 || n % 100 === 0 && n !== 0 ? " de lei" : n === 1 ? " leu" : " lei");
// O casă, două case, hotel
export const built = l => ["", "o casă", "două case", "trei case", "patru case", "hotel"][l];

// Ce face o carte, pe scurt
export function fate(L) {
  return L.get ? `Primești ${lei(L.get)}.` : L.lose ? `Plătești ${lei(L.lose)}.` : L.each > 0 ? `Câte ${lei(L.each)} de la fiecare.` : L.each < 0 ? `Dai fiecăruia câte ${lei(-L.each)}.` : L.bill ? `Plătești ${lei(L.bill[0])} de casă și ${nr(L.bill[1])} de hotel.` : L.lamps ? `Plătești câte ${lei(L.lamps)} de fiecare proprietate.` : L.bonus ? `Primești câte ${lei(L.bonus)} de fiecare proprietate.` : L.free ? "Păstrează cartea." : L.to === 0 ? "Mergi la Start și iei 200 de lei." : L.to != null ? `Mergi ${place(L.to)}.` : L.near ? "Dacă e a altcuiva, plătești dublu." : L.hop ? `Te întorci ${-L.hop} căsuțe.` : L.jail ? "Nu treci pe la Start." : L.pick === "money" ? `Îți dă ${lei(L.sum)}.` : L.pick ? "Schimbați locurile pe tablă." : L.chip ? `Câte ${lei(L.chip)} de fiecare.` : L.rich ? `Dă câte ${lei(L.rich)} fiecăruia.` : L.drop ? "Pierzi o casă." : L.grow ? `Dacă n-ai unde, iei ${lei(L.grow)}.` : "";
}
