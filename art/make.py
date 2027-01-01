# Randează tot ce intră în joc. Are nevoie de Python cu bpy (Blender), numpy și Pillow.
#   python make.py tabla [mostre] | cladiri | obiecte | mari | pioni | masini | zaruri      apoi: python post.py
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kit import *; import kit, shops, tokens, cartiere, tabla, json, time
from PIL import Image
OUT = HERE + "/out"; os.makedirs(OUT, exist_ok=True); TMP = f"{OUT}/r{os.getpid()}.png"; U = 168   # pixeli pe căsuță, la mărimea lumii din joc
def meta(k, v):
    p = f"{OUT}/meta.json"; d = json.load(open(p)) if os.path.exists(p) else {}
    d[k] = v; json.dump(d, open(p, "w"), indent=0)
def sprite(name, fn, px, left, right, down, up, spp, catch=False, only_shadow=False):
    """randează în jurul originii, decupează și ține minte unde e originea"""
    w, h = int((left + right) * px), int((down + up) * px); fresh(w, h, (right - left) / 2, (up - down) / 2, samples=spp, clear=True, px=px)
    if catch: catcher()
    n = len(kit.SCN.collection.objects); fn()
    if only_shadow:
        for o in list(kit.SCN.collection.objects)[n:]: o.visible_camera = False
    shoot(TMP); im = Image.open(TMP).convert("RGBA"); a = im.getchannel("A").point(lambda v: 0 if v < 5 else v); im.putalpha(a); b = a.getbbox(); im = im.crop(b)
    im.save(f"{OUT}/{name}.png"); meta(name, [im.width, im.height, round(left * px - b[0], 1), round(up * px - b[1], 1), px]); print(name, im.size, flush=True)
what = sys.argv[1]
if what == "tabla":
    tabla.view(3240, 1800, U, int(sys.argv[2]) if len(sys.argv) > 2 else 90); tabla.build(); shoot(OUT + "/tabla.png"); print("tabla gata", flush=True)
if what == "cladiri":
    for g in range(8):
        sprite(f"parter-{g}", lambda: cartiere.parter(g), U, .5, .5, .3, .6, 64)
        for v in (0, 1): sprite(f"etaj-{g}-{v}", lambda: cartiere.etaj(g, v), U, .5, .5, .3, .5, 64)
    sprite("hotel", cartiere.hotel, U, .55, .55, .3, .6, 72); sprite("gratii", tabla.jail_front, U, 0, 2, .2, 1.4, 72)
    for n, (g, f, k) in cartiere.HOODS.items():
        def one():
            with at(k=k): f(0)
        sprite("f-" + n, one, U, .5, .6, .3, .8, 72)
    for l in range(6): sprite(f"umbra-{l}", lambda: box(cartiere.W, cartiere.D, cartiere.GF + cartiere.FL * min(4, l) + (.1 if l == 5 else 0)), U, .5, 1.6, .4, 1.2, 40, True, True)
if what == "obiecte":   # pentru cărțile de proprietate: gările, facturile, cărțile, taxele
    for n in tabla.OBJ: sprite("o-" + n, tabla.OBJ[n], U, .5, .5, .4, .8, 72)
if what == "mari":   # aceleași, mai mari, pentru cartea de pe telefon; același nume și aceeași origine, la altă mărime
    OUT = HERE + "/out/mare"; os.makedirs(OUT, exist_ok=True); B = 400
    for g in range(8): sprite(f"parter-{g}", lambda: cartiere.parter(g), B, .5, .5, .3, .6, 56)
    for n, (g, f, k) in cartiere.HOODS.items():
        def one():
            with at(k=k): f(0)
        sprite("f-" + n, one, B, .5, .6, .3, .8, 56)
    for n in ("gara", "metrou", "tramvai", "aeroport", "curent", "apa"): sprite("o-" + n, tabla.OBJ[n], B, .5, .5, .4, .8, 56)
if what == "pioni":
    for n in tokens.TOKENS: sprite("p-" + n, tokens.TOKENS[n], 480, .42, .42, .22, .62, 90)
if what == "masini":
    def bus(c, c2):
        box(.62, .17, .2, 0, 0, .045, c, b=.03, rough=.25, coat=.7); box(.6, .176, .085, 0, 0, .13, "#1d2c45", b=.012, rough=.1, coat=.8); box(.624, .174, .03, 0, 0, .07, c2, b=.008)
        for i in range(5): box(.016, .18, .09, -.21 + i * .105, 0, .128, c, b=.003)
        for x in (-.2, .2): cyl(.04, .18, x, .09, .04, "#2c2e38", rx=90, b=.005, seg=20)
        box(.3, .1, .03, -.05, 0, .245, "#ffffff", b=.008); ball(.016, .312, -.05, .1, "#fff3c4", sx=.5, emit=1.5)
    def taxi():
        shops.car("#ffc21f"); box(.1, .05, .04, -.015, 0, .235, "#ffffff", b=.01, emit=.5)
    V = dict(rosie=lambda: shops.car("#e2374b"), albastra=lambda: shops.car("#39a0ed"), taxi=taxi, autobuz=lambda: bus("#3b82dc", "#ffcf3f"), tramvai=lambda: shops.rail("#e2374b", "#fff3dd", "", long=.7))
    for n, f in V.items():
        for d, r in (("d", 0), ("s", 180)):
            def one():
                with at(rz=r, k=.86): f()
            sprite(f"m-{n}-{d}", one, U, .5, .5, .3, .5, 56)
    def boat():
        with at(k=.62): shops.i_barca(0)
    sprite("m-barca", boat, U, .4, .4, .3, .5, 56)
if what == "zaruri":
    import random
    SZ, N = 150, 15; kit.PHI = math.radians(60); kit.SIN, kit.COS = math.sin(kit.PHI), math.cos(kit.PHI); R = math.radians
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
        fresh(size, size, 0, 0, samples=spp, clear=True, px=size / 1.95); ang = R([470, 560][k]) * (1 - t) ** 1.7
        die(Matrix.Rotation(ang, 4, AX[k]) @ Matrix.Rotation(R(YAW[k]), 4, "Z") @ TOP[v]); shoot(path)
    big = Image.new("RGBA", (6 * 240, 2 * 240)); sheet = Image.new("RGBA", (N * SZ, 12 * SZ))
    for k in (0, 1):
        for v in range(1, 7): one(v, k, 1, 240, 64, TMP); big.paste(Image.open(TMP).convert("RGBA"), ((v - 1) * 240, k * 240))
    big.save(f"{OUT}/zar.webp", quality=90, method=6)
    for k in (0, 1):
        for v in range(1, 7):
            for f in range(N): one(v, k, f / N, SZ, 20, TMP); sheet.paste(Image.open(TMP).convert("RGBA"), (f * SZ, (k * 6 + v - 1) * SZ))
    sheet.save(f"{OUT}/zaruri.webp", quality=82, method=6)
