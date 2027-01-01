// Adună sursele fiecărui joc într-un singur app.js pe care îl înțeleg și browserele vechi de televizor, apoi pune versiunea în index.html.
import { build } from "esbuild";
import { createHash } from "crypto";
import { readFileSync, writeFileSync } from "fs";
const qr = "Codul QR: qrcode-generator, Kazuhiko Arase, MIT.";
for (const [from, dir, name, more] of [["src/app.js", "", "Întrebarea greșită", ""], ["src/bloc/app.js", "bloc/", "Bloc cu bloc", " Pictogramele: Phosphor Icons, MIT."]]) {
  await build({ entryPoints: [from], bundle: true, minify: true, target: ["chrome53", "safari12"], supported: { destructuring: true }, format: "iife", charset: "utf8", legalComments: "none", outfile: dir + "app.js", banner: { js: `/* ${name}. Sursa: src/. ${qr}${more} */` } });
  const v = f => createHash("sha1").update(readFileSync(dir + f)).digest("hex").slice(0, 8);
  let html = readFileSync(dir + "index.html", "utf8");
  for (const f of ["app.js", "style.css"]) html = html.replace(new RegExp(f.replace(".", "\\.") + "(\\?v=\\w+)?\"", "g"), `${f}?v=${v(f)}"`);
  writeFileSync(dir + "index.html", html);
  console.log(name + ":", readFileSync(dir + "app.js").length, "octeți");
}
