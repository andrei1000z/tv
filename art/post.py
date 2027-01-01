# Trece pozele din out/ în joc: decupează strâns, le face WebP și scrie dimensiunile în src/bloc/art.js
import json, os, glob, shutil, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); F, OUT = HERE + "/out", HERE + "/../bloc/img"; m = json.load(open(F + "/meta.json")); art = {}
os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + "/*.webp")]
for k, (w, h, ax, ay, px) in m.items():
    im = np.asarray(Image.open(f"{F}/{k}.png").convert("RGBA")).astype(np.float32).copy(); a = im[..., 3]
    if k.startswith("umbra"):   # doar umbra: neagră, puțin mai blândă, fără zgomot
        a[:] = np.clip((a - 10) * 255 / 245, 0, 255) * .8; im[..., :3] = (30, 10, 34)
    ys, xs = np.where(a > 5); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    o = Image.fromarray(im[y0:y1, x0:x1].astype(np.uint8), "RGBA"); ax, ay = ax - x0, ay - y0
    if k.startswith("p-"): z = 300 / px; o = o.resize((round(o.width * z), round(o.height * z)), Image.LANCZOS); ax, ay, px = ax * z, ay * z, 300
    o.save(f"{OUT}/{k}.webp", quality=90, method=6, alpha_quality=92); art[k] = [o.width, o.height, round(float(ax), 1), round(float(ay), 1), px]
for n in ("zar", "zaruri"): shutil.copy(f"{F}/{n}.webp", OUT)
Image.open(F + ("/tabla.png" if os.path.exists(F + "/gata") else "/tabla-proba.png")).convert("RGB").save(OUT + "/tabla.webp", quality=88, method=6)
open(HERE + "/../src/bloc/art.js", "w").write("// Făcut automat la randare: lățime, înălțime, unde e originea și câți pixeli are o căsuță\nexport const ART = " + json.dumps(art, separators=(",", ":")) + ";\n")
# pozele mari se decupează exact ca surorile lor mici, ca să cadă în același loc
if os.path.exists(F + "/mare/meta.json"):
    os.makedirs(OUT + "/mare", exist_ok=True); [os.remove(f) for f in glob.glob(OUT + "/mare/*.webp")]
    for k, (w, h, ax, ay, px) in json.load(open(F + "/mare/meta.json")).items():
        if k not in art: continue
        W, H, AX, AY, P = art[k]; z = px / P; o = Image.open(f"{F}/mare/{k}.png").convert("RGBA"); c = Image.new("RGBA", (round(W * z), round(H * z))); c.paste(o, (round(AX * z - ax), round(AY * z - ay))); c.save(f"{OUT}/mare/{k}.webp", quality=84, method=6, alpha_quality=90)
print(len(art), "poze", sum(os.path.getsize(f) for f in glob.glob(OUT + "/*")) // 1024, "KB; tabla", os.path.getsize(OUT + "/tabla.webp") // 1024)
