// Întrebările. Fiecare rând e o pereche: una o primesc toți, cealaltă doar impostorul.
// Care e care se alege la întâmplare, deci amândouă trebuie să meargă ca întrebare principală.
// Regula unei perechi bune: răspunsul la una sună jenant sau absurd la cealaltă, dar se poate apăra.

// Numere: întrebare, de la, până la (cât ar răspunde un om obișnuit; de aici aleg roboții)
const NUMERE = [
  // obiceiuri despre care nu vorbește nimeni
  ["De câte ori pe săptămână faci duș?", 3, 7, "De câte ori pe săptămână mănânci dulciuri?", 1, 7],
  ["Câte minute stai pe toaletă?", 2, 20, "Câte minute faci până la școală sau la muncă?", 5, 60],
  ["Câte zile la rând porți aceleași șosete?", 1, 3, "După câte zile nu mai mănânci pizza din frigider?", 1, 5],
  ["De câte ori pe lună îți schimbi așternuturile?", 1, 4, "De câte ori pe lună comanzi mâncare?", 0, 10],
  ["De câte ori pe zi te speli pe dinți?", 1, 3, "De câte ori pe zi mănânci?", 2, 6],
  ["Câte zile ai rezista fără duș?", 1, 7, "Câte zile ai rezista fără telefon?", 0, 30],
  ["Câte zile poate sta un vas murdar în chiuvetă?", 0, 5, "Câte zile pe săptămână ai vrea să lucrezi?", 0, 5],
  ["De câte ori pe zi vorbești cu tine?", 0, 20, "De câte ori pe zi te speli pe mâini?", 3, 12],
  ["Câte ore pe zi te gândești la mâncare?", 1, 10, "Câte ore pe zi stai pe scaun?", 3, 12],
  ["Câte minute îți ia să arăți a om dimineața?", 2, 60, "Câte minute fierbi un ou?", 3, 12],
  ["Câte secunde poate sta mâncarea pe jos și tot o mănânci?", 0, 10, "Câte secunde îți ia să zici alfabetul?", 5, 20],
  ["De câte ori ai mâncat ceva căzut pe jos?", 1, 50, "De câte ori ai mers cu trenul?", 1, 50],
  ["Câte ore dormi pe noapte?", 5, 10, "Câte ore pe zi stai degeaba?", 0, 8],
  ["Câte pungi ai în punga cu pungi?", 10, 100, "Câte poze faci într-o zi de vacanță?", 5, 100],
  // mici rușini
  ["Câte minciuni ai zis azi?", 0, 5, "Câte pahare de apă ai băut azi?", 1, 8],
  ["De câte ori ai zis „sunt pe drum” și erai încă în pat?", 1, 40, "De câte ori ai fost la mare?", 2, 30],
  ["De câte ori te-ai uitat pe furiș în telefonul altcuiva?", 0, 10, "De câte ori ai văzut „Singur acasă”?", 2, 20],
  ["Câte lucruri ai spart și n-ai recunoscut?", 0, 10, "În câte țări ai fost?", 0, 12],
  ["Câte cadouri primite ai dat mai departe?", 0, 10, "Câte cadouri ai primit anul ăsta?", 1, 20],
  ["Câte plante ai uscat în viața ta?", 0, 20, "Câte grupuri de WhatsApp ai pe mut?", 0, 30],
  ["De câte ori ai trimis un mesaj la cine nu trebuia?", 0, 10, "De câte ori ți-ai uitat parola anul ăsta?", 0, 15],
  ["De câte ori ai adormit la un film bun?", 0, 20, "De câte ori ai urcat pe munte?", 1, 30],
  ["De câte ori ai zis „încă cinci minute” azi?", 0, 5, "De câte ori ai deschis frigiderul azi?", 1, 12],
  ["De câte ori ți-a zis cineva „lasă telefonul” săptămâna asta?", 0, 30, "De câte ori ai ieșit din casă săptămâna asta?", 2, 20],
  ["Câți oameni ar trebui să-ți ceară scuze?", 0, 10, "Câți vecini știi după nume?", 0, 12],
  // vârste
  ["La câți ani ai renunțat la suzetă?", 1, 4, "La câți ani ai învățat să mergi pe bicicletă?", 4, 10],
  ["La câți ani ai învățat să-ți legi șireturile?", 4, 8, "La câți ani ai avut primul telefon?", 7, 16],
  ["La câți ani nu ți-a mai fost frică de întuneric?", 4, 12, "La câți ani ai mers prima dată cu avionul?", 2, 30],
  ["Până la ce vârstă e ok să stai cu părinții?", 18, 40, "Câte grade sunt perfecte la plajă?", 25, 33],
  ["Ce vârstă simți că ai?", 5, 90, "Câte grade trebuie să fie iarna în casă?", 19, 25],
  ["De la câți ani ești oficial bătrân?", 45, 85, "Cu câți kilometri pe oră ai conduce prin oraș?", 30, 60],
  ["Câți ani ai vrea să trăiești?", 80, 150, "De la câți lei e prea scumpă o pizza?", 50, 100],
  ["Câte sarmale poți mânca la o masă?", 3, 12, "Câți ani are frigiderul vostru?", 1, 18],
  // bani
  ["Câți lei ai pune în plic la o nuntă?", 300, 1000, "Câți lei ai da pe o pereche de blugi?", 80, 400],
  ["Câți lei lași bacșiș la restaurant?", 10, 50, "Câți lei ai da pe o pereche de adidași?", 150, 700],
  ["Câți lei ai da ca să afli ce vorbesc alții despre tine?", 0, 500, "Câți lei ai da pe o umbrelă?", 20, 100],
  ["Pentru câți lei ai mânca o râmă?", 50, 5000, "Pentru câți lei ai sta o săptămână fără telefon?", 50, 2000],
  ["Pentru câți lei te-ai rade în cap?", 100, 9000, "Câți lei ai da pe o vacanță de o săptămână?", 1000, 6000],
  ["Pentru câți lei ai dormi într-o casă bântuită?", 100, 5000, "Câți pași ai făcut azi?", 500, 9000],
  ["Pentru câți lei ai cânta la metrou?", 50, 2000, "Câți oameni ai chema la nunta perfectă?", 20, 300],
  // cât reziști
  ["Câte zile poți ține un secret?", 0, 100, "După câte zile arunci o banană?", 2, 10],
  ["Câte secunde îți ia să te enervezi?", 1, 60, "În câte secunde alergi 100 de metri?", 12, 40],
  ["Câte minute poți asculta pe cineva până te plictisești?", 1, 30, "Câte minute poți sta fără telefon?", 5, 90],
  ["Câte minute ține o ceartă de-a ta?", 2, 60, "Câte minute stai la duș?", 4, 30],
  ["După câte ore vrei să plece musafirii?", 1, 6, "Câte ore dormi când n-ai treabă?", 7, 13],
  ["Câte zile ai supraviețui într-o invazie de zombi?", 1, 60, "Câte zile ai rezista fără să vorbești?", 0, 10],
  ["Câți kilometri mergi pe jos până începi să te plângi?", 1, 15, "Cu câți kilometri pe oră alergi?", 5, 25],
  ["Câte etaje urci până începi să te plângi?", 1, 10, "Câte felii de pizza ai mânca acum?", 1, 10],
  ["Câte ore ai sta la coadă pentru ceva gratis?", 0, 8, "Câte ore ai sta pe plajă?", 1, 8],
  ["Câte clătite ai mânca doar ca să nu rămână altora?", 2, 15, "Câte perne ai în pat?", 1, 6],
  ["La câte minute îți verifici telefonul?", 1, 60, "Câte minute întârzii de obicei?", 0, 40],
  // despre cei de lângă tine
  ["Câți ani are omul din dreapta ta, după cum se poartă?", 3, 70, "Câte zile ai rezista pe o insulă cu omul din dreapta ta?", 1, 60],
  ["Câte secunde ai rezista la trântă cu omul din stânga ta?", 2, 60, "Câte secunde poți să nu clipești?", 10, 60],
  ["Câți lei i-ai împrumuta omului din stânga ta?", 5, 1000, "Câți lei ai da ca să nu mai speli vase un an?", 50, 2000],
  ["Câți oameni de aici te enervează uneori?", 0, 4, "Câți oameni de aici sunt mai înalți ca tine?", 0, 4],
  ["Câți oameni de aici trișează la jocuri?", 0, 4, "Câți oameni de aici au șosete negre acum?", 0, 4],
  ["Câți oameni de aici ți-ar răspunde la telefon la 3 noaptea?", 0, 4, "Pe câți oameni de aici îi bați la skandenberg?", 0, 4],
  ["De câte ori pe zi se laudă omul din dreapta ta?", 0, 15, "De câte ori pe zi râde omul din dreapta ta?", 2, 30],
  // altele
  ["În ce an ai fi vrut să te naști?", 1900, 2040, "În ce an o să mergem în vacanță pe Lună?", 2030, 2100],
  ["Câți oameni știu parola de la telefonul tău?", 0, 4, "Câți oameni ar veni să te ajute la mutat mobilă?", 0, 8],
  ["Câte alarme îți pui dimineața?", 1, 8, "Câte bancuri bune știi?", 0, 10],
  ["Câte zile mai lași bradul după Anul Nou?", 1, 40, "Câte zile de vacanță ai mai vrea acum?", 3, 30]
];

// De la 1 la 10
const NOTE = [
  ["Ce notă dai glumelor omului din stânga ta?", "Ce notă dai hainelor omului din stânga ta?"],
  ["Ce notă dai mâncării făcute de omul din dreapta ta?", "Ce notă dai dansului omului din dreapta ta?"],
  ["Cât ai vrea să locuiești cu omul din dreapta ta, de la 1 la 10?", "Cât ai vrea să sari cu parașuta, de la 1 la 10?"],
  ["Câtă minte ai, de la 1 la 10?", "Câtă foame ai, de la 1 la 10?"],
  ["Câtă răbdare ai, de la 1 la 10?", "Cât somn ai, de la 1 la 10?"],
  ["Ce notă îți dai la mințit?", "Ce notă îți dai la curățenie?"],
  ["Ce notă îți dai la gătit?", "Ce notă îți dai la cântat în public?"],
  ["Ce notă îți dai la volan, chiar și în jocuri?", "Ce notă îți dai la împăturit haine?"],
  ["Ce notă dai anului ăsta?", "Ce notă dai ultimei tale tunsori?"],
  ["Cât de mult îți iubești familia, de la 1 la 10?", "Cât de mult îți place ciorba de burtă, de la 1 la 10?"],
  ["Cât de bine dansezi, de la 1 la 10?", "Cât de tare sforăi, de la 1 la 10?"],
  ["Cât de frică ți-e de dentist, de la 1 la 10?", "Cât de frică ți-e de găini, de la 1 la 10?"],
  ["Cât de des ai dreptate, de la 1 la 10?", "Cât de des îți pierzi lucrurile, de la 1 la 10?"],
  ["Cât de bine arăți dimineața, de la 1 la 10?", "Cât de bine te descurci la matematică, de la 1 la 10?"],
  ["Cât de mult crezi în horoscop, de la 1 la 10?", "Cât de mult crezi ce zice omul din stânga ta, de la 1 la 10?"],
  ["Cât de mult îți place să muncești, de la 1 la 10?", "Cât de mult îți place pizza cu ananas, de la 1 la 10?"],
  ["Câtă dramă faci când răcești, de la 1 la 10?", "Câtă ordine e în camera ta, de la 1 la 10?"]
];

// Procente
const PROCENTE = [
  ["Cât la sută asculți din ce zice omul din stânga ta?", "Ce procent de baterie ai acum?"],
  ["Cât la sută din viața ta e haos?", "Cât la sută din haine nu le mai porți?"],
  ["Câte șanse la sută ai să câștigi jocul ăsta?", "Câte șanse la sută ai să prinzi autobuzul când întârzii?"],
  ["Cât la sută din ce spui e adevărat?", "Cât la sută din pizza ta ai împărți cu cineva?"]
];

// Oameni: răspunsul e cineva din joc. Una e un compliment, cealaltă o înțepătură.
const OAMENI = [
  ["Cine gătește cel mai bine?", "Cui îi miros cel mai tare picioarele?"],
  ["Cine dansează cel mai bine?", "Cine arată cel mai ciudat când dansează?"],
  ["Cine arată bine și la 7 dimineața?", "Cine arată ca un zombi la 7 dimineața?"],
  ["Cine e cu adevărat șeful aici?", "Cine doar crede că e șeful aici?"],
  ["Cine e cel mai harnic om de aici?", "Cine dispare când trebuie spălate vasele?"],
  ["Cine dă cele mai bune sfaturi?", "Cine dă sfaturi fără să-i ceară nimeni?"],
  ["Cine te face să râzi cel mai tare?", "De cine râzi cel mai des?"],
  ["Cine se uită cel mai mult în oglindă?", "Cine ar trebui să se uite mai des în oglindă?"],
  ["Cine ține cel mai bine un secret?", "Cine ți-ar spune secretul în cinci minute?"],
  ["Cine ar câștiga un Oscar?", "Cine face o dramă din orice?"],
  ["Cine e cel mai curajos om de aici?", "Cine urlă când vede un gândac?"],
  ["Cine ar supraviețui unei invazii de zombi?", "Pe cine ai da zombilor ca să scapi tu?"],
  ["Cu cine ai pleca mâine în vacanță?", "Cu cine n-ai rezista o zi în mașină?"],
  ["Cui i-ai lăsa casa o săptămână?", "Cine ar da foc la bucătărie făcând un ou?"],
  ["Cine ar ajunge milionar?", "Cine ar pierde un milion într-o zi?"],
  ["Cine se îmbracă cel mai bine?", "Cine are nevoie urgentă de haine noi?"],
  ["Pe cine ai suna la necaz?", "Cui îi vezi apelul și nu răspunzi?"],
  ["Cine ar câștiga la „Vocea României”?", "Cine ar fi dat afară din cor?"],
  ["Cui i-ai da volanul la drum lung?", "Cine s-ar pierde cu GPS-ul pornit?"],
  ["Cine e cel mai generos om de aici?", "Cine îți e dator cu ceva?"],
  ["Cine ar fi un profesor bun?", "Cine ar fi dat afară din clasă?"],
  ["Cine are cel mai bun suflet?", "Cine ar mânca ultima prăjitură și ar nega?"],
  ["Cine e cel mai matur om de aici?", "Cine se supără când pierde la un joc?"],
  ["Pe cine ai vrea mereu în echipa ta?", "Cine trișează la jocuri?"],
  ["Cine ar fi un supererou?", "Cine ar fi personajul negativ într-un film?"],
  ["Cine face cele mai frumoase cadouri?", "Cine ți-ar da un cadou primit de la alții?"],
  ["Cine e cel mai deștept om de aici?", "Cine ar împinge o ușă pe care scrie „Trage”?"],
  ["Cine e cel mai calm om de aici?", "Cine s-ar certa cu un bancomat?"],
  ["Cine face cele mai bune poze?", "Cine iese cu ochii închiși în toate pozele?"],
  ["Cu cine ai împărți o cameră?", "Cu cine n-ai putea sta o lună în aceeași casă?"],
  ["Cine ar conduce bine o țară?", "Cine ar promite orice ca să scape?"],
  ["Cine are cea mai frumoasă voce?", "Cine cântă la duș de aud vecinii?"],
  ["Cine mănâncă cel mai sănătos?", "Cine ascunde dulciuri prin casă?"],
  ["Cine e mereu la timp?", "Din cauza cui întârzie toată lumea?"],
  ["Cine are cele mai bune idei?", "Cine are idei care se termină prost?"],
  ["Cine ar rezista o lună fără telefon?", "Cine ar plânge după o oră fără net?"],
  ["Cine spune cele mai bune glume?", "Cine râde la propriile glume?"],
  ["Cine ar câștiga la „Survivor”?", "Cine ar pleca din prima zi de la „Survivor”?"],
  ["Cine știe să repare orice?", "Cine strică tot ce atinge?"],
  ["Cine ascultă cel mai bine?", "Cine vorbește peste toată lumea?"],
  ["Cu cine ai vrea să se blocheze liftul?", "Cine ar intra în panică într-un lift blocat?"],
  ["Cine are cea mai bună memorie?", "Cine uită de ce a intrat în cameră?"],
  ["Cine ar fi un detectiv bun?", "Cine ar lăsa urme peste tot?"],
  ["Cine merită o medalie azi?", "Cine merită să spele vasele azi?"],
  ["Cine are cel mai mult noroc?", "Cui i se strică mereu ceva?"],
  ["Cine ar fi un spion bun?", "Cine n-ar putea fi spion, pentru că râde?"],
  ["Cine are față de om serios?", "Cine are față de om care ascunde ceva?"],
  ["Cu cine ai deschide o afacere?", "Cui nu i-ai da niciodată cardul tău?"],
  ["Cine se trezește vesel?", "Cu cine nu vorbești înainte de cafea?"],
  ["Cine e cel mai romantic om de aici?", "Cine ar uita de propria nuntă?"]
];

// Cuvinte: întrebare, apoi câteva răspunsuri posibile (le folosesc doar roboții)
const CUVINTE = [
  ["Zi ceva din frigiderul tău.", "brânză,lapte,ouă,muștar", "Zi ceva de sub patul tău.", "praf,șosete,cutii,o minge"],
  ["Zi ceva ce ai în buzunar.", "chei,telefon,bani,șervețele", "Zi ceva ce pui în ciorbă.", "cartofi,morcovi,sare,leuștean"],
  ["Zi un cadou bun pentru o profesoară.", "flori,ciocolată,un stilou,o carte", "Zi ceva ce arunci la gunoi.", "coji de ou,ambalaje,flori uscate,resturi"],
  ["Zi ceva ce faci la duș.", "cânt,mă gândesc,mă spăl,fredonez", "Zi ceva ce faci la un interviu de angajare.", "zâmbesc,mint,transpir,răspund"],
  ["Zi un animal care te reprezintă.", "pisică,leu,urs,leneș", "Zi un animal pe care îl mănânci.", "pui,porc,pește,vită"],
  ["Zi un animal care seamănă cu omul din stânga ta.", "urs,pisică,veveriță,panda", "Zi un animal pe care l-ai ține în casă.", "câine,pisică,papagal,hamster"],
  ["Zi o poreclă pentru omul din dreapta ta.", "Bombonel,Turbo,Boss,Pufi", "Zi un nume bun pentru un câine.", "Rex,Bobiță,Max,Azor"],
  ["Descrie-ți familia într-un cuvânt.", "gălăgie,haos,iubire,nebunie", "Descrie un circ într-un cuvânt.", "gălăgie,distracție,nebunie,culoare"],
  ["Descrie-ți camera într-un cuvânt.", "haos,mică,comodă,caldă", "Descrie o peșteră într-un cuvânt.", "întuneric,rece,umedă,adâncă"],
  ["Descrie într-un cuvânt cum dansezi.", "fabulos,ciudat,robot,haos", "Descrie un pinguin într-un cuvânt.", "simpatic,caraghios,elegant,clătinat"],
  ["Descrie anul ăsta într-un cuvânt.", "lung,obositor,bun,nebun", "Descrie un drum cu trenul într-un cuvânt.", "lung,lent,frumos,întârziat"],
  ["Descrie ziua de luni într-un cuvânt.", "durere,somn,groaznic,lungă", "Descrie o vizită la dentist într-un cuvânt.", "frică,durere,scump,curaj"],
  ["Descrie omul din stânga ta într-un cuvânt.", "energie,mister,zâmbet,gălăgie", "Descrie o ciorbă bună într-un cuvânt.", "fierbinte,acră,sățioasă,acasă"],
  ["Zi ceva ce iei cu tine la toaletă.", "telefonul,o carte,hârtie,răbdare", "Zi ceva ce iei cu tine la picnic.", "o pătură,sandvișuri,apă,o minge"],
  ["Ce titlu ar avea filmul vieții tale?", "Încă cinci minute,Haos total,Unde-s cheile,Somn ușor", "Ce titlu ar avea un film cu zombi?", "Fugi,Haos total,Noaptea lor,Mușcătura"],
  ["Ce titlu ar avea o carte despre cei de aici?", "Circul,Gașca nebună,Casa cu gălăgie,Haos", "Ce titlu ar avea un documentar cu maimuțe?", "Gașca din copac,Jungla,Banane,Haos"],
  ["Ce strigi când câștigi la loto?", "Daaaa!,Nu cred!,Gata munca!,Aaaaa!", "Ce strigi când vezi un șoarece?", "Aaaaa!,Ajutor!,Prinde-l!,Nu cred!"],
  ["Ce-i zici unui urs în pădure?", "Bună ziua,Pa,N-am gust bun,Stai acolo", "Ce-i zici unui musafir care nu mai pleacă?", "Noapte bună,E târziu,Pa,Mai stai?"],
  ["Ce zici când primești un cadou urât?", "Vai ce frumos,Mulțumesc,Nu trebuia,Interesant", "Ce zici când calci în ceva ud, în șosete?", "Bleah,Nu se poate,Cine a făcut asta,Super"],
  ["Zi ceva ce faci când nu te vede nimeni.", "dansez,mănânc,cânt,mă strâmb", "Zi ceva ce faci la o nuntă.", "dansez,mănânc,fac poze,plâng"],
  ["Zi un motiv să pleci de la o petrecere.", "somnul,muzica,gălăgia,mi-e foame", "Zi un motiv să suni la pompieri.", "foc,fum,pisica în copac,liftul blocat"],
  ["Zi un motiv bun să te căsătorești.", "dragoste,tortul,cadourile,compania", "Zi un motiv bun să-ți iei câine.", "compania,plimbările,dragoste,paza"],
  ["Zi ceva ce ai mânca doar pe bani.", "gândaci,melci,ceapă crudă,un ardei iute", "Zi ceva ce ai mânca la desert.", "tort,înghețată,clătite,papanași"],
  ["Zi ceva ce pui pe pâine.", "unt,gem,zacuscă,brânză", "Zi ceva ce îți pui pe față.", "cremă,o mască,ochelari,săpun"],
  ["Zi ceva ce faci cu ochii închiși.", "dorm,visez,mă gândesc,ascult", "Zi ceva ce n-ai voie să faci la volan.", "dorm,scriu,mănânc,dansez"],
  ["Zi un loc bun de dormit.", "patul,canapeaua,un hamac,trenul", "Zi un loc unde te-ai ascunde de musafiri.", "baia,dulapul,sub pat,podul"],
  ["Zi ceva ce i-ai cumpăra omului din stânga ta.", "un ceas,ciocolată,o carte,un parfum", "Zi ceva ce costă 5 lei.", "un covrig,o gumă,apă,un pix"],
  ["Zi un sunet pe care îl auzi de la vecini.", "bormașina,lătrat,muzică,țipete", "Zi un sunet pe care îl auzi la zoo.", "răget,urlete,ciripit,țipete"],
  ["Zi ceva ce face un bebeluș toată ziua.", "doarme,plânge,mănâncă,râde", "Zi ceva ce face omul din dreapta ta toată ziua.", "doarme,vorbește,mănâncă,stă pe telefon"],
  ["Zi ceva ce ai salva dacă se inundă casa.", "telefonul,pisica,pozele,laptopul", "Zi ceva ce ai vinde pe OLX.", "bicicleta,canapeaua,telefonul,o geacă"],
  ["Ce scrie pe un bilet lipit pe frigider?", "Cumpără lapte,Nu mânca,Te iubesc,Spală vasele", "Ce scrie pe un bilet lăsat pe parbriz?", "Ai blocat ieșirea,Scuze,Sună-mă,Învață să parchezi"],
  ["Ce-i șoptești cuiva la cinema?", "Cine e ăsta?,Taci,Mi-e somn,Dă popcorn", "Ce-i șoptești unui cal?", "Hai băiete,Ușor,Mi-e frică,Bravo"],
  ["Zi o superputere inutilă.", "adorm oriunde,ghicesc ora,miros ploaia,găsesc șosete", "Zi un talent de-al tău.", "gătitul,adorm oriunde,desenul,glumele"],
  ["Zi ceva ce te enervează la oameni.", "minciuna,întârzierile,gălăgia,lauda", "Zi ceva ce te enervează la țânțari.", "bâzâitul,mușcătura,că există,gălăgia"],
  ["Zi ceva ce au în comun toți cei de aici.", "foamea,gălăgia,umorul,lenea", "Zi ceva ce au în comun toate pisicile.", "lenea,blana,foamea,somnul"],
  ["Zi ceva ce miroase bine.", "cafeaua,pâinea,cozonacul,ploaia", "Zi ceva ce miroase suspect.", "frigiderul,șosetele,gunoiul,peștele"],
  ["Ce zici la telefon când vrei să închizi?", "N-am semnal,Te sun eu,Hai pa,Am treabă", "Ce zici când intri într-un lift plin?", "Scuze,Bună ziua,Mai încap?,Urc pe scări"],
  ["Zi o regulă din casa ta.", "papuci la ușă,stinge lumina,fără țipete,liniște la 10", "Zi o regulă dintr-o închisoare.", "stinge lumina,fără vizite,liniște la 10,program fix"],
  ["Ce n-ai vrea să auzi de la un pilot de avion?", "Ups,Unde suntem?,E prima dată,Aoleu", "Ce n-ai vrea să auzi de la frizer?", "Ups,Aoleu,Crește la loc,E la modă"],
  ["Ce n-ai vrea să auzi de la un bucătar?", "A căzut pe jos,Ups,E de ieri,Mai trăiește", "Ce n-ai vrea să auzi de la un tatuator?", "Ups,Cum se scrie?,E de probă,Merge și așa"],
  ["Zi un ingredient secret pentru sarmale.", "dragoste,afumătură,mărar,răbdare", "Zi un ingredient pentru o poțiune magică.", "dragoste,praf de stele,o pană,mărar"],
  ["Ce ai face dacă nu te-ar vedea nimeni o zi?", "sperii lumea,film gratis,dorm,mănânc tot", "Ce ai face dacă ar pica netul o zi?", "dorm,citesc,plâng,ies afară"],
  ["Zi o scuză când întârzii.", "traficul,alarma,ploaia,am uitat", "Zi o scuză când îți iese prost mâncarea.", "cuptorul,rețeta,am uitat,așa se face"],
  ["Zi ceva din geanta unei bunici.", "bomboane,batiste,ochelari,o umbrelă", "Zi ceva din comoara unor pirați.", "aur,monede,o hartă,coroane"],
  ["Ce ar zice un câine dacă ar vorbi?", "Mi-e foame,Hai afară,Te iubesc,Cine e la ușă?", "Ce zice un copil din cinci în cinci minute?", "Mi-e foame,De ce?,Ajungem?,Mi-e sete"],
  ["Zi ceva ce repari cu scotch.", "o cutie,ochelarii,o carte,un cablu", "Zi ceva ce strici des.", "căștile,ochelarii,surprizele,planurile"],
  ["Ce faci în prima zi de vacanță?", "dorm,nimic,împachetez,sar în apă", "Ce faci în ultima zi de vacanță?", "plâng,dorm,împachetez,număr banii"],
  ["Ce-i spui cuiva care ți-a mâncat prăjitura?", "Adio,Ai glumit?,Îmi ești dator,Era bună?", "Ce-i spui cuiva la aeroport?", "Drum bun,Adio,Scrie când ajungi,Nu uita pașaportul"],
  ["Zi ceva ce n-ai împrumuta nimănui.", "periuța,telefonul,perna,mașina", "Zi ceva ce uiți mereu să iei cu tine.", "umbrela,cheile,periuța,încărcătorul"],
  ["Cu ce ai alunga un hoț din casă?", "o tigaie,o mătură,un câine,un papuc", "Cu ce mănânci cel mai bine o ciorbă?", "smântână,o lingură mare,ardei iute,pâine"]
];

// Desene: toți desenează un lucru, impostorul altul care poate ieși la fel
const DESENE = [
  ["o pisică", "un tigru"], ["un câine", "o oaie"], ["un nor", "un miel"], ["un cartof", "o piatră"],
  ["o bicicletă", "o pereche de ochelari"], ["un brad", "o săgeată"], ["un munte", "un cort"], ["o banană", "o lună"],
  ["o ciupercă", "o umbrelă"], ["un morcov", "un cornet de înghețată"], ["un cactus", "o mână"], ["un televizor", "un cuptor cu microunde"],
  ["un ou ochi", "o floare"], ["un telefon", "o ușă"], ["o inimă", "o căpșună"], ["un copac", "un broccoli"],
  ["un creion", "o rachetă"], ["un tort", "o pălărie"], ["un arici", "o perie"], ["o girafă", "o macara"],
  ["un elefant", "un aspirator"], ["un cal", "o cămilă"], ["un fluture", "o fundă"], ["un șarpe", "un râu"],
  ["un păianjen", "un soare"], ["un robot", "un frigider"], ["o mașină", "un papuc"], ["o balenă", "un submarin"],
  ["un melc", "un covrig"], ["o fantomă", "un om sub pătură"], ["un pinguin", "un domn la costum"], ["un om de zăpadă", "un opt"],
  ["un bebeluș", "un bunic"], ["un om care dansează", "un om care cade"], ["un om care doarme", "un om la plajă"], ["o insulă pustie", "o farfurie de spaghete"],
  ["un castel", "o furculiță"], ["o lumânare", "un deget"], ["un urs", "un șoarece"], ["o găină", "un dinozaur"],
  ["omul din stânga ta", "un extraterestru"], ["omul din dreapta ta", "un pirat"], ["propria ta față", "un cartof fericit"], ["cum arăți dimineața", "un monstru"],
  ["cum te simți azi", "o furtună"], ["camera ta", "o peșteră"], ["vacanța perfectă", "un naufragiu"], ["ce ai mâncat azi", "ceva ce ai găsi la gunoi"]
];

const MULT = 9999999;
const bag = s => s.split(",");
// y: felul răspunsului (n = număr, o = om, c = cuvânt, d = desen), m: cel mai mare număr acceptat
export const PAIRS = [
  ...NUMERE.map(([a, a0, a1, b, b0, b1]) => ({ y: "n", m: MULT, a: { x: a, r: [a0, a1] }, b: { x: b, r: [b0, b1] } })),
  ...NOTE.map(([a, b]) => ({ y: "n", m: 10, a: { x: a, r: [2, 10] }, b: { x: b, r: [1, 9] } })),
  ...PROCENTE.map(([a, b]) => ({ y: "n", m: 100, a: { x: a, r: [5, 100] }, b: { x: b, r: [5, 90] } })),
  ...OAMENI.map(([a, b]) => ({ y: "o", a: { x: a }, b: { x: b } })),
  ...DESENE.map(([a, b]) => ({ y: "d", a: { x: "Desenează " + a + "." }, b: { x: "Desenează " + b + "." } })),
  ...CUVINTE.map(([a, aw, b, bw]) => ({ y: "c", a: { x: a, w: bag(aw) }, b: { x: b, w: bag(bw) } }))
];

export const keyOf = pair => { let h = 5381; for (const c of pair.a.x) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };

// Felurile vin amestecate: în fiecare cinci runde e un desen și cel puțin câte unul din celelalte, niciodată același de două ori la rând
export function nextKind(bag, last, rnd) {
  let i;
  while ((i = bag.findIndex(y => y !== last && (last || y !== "d"))) < 0) // primul joc nu începe cu un desen
    bag = [...bag, ...["n", "o", "c", "d", "noc"[Math.floor(rnd() * 3)]].map(y => [rnd(), y]).sort((a, b) => a[0] - b[0]).map(x => x[1])];
  return { y: bag[i], bag: bag.filter((_, j) => j !== i) };
}
// Alege o pereche nefolosită de felul cerut
export function draw(y, used, rnd) {
  const all = PAIRS.filter(p => p.y === y);
  let free = all.filter(p => used.indexOf(keyOf(p)) < 0);
  if (!free.length) { const keys = all.map(keyOf); used = used.filter(k => keys.indexOf(k) < 0); free = all; }
  const p = free[Math.floor(rnd() * free.length)], flip = rnd() < .5;
  return { used: [...used, keyOf(p)], pair: { y, m: p.m, a: flip ? p.b : p.a, b: flip ? p.a : p.b } };
}

// Pentru runda-surpriză: n întrebări diferite, toate cu același fel de răspuns (un om sau o notă de la 1 la 10)
export function several(n, used, rnd) {
  const y = rnd() < .6 ? "o" : "n", pool = PAIRS.filter(p => y === "o" ? p.y === "o" : p.m === 10).map(p => [(used.indexOf(keyOf(p)) < 0 ? 0 : 1) + rnd(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const list = [], keys = [];
  // întâi câte una din fiecare pereche; abia dacă nu ajung, și a doua
  for (const side of ["a", "b"]) for (const p of pool) if (list.length < n) { list.push(side === "a" ? (rnd() < .5 ? p.a : p.b) : list.indexOf(p.a) < 0 ? p.a : p.b); keys.push(keyOf(p)); }
  return { y, m: y === "n" ? 10 : undefined, list, used: [...used.filter(k => keys.indexOf(k) < 0), ...keys] };
}
