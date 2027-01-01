# Întrebarea greșită

Joc de familie pentru 3–12 oameni: televizorul e masa, telefoanele sunt cărțile din mână.

**Joacă: https://andrei1000z.github.io/tv/**

![Masa de joc, cu răspunsurile tuturor](captura.png)

## Cum se joacă

1. Deschide linkul pe televizor (în browserul lui sau de pe un laptop legat prin HDMI).
2. Fiecare scanează codul QR cu telefonul și își scrie numele. Fără cont, fără instalare.
3. Toți primesc aceeași întrebare pe telefon, de exemplu „Câte minciuni ai zis azi?”. Unul singur primește alta: „Câte pahare de apă ai băut azi?”. De la 6 jucători în sus, doi primesc altceva.
4. Răspunsurile apar pe televizor, apoi și întrebarea adevărată. Abia atunci își dă seama impostorul că el e.
5. Discutați, apoi votați pe telefon.

Sunt 231 de perechi, de patru feluri: numere, oameni de la masă, cuvinte și desene. La desene, toți au de desenat o pisică, iar unul un tigru.

Cine ghicește un impostor ia 2 puncte. Impostorul ia câte un punct de la fiecare om păcălit. Ultima rundă are puncte duble, iar la final fiecare primește un titlu. În unele jocuri vine și o rundă-surpriză. Ce se întâmplă în ea nu scrie aici.

Nu sunteți destui? Din telefon puteți adăuga roboți.

## Cum funcționează

Pagina e statică și se ține pe GitHub Pages. Aceeași adresă e televizor pe un ecran mare și telecomandă pe telefon.

| Fișier | Ce face |
| --- | --- |
| `src/questions.js` | perechile de întrebări. Aici adaugi altele. |
| `src/game.js` | regulile: runde, impostori, voturi, puncte, titluri, roboți |
| `src/tv.js` | ecranul de televizor. Aici rulează și jocul. |
| `src/phone.js` | ecranul de telefon |
| `src/sketch.js` | desenele: foaia de pe telefon și liniile trimise la televizor |
| `src/net.js` | legătura dintre ele, prin două servere MQTT publice deodată (HiveMQ și EMQX) |

Mesajele sunt criptate cu o cheie făcută din codul mesei. Codul are doar 4 cifre, deci e bun pentru un joc, nu pentru secrete.

## Modificări

```
npm install
npm test
npm run build
```

`npm run build` scrie `app.js`, pe care îl înțeleg și browserele vechi de televizor.

## Mulțumiri

Fontul [Parkinsans](https://github.com/redstonedesign/parkinsans) (licența OFL, în `fonts/OFL.txt`). Codul QR: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (MIT).
