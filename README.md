# Întrebarea greșită

Joc de familie pentru 3–12 oameni: televizorul e masa, telefoanele sunt cărțile din mână.

**Joacă: https://andrei1000z.github.io/tv/**

![Masa de joc, cu răspunsurile tuturor](captura.png)

## Cum se joacă

1. Deschide linkul pe televizor (în browserul lui sau de pe un laptop legat prin HDMI).
2. Fiecare scanează codul QR cu telefonul și își scrie numele. Fără cont, fără instalare.
3. Toți primesc aceeași întrebare pe telefon, de exemplu „Câte minciuni ai zis azi?”. Unul singur primește alta: „Câte pahare de apă ai băut azi?”.
4. Răspunsurile apar pe televizor, apoi și întrebarea adevărată. Abia atunci își dă seama impostorul că el e.
5. Televizorul vă ia pe rând: „Radu, 8? Explică.” Cine a terminat apasă „Gata”.
6. Votați pe telefon. Cărțile se întorc una câte una, până rămâne impostorul.

Cine ghicește impostorul ia 2 puncte. Impostorul ia câte un punct de la fiecare om păcălit. În ultima rundă punctele sunt duble, iar uneori apare o rundă-surpriză.

În timpul jocului puteți trimite reacții de pe telefon, care zboară pe televizor. La final, fiecare primește un titlu după cum a jucat.

Nu sunteți destui? Din telefon puteți adăuga roboți.

## Cum funcționează

Pagina e statică și se ține pe GitHub Pages. Aceeași adresă e televizor pe un ecran mare și telecomandă pe telefon.

| Fișier | Ce face |
| --- | --- |
| `src/questions.js` | 183 de perechi de întrebări. Aici adaugi altele: răspunsul la una trebuie să sune absurd la cealaltă. |
| `src/game.js` | regulile: runde, impostor, voturi, puncte, titluri, roboți |
| `src/tv.js` | ecranul de televizor și prezentatorul. Aici rulează și jocul. |
| `src/phone.js` | ecranul de telefon |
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

Fontul [Parkinsans](https://github.com/redstonedesign/parkinsans) (licența OFL, în `fonts/OFL.txt`). Animalele și reacțiile din `av/`: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) de la Microsoft (MIT). Codul QR: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (MIT).
