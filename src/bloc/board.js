// Tabla: 40 de căsuțe. 22 de cartiere în opt grupe de culoare, patru mijloace de transport, două facturi, două taxe, cărți și colțurile.
// Tabla e lată cât televizorul, 14 × 8 căsuțe, așa că cele patru colțuri sunt 0, 13, 20 și 33.
// r = chiria: fără case, cu 1, 2, 3, 4 case, cu hotel. Cu toată grupa și fără case, chiria se dublează.
export const START = 1500, HOME = 200, BAIL = 50, POT = 100, CELL = 13, PARK = 20, TRIES = 3, TOP = 5;
// Banca are doar atâtea case și hoteluri. Când se termină, aștepți să vândă cineva.
export const HOUSES = 32, HOTELS = 12;
export const RAIL = [0, 25, 50, 100, 200], UTIL = [0, 4, 10];
// c = culoarea grupei, f = cât costă o casă, n = cum îi zicem
export const GROUPS = [
  { c: "#b17d5b", f: 50, n: "maro" }, { c: "#8fd0f0", f: 60, n: "bleu" }, { c: "#f095c2", f: 90, n: "roz" }, { c: "#f6a65c", f: 100, n: "portocalie" },
  { c: "#ee7570", f: 140, n: "roșie" }, { c: "#f2d257", f: 150, n: "galbenă" }, { c: "#6cc183", f: 190, n: "verde" }, { c: "#7f99f0", f: 200, n: "albastră" }
];
const hood = (id, n, g, p, r) => ({ t: "hood", id, n, g, p, r });
// at = „ești …”; do = ce face cine ajunge acolo și are de plătit
const rail = (id, n, at) => ({ t: "rail", id, n, p: 200, at, do: "plătește biletul" }), util = (id, n) => ({ t: "util", id, n, p: 150, at: `la ${n}`, do: "plătește factura" });
const noroc = { t: "card", d: 0, id: "noroc", n: "Noroc", at: "la Noroc" }, patanie = { t: "card", d: 1, id: "patanie", n: "Pățanie", at: "la Pățanie" };
export const TILES = [
  { t: "start", id: "start", n: "Start", at: "la Start" },
  hood("ferentari", "Ferentari", 0, 60, [4, 20, 60, 160, 290, 420]),
  noroc,
  hood("rahova", "Rahova", 0, 70, [5, 25, 70, 190, 340, 470]),
  { t: "tax", id: "impozit", n: "Impozit", at: "la Impozit", do: "plătește impozitul", sum: 200 },
  rail("gara", "Gara de Nord", "la Gara de Nord"),
  hood("giulesti", "Giulești", 1, 100, [7, 35, 100, 280, 420, 560]),
  patanie,
  hood("pantelimon", "Pantelimon", 1, 110, [8, 40, 115, 310, 460, 600]),
  hood("berceni", "Berceni", 1, 120, [9, 45, 125, 330, 490, 640]),
  hood("colentina", "Colentina", 2, 140, [11, 55, 155, 430, 600, 730]),
  util("curent", "Curentul"),
  hood("crangasi", "Crângași", 2, 150, [12, 60, 170, 460, 640, 780]),
  { t: "jail", id: "jail", n: "Închisoare", at: "în vizită la închisoare" },
  hood("militari", "Militari", 2, 160, [13, 65, 185, 490, 690, 840]),
  rail("metrou", "Metroul", "la metrou"),
  hood("taberei", "Drumul Taberei", 3, 180, [15, 75, 210, 560, 740, 930]),
  noroc,
  hood("titan", "Titan", 3, 190, [16, 80, 225, 590, 780, 970]),
  hood("dristor", "Dristor", 3, 200, [17, 85, 240, 620, 820, 1010]),
  { t: "park", id: "park", n: "Parcare", at: "la Parcare" },
  hood("obor", "Obor", 4, 220, [19, 95, 265, 680, 860, 1040]),
  patanie,
  hood("tineretului", "Tineretului", 4, 230, [20, 100, 280, 710, 890, 1080]),
  hood("unirii", "Unirii", 4, 240, [21, 105, 300, 740, 920, 1110]),
  rail("tramvai", "Tramvaiul 41", "la tramvaiul 41"),
  hood("cotroceni", "Cotroceni", 5, 260, [23, 115, 325, 790, 960, 1140]),
  hood("centru", "Centrul Vechi", 5, 270, [24, 120, 340, 820, 1000, 1180]),
  util("apa", "Apa caldă"),
  hood("baneasa", "Băneasa", 5, 280, [25, 125, 360, 850, 1030, 1210]),
  hood("pipera", "Pipera", 6, 300, [27, 135, 390, 900, 1100, 1280]),
  hood("floreasca", "Floreasca", 6, 310, [28, 140, 410, 940, 1150, 1330]),
  noroc,
  { t: "control", id: "control", n: "Control", at: "la Control" },
  hood("dorobanti", "Dorobanți", 6, 330, [30, 155, 450, 1000, 1220, 1400]),
  rail("aeroport", "Aeroportul", "la aeroport"),
  patanie,
  hood("herastrau", "Herăstrău", 7, 360, [38, 180, 510, 1130, 1330, 1540]),
  { t: "tax", id: "intretinere", n: "Întreținerea", at: "la Întreținerea", do: "plătește întreținerea", sum: 100 },
  hood("primaverii", "Primăverii", 7, 400, [50, 210, 600, 1380, 1680, 1950])
];
// Câte o poveste adevărată pentru fiecare loc; se vede pe telefon, pe foaia lui
export const FACTS = {
  ferentari: "Se zice că numele vine de la niște soldați: ferentarii.",
  rahova: "Poartă numele unei lupte din Războiul de Independență.",
  gara: "E deschisă din 1872. Prima gară din oraș a fost însă Filaret.",
  giulesti: "Aici joacă Rapid, campioană în 1967, 1999 și 2003.",
  pantelimon: "Numele vine de la mănăstirea Sfântul Pantelimon.",
  berceni: "Metroul de aici taie tot orașul, până în Pipera.",
  colentina: "Își ia numele de la râul care leagă lacurile din nord.",
  curent: "La Filaret încă stă în picioare uzina electrică veche.",
  crangasi: "Lacul Morii e din 1986 și apără orașul de inundații.",
  militari: "Pe vremuri era o comună de lângă oraș.",
  metrou: "Primii călători au coborât la metrou în 1979.",
  taberei: "Se zice că tabăra era a lui Tudor Vladimirescu, din 1821.",
  titan: "Numele vine de la fabrica de ciment Titan.",
  dristor: "Are două stații de metrou, ca să ai ce încurca.",
  obor: "Aici era târgul de vite al orașului, Târgul de Afară.",
  tineretului: "Parcul s-a făcut pe o groapă de gunoi: Valea Plângerii.",
  unirii: "E loc de târg încă din secolul al XVI-lea.",
  tramvai: "Din 2002 leagă Ghencea de Piața Presei.",
  cotroceni: "Președintele are palatul, vecinii au Grădina Botanică.",
  centru: "Pe Lipscani se vindea marfă adusă de la Lipsca, adică Leipzig.",
  apa: "În Drumul Taberei încă stă în picioare un turn vechi de apă.",
  baneasa: "Aici a zburat francezul Blériot, în octombrie 1909.",
  pipera: "Aici se făceau calculatoarele românești Felix.",
  floreasca: "Poartă numele boierilor care stăpâneau locul.",
  dorobanti: "Până în 1878 îi zicea Ulița Fierăstrăului.",
  aeroport: "Cel din Otopeni poartă numele lui Henri Coandă.",
  herastrau: "Herăstrău înseamnă ferăstrău: pe râu se tăiau bușteni.",
  primaverii: "Casa familiei Ceaușescu e azi muzeu."
};
export const SIZE = TILES.length;
const where = t => TILES.map((T, i) => T.t === t ? i : -1).filter(i => i >= 0);
export const GROUP = GROUPS.map((_, g) => TILES.map((T, i) => T.g === g ? i : -1).filter(i => i >= 0));
export const RAILS = where("rail"), UTILS = where("util");
// toate grupele, și cele fără culoare; folosite la colecția fiecărui jucător
export const SETS = [...GROUP, RAILS, UTILS];
// Cărțile. Ce se întâmplă e scris în dreptul fiecăreia: get/lose bani, each de la sau pentru toți, to = mergi la căsuța, near = primul mijloc de transport,
// hop căsuțe, jail, free = carte de ieșire, bill = pe casă și pe hotel, lamps = pe proprietate, bonus = pe proprietate, pick = alegi pe cineva
export const DECKS = [[
  { s: "Bunica ți-a strecurat bani în buzunar.", get: 100 },
  { s: "Ai găsit bani uitați în geaca de iarnă.", get: 50 },
  { s: "Ai vândut pe net bicicleta din balcon.", get: 80 },
  { s: "Un filmuleț cu tine a ajuns viral.", get: 150 },
  { s: "Statul ți-a dat bani înapoi. Nici tu nu crezi.", get: 200 },
  { s: "Ai câștigat concursul de sarmale al scării.", get: 60 },
  { s: "Vecinul ți-a dat, în sfârșit, banii înapoi.", get: 120 },
  { s: "E ziua ta! Fiecare îți dă câte ceva.", each: 30 },
  { s: "Gardianul e vecin cu tine. Ieși din închisoare când vrei.", free: 1 },
  { s: "Mama te cheamă la masă.", to: 0 },
  { s: "Ai prins o cursă ieftină. Fugi la aeroport!", to: 35 },
  { s: "Ți s-a făcut poftă de mici.", to: 21 },
  { s: "Prietenii te așteaptă la terasă.", to: 27 },
  { s: "Ai găsit loc de parcare din prima. Ești erou.", to: 20 },
  { s: "Toți chiriașii au plătit la timp. Minune!", bonus: 25 },
  { s: "Ți-a rămas ciment de la vecini. O casă gratis!", grow: 80 }
], [
  { s: "Ți-au ridicat mașina.", lose: 100 },
  { s: "Nuntă la o verișoară. Plicul te costă.", lose: 150 },
  { s: "Ai mers fără bilet și ai dat de controlor.", lose: 80 },
  { s: "Ți s-a spart o țeavă și i-ai inundat pe vecini.", lose: 120 },
  { s: "Ai scăpat telefonul pe scări.", lose: 70 },
  { s: "Ai făcut cinste tuturor cu mici.", each: -20 },
  { s: "A plouat prin toate acoperișurile tale.", bill: [25, 100] },
  { s: "Ți-au dispărut becurile de pe scări.", lamps: 10 },
  { s: "Ți-a expirat buletinul. Mergi la închisoare.", jail: 1 },
  { s: "Ai luat tramvaiul în direcția greșită.", hop: -3 },
  { s: "Ai adormit pe drum. Te trezești la prima stație.", near: 1 },
  { s: "GPS-ul te-a dus tocmai în Ferentari.", to: 1 },
  { s: "Ai „uitat” portofelul acasă. Alege cine plătește pentru tine.", pick: "money", sum: 60 },
  { s: "V-ați încurcat la metrou. Alege cu cine faci schimb de loc.", pick: "swap" },
  { s: "Chetă pe scară. Toți pun bani.", chip: 30 },
  { s: "Cine are cei mai mulți bani face cinste tuturor.", rich: 25 },
  { s: "O casă era fără autorizație. Se dărâmă.", drop: 1 }
]];
