# Curăță pozele: scoate umbra slabă din jur, o stinge spre dreapta, decupează strâns și scrie dimensiunile pentru joc
import json, os, glob, shutil, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); F, OUT = HERE + "/out", HERE + "/../bloc/img"; m = json.load(open(F + "/meta.json")); art = {}
os.makedirs(OUT, exist_ok=True)
for k, (w, h, ax, ay, px) in m.items():
    if k.startswith("p-"): shutil.copy(f"{F}/{k}.webp", OUT); art[k] = [w, h, ax, ay, px]; continue
    src = f"{F}/{k}.png"; im = np.asarray(Image.open(src).convert("RGBA")).astype(np.float32).copy(); a = im[..., 3]
    lum = im[..., :3].max(axis=2); shadow = (a < 250) & (lum < 60)                        # doar umbra, nu și marginile clădirii
    a[shadow] = np.clip((a[shadow] - 16) * 255 / 239, 0, 255); x = np.arange(a.shape[1]); fade = np.clip((ax + .66 * px - x) / (.14 * px), 0, 1); a *= np.where(shadow, fade[None, :], 1)
    im[..., 3] = a; ys, xs = np.where(a > 6); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    Image.fromarray(im[y0:y1, x0:x1].astype(np.uint8), "RGBA").save(f"{OUT}/{k}.webp", quality=88, method=6, alpha_quality=90); art[k] = [int(x1 - x0), int(y1 - y0), round(ax - float(x0), 1), round(ay - float(y0), 1), px]
for n in ("zar", "zaruri"): shutil.copy(f"{F}/{n}.webp", OUT)
shutil.copy(F + "/oras.webp", OUT)
open(HERE + "/../src/bloc/art.js", "w").write("// Făcut automat la randare: lățime, înălțime, unde e originea și câți pixeli are o căsuță\nexport const ART = " + json.dumps(art, separators=(",", ":")) + ";\n")
print(len(art), "poze", sum(os.path.getsize(f) for f in glob.glob(OUT + "/*")) // 1024, "KB", {k: art[k][:2] for k in list(art)[8:12]})
