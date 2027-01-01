// Tabla: 40 de căsuțe. 22 de cartiere în opt grupe de culoare, patru legături cu lumea, două facturi, două taxe, cărți și colțurile.
// r = chiria: fără etaje, cu 1, 2, 3, 4 etaje, cu hotel. Cu toată grupa și fără etaje, chiria se dublează.
export const START = 1500, HOME = 200, BAIL = 50, POT = 100, CELL = 10, TRIES = 3, TOP = 5;
// Banca are doar atâtea etaje și hoteluri. Când se termină, aștepți să vândă cineva.
export const FLOORS = 32, HOTELS = 12;
export const RAIL = [0, 25, 50, 100, 200], UTIL = [0, 4, 10];
// c = culoarea grupei, i = scrisul de pe ea, f = cât costă un etaj, n = cum îi zicem
export const GROUPS = [
  { c: "#8a5638", i: "#fff", f: 50, n: "maro" }, { c: "#7cc8f0", i: "#16283a", f: 60, n: "bleu" }, { c: "#e0559c", i: "#fff", f: 90, n: "roz" }, { c: "#f28c28", i: "#2b1505", f: 100, n: "portocalie" },
  { c: "#d7263d", i: "#fff", f: 140, n: "roșie" }, { c: "#f7d038", i: "#33260a", f: 150, n: "galbenă" }, { c: "#2e9e5b", i: "#fff", f: 190, n: "verde" }, { c: "#2b4fb8", i: "#fff", f: 200, n: "albastră" }
];
const hood = (id, n, g, p, r, items) => ({ t: "hood", id, n, g, p, r, items });
// at = „ești …”; când are de plătit: ia = „Ana …” pe televizor, tu = ce scrie pe telefonul ei
const rail = (id, n, at, ia, tu, items) => ({ t: "rail", id, n, p: 200, at, ia, tu, items }), util = (id, n, at, ia, tu, items) => ({ t: "util", id, n, p: 150, at, ia, tu, items });
const noroc = { t: "card", d: 0, id: "noroc", n: "Noroc", at: "la Noroc" }, patanie = { t: "card", d: 1, id: "patanie", n: "Pățanie", at: "la Pățanie" };
export const TILES = [
  { t: "start", n: "Start", at: "la Start, la mama" },
  hood("ferentari", "Ferentari", 0, 60, [4, 20, 60, 160, 290, 420], ["muzică live de la vecini", "grătar în fața blocului", "parcare păzită cu un scaun"]),
  noroc,
  hood("rahova", "Rahova", 0, 70, [5, 25, 70, 190, 340, 470], ["flori proaspete din piață", "loc de parcare cu lanț", "covor bătut la șapte dimineața"]),
  { t: "tax", id: "impozit", n: "Impozit", at: "la impozit", ia: "are de plătit impozitul", sum: 200, items: ["impozit pe venit", "impozit pe avut noroc", "timbru fiscal"] },
  rail("gara", "Gara de Nord", "la Gara de Nord", "ia trenul", "Ai luat trenul.", ["bilet la clasa a doua", "loc la geam", "întârziere, fără supliment"]),
  hood("giulesti", "Giulești", 1, 100, [7, 35, 100, 280, 420, 560], ["goluri auzite de pe geam", "fular de suporter", "balcon cu vedere la stadion"]),
  patanie,
  hood("pantelimon", "Pantelimon", 1, 110, [8, 40, 115, 310, 460, 600], ["plimbare pe malul lacului", "cărucior de la hipermarket", "troleibuz la scară"]),
  hood("berceni", "Berceni", 1, 120, [9, 45, 125, 330, 490, 640], ["covrig la gura metroului", "somn până la Unirii", "salut de la toată scara"]),
  { t: "jail", n: "Închisoare", at: "în vizită la închisoare" },
  hood("colentina", "Colentina", 2, 140, [11, 55, 155, 430, 600, 730], ["rațe la micul dejun", "balcon închis cu termopan", "deșteptător: tramvaiul 21"]),
  util("curent", "Curentul", "pe căsuța „Curentul”", "a primit factura la curent", "A venit factura la curent.", ["kilowați", "taxă de distribuție", "taxă pe taxă"]),
  hood("crangasi", "Crângași", 2, 150, [12, 60, 170, 460, 640, 780], ["vedere la Lacul Morii", "pescuit fără pește", "barcă la ore fixe"]),
  hood("militari", "Militari", 2, 160, [13, 65, 185, 490, 690, 840], ["o oră în trafic", "încă o oră în trafic", "ieșire la autostradă"]),
  rail("metrou", "Metroul", "la metrou", "ia metroul", "Ai luat metroul.", ["călătorie cu înghesuială", "aer condiționat, teoretic", "ușa care nu se închide"]),
  hood("taberei", "Drumul Taberei", 3, 180, [15, 75, 210, 560, 740, 930], ["umbră naturală", "bloc ascuns între copaci", "metrou, în sfârșit"]),
  noroc,
  hood("titan", "Titan", 3, 190, [16, 80, 225, 590, 780, 970], ["tură cu lebăda pe lac", "table cu pensionarii", "vedere la parc"]),
  hood("dristor", "Dristor", 3, 200, [17, 85, 240, 620, 820, 1010], ["shaorma cu de toate", "sos de usturoi în plus", "coadă la orice oră"]),
  { t: "park", n: "Parcare", at: "la Parcare" },
  hood("obor", "Obor", 4, 220, [19, 95, 265, 680, 860, 1040], ["zece mici cu muștar", "murături la butoi", "sfaturi din piață"]),
  patanie,
  hood("tineretului", "Tineretului", 4, 230, [20, 100, 280, 710, 890, 1080], ["o tură cu roata mare", "vată pe băț", "alergat în parc, o dată"]),
  hood("unirii", "Unirii", 4, 240, [21, 105, 300, 740, 920, 1110], ["fântâni cu spectacol", "bulevard traversat pe etape", "vedere la palat"]),
  rail("tramvai", "Tramvaiul 41", "la tramvaiul 41", "ia tramvaiul 41", "Ai luat tramvaiul 41.", ["bilet", "loc pe scaunul cald", "vatman grăbit"]),
  hood("cotroceni", "Cotroceni", 5, 260, [23, 115, 325, 790, 960, 1140], ["casă cu iederă", "plimbare la Botanică", "liniște, la metru pătrat"]),
  hood("centru", "Centrul Vechi", 5, 270, [24, 120, 340, 820, 1000, 1180], ["muzică până la patru dimineața", "masă la terasă", "pavaj cu surprize"]),
  util("apa", "Apa caldă", "pe căsuța „Apa caldă”", "a primit factura la apă caldă", "A venit factura la apă caldă.", ["apă caldă", "apă care era caldă", "aer la țeavă"]),
  hood("baneasa", "Băneasa", 5, 280, [25, 125, 360, 850, 1030, 1210], ["vizită la zoo", "girafă la geam", "aer de pădure"]),
  { t: "control", n: "Control", at: "la Control" },
  hood("pipera", "Pipera", 6, 300, [27, 135, 390, 900, 1100, 1280], ["două ore până la birou", "ședință care putea fi un mail", "cafea la pahar"]),
  hood("floreasca", "Floreasca", 6, 310, [28, 140, 410, 940, 1150, 1330], ["salată cât un salariu", "portar care te salută", "ochelari de soare obligatorii"]),
  noroc,
  hood("dorobanti", "Dorobanți", 6, 330, [30, 155, 450, 1000, 1220, 1400], ["cafea de trei ore la terasă", "loc pentru decapotabilă", "aer de fițe"]),
  rail("aeroport", "Aeroportul", "la aeroport", "ia avionul", "Ai luat avionul.", ["bagaj de mână", "sandviș cât biletul", "aplauze la aterizare"]),
  patanie,
  hood("herastrau", "Herăstrău", 7, 360, [38, 180, 510, 1130, 1330, 1540], ["vedere la lac", "vaporaș privat", "alergat cu vedetele"]),
  { t: "tax", id: "intretinere", n: "Întreținerea", at: "la întreținere", ia: "are de plătit întreținerea", sum: 100, items: ["căldură", "gunoi, cu tot cu miros", "fond de rulment"] },
  hood("primaverii", "Primăverii", 7, 400, [50, 210, 600, 1380, 1680, 1950], ["piscină încălzită", "grădinar", "grădinarul grădinarului"])
];
// Câte o poveste adevărată pentru fiecare loc; se vede cât te gândești dacă îl cumperi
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
export const FLATS = ["garsonieră", "două camere", "trei camere", "patru camere", "penthouse", "suită la hotel"];
export const EXTRA = ["întreținere", "lift, când merge", "fond de rulment", "vecin cu bormașina", "bec pe scară", "parola de la wifi", "sonerie care merge"];
// Cărțile. Ce se întâmplă e scris în dreptul fiecăreia: get/lose bani, each de la sau pentru toți, to = mergi la căsuța, near = prima legătură,
// hop căsuțe, jail, free = carte de ieșire, bill = pe etaj și pe hotel, lamps = pe cartier, bonus = pe cartier, pick = alegi pe cineva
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
  { s: "Ți-a rămas ciment de la vecini. Un etaj gratis!", grow: 80 }
], [
  { s: "Ți-au ridicat mașina.", lose: 100 },
  { s: "Nuntă la o verișoară. Plicul te costă.", lose: 150 },
  { s: "Ai mers fără bilet și ai dat de controlor.", lose: 80 },
  { s: "Ți s-a spart o țeavă și i-ai inundat pe vecini.", lose: 120 },
  { s: "Ai scăpat telefonul pe scări.", lose: 70 },
  { s: "Ai făcut cinste tuturor cu mici.", each: -20 },
  { s: "Reparații la toate blocurile: 25 de lei de etaj, 100 de hotel.", bill: [25, 100] },
  { s: "Ți-au dispărut becurile de pe scări.", lamps: 10 },
  { s: "Ți-a expirat buletinul. Mergi la închisoare.", jail: 1 },
  { s: "Ai luat tramvaiul în direcția greșită.", hop: -3 },
  { s: "Ai adormit pe drum. Te trezești la prima stație.", near: 1 },
  { s: "GPS-ul te-a dus tocmai în Ferentari.", to: 1 },
  { s: "Ai „uitat” portofelul acasă. Alege cine plătește pentru tine.", pick: "money", sum: 60 },
  { s: "V-ați încurcat la metrou. Alege cu cine faci schimb de loc.", pick: "swap" },
  { s: "Chetă pe scară. Toți pun bani.", chip: 30 },
  { s: "Cine are cei mai mulți bani face cinste tuturor.", rich: 25 },
  { s: "Un etaj era fără autorizație. Se dărâmă.", drop: 1 }
]];
