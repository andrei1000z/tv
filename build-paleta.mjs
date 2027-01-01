// Adună sursele din src/paleta în două fișiere, unul pentru ecran și unul pentru telefon, și pune versiunile în pagină.
import { build } from "esbuild";
import { createHash } from "crypto";
import { readFileSync, writeFileSync } from "fs";
const dir = "paleta/", note = { screen: "three.js, MIT. Codul QR: qrcode-generator, Kazuhiko Arase, MIT.", phone: "" };
for (const n of ["screen", "phone"]) { await build({ entryPoints: [`src/paleta/${n}.js`], bundle: true, minify: true, target: ["chrome80", "safari14"], format: "iife", charset: "utf8", legalComments: "none", outfile: `${dir}${n}.js`, banner: { js: `/* Paleta. Sursa: src/paleta. ${note[n]} */` } }); console.log(n + ":", readFileSync(`${dir}${n}.js`).length, "octeți"); }
const v = f => createHash("sha1").update(readFileSync(dir + f)).digest("hex").slice(0, 8), html = readFileSync(dir + "index.html", "utf8");
writeFileSync(dir + "index.html", html.replace(/(screen\.js|phone\.js|style\.css)(\?v=\w*)?"/g, (_, f) => `${f}?v=${v(f)}"`));
