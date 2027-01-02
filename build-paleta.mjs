// Adună sursele din src/paleta în trei fișiere (ecranul, telefonul și firul AI-ului) și pune versiunile în pagină.
import { build } from "esbuild";
import { createHash } from "crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
const dir = "paleta/", v = f => createHash("sha1").update(readFileSync(dir + f)).digest("hex").slice(0, 8);
const note = { ai: "MediaPipe Tasks Vision, Google, Apache 2.0.", screen: "three.js, MIT. Codul QR: qrcode-generator, Kazuhiko Arase, MIT.", phone: "" };
for (const n of ["ai", "screen", "phone"]) {
  await build({ entryPoints: [`src/paleta/${n}.js`], bundle: true, minify: true, target: n === "screen" ? ["chrome53", "safari12"] : ["chrome80", "safari14"], supported: n === "screen" ? { destructuring: true } : {}, format: "iife", charset: "utf8", legalComments: "none", outfile: `${dir}${n}.js`, define: n === "screen" ? { AI_VERSION: JSON.stringify(v("ai.js")) } : {}, banner: { js: `/* Paleta. Sursa: src/paleta. ${note[n]} */` } });
  console.log(n + ":", readFileSync(`${dir}${n}.js`).length, "octeți");
}
// motorul AI-ului stă lângă joc, ca să nu depindă de alt site
mkdirSync(dir + "ai", { recursive: true }); for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) copyFileSync("node_modules/@mediapipe/tasks-vision/wasm/" + f, `${dir}ai/${f}`); copyFileSync("node_modules/@mediapipe/tasks-vision/LICENSE", dir + "ai/LICENSE");
for (const k of ["full", "lite"]) if (!existsSync(`${dir}ai/pose_landmarker_${k}.task`)) console.warn(`lipsește ${dir}ai/pose_landmarker_${k}.task (se ia de la storage.googleapis.com/mediapipe-models/pose_landmarker)`);
const html = readFileSync(dir + "index.html", "utf8");
writeFileSync(dir + "index.html", html.replace(/(screen\.js|phone\.js|style\.css)(\?v=\w*)?"/g, (_, f) => `${f}?v=${v(f)}"`));
