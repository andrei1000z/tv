// Cum arată lucrurile: pionii, culorile, unde stă fiecare căsuță în oraș și cât de mare e fiecare poză
import { ART } from "./art.js";
import { TILES } from "./board.js";
// nume, culoarea plăcuțelor, culoarea scrisului de pe ele
export const TOKENS = [
  ["ibric", "Ibricul", "#d92f35", "#fff"], ["gaina", "Găina", "#f58a1f", "#2a0a16"], ["cascaval", "Cașcavalul", "#ffc917", "#2a0a16"], ["muraturi", "Murăturile", "#23913f", "#fff"],
  ["radio", "Radioul", "#0d9490", "#fff"], ["porumbel", "Porumbelul", "#2a62d4", "#fff"], ["umbrela", "Umbrela", "#7a42d4", "#fff"], ["papuc", "Papucul", "#e63f86", "#fff"]
];
export const img = name => `img/${name}.webp`;
export const brief = t => TILES[t].id === "taberei" ? "Dr. Taberei" : TILES[t].n;
export const token = k => img("p-" + TOKENS[k][0]);
export const house = (t, l) => img(TILES[t].t === "kiosk" ? "k-" + TILES[t].id : TILES[t].id + "-" + (l || 0));
export const art = name => ART[name];
export const lei = n => (n >= 1000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ".") : String(n)) + (n % 100 > 19 || n % 100 === 0 && n !== 0 ? " de lei" : n === 1 ? " leu" : " lei");
export const nr = n => n >= 1000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ".") : String(n);
