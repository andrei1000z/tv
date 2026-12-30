// Adună src/ într-un singur app.js pe care îl înțeleg și browserele vechi de televizor, apoi pune versiunea în index.html.
import { build } from "esbuild";
import { createHash } from "crypto";
import { readFileSync, writeFileSync } from "fs";
await build({ entryPoints: ["src/app.js"], bundle: true, minify: true, target: ["chrome53", "safari12"], supported: { destructuring: true }, format: "iife", charset: "utf8", legalComments: "none", outfile: "app.js", banner: { js: "/* Întrebarea greșită. Sursa: src/. Codul QR: qrcode-generator, Kazuhiko Arase, MIT. */" } });
const v = f => createHash("sha1").update(readFileSync(f)).digest("hex").slice(0, 8);
let html = readFileSync("index.html", "utf8");
for (const f of ["app.js", "style.css"]) html = html.replace(new RegExp(f.replace(".", "\\.") + "(\\?v=\\w+)?\"", "g"), `${f}?v=${v(f)}"`);
writeFileSync("index.html", html);
console.log("gata:", readFileSync("app.js").length, "octeți");
