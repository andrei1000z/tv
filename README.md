# Jocuri de familie pe televizor

Televizorul e masa, telefoanele sunt cărțile din mână. Deschizi linkul pe televizor (în browserul lui sau de pe un laptop legat prin HDMI), iar fiecare scanează codul QR cu telefonul. Fără cont, fără instalare.

| | |
| --- | --- |
| **[Bloc cu bloc](https://andrei1000z.github.io/tv/bloc/)** | jocul clasic cu proprietăți, mutat în București: cumperi cartiere, ridici etaje și hoteluri, iar cine ajunge la tine plătește chirie (2–8 jucători) |
| **[Întrebarea greșită](https://andrei1000z.github.io/tv/)** | toți primiți aceeași întrebare, unul primește alta. Aflați cine (3–12 jucători) |

## Bloc cu bloc

![Tabla cu Bucureștiul în mijloc și jucătorii pe margini](bloc/captura.jpg)

Tabla are 40 de căsuțe: 22 de cartiere în opt grupe de culoare, Gara de Nord, metroul, tramvaiul 41 și aeroportul, factura la curent și cea la apă caldă, două taxe, cărți de Noroc și de Pățanie, închisoarea, parcarea și controlul.

La început aruncă toți deodată: cine dă cel mai mult pornește primul. Cu „Start rapid”, fiecare primește din prima două proprietăți, la prețul lor.

1. Arunci zarurile de pe telefon, spre televizor. La dublă mai dai o dată, iar a treia dublă la rând te duce la închisoare.
2. De fiecare dată când treci pe la Start, iei 200 de lei.
3. Ajungi pe ceva liber? Cumperi. Dacă nu vrei, se face licitație pentru toată masa.
4. Ajungi la altcineva? Plătești chirie, cu chitanță: dai bancnotele cu degetul, spre televizor. Dacă are toată grupa, chiria e dublă.
5. Cu toată grupa ridici etaje, pe rând: patru etaje, apoi hotel. Blocul crește pe tablă. Banca are doar 32 de etaje și 12 hoteluri; când se termină, aștepți să vândă cineva.
6. Propui schimburi oricând: cartiere, bani, cărți de ieșire din închisoare.
7. N-ai bani? Vinzi etaje pe jumătate de preț sau amanetezi. Dacă tot nu ajunge, dai faliment și treci în galerie, de unde poți face gălăgie pe televizor.

Alegeți cât ține: 30, 60 sau 90 de minute, ori până rămâne unul. La final vedeți averile, cum au crescut tură cu tură și recordurile serii. Televizorul ține minte cine a câștigat serile trecute.

Cât te gândești dacă cumperi un loc, pe televizor apare și o poveste adevărată despre el.

Regulile sunt cele clasice ale jocurilor de felul ăsta. Numele, tabla, desenele, cărțile și prețurile sunt făcute de la zero, pentru București.

## Întrebarea greșită

![Masa de joc, cu răspunsurile tuturor](captura.png)

1. Toți primesc aceeași întrebare pe telefon, de exemplu „Câte minciuni ai zis azi?”. Unul singur primește alta: „Câte pahare de apă ai băut azi?”. De la 6 jucători în sus, doi primesc altceva.
2. Răspunsurile apar pe televizor, apoi și întrebarea adevărată. Abia atunci își dă seama impostorul că el e.
3. Discutați, apoi votați pe telefon.

Sunt 231 de perechi, de patru feluri: numere, oameni de la masă, cuvinte și desene. La desene, toți au de desenat o pisică, iar unul un tigru.

Cine ghicește un impostor ia 2 puncte. Impostorul ia câte un punct de la fiecare om păcălit. Ultima rundă are puncte duble, iar la final fiecare primește un titlu. În unele jocuri vine și o rundă-surpriză. Ce se întâmplă în ea nu scrie aici.

Nu sunteți destui? La amândouă jocurile puteți adăuga roboți de pe telefon.

## Cum funcționează

Pagina e statică și se ține pe GitHub Pages. Aceeași adresă e televizor pe un ecran mare și telecomandă pe telefon. Jocul rulează pe televizor; dacă pagina se reîncarcă, continuă de unde a rămas.

| Fișier | Ce face |
| --- | --- |
| `src/net.js` | legătura dintre ecrane, prin două servere MQTT publice deodată (HiveMQ și EMQX) |
| `src/questions.js` | „Întrebarea greșită”: perechile de întrebări. Aici adaugi altele. |
| `src/game.js`, `src/tv.js`, `src/phone.js`, `src/sketch.js` | „Întrebarea greșită”: regulile, televizorul, telefonul, desenele |
| `src/bloc/board.js` | „Bloc cu bloc”: cartierele, prețurile, chiriile, cărțile și poveștile. Aici le schimbi. |
| `src/bloc/game.js`, `src/bloc/tv.js`, `src/bloc/phone.js` | „Bloc cu bloc”: regulile, televizorul, telefonul |
| `bloc/img/` | tabla, clădirile pe bucăți, pionii și zarurile, randate 3D în Blender cu scripturile din `art/` |

Mesajele sunt criptate cu o cheie făcută din codul mesei. Codul are doar 4 cifre, deci e bun pentru un joc, nu pentru secrete.

## Modificări

```
npm install
npm test
npm run build
```

`npm run build` scrie `app.js` și `bloc/app.js`, pe care le înțeleg și browserele vechi de televizor.

## Mulțumiri

Fonturi, toate cu licența OFL (în folderele `fonts/`): [Parkinsans](https://github.com/redstonedesign/parkinsans), Rammetto One, Gabarito și Space Mono. Codul QR: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (MIT).
