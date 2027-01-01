// Tabla: 30 de căsuțe. 18 cartiere din București, grupate câte trei după preț, trei chioșcuri și colțurile.
// Chiria unui cartier = baza × FLOORS[etaje].
export const START = 1000, HOME = 200, LUNCH = 50, SKIP = 50, RIDE = 30, POT = 100, CELL = 10, LINE = 2;
export const FLOORS = [1, 3.5, 8, 14], KIOSK = [0, 20, 45, 100];
// c = culoarea grupei, f = cât costă un etaj
export const GROUPS = [
  { c: "#f08a24", f: 40 }, { c: "#e8548f", f: 60 }, { c: "#3b82dc", f: 80 },
  { c: "#3f9d5a", f: 110 }, { c: "#7a55d6", f: 140 }, { c: "#c93a45", f: 180 }
];
const hood = (id, n, g, p, r, items) => ({ t: "hood", id, n, g, p, r, items });
const kiosk = (id, n, items) => ({ t: "kiosk", id, n, g: 6, p: 100, r: 20, items });
export const TILES = [
  { t: "home", n: "Acasă" },
  hood("ferentari", "Ferentari", 0, 50, 6, ["muzică live de la vecini", "grătar în fața blocului", "parcare păzită cu un scaun"]),
  hood("rahova", "Rahova", 0, 60, 7, ["flori proaspete din piață", "loc de parcare cu lanț", "covor bătut la șapte dimineața"]),
  hood("giulesti", "Giulești", 0, 70, 8, ["goluri auzite de pe geam", "fular de suporter", "balcon cu vedere la stadion"]),
  hood("berceni", "Berceni", 1, 90, 10, ["covrig la gura metroului", "somn până la Unirii", "salut de la toată scara"]),
  hood("pantelimon", "Pantelimon", 1, 100, 11, ["plimbare pe malul lacului", "cărucior de la hipermarket", "troleibuz la scară"]),
  hood("colentina", "Colentina", 1, 110, 12, ["deșteptător: tramvaiul 21", "balcon închis cu termopan", "loc pe scaun în tramvai"]),
  hood("crangasi", "Crângași", 2, 130, 14, ["vedere la Lacul Morii", "pescuit fără pește", "barcă la ore fixe"]),
  hood("militari", "Militari", 2, 140, 15, ["o oră în trafic", "încă o oră în trafic", "ieșire la autostradă"]),
  hood("taberei", "Drumul Taberei", 2, 150, 16, ["umbră naturală", "bloc ascuns între copaci", "metrou, în sfârșit"]),
  { t: "queue", n: "Coada" },
  kiosk("covrigi", "Covrigăria", ["covrig cu susan", "covrig cu mac", "iaurt de băut"]),
  { t: "luck", n: "Pățanie" },
  { t: "metro", n: "Metrou" },
  kiosk("shaorma", "Shaormeria", ["shaorma cu de toate", "sos de usturoi", "cartofi în plus"]),
  { t: "pot", n: "Tombola" },
  hood("titan", "Titan", 3, 170, 19, ["tură cu lebăda pe lac", "table cu pensionarii", "vedere la parc"]),
  hood("obor", "Obor", 3, 180, 20, ["zece mici cu muștar", "murături la butoi", "sfaturi din piață"]),
  hood("tineretului", "Tineretului", 3, 190, 22, ["o tură cu roata mare", "vată pe băț", "alergat în parc, o dată"]),
  hood("cotroceni", "Cotroceni", 4, 220, 26, ["casă cu iederă", "plimbare la Botanică", "liniște, la metru pătrat"]),
  hood("baneasa", "Băneasa", 4, 230, 28, ["avioane la micul dejun", "vizită la zoo", "aer de pădure"]),
  hood("floreasca", "Floreasca", 4, 250, 30, ["salată cât un salariu", "portar care te salută", "ochelari de soare obligatorii"]),
  hood("dorobanti", "Dorobanți", 5, 290, 36, ["cafea de trei ore la terasă", "loc pentru decapotabilă", "aer de fițe"]),
  hood("herastrau", "Herăstrău", 5, 320, 40, ["vedere la lac", "vaporaș privat", "alergat cu vedetele"]),
  hood("primaverii", "Primăverii", 5, 360, 48, ["piscină încălzită", "grădinar", "grădinarul grădinarului"]),
  { t: "check", n: "Control" },
  kiosk("gogosi", "Gogoșeria", ["gogoașă cu gem", "gogoașă cu vanilie", "zahăr pe tricou"]),
  { t: "luck", n: "Pățanie" },
  { t: "metro", n: "Metrou" },
  { t: "luck", n: "Pățanie" }
];
export const SIZE = TILES.length;
export const GROUP = GROUPS.map((_, g) => TILES.map((t, i) => t.g === g ? i : -1).filter(i => i >= 0));
export const KIOSKS = TILES.map((t, i) => t.t === "kiosk" ? i : -1).filter(i => i >= 0);
export const FLATS = ["garsonieră", "două camere", "trei camere", "penthouse"];
export const EXTRA = ["întreținere", "apă caldă, uneori", "lift, când merge", "fond de rulment", "vecin cu bormașina", "bec pe scară", "parola de la wifi"];
// Pățaniile: x = ce se întâmplă. Ce urmează e tot în dreptul fiecăreia.
export const LUCK = [
  { s: "Bunica ți-a strecurat bani în buzunar.", get: 100 },
  { s: "Ai găsit bani uitați în geaca de iarnă.", get: 50 },
  { s: "Ai vândut pe net bicicleta din balcon.", get: 80 },
  { s: "Ai găsit loc de parcare în centru. Ești erou.", get: 60 },
  { s: "Vecinul ți-a dat, în sfârșit, banii înapoi.", get: 70 },
  { s: "Un filmuleț cu tine a ajuns viral.", get: 120 },
  { s: "Ai cărat un frigider până la etajul nouă.", get: 90 },
  { s: "Ai colindat pe la toți de la masă.", each: 25 },
  { s: "Ți-au ridicat mașina.", lose: 90 },
  { s: "Nuntă la o verișoară. Plicul te costă.", lose: 100 },
  { s: "Ai mers fără bilet și ai dat de controlor.", lose: 50 },
  { s: "Ți s-a spart o țeavă și i-ai inundat pe vecini.", lose: 80 },
  { s: "Ai scăpat telefonul pe scări.", lose: 70 },
  { s: "Ai pierdut la table cu pensionarii din parc.", lose: 40 },
  { s: "Taxi de la aeroport, pe ocolite.", lose: 110 },
  { s: "Ai făcut cinste tuturor cu mici.", each: -20 },
  { s: "A venit întreținerea de iarnă: 15 lei de cartier, 10 lei de etaj.", bill: [15, 10] },
  { s: "Ți-au dispărut becurile de pe toate scările.", bill: [12, 0] },
  { s: "Toți chiriașii au plătit la timp. Minune!", bonus: 25 },
  { s: "Proprietarul e prieten cu tine. Următoarea chirie e gratis.", free: 1 },
  { s: "Mama te cheamă la masă.", to: 0 },
  { s: "Ți s-a făcut poftă de mici.", to: 17 },
  { s: "Te duci să vezi avioanele.", to: 20 },
  { s: "Ți-e foame de o shaorma.", to: 14 },
  { s: "Ai prins verde pe tot bulevardul.", hop: 5 },
  { s: "Ai luat tramvaiul în direcția greșită.", hop: -4 },
  { s: "Ți-a expirat buletinul.", jail: 1 },
  { s: "Ai „uitat” portofelul acasă. Alege cine plătește pentru tine.", pick: "money", sum: 60 },
  { s: "V-ați încurcat la metrou. Alege cu cine faci schimb de loc.", pick: "swap" },
  { s: "Chetă pe scară. Toți pun bani la Tombolă.", chip: 30 },
  { s: "Cine are cei mai mulți bani face cinste tuturor.", rich: 25 },
  { s: "Ajutor de la primărie pentru cel mai sărac.", poor: 100 },
  { s: "Un etaj era fără autorizație. Se dărâmă.", drop: 50 },
  { s: "Ți-a rămas ciment de la vecini. Un etaj gratis!", grow: 60 }
];
