# Randează tot ce intră în joc. Are nevoie de Python cu bpy (Blender), numpy și Pillow.
#   python make.py baza [mostre] | pioni | zaruri | blocuri 0123      apoi: python post.py
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kit import *; import kit, shops, tokens, town, json, os, time
from PIL import Image
OUT = HERE + "/out"; os.makedirs(OUT, exist_ok=True); TMP = f"{OUT}/r{os.getpid()}.png"
def meta(k, v):
    p = f"{OUT}/meta.json"; d = json.load(open(p)) if os.path.exists(p) else {}
    d[k] = v; json.dump(d, open(p, "w"), indent=0)
def sprite(name, fn, px, left, right, down, up, spp, catch, q=88):
    """randează în jurul originii; decupează și ține minte unde e originea"""
    w, h = int((left + right) * px), int((down + up) * px)
    fresh(w, h, (right - left) / 2, (up - down) / 2, samples=spp, clear=True, px=px)
    if catch: catcher()
    fn(); shoot(TMP); im = Image.open(TMP).convert("RGBA")
    a = im.getchannel("A").point(lambda v: 0 if v < 5 else v); im.putalpha(a); b = a.getbbox(); im = im.crop(b)
    im.save(f"{OUT}/{name}.webp", quality=q, method=6, alpha_quality=92)
    im.save(f"{OUT}/{name}.png"); meta(name, [im.width, im.height, round(left * px - b[0], 1), round(up * px - b[1], 1), px]); print(name, im.size, flush=True)
what = sys.argv[1]
if what == "baza":
    fresh(3240, 1800, 5.5, 2.3, samples=int(sys.argv[2]) if len(sys.argv) > 2 else 90, clear=False, px=225); town.build(); shoot(OUT + "/baza.png")
    Image.open(OUT + "/baza.png").convert("RGB").save(f"{OUT}/oras.webp", quality=86, method=6); print("baza gata", flush=True)
if what == "pioni":
    for n in tokens.TOKENS: sprite("p-" + n, tokens.TOKENS[n], 480, .42, .42, .22, .6, 90, False)
if what == "blocuri":
    for l in [int(c) for c in sys.argv[2]]:
        for n in shops.SHOPS: sprite(f"{n}-{l}", lambda: shops.SHOPS[n](l), 225, .52, .95, .3, 2.05, 56, True)
    for n in shops.KIOSKS: sprite(f"k-{n}", lambda: shops.KIOSKS[n](0), 225, .52, .95, .3, 1.5, 56, True)
if what == "zaruri":
    import random
    SZ, N = 150, 15; kit.PHI = math.radians(60); kit.SIN, kit.COS = math.sin(kit.PHI), math.cos(kit.PHI)
    R = math.radians
    # ce rotație aduce fața v deasupra (fața 1 sus, 2 în față, 3 în dreapta; fețele opuse dau 7)
    TOP = {1: Matrix.Identity(4), 6: Matrix.Rotation(R(180), 4, "X"), 2: Matrix.Rotation(R(-90), 4, "X"), 5: Matrix.Rotation(R(90), 4, "X"), 3: Matrix.Rotation(R(-90), 4, "Y"), 4: Matrix.Rotation(R(90), 4, "Y")}
    PIP = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (1, -1)]}
    NORM = {1: (0, 0, 1), 6: (0, 0, -1), 2: (0, -1, 0), 5: (0, 1, 0), 3: (1, 0, 0), 4: (-1, 0, 0)}
    AX = [Vector((1, .35, .25)).normalized(), Vector((.55, -1, .3)).normalized()]; YAW = [14, -19]
    def die(m):
        STACK.append(m); o = box(1, 1, 1, 0, 0, -.5, "#fffaf0", b=.17, rough=.22, coat=.8)
        for f, pips in PIP.items():
            n = Vector(NORM[f]); q = n.to_track_quat("Z", "Y").to_matrix().to_4x4(); u, v = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0))
            for a, b in pips:
                p = n * .497 + u * a * .235 + v * b * .235; r = .15 if f == 1 else .1; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=14, radius=r)
                finish(bm, mat("#b3123a" if f == 1 else "#56102a", rough=.25, coat=.5), Matrix.Translation(p) @ q @ Matrix.Diagonal((1, 1, .09, 1)))
        STACK.pop()
    def one(v, k, t, size, spp, path):
        fresh(size, size, 0, 0, samples=spp, clear=True, px=size / 1.95)
        ang = R([470, 560][k]) * (1 - t) ** 1.7
        die(Matrix.Rotation(ang, 4, AX[k]) @ Matrix.Rotation(R(YAW[k]), 4, "Z") @ TOP[v]); shoot(path)
    big = Image.new("RGBA", (6 * 240, 2 * 240)); sheet = Image.new("RGBA", (N * SZ, 12 * SZ))
    for k in (0, 1):
        for v in range(1, 7): one(v, k, 1, 240, 64, TMP); big.paste(Image.open(TMP).convert("RGBA"), ((v - 1) * 240, k * 240))
    big.save(f"{OUT}/zar.webp", quality=90, method=6); print("fețele zarului", flush=True)
    for k in (0, 1):
        for v in range(1, 7):
            for f in range(N): one(v, k, f / N, SZ, 20, TMP); sheet.paste(Image.open(TMP).convert("RGBA"), (f * SZ, (k * 6 + v - 1) * SZ))
            print("zar", k, v, flush=True)
        sheet.save(f"{OUT}/zaruri.webp", quality=82, method=6)
