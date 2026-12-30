// Întrebările. Fiecare rând e o pereche: una o primesc toți, cealaltă doar impostorul.
// Care e care se alege la întâmplare, deci amândouă trebuie să meargă ca întrebare principală.
// Secretul unei perechi bune: răspunsurile se pot confunda, dar nu de fiecare dată.

// Numere: întrebare, de la, până la (cât ar răspunde un om obișnuit; de aici aleg roboții).
const NUMERE = [
  ["Câte ore dormi pe noapte?", 5, 10, "Câte cafele bei pe săptămână?", 1, 14],
  ["Câte ore stai pe telefon pe zi?", 1, 9, "Câte pahare de apă bei pe zi?", 2, 9],
  ["De câte ori pe zi deschizi frigiderul?", 3, 15, "De câte ori pe zi te uiți în oglindă?", 2, 15],
  ["Câte alarme îți pui dimineața?", 1, 6, "Câte perne ai în pat?", 1, 5],
  ["Câte felii de pizza mănânci la o masă?", 2, 8, "Câte sarmale mănânci la o masă?", 2, 9],
  ["La ce oră te trezești în weekend?", 7, 12, "La ce oră ți se face prima dată foame?", 7, 13],
  ["Câte prăjituri poți mânca la rând?", 2, 10, "Câte flotări poți face la rând?", 0, 25],
  ["Câte minute stai la duș?", 5, 30, "Câte minute îți ia să te îmbraci?", 3, 25],
  ["Câți prieteni foarte buni ai?", 1, 8, "Câte perechi de pantofi ai?", 2, 12],
  ["De câte ori pe săptămână gătești?", 0, 7, "Câte zile de weekend ar trebui să aibă săptămâna?", 2, 5],
  ["Câte zile la rând porți aceiași blugi?", 1, 7, "Câte zile ai rezista fără telefon?", 0, 14],
  ["Câte ore poți sta fără să mănânci?", 2, 12, "Câte ore ar trebui să dureze o petrecere?", 3, 10],
  ["Câte secunde poți sta fără să clipești?", 10, 60, "Câte secunde poți sta într-un picior?", 10, 90],
  ["Câte minute îți ia să adormi?", 2, 40, "Câte minute întârzii de obicei?", 0, 30],
  ["Câte poze faci într-o zi de vacanță?", 5, 100, "Câte mesaje trimiți pe zi?", 5, 120],
  ["În câte țări ai fost?", 0, 12, "Câți vecini știi după nume?", 0, 12],
  ["În câte case ai locuit?", 1, 6, "Câte numere de telefon știi pe de rost?", 1, 6],
  ["Câte filme ai văzut luna asta?", 0, 12, "Câte cărți ai citit anul ăsta?", 0, 15],
  ["De câte ori ai văzut „Singur acasă”?", 1, 20, "Câte mandarine poți mânca într-o seară?", 2, 15],
  ["Câte episoade dintr-un serial poți vedea la rând?", 2, 10, "Câte clătite poți mânca la rând?", 2, 10],
  ["Câte aplicații ai pe telefon?", 20, 120, "Câte secunde îți ia să urci patru etaje pe scări?", 20, 120],
  ["Câți lei ai da pe o pizza perfectă?", 30, 100, "Câți lei ai da pe o tunsoare?", 30, 150],
  ["Câți lei ai da pe un cadou pentru un prieten?", 50, 300, "Câți lei ai da pe o pereche de căști?", 50, 500],
  ["La câți ani ai învățat să mergi pe bicicletă?", 4, 12, "La câți ani ar trebui să primești primul telefon?", 7, 14],
  ["La câți ani devii adult cu adevărat?", 16, 35, "La câți ani ar trebui să te muți de acasă?", 18, 30],
  ["De la câți ani ești bătrân?", 45, 85, "Cu câți kilometri pe oră ai merge pe un drum de munte?", 40, 80],
  ["Câte grade sunt perfecte afară?", 18, 28, "Ce vârstă ai vrea să ai mereu?", 16, 35],
  ["De la câte grade e prea cald?", 28, 40, "Câți oameni ai chema la ziua ta?", 5, 50],
  ["Câte zile de vacanță îți trebuie ca să te odihnești?", 3, 21, "Câte zile ai sta într-un cort?", 1, 14],
  ["Pentru câți lei ai mânca un vierme?", 50, 5000, "Pentru câți lei te-ai rade în cap?", 100, 5000],
  ["Pentru câți lei ai sta o lună fără telefon?", 100, 5000, "Pentru câți lei ai dormi o noapte în pădure?", 100, 5000],
  ["Pentru câți lei ai cânta la metrou?", 50, 1000, "Pentru câți lei ai ieși în oraș în pijamale?", 20, 1000],
  ["Câte minute poți să taci?", 1, 90, "Câte minute poți alerga fără pauză?", 1, 45],
  ["Câți pași sunt de aici până la frigider?", 4, 25, "Câte genuflexiuni poți face la rând?", 8, 50],
  ["Câte ouă poți mânca la micul dejun?", 1, 6, "Câte telecomenzi sunt în casa ta?", 1, 7],
  ["Câte animale ai vrea să ai acasă?", 0, 8, "Câte mașini ai vrea să ai?", 1, 8],
  ["De câte ori pe săptămână te speli pe cap?", 1, 7, "De câte ori pe săptămână mănânci dulce?", 1, 7],
  ["Câte cutii de pizza ar trebui să comandăm acum?", 1, 8, "Câte etaje urci pe scări până obosești?", 2, 12],
  ["Câte secrete știi despre cei de aici?", 0, 10, "Câte glume bune știi?", 0, 10],
  ["De câte ori ai plâns la un film?", 0, 10, "De câte ori ți-ai pierdut cheile?", 0, 8],
  ["De câte ori ți-ai spart telefonul?", 0, 6, "De câte ori ai căzut de pe bicicletă?", 1, 10],
  ["Câte farfurii ai spart în viața ta?", 1, 20, "Câte umbrele ai pierdut?", 0, 8],
  ["Câte ore ai sta la coadă pentru un concert gratis?", 0, 8, "Câte ore te poți juca fără pauză?", 1, 10],
  ["Câți kilometri ai merge pe jos pentru o shaorma bună?", 0, 10, "Câți kilometri poți alerga?", 1, 12],
  ["Câte minute ar trebui să dureze un film?", 80, 150, "Câți lei ai da pe un tricou?", 40, 200],
  ["Câți oameni încap la tine acasă la o petrecere?", 8, 50, "Câtor oameni le scrii de Anul Nou?", 3, 40],
  ["Câte ore pe zi ar trebui să muncească un om?", 3, 8, "Câte ore pe zi e ok să stai pe telefon?", 1, 6],
  ["În ce an ai merge cu o mașină a timpului?", 1500, 2150, "În ce an o să zboare mașinile?", 2030, 2150],
  ["Câte zile ai supraviețui pe o insulă pustie?", 1, 60, "Câte zile ai rezista fără internet?", 1, 30],
  ["Pe câți de aici îi bați la skandenberg?", 0, 4, "Pe câți de aici îi bați la alergat?", 0, 4],
  ["Câte lingurițe de zahăr pui în ceai?", 0, 4, "Câte cuburi de gheață pui în suc?", 0, 5],
  ["Câte încărcătoare ai acasă?", 2, 10, "Câte haine ai pe tine acum?", 3, 9],
  ["La ce oră te culci în weekend?", 22, 24, "La ce oră ar trebui să se termine o petrecere?", 21, 24],
  ["La ce oră ar trebui să înceapă școala?", 8, 11, "Câte ore dormi când n-ai alarmă?", 8, 13],
  ["Câți ani ai vrea să trăiești?", 80, 150, "Câte kilograme crezi că poți ridica?", 20, 120],
  ["Câte cântece știi cap-coadă?", 2, 40, "Câte capitale ai putea spune acum?", 3, 40],
  ["Câte ferestre are casa ta?", 3, 12, "Câte prize are camera ta?", 2, 9],
  ["Câte secunde îți ia să mănânci o clătită?", 10, 60, "Câte secunde reziști la gâdilat?", 2, 40],
  ["Câte șosete fără pereche ai?", 0, 12, "Câte săptămâni de vacanță ar trebui să avem pe an?", 3, 14],
  ["Câte ore ai sta în mașină fără pauză?", 1, 8, "Câte ore ai putea vorbi la telefon cu cineva?", 0, 6]
];

// Note de la 1 la 10
const NOTE = [
  ["Ce notă îți dai la dans?", "Ce notă îți dai la cântat?"],
  ["Ce notă îți dai la glume?", "Ce notă îți dai la mințit?"],
  ["Ce notă îți dai la gătit?", "Ce notă îți dai la răbdare?"],
  ["Ce notă îți dai la ordine?", "Ce notă îți dai la punctualitate?"],
  ["Ce notă îi dai anului ăsta?", "Ce notă îi dai zilei de luni?"],
  ["Cât de frică ți-e de păianjeni, de la 1 la 10?", "Cât de greu te trezești dimineața, de la 1 la 10?"],
  ["Cât de mult urăști să pierzi, de la 1 la 10?", "Cât de mult îți place să ai dreptate, de la 1 la 10?"],
  ["Cât de mult îți place pizza cu ananas, de la 1 la 10?", "Cât de mult îți plac filmele de groază, de la 1 la 10?"],
  ["Cât de mult crezi în extratereștri, de la 1 la 10?", "Cât de mult crezi în horoscop, de la 1 la 10?"],
  ["Cât de mult îți place iarna, de la 1 la 10?", "Cât de mult îți place ciorba de burtă, de la 1 la 10?"],
  ["Cât de bine te-ai descurca într-o invazie cu zombi, de la 1 la 10?", "Cât de bine te-ai descurca la „Chefi la cuțite”, de la 1 la 10?"],
  ["Cât de tare ți-e foame acum, de la 1 la 10?", "Cât de tare ți-e somn acum, de la 1 la 10?"],
  ["Cât de bine desenezi, de la 1 la 10?", "Cât de bine împachetezi cadouri, de la 1 la 10?"],
  ["Cât de bine ții un secret, de la 1 la 10?", "Cât de bine te orientezi fără hartă, de la 1 la 10?"],
  ["Cât curaj ai, de la 1 la 10?", "Câtă energie ai acum, de la 1 la 10?"]
];

// Procente
const PROCENTE = [
  ["Ce procent de baterie ai acum?", "Cât la sută din ce spui e glumă?"],
  ["Cât la sută din oamenii de aici te cunosc cu adevărat?", "Cât la sută din haine nu le mai porți?"]
];

// Oameni: răspunsul e cineva din joc
const OAMENI = [
  ["Cine ar păți-o primul într-un film de groază?", "Cine ar rezista cel mai mult pe o insulă pustie?"],
  ["Cine întârzie mereu?", "Cine doarme cel mai mult?"],
  ["Cine gătește cel mai bine?", "Cine mănâncă cel mai mult?"],
  ["Cine minte cel mai bine?", "Cine spune cele mai bune glume?"],
  ["Cine ar câștiga un concurs de dans?", "Cine ar câștiga un concurs de mâncat clătite?"],
  ["Cine stă cel mai mult pe telefon?", "Cine stă cel mai mult în baie?"],
  ["Cine ar ajunge celebru?", "Cine ar ajunge la știri pentru o prostie?"],
  ["Cine râde cel mai tare?", "Cine sforăie cel mai tare?"],
  ["Cui i-ai da ultima felie de pizza?", "Cui i-ai lăsa telefonul tău deblocat?"],
  ["Pe cine ai lua cu tine în spațiu?", "Pe cine ai suna la un concurs de întrebări?"],
  ["Cine ar pleca de acasă în papuci?", "Cine ar uita de propria zi de naștere?"],
  ["Cine ar conduce cel mai bine o mașină de curse?", "Cine s-ar pierde cu GPS-ul pornit?"],
  ["Cine ar plânge la un film cu câini?", "Cine ar adormi la film?"],
  ["Cine ar cheltui un milion într-o zi?", "Cine ar găsi un milion și l-ar da înapoi?"],
  ["Cine ar fi cel mai bun profesor?", "Cine ar fi cel mai bun spion?"],
  ["Cine are cel mai bun gust la muzică?", "Cine cântă cel mai fals?"],
  ["Cine ar trebui să spele vasele azi?", "Cine ar trebui să aleagă filmul azi?"],
  ["Cine ține cel mai bine un secret?", "Cine bârfește cel mai mult?"],
  ["Cine se supără cel mai repede?", "Cine iartă cel mai repede?"],
  ["Cine s-ar împrieteni cu un urs?", "Cine ar fugi de o găină?"],
  ["Cine ar rezista cel mai puțin fără internet?", "Cine ar rezista cel mai puțin fără să vorbească?"],
  ["Cine câștigă mereu la jocuri?", "Cine trișează la jocuri?"],
  ["Cine ar trebui să aibă canal de YouTube?", "Cine ar trebui să scrie o carte?"],
  ["Pe cine ai suna la 3 noaptea?", "Pe cine ai trimite după pâine pe ploaie?"],
  ["Cine se descurcă cel mai bine cu banii?", "Cine ar cumpăra o prostie doar că e la reducere?"],
  ["Cu cine ai face schimb de viață pentru o zi?", "Cu cine ai vrea să fii în lift când se blochează?"],
  ["Cine ar câștiga la skandenberg?", "Cine ar câștiga la șah?"],
  ["Cine are cele mai multe haine?", "Cine are cele mai ciudate idei?"],
  ["Cine ar ieși primul dintr-un escape room?", "Cine ar intra primul într-o casă bântuită?"],
  ["Cine se trezește cel mai greu?", "Cine se plictisește cel mai repede?"],
  ["Cine face cele mai bune cadouri?", "Cine uită cel mai des unde a pus cheile?"],
  ["Cine ar juca bine într-un film?", "Cine ar putea fi extraterestru?"],
  ["Cine are cea mai suspectă față acum?", "Cine are cel mai frumos zâmbet?"],
  ["Cine ar trebui să primească o medalie azi?", "Cine ar trebui să plătească pizza?"],
  ["Cine vorbește cel mai mult?", "Cine vorbește prin somn?"],
  ["Cui i-ai lăsa câinele o săptămână?", "Cui nu i-ai da cheile de la mașină?"],
  ["Cine ar conduce bine o țară?", "Cine ar conduce bine un circ?"],
  ["Cine ar câștiga la „Survivor”?", "Cine ar pleca primul de la „Survivor”?"],
  ["Cine dansează primul la petreceri?", "Cine pleacă primul de la petreceri?"],
  ["Cine ar repara orice prin casă?", "Cine ar strica orice prin casă?"]
];

// Cuvinte: întrebare, apoi câteva răspunsuri posibile (le folosesc doar roboții)
const CUVINTE = [
  ["Zi un animal pe care l-ai ține în casă.", "pisică,câine,papagal,hamster", "Zi un animal de care ți-e frică.", "șarpe,câine,șobolan,rechin"],
  ["Zi o mâncare pe care ai mânca-o zilnic.", "pizza,paste,cartofi prăjiți,ciorbă", "Zi o mâncare de sărbători.", "sarmale,cozonac,friptură,salată boeuf"],
  ["Zi ceva ce iei cu tine la mare.", "prosop,ochelari,apă,umbrelă", "Zi ceva ce iei cu tine la munte.", "rucsac,apă,bocanci,geacă"],
  ["Zi ceva din frigiderul tău.", "lapte,ouă,iaurt,măsline", "Zi o mâncare care nu-ți place.", "ficat,măsline,ciuperci,conopidă"],
  ["Zi un oraș în care te-ai muta.", "Cluj,Barcelona,Londra,Brașov", "Zi un oraș prea aglomerat.", "București,Londra,Istanbul,New York"],
  ["Zi ceva roșu.", "măr,căpșună,trandafir,roșie", "Zi ceva dulce.", "căpșună,ciocolată,miere,tort"],
  ["Zi ceva rotund.", "minge,roată,pizza,farfurie", "Zi ceva ce arunci.", "minge,gunoi,zaruri,pietre"],
  ["Zi ceva ce miroase bine.", "cafea,pâine,parfum,flori", "Zi ceva ce bei sau mănânci dimineața.", "cafea,ceai,ouă,cereale"],
  ["Zi ceva ce faci când plouă.", "dorm,film,ceai,citesc", "Zi ceva ce faci când te plictisești.", "telefon,dorm,mănânc,desenez"],
  ["Zi un cuvânt pentru ziua de luni.", "somn,cafea,greu,frig", "Zi un cuvânt pentru iarnă.", "frig,zăpadă,ceai,somn"],
  ["Zi ceva ce uiți des.", "chei,telefon,umbrela,parole", "Zi ceva ce ai mereu la tine.", "telefon,chei,bani,căști"],
  ["Zi un cadou bun pentru cineva de aici.", "căști,carte,ciocolată,parfum", "Zi ceva ce ți-ai cumpăra mâine.", "pantofi,căști,ciocolată,telefon"],
  ["Zi o superputere.", "zbor,invizibilitate,teleportare,viteză", "Zi ceva ce ai vrea să știi să faci.", "zbor,pian,schi,gătit"],
  ["Zi un sport pe care l-ai practica.", "tenis,înot,fotbal,box", "Zi un sport plictisitor.", "golf,șah,curling,fotbal"],
  ["Zi ceva prea scump.", "telefoane,case,mașini,vacanțe", "Zi ceva ce ți-ai dori acum.", "vacanță,mașină,pizza,somn"],
  ["Zi ceva ce se strică repede.", "lapte,căști,pâine,banane", "Zi ceva ce ai în bucătărie.", "pâine,cuptor,banane,sare"],
  ["Zi ceva ce te enervează.", "alarma,traficul,țânțarii,coada", "Zi un sunet de dimineață.", "alarma,păsări,vecinul,cafetiera"],
  ["Zi ceva ce ai lua pe o insulă pustie.", "cuțit,apă,telefon,carte", "Zi ceva ce ții lângă pat.", "telefon,apă,carte,lampă"],
  ["Zi o meserie grea.", "doctor,miner,profesor,pompier", "Zi o meserie pe care ai încerca-o.", "pilot,bucătar,actor,doctor"],
  ["Zi ceva ce zboară.", "avion,albină,porumbel,liliac", "Zi ceva de care ți-e frică.", "albine,înălțimi,întuneric,avion"],
  ["Zi o culoare bună pentru o mașină.", "negru,alb,roșu,gri", "Zi o culoare bună pentru un dormitor.", "alb,gri,verde,albastru"],
  ["Zi un fruct bun.", "mango,banană,căpșună,pepene", "Zi ceva galben.", "banană,lămâie,soare,mango"],
  ["Zi un film pe care l-ai revedea.", "Shrek,Titanic,Coco,Avatar", "Zi un film la care ai plâns sau te-ai speriat.", "Titanic,Coco,Hachiko,Frozen"],
  ["Zi un joc din copilărie.", "ascunselea,șotron,fotbal,lapte gros", "Zi ceva ce faci cu prietenii.", "fotbal,povești,jocuri,ieșim"],
  ["Zi un nume bun pentru un câine.", "Max,Bobiță,Rex,Luna", "Zi un nume bun pentru o barcă.", "Luna,Max,Steaua,Titanic"],
  ["Zi ceva ce pui pe pizza.", "șuncă,cașcaval,ciuperci,măsline", "Zi ceva ce pui în omletă.", "cașcaval,șuncă,roșii,ceapă"],
  ["Zi ceva ce pui în salată.", "roșii,castraveți,ceapă,ulei", "Zi ceva ce crește în grădină.", "roșii,ceapă,flori,castraveți"],
  ["Zi ceva ce găsești sub pat.", "praf,șosete,cutii,monede", "Zi ceva ce găsești în mașină.", "praf,bonuri,apă,monede"],
  ["Zi o scuză când întârzii.", "traficul,alarma,ploaia,am uitat", "Zi o scuză ca să nu speli vasele.", "am teme,am uitat,mă doare mâna,mi-e somn"],
  ["La ce te gândești când auzi „vară”?", "mare,soare,vacanță,înghețată", "La ce te gândești când auzi „vacanță”?", "mare,somn,avion,munte"],
  ["La ce te gândești când auzi „iarnă”?", "zăpadă,frig,brad,ceai", "La ce te gândești când auzi „Crăciun”?", "brad,cadouri,zăpadă,sarmale"],
  ["Zi ceva ce ai mânca la miezul nopții.", "pizza,cereale,ciocolată,shaorma", "Zi ceva ce ai mânca acum.", "pizza,shaorma,sarmale,paste"],
  ["Zi ceva ce faci la un drum lung cu mașina.", "dorm,muzică,mănânc,povești", "Zi ceva ce faci înainte de culcare.", "telefon,citesc,duș,mănânc"],
  ["Zi ceva moale.", "pernă,pisică,pâine,pătură", "Zi ceva alb.", "zăpadă,pernă,lapte,nor"],
  ["Zi ceva mic.", "furnică,nasture,cercel,ac", "Zi ceva ce pierzi ușor.", "chei,cercel,răbdarea,bani"],
  ["Zi ceva ce strălucește.", "soare,aur,stele,artificii", "Zi ceva ce vezi noaptea.", "stele,luna,artificii,lilieci"],
  ["Zi ceva rece.", "gheață,înghețată,zăpadă,limonadă", "Zi ceva bun vara.", "înghețată,pepene,limonadă,piscină"],
  ["Zi ceva care face zgomot.", "bormașină,câine,tobe,avion", "Zi ceva ce au vecinii.", "câine,bormașină,mașină,copii"]
];

const MULT = 9999999;
const bag = s => s.split(",");
// y: felul răspunsului (n = număr, o = om, c = cuvânt), m: cel mai mare număr acceptat
export const PAIRS = [
  ...NUMERE.map(([a, a0, a1, b, b0, b1]) => ({ y: "n", m: MULT, a: { x: a, r: [a0, a1] }, b: { x: b, r: [b0, b1] } })),
  ...NOTE.map(([a, b]) => ({ y: "n", m: 10, a: { x: a, r: [2, 10] }, b: { x: b, r: [2, 10] } })),
  ...PROCENTE.map(([a, b]) => ({ y: "n", m: 100, a: { x: a, r: [5, 100] }, b: { x: b, r: [5, 90] } })),
  ...OAMENI.map(([a, b]) => ({ y: "o", a: { x: a }, b: { x: b } })),
  ...CUVINTE.map(([a, aw, b, bw]) => ({ y: "c", a: { x: a, w: bag(aw) }, b: { x: b, w: bag(bw) } }))
];

export const keyOf = pair => { let h = 5381; for (const c of pair.a.x) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };

// Alege o pereche nefolosită. Majoritatea sunt numere; oamenii și cuvintele nu vin de două ori la rând.
export function draw(used, recent, rnd) {
  const last = recent[recent.length - 1];
  const kinds = ["n", "n", "n", "n", "o", "o", "o", "c", "c", "c"].filter(y => y === "n" ? !(last === "n" && recent[recent.length - 2] === "n") : y !== last);
  const y = kinds[Math.floor(rnd() * kinds.length)];
  const all = PAIRS.filter(p => p.y === y);
  let free = all.filter(p => used.indexOf(keyOf(p)) < 0);
  if (!free.length) { const keys = all.map(keyOf); used = used.filter(k => keys.indexOf(k) < 0); free = all; }
  const p = free[Math.floor(rnd() * free.length)], flip = rnd() < .5;
  return { used: [...used, keyOf(p)], pair: { y, m: p.m, a: flip ? p.b : p.a, b: flip ? p.a : p.b } };
}
