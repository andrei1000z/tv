# Jocuri de familie pe televizor

Televizorul e masa, telefoanele sunt cărțile din mână. Deschizi linkul pe televizor (în browserul lui sau de pe un laptop legat prin HDMI), iar fiecare scanează codul QR cu telefonul. Fără cont, fără instalare.

| | |
| --- | --- |
| **[Bloc cu bloc](https://andrei1000z.github.io/tv/bloc/)** | cumperi cartiere din București, ridici blocuri, iar cine ajunge la tine plătește chirie (2–8 jucători) |
| **[Întrebarea greșită](https://andrei1000z.github.io/tv/)** | toți primiți aceeași întrebare, unul primește alta. Aflați cine (3–12 jucători) |

## Bloc cu bloc

![Orașul, cu blocurile și pionii jucătorilor](bloc/captura.jpg)

1. Arunci zarurile de pe telefon, spre televizor.
2. Ajungi într-un cartier liber? Îl cumperi. Dacă nu-l vrei, se face licitație pentru toată masa.
3. Cu două cartiere de aceeași culoare ridici până la două etaje. Cu toate trei, și pe al treilea.
4. Cine ajunge la tine plătește chirie, cu chitanță.
5. Puteți face oferte oricând: bani, cartiere sau și, și.
6. Rămâi fără bani? Vinzi etaje sau pui cartiere la amanet. Dacă nici așa nu ajunge, dai faliment, dar nu ieși din joc: devii inspector și dai amenzi.

De fiecare dată când treci pe acasă, mama îți dă 200 de lei. La mijloc mai sunt metroul (mergi unde vrei), coada, tombola, trei chioșcuri și 34 de pățanii.

Alegeți cât ține: 30, 45 sau 60 de minute, ori până la faliment. Câștigă cine are averea mai mare.

Jocul, orașul și regulile sunt făcute de la zero.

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
| `src/bloc/board.js` | „Bloc cu bloc”: cartierele, prețurile și pățaniile. Aici le schimbi. |
| `src/bloc/game.js`, `src/bloc/tv.js`, `src/bloc/phone.js` | „Bloc cu bloc”: regulile, televizorul, telefonul |
| `bloc/img/` | orașul, blocurile, pionii și zarurile, randate 3D în Blender cu scripturile din `art/` |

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
