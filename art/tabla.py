# Tabla: 40 de căsuțe în jurul unui București mic. 1 unitate = lățimea unei căsuțe; colțurile au C × C.
# Numerotarea merge ca pe orice tablă de felul ăsta: 0 jos-dreapta, apoi spre stânga, în sus, spre dreapta, în jos.
from kit import *
from shops import *
from cartiere import *
from town import person, tree, lamp, rrect, slab, blob, banana, metro, arc, ateneu, home, barrier
import kit, random, math, sys
C, L = 1.7, 12.4
GC = ["#8a5638", "#7cc8f0", "#e0559c", "#f28c28", "#d7263d", "#f7d038", "#2e9e5b", "#2b4fb8"]
KIND = {0: "start", 10: "jail", 20: "park", 30: "control"}
HOOD = {1: "ferentari", 3: "rahova", 6: "giulesti", 8: "pantelimon", 9: "berceni", 11: "colentina", 13: "crangasi", 14: "militari", 16: "taberei", 18: "titan", 19: "dristor", 21: "obor", 23: "tineretului", 24: "unirii", 26: "cotroceni", 27: "centru", 29: "baneasa", 31: "pipera", 32: "floreasca", 34: "dorobanti", 37: "herastrau", 39: "primaverii"}
OTHER = {2: "noroc", 17: "noroc", 33: "noroc", 7: "patanie", 22: "patanie", 36: "patanie", 4: "impozit", 38: "intretinere", 5: "gara", 15: "metrou", 25: "tramvai", 35: "aeroport", 12: "curent", 28: "apa"}
def side(t): return "s" if t < 10 else "w" if t < 20 else "n" if t < 30 else "e"
def mid(t):
    """centrul căsuței t"""
    if t % 10 == 0: return ((L - C / 2, C / 2), (C / 2, C / 2), (C / 2, L - C / 2), (L - C / 2, L - C / 2))[t // 10]
    k = t % 10 - .5; return {"s": (L - C - k, C / 2), "w": (C / 2, C + k), "n": (C + k, L - C / 2), "e": (L - C / 2, L - C - k)}[side(t)]
def lot(t):
    """locul clădirii: în spatele căsuței sus și jos, spre mijlocul tablei pe laturi"""
    x, y = mid(t); return {"s": (x, 1.40), "n": (x, L - .30), "w": (1.345, y + .03), "e": (L - 1.345, y + .03)}[side(t)]

# ---------- lucrurile de pe căsuțele fără cartier ----------
def o_gara():
    for s in (-1, 1): box(.72, .02, .02, 0, s * .07, .0, "#8a93a6", b=.002, metal=.5, rough=.3)
    for i in range(7): box(.05, .24, .012, -.3 + i * .1, 0, 0, "#7a4a28", b=.002)
    with at(0, 0, .0):
        box(.5, .2, .2, .02, 0, .07, "#2463b0", b=.03, rough=.25, coat=.7); box(.5, .204, .05, .02, 0, .105, "#ffcf3f", b=.006); box(.13, .206, .07, .205, 0, .18, "#1d2c45", b=.012, rough=.1, coat=.8)
        for i in range(3): box(.07, .206, .055, -.16 + i * .1, 0, .19, "#1d2c45", b=.008, rough=.1, coat=.8)
        box(.44, .15, .02, .02, 0, .268, "#dfe4ec", b=.006)
        for x in (-.15, -.06, .1, .19): cyl(.036, .22, x, .11, .04, "#2c2e38", rx=90, b=.005, seg=20)
        ball(.02, .275, -.06, .12, "#fff3c4", sx=.5, emit=2); ball(.02, .275, .06, .12, "#fff3c4", sx=.5, emit=2); tube([(-.06, 0, .285), (.02, 0, .33), (-.05, 0, .375), (.06, 0, .375)], .008, "#3a3f55")
    cyl(.012, .46, -.3, .17, 0, "#3a3f55", b=.002); cyl(.075, .03, -.3, .165, .47, "#3a3f55", rx=90, b=.006); cyl(.062, .034, -.3, .164, .47, "#ffffff", rx=90, b=.004); box(.008, .006, .045, -.3, .128, .47, "#1c1e26", b=0); box(.035, .006, .008, -.285, .128, .466, "#1c1e26", b=0)
def o_tramvai():
    for s in (-1, 1): box(.72, .02, .02, 0, s * .06, .0, "#8a93a6", b=.002, metal=.5, rough=.3)
    with at(0, 0, .0, k=1.18): rail("#e2374b", "#fff3dd", "41", long=.5); tube([(-.06, 0, .27), (0, 0, .33), (-.05, 0, .38), (.05, 0, .38)], .008, "#3a3f55")
    for x in (-.33, .33): cyl(.01, .56, x, .16, 0, "#3a3f55", b=.002)
    tube([(-.33, .16, .55), (0, .05, .53), (.33, .16, .55)], .004, "#3a3f55")
def o_aeroport():
    box(.68, .46, .012, 0, 0, 0, "#4b4760", b=.004)
    for i in range(5): box(.07, .018, .004, -.26 + i * .13, -.12, .012, "#ffffff", b=0)
    with at(-.24, .1): cyl(.05, .36, c="#f4f6fa", r2=.038, b=.006); cyl(.07, .05, z=.35, c="#2463b0", r2=.095, b=.004); cyl(.092, .07, z=.4, c="#22344f", r2=.1, b=.004, rough=.08, coat=1); cyl(.105, .02, z=.47, c="#f4f6fa", b=.005); cyl(.005, .1, z=.49, c="#e2374b", b=.001)
    with at(.09, -.03, .08, k=.95): i_avion(0)
def o_curent():
    cyl(.13, .05, c="#3a3f55", b=.014); cyl(.075, .11, z=.045, c="#aab3c4", b=.012, rough=.25, metal=.6)
    for i in range(3): ring(.076, .009, z=.07 + i * .032, c="#8a93a6", rough=.25, metal=.6)
    cyl(.07, .08, z=.15, c="#ffe27a", r2=.13, b=.004, rough=.1, coat=1, emit=.75); ball(.165, 0, 0, .345, "#ffe27a", rough=.08, coat=1, emit=.75, seg=48)
    ext([(.02, .1), (-.06, -.01), (-.005, -.01), (-.025, -.1), (.06, .02), (.006, .02)], .02, 0, -.168, .345, "#f28a1e", b=.004, emit=.5)
    for a in (-60, -20, 20, 60, 100, -100): q = math.radians(a); box(.02, .02, .07, .235 * math.sin(q), .02, .345 + .235 * math.cos(q) - .035, "#ffcf3f", b=.008, ry=a, emit=.6)
def o_apa():
    m = dict(rough=.16, metal=.75); c = "#dfe5ef"; cyl(.21, .07, c="#ffffff", b=.02, rough=.2, coat=.6); cyl(.17, .065, z=.012, c="#38bfe0", rough=.05, coat=1)
    tube([(-.2, .05, .0), (-.2, .05, .2), (-.2, .05, .4), (-.06, .02, .42), (.06, .0, .42), (.07, 0, .32)], .042, c, **m); cyl(.05, .04, .07, 0, .27, c, b=.008, **m); cyl(.03, .07, -.1, .035, .44, c, b=.006, **m)
    for a in (0, 90): box(.2, .035, .03, -.1, .035, .51, "#e2374b", b=.012, rz=a + 20, rough=.2, coat=.7)
    ball(.034, .07, 0, .2, "#4fc9ee", sz=1.25, rough=.05, coat=1); ball(.024, .07, 0, .115, "#4fc9ee", rough=.05, coat=1)
    for i, x in enumerate((.17, .25)): tube([(x, -.02, .14), (x + .035, -.02, .2), (x - .02, -.02, .27), (x + .02, -.02, .34)], .012, "#ffffff", rough=1)
def o_noroc():
    cyl(.15, .045, c="#ffcf3f", b=.012, rough=.25, metal=.35); tube([(.0, 0, .04), (.03, 0, .13), (.0, 0, .24)], .016, "#1f7d3a")
    with at(0, 0, .33):
        for i, a in enumerate((45, 135, 225, 315)):
            pts = [(.0078 * 16 * math.sin(t) ** 3, .0078 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) + .125) for t in [2 * math.pi * k / 30 for k in range(30)]]
            with at(ry=a): ext(pts, .05, 0, 0, 0, "#2fa84f" if i % 2 else "#3dbb60", b=.016, rough=.35, coat=.4); box(.008, .01, .12, 0, -.027, .05, "#8fe0a2", b=.003)
def o_impozit():
    p = "#ff9dbb"; cyl(.19, .03, c="#fff3dd", b=.01)
    with at(0, 0, .03, rz=-14):
        for x in (-.1, .1):
            for y in (-.07, .07): cyl(.032, .09, x, y, 0, "#f57fa5", b=.006)
        ball(.17, 0, 0, .19, p, sx=1.18, sy=.92, sz=.88, rough=.25, coat=.7); cyl(.055, .05, .2, 0, .19, "#f57fa5", ry=90, b=.012); ball(.011, .25, -.02, .195, "#a83c62", seg=10); ball(.011, .25, .02, .195, "#a83c62", seg=10)
        for s in (-1, 1): ball(.016, .145, s * .075, .255, "#1c1e26", seg=12); ext([(0, 0), (.07, 0), (.05, .07)], .02, .06, s * .09, .3, "#f57fa5", b=.006)
        tube([(-.19, 0, .2), (-.235, 0, .23), (-.215, 0, .27), (-.25, 0, .26)], .01, "#f57fa5"); box(.1, .02, .006, -.02, 0, .338, "#a83c62", b=.001); cyl(.06, .02, -.02, .01, .39, "#ffcf3f", rx=90, b=.005, rough=.2, metal=.5)
def o_intretinere():
    for i in range(7): box(.062, .09, .34, -.21 + i * .07, 0, .05, "#ffffff", b=.028, rough=.25, coat=.5)
    for z in (.1, .32): cyl(.016, .5, -.25, 0, z, "#eef1f6", ry=90, b=.002)
    cyl(.018, .1, -.3, 0, .1, "#c9a06a", ry=90, rough=.25, metal=.6); cyl(.035, .05, -.31, 0, .075, "#e2374b", b=.01); cyl(.014, .1, -.31, 0, 0, "#c9a06a", rough=.25, metal=.6)
    for x in (-.17, .17): box(.04, .11, .05, x, 0, 0, "#c9ccd6", b=.01)
    for i, x in enumerate((-.14, 0, .14)): tube([(x, 0, .43), (x + .035, 0, .48), (x - .03, 0, .54), (x + .015, 0, .6)], .013, "#ff9b5a", rough=.9, emit=.25)
def o_metrou():
    with at(0, 0, k=.92): metro(0, 0)
def o_patanie():
    with at(0, 0, k=1.0): banana(0, 0)
OBJ = dict(gara=o_gara, tramvai=o_tramvai, aeroport=o_aeroport, metrou=o_metrou, curent=o_curent, apa=o_apa, noroc=o_noroc, patanie=o_patanie, impozit=o_impozit, intretinere=o_intretinere)
LOTC = dict(gara="#b9b3c9", tramvai="#b9b3c9", aeroport="#b9b3c9", metrou="#b9b3c9", curent="#9fc6b9", apa="#9fc6b9", noroc="#bfe6a8", patanie="#cdb6f0", impozit="#f3c9a0", intretinere="#f3c9a0")

# ---------- închisoarea ----------
JX0, JY0, JX1, JY1 = .52, .42, 1.64, 1.2   # celula
JH = .5   # cât sunt de înalte gratiile
def bars(x0, y0, x1, y1, h=JH - .03, n=9, c="#6d7690"):
    for i in range(n): t = i / (n - 1); cyl(.017, h, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .04, c, b=.002, seg=16, rough=.3, metal=.5)
def beam(x0, y0, x1, y1, z, c="#4a5168"):
    w, d = abs(x1 - x0) + .07, abs(y1 - y0) + .07; box(w, d, .05, (x0 + x1) / 2, (y0 + y1) / 2, z, c, b=.012)
def jail_back():
    slab(rrect(JX0 - .04, JY0 - .04, JX1 + .04, JY1 + .04, .06), .0, .05, "#aeb4c4", b=.01)
    for i in range(4):
        for j in range(3): box(.255, .24, .004, JX0 + .14 + i * .28, JY0 + .13 + j * .26, .05, "#c2c7d4" if (i + j) % 2 else "#b4bac9", b=.001)
    box(JX1 - JX0 + .06, .07, JH, (JX0 + JX1) / 2, JY1, .03, "#b9634c", b=.01)
    for r in range(4):
        for k in range(5): box(.17, .01, .09, JX0 + .09 + (k + .5 * (r % 2)) * .2, JY1 - .037, .075 + r * .108, "#c9755c" if (r * 7 + k * 3) % 4 else "#a9553f", b=.003)
    box(.34, .03, .18, 1.0, JY1 - .04, .27, "#22283a", b=.006)
    for i in range(4): cyl(.012, .18, .89 + i * .075, JY1 - .065, .27, "#8a93a6", b=.001, seg=12)
    bars(JX0, JY0, JX0, JY1, n=8); bars(JX1, JY0, JX1, JY1, n=8); beam(JX0, JY0, JX0, JY1, JH); beam(JX1, JY0, JX1, JY1, JH); beam(JX0, JY1, JX1, JY1, JH + .02)
    with at(1.44, .97, .05): box(.28, .36, .08, 0, 0, 0, "#6d7690", b=.01); box(.26, .34, .05, 0, 0, .08, "#e9edf5", b=.02); box(.2, .09, .05, 0, .11, .125, "#ffffff", b=.02)
def jail_front():
    bars(JX0, JY0, JX1, JY0, n=10); beam(JX0, JY0, JX1, JY0, JH); beam(JX0, JY0, JX1, JY0, .04)
    for x in (JX0, JX1): box(.07, .07, JH + .08, x, JY0, 0, "#4a5168", b=.012)
    box(1.04, .05, .17, (JX0 + JX1) / 2, JY0 - .02, JH - .03, "#22283a", b=.014); word("ÎNCHISOARE", .17, (JX0 + JX1) / 2, JY0 - .048, JH + .056, "#ffcf3f", d=.01, b=.001, wide=.92, font="fat")

# ---------- colțurile ----------
def c_start():
    with at(11.86, 1.02): home(0, 0, .86)
    for i in range(8):
        for j in range(2): box(.15, .2, .006, 10.83 + j * .15, .15 + i * .2, .036, "#1f2230" if (i + j) % 2 else "#ffffff", b=.001)
    with at(11.36, .9, .03):
        person(0, 0, "#e2374b", "#b9b9c4", k=1.35); ball(.02, .05, -.06, .17, "#f2c49b", seg=10)
        ext([(-.06, 0), (.06, 0), (.05, .12), (-.05, .12)], .01, 0, -.066, .03, "#ffffff", b=.002); tube([(.05, 0, .2), (.12, -.01, .26), (.15, -.02, .34)], .016, "#e2374b"); ball(.022, .155, -.02, .36, "#f2c49b", seg=12); box(.1, .006, .05, .16, -.025, .385, "#5fb663", b=.004, ry=-16)
def c_park():
    x, y = C / 2, L - C / 2; slab(rrect(.1, L - C + .1, C - .1, L - .1, .06), .0, .042, "#5a5670", b=.006, rough=.9)
    for dx in (-.68, -.02, .64): box(.03, .78, .004, x + dx, y + .3, .042, "#ffffff", b=.001)
    with at(x - .36, y + .28, .04, rz=90, k=1.28): car("#39a0ed")
    with at(.17, L - .16, .03): cyl(.016, .5, c="#dfe4ec", b=.002); box(.3, .035, .3, 0, -.01, .46, "#2463b0", b=.05, rough=.25, coat=.6); word("P", .26, 0, -.035, .612, "#ffffff", d=.01, b=.001, font="fat")
def c_control():
    with at(L - .48, L - .42, .02, k=1.0): barrier(0, 0)
    with at(L - .5, L - .95, .03, rz=180, k=1.0): car("#ffffff"); box(.3, .206, .03, 0, 0, .085, "#2463b0", b=.006); box(.05, .13, .03, -.015, 0, .236, "#2f7bff", b=.01, emit=1.6)
    for dx, dy in ((-1.12, -.75), (-1.3, -.3), (-.12, -.82)):
        with at(L + dx, L + dy, .03): cyl(.055, .014, c="#ff7a2f", b=.003); cyl(.04, .13, c="#ff7a2f", r2=.01, b=.003); cyl(.031, .03, z=.05, c="#ffffff", r2=.024, b=.001)

# ---------- orașul din mijloc ----------
def gable(w, h, d, x, y, z, c):
    """fronton: prismă cu muchii drepte"""
    bm = bmesh.new(); a = [bm.verts.new((sx * w / 2, sy * d / 2, 0)) for sy in (-1, 1) for sx in (-1, 1)]; t = [bm.verts.new((0, sy * d / 2, h)) for sy in (-1, 1)]
    for f in ((a[0], a[1], t[0]), (a[3], a[2], t[1]), (a[0], t[0], t[1], a[2]), (a[1], a[3], t[1], t[0]), (a[0], a[2], a[3], a[1])): bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); finish(bm, M(c), Matrix.Translation((x, y, z)), soft=False)
def casa(x, y, k=1):
    """palatul mare: trepte de piatră, coloane și sute de ferestre"""
    with at(x, y, .012, k=k):
        st, sh, wn = "#fff6e2", "#e8dcc4", "#4a5570"
        def tier(w, d, h, y0, z, n, cols=0):
            box(w, d, h, 0, y0, z, st, b=.01); box(w + .04, d + .04, .022, 0, y0, z + h - .012, sh, b=.006)
            rows = max(1, int(h / .09))
            for r in range(rows):
                for i in range(n): box(.028, .01, .05, -w / 2 + w * (i + .5) / n, y0 - d / 2, z + .03 + r * (h - .03) / rows, wn if (i * 5 + r * 3) % 7 else "#ffdf8a", b=.002)
        box(3.5, 1.2, .04, 0, 0, 0, "#dcd2bf", b=.014); tier(3.2, .9, .3, .1, .04, 46); tier(2.3, .76, .2, .14, .34, 34); tier(1.3, .6, .18, .18, .54, 20); tier(.62, .46, .1, .2, .72, 9)
        box(1.1, .2, .3, 0, -.4, .04, st, b=.01); box(1.16, .24, .03, 0, -.4, .33, sh, b=.006); gable(1.0, .13, .2, 0, -.4, .36, st)
        for i in range(9): cyl(.026, .27, -.46 + i * .115, -.52, .05, "#fffaf0", b=.004, seg=18)
        for s in (-1, 1): box(.34, .5, .34, s * 1.5, .0, .04, st, b=.01); box(.38, .54, .03, s * 1.5, 0, .37, sh, b=.006)
        cyl(.01, .28, 0, .2, .82, "#8a93a6", b=.002)
        for i, c in enumerate(("#1f4fb5", "#ffd400", "#d8212d")): box(.07, .01, .13, .042 + i * .07, .2, .965, c, b=.002)
def gri(x, y, n, w=.42, c=0, rz=0):
    """bloc cenușiu, cu balcoane închise care cum"""
    wall, tr = (("#d9d4cc", "#b9b2a8"), ("#cfd6df", "#a9b2c0"), ("#e5d6c0", "#c4b08f"), ("#d6cbd9", "#b3a4ba"))[c % 4]; rnd = random.Random(int(x * 97 + y * 31))
    with at(x, y, .03, rz=rz):
        h = n * .1 + .06; box(w, .24, h, 0, 0, 0, wall, b=.008); box(w + .02, .26, .022, 0, 0, h, tr, b=.005); box(.07, .07, .07, w * .2, .04, h + .02, tr, b=.006)
        k = max(2, int(w / .11))
        for r in range(n):
            for i in range(k): box(w / k * .72, .016, .055, -w / 2 + w * (i + .5) / k, -.12, .05 + r * .1, rnd.choice(["#3d4a63", "#3d4a63", "#516080", "#ffdf8a", "#8fb3c9", "#e9edf3"]), b=.003)
def deck(x, y, rz, c, c2, name, fig):
    with at(x, y, .03, rz=rz):
        box(1.34, .98, .05, 0, 0, 0, "#8a5a33", b=.02); rnd = random.Random(len(name))
        for i in range(9): box(1.12, .76, .017, rnd.uniform(-.012, .012), rnd.uniform(-.012, .012), .05 + i * .018, "#fffaf0" if i % 2 else "#efe6d3", b=.006, rz=rnd.uniform(-1.6, 1.6))
        box(1.12, .76, .018, 0, 0, .212, c, b=.008, rough=.4, coat=.3); box(1.02, .66, .004, 0, 0, .2295, c2, b=.002); box(.98, .62, .004, 0, 0, .2315, c, b=.002)
        word(name, .2, 0, -.18, .238, "#ffffff", d=.008, b=.001, rx=0, wide=.86, font="fat")
        with at(0, .14, .232, k=.66): fig()
def road(x0, y0, x1, y1, marks=True):
    slab(rrect(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1), .05), .008, .03, "#595572", b=.003, rough=.9)
    if marks and abs(x1 - x0) > abs(y1 - y0):
        n = int(abs(x1 - x0) / .32); y = (y0 + y1) / 2
        for i in range(n): box(.14, .018, .004, min(x0, x1) + .16 + i * .32, y, .038, "#ffffff", b=0)
    elif marks:
        n = int(abs(y1 - y0) / .32); x = (x0 + x1) / 2
        for i in range(n): box(.018, .14, .004, x, min(y0, y1) + .16 + i * .32, .038, "#ffffff", b=0)
def bench(x, y, rz=0):
    with at(x, y, .03, rz=rz): box(.28, .09, .02, 0, 0, .07, "#b0713a", b=.006); box(.28, .02, .07, 0, .045, .1, "#b0713a", b=.006); box(.02, .08, .07, -.1, 0, 0, "#3a3f55", b=.003); box(.02, .08, .07, .1, 0, 0, "#3a3f55", b=.003)
TABLE, GRASS, GRASS2, WALK = "#56102a", "#79bd68", "#6db35d", "#efe3cf"
def city():
    slab(rrect(C + .02, C + .02, L - C - .02, L - C - .02, .08), -.02, .05, GRASS, b=.006, rough=.95)
    slab(rrect(C + .05, 7.74, L - C - .05, 8.86, .1), 0, .034, WALK, b=.004, rough=.9); road(C + .06, 8.06, L - C - .06, 8.54)
    for cx, cy, rx, ry, sd in ((6.2, 6.9, 2.9, .5, 7), (3.2, 2.9, 1.2, .55, 3), (9.3, 3.1, 1.2, .6, 4), (6.2, 9.7, 2.4, .5, 5), (2.4, 9.6, .5, .5, 6)): slab(blob(cx, cy, rx, ry, sd), .002, .034, GRASS2, b=.001, rough=.95)
    casa(6.2, 9.52, .9); arc(3.0, 9.45, 1.55); ateneu(9.45, 9.62, 1.3); slab(blob(3.0, 9.42, .78, .5, 1, amp=.03), .0, .042, "#e5dcc8", b=.004)
    tree(3.98, 9.8, .8, 1)
    for x, y, k, t in ((1.95, 9.95, .9, 1), (1.98, 9.0, 1, 0), (2.22, 9.8, .8, 2), (8.25, 9.95, .85, 1), (8.3, 9.15, .85, 2), (10.4, 9.95, .9, 1), (10.45, 9.05, 1, 0), (4.1, 9.02, .8, 2), (10.42, 9.55, .8, 2), (2.1, 9.45, .7, 0), (4.35, 9.95, .8, 1)): tree(x, y, k, t)
    for i in range(6): tree(4.68 + i * .61, 8.95, .42, 0)
    # literele și grămezile de cărți
    word("BLOC CU BLOC", .98, 6.2, 6.97, .44, "#ffc93c", d=.24, b=.014, font="fat", wide=5.2, emit=.06, rough=.6)
    for dx in (-2.3, -1.1, 0, 1.1, 2.3): box(.04, .3, .3, 6.2 + dx, 7.11, .03, "#8a5a33", b=.006, rx=-18)
    deck(2.55, 6.35, 7, "#2e9e5b", "#ffcf3f", "NOROC", o_noroc); deck(9.85, 6.35, -7, "#7a42d4", "#ffcf3f", "PĂȚANIE", o_patanie)
    # lacul
    slab(blob(3.35, 4.2, 1.42, .88, 3), .0, .042, "#f3e2b5", b=.006, rough=1); slab(blob(3.35, 4.2, 1.3, .78, 3), .005, .042, "#38b6dc", b=.004, rough=.06, coat=1)
    with at(3.95, 4.55, .045, k=.62): i_lebada(0)
    with at(3.55, 3.8, .045, rz=180, k=.5): i_lebada(0)
    slab(blob(2.75, 4.5, .3, .18, 5), .02, .05, GRASS, b=.006, rough=.95); tree(2.72, 4.52, .7, 2); tree(2.88, 4.44, .5, 0)
    box(.16, .5, .03, 4.55, 4.0, .03, "#b0713a", b=.006, rz=70); person(4.5, 4.03, "#39a0ed", "#2b2b33", k=1.05)
    # piața din mijloc
    slab(blob(6.2, 4.55, 1.42, 1.0, 2, amp=.02), .0, .037, "#efe3cf", b=.005, rough=.9); slab(blob(6.2, 4.55, 1.22, .84, 2, amp=.02), .002, .037, "#e2d3b8", b=.002, rough=.9); slab(blob(6.2, 4.55, 1.02, .68, 2, amp=.02), .004, .037, "#efe3cf", b=.002, rough=.9)
    with at(6.2, 4.6, .035, k=1.75): i_fantana()
    for x, y, rz in ((4.95, 5.1, 30), (7.45, 5.1, -30), (5.0, 3.95, 150), (7.4, 3.95, 210)): bench(x, y, rz)
    for x, y, c, h, k in ((5.2, 4.75, "#e2374b", "#4a2c1a", 1.1), (5.34, 4.68, "#ffc857", "#2b2b33", .8), (7.1, 4.2, "#4fa557", "#c9762e", 1.1), (7.2, 5.25, "#b39cf0", "#8a4a2a", 1.1), (5.75, 3.72, "#ff8fb3", "#4a2c1a", 1.1), (6.7, 3.75, "#39a0ed", "#d9d9df", 1.1), (6.82, 3.7, "#e2374b", "#d9d9df", 1.0)): person(x, y, c, h, k=k)
    # cartierul de blocuri din dreapta
    slab(rrect(8.1, 3.0, 10.6, 5.3, .1), 0, .034, WALK, b=.004, rough=.9); road(8.15, 4.0, 10.55, 4.3)
    for x, y, n, w, c in ((8.5, 4.82, 6, .46, 0), (9.1, 4.9, 8, .4, 1), (9.68, 4.8, 5, .5, 2), (10.28, 4.9, 7, .42, 3), (8.55, 3.5, 3, .5, 2), (9.25, 3.42, 4, .44, 3), (9.95, 3.48, 3, .52, 1)): gri(x, y, n, w, c)
    for x, y, k, t in ((8.28, 3.15, .6, 0), (8.92, 3.2, .55, 2), (9.62, 3.15, .6, 0), (10.42, 3.2, .7, 1), (8.82, 4.5, .55, 0), (9.4, 4.48, .55, 0), (10.0, 4.48, .55, 2)): tree(x, y, k, t)
    # verdeața din față, scundă, ca să nu acopere nimic
    for x, y, k, t in ((2.0, 2.15, .8, 0), (2.5, 2.05, .7, 2), (3.3, 2.5, .8, 0), (4.2, 2.3, .75, 1), (5.0, 2.6, .7, 0), (5.7, 2.2, .7, 2), (6.6, 2.45, .75, 0), (7.4, 2.2, .7, 1), (8.0, 2.6, .7, 0), (9.0, 2.3, .75, 2), (9.9, 2.4, .8, 0), (10.4, 2.1, .8, 1), (1.98, 3.2, .8, 1), (2.0, 5.3, .85, 0), (4.75, 5.7, .8, 2), (7.75, 5.75, .8, 0), (8.3, 5.75, .6, 2), (4.3, 5.35, .65, 0), (10.45, 5.6, .7, 0), (1.98, 7.45, .7, 1), (10.45, 7.45, .7, 2), (3.35, 7.5, .6, 0), (9.05, 7.5, .6, 0)): tree(x, y, k, t)
    for x, y in ((4.9, 3.5), (7.5, 3.5), (4.85, 5.55), (7.6, 5.55), (2.2, 7.72), (4.2, 7.72), (8.2, 7.72), (10.2, 7.72)): lamp(x, y)
    rnd = random.Random(11)
    for i in range(70):
        x, y = C + .2 + rnd.random() * 8.6, C + .2 + rnd.random() * 1.1
        ball(.02, x, y, .045, ["#ffffff", "#ffd75e", "#ff8fb3", "#b39cf0"][i % 4], seg=10)
def board():
    box(70, 60, .2, L / 2, 10, -.62, TABLE, b=0, rough=.8)
    slab(rrect(-.24, -.24, L + .24, L + .24, .2), -.42, .4, "#a8622f", b=.035, rough=.55); slab(rrect(-.2, -.2, L + .2, L + .2, .17), -.06, .045, "#c98a4a", b=.012, rough=.55)
    slab(rrect(-.06, -.06, L + .06, L + .06, .08), -.04, .05, "#3a2b45", b=.006, rough=.8)
    cream = "#f6ead3"
    for t in range(40):
        x, y = mid(t)
        if t % 10 == 0: box(C - .04, C - .04, .03, x, y, .0, {0: "#cfe8b2", 10: "#e9dcc6", 20: "#b9b3c9", 30: "#e9dcc6"}[t], b=.012, rough=.8); continue
        v = side(t) in "sn"; box((1 if v else C) - .04, (C if v else 1) - .04, .03, x, y, .0, cream, b=.012, rough=.8)
        lx, ly = lot(t); c = GC[HOODS[HOOD[t]][0]] if t in HOOD else LOTC[OTHER[t]]
        if v: box(.94, .55, .008, x, 1.395 if side(t) == "s" else L - .305, .0285, c, b=.004, rough=.7)
        else: box(.66, .94, .008, 1.34 if side(t) == "w" else L - 1.34, y, .0285, c, b=.004, rough=.7)
        with at(lx, ly, .034):
            if t in HOOD: cyl(.19, .05, c="#fffaf0", b=.014, rough=.5); cyl(.15, .02, z=.045, c="#efe6d3", b=.005)
            else:
                with at(0, 0, 0, k=.9 if v else .86): OBJ[OTHER[t]]()
    c_start(); c_park(); c_control(); jail_back()
def build(): board(); city()
def view(w, h, px, spp): fresh(w, h, L / 2, 4.32, samples=spp, clear=False, px=px)
if __name__ == "__main__":   # probă: python tabla.py pixeli mostre fișier [etaje]
    px, spp, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; lv = sys.argv[4] if len(sys.argv) > 4 else ""
    view(int(17.2 * px), int(9.64 * px), px, spp); build(); jail_front()
    for i, t in enumerate(HOOD):
        g, f, k = HOODS[HOOD[t]]; l = int(lv[i % len(lv)]) if lv else 0; x, y = lot(t)
        with at(x, y, .034):
            z = .065
            if l:
                parter(g); z = GF
                for j in range(min(4, l - 1)):
                    with at(z=z): etaj(g, j % 2)
                    z += FL
                if l == 6:
                    with at(z=z): hotel()
                    z += HT
            with at(z=z, k=k): f(0)
    shoot(out)
