# Lucrurile din oraș: oameni, copaci, felinare, monumente, casa mamei, controlul
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from shops import *
import kit, shops, random, time

def person(x, y, c, hair="#4a2c1a", skin="#f2c49b", k=1, rz=0):
    with at(x, y, 0, rz=rz, k=k):
        cyl(.055, .15, c=c, r2=.04, b=.018); ball(.052, 0, 0, .205, skin); ball(.055, 0, .012, .218, hair, sz=.85)
def tree(x, y, k=1, kind=0):
    with at(x, y, 0, k=k):
        if kind == 0:
            cyl(.025, .16, c="#8a5a33", b=.004)
            for dx, dy, dz, r, c in ((0, 0, .27, .13, "#4fa557"), (.07, -.04, .23, .09, "#5fb663"), (-.07, -.03, .22, .085, "#46984f"), (.01, -.03, .36, .085, "#6cc26e")): ball(r, dx, dy, dz, c, rough=.9, seg=24)
        elif kind == 1: pine(0, 0, .5)
        else:
            cyl(.022, .17, c="#8a5a33", b=.004); ball(.115, 0, 0, .28, "#f29ac0", rough=.95); ball(.075, .06, -.04, .25, "#f7b6d2", rough=.95); ball(.07, -.06, -.02, .33, "#f7b6d2", rough=.95)
def lamp(x, y):
    cyl(.012, .34, x, y, 0, "#3a3f55", b=.003); ball(.03, x, y, .36, "#ffe9ad", emit=1.2, seg=16); cyl(.03, .015, x, y, 0, "#3a3f55", b=.004)
def rrect(x0, y0, x1, y1, r, n=10):
    p = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); p.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return p
def slab(pts, z, h, c, b=.02, **k): return ext(pts, h, 0, 0, z + h / 2, c, b=b, rx=0, **k)
def blob(cx, cy, rx, ry, seed, n=48, amp=.12):
    rnd = random.Random(seed); ph = [rnd.random() * 6.28 for _ in range(3)]
    return [(cx + rx * math.cos(a) * (1 + amp * math.sin(2 * a + ph[0]) + amp * .6 * math.sin(3 * a + ph[1])), cy + ry * math.sin(a) * (1 + amp * math.sin(2 * a + ph[2]))) for a in [2 * math.pi * i / n for i in range(n)]]
def banana(x, y, k=1):
    with at(x, y, 0, k=k):
        cyl(.25, .05, c="#fff3dd", b=.015)
        with at(0, 0, .05):
            for a in (200, 340, 90, 270):
                with at(rz=a):
                    n = 12; P = [(.02 + .22 * (i / n) ** 1.15, .215 * math.cos(i / n * math.pi / 2) ** .7 if i < n else .012) for i in range(n + 1)]; w = [.06 + .055 * math.sin(math.pi * min(1, i / n * 1.05)) for i in range(n)] + [.022]
                    ribbon(P, w, "#ffce2b", .02); ribbon([(px - .012, pz - .014) for px, pz in P], [v * .78 for v in w], "#fff6cf", .012)
            ball(.052, 0, 0, .2, "#ffce2b", sz=1.15); cyl(.02, .07, .005, 0, .235, "#e5ae1c", r2=.014, b=.004, ry=12); cyl(.016, .018, .02, 0, .3, "#6b4a1e", b=.004, ry=12)
def metro(x, y):
    with at(x, y):
        box(.56, .42, .03, 0, 0, 0, "#cfc8bd", b=.01); box(.34, .3, .012, .04, .0, .03, "#2a2d3c", b=.002)
        for i in range(5): box(.06, .28, .012 + (4 - i) * .012, -.1 + i * .065, 0, .03, "#8a90a3", b=.002)
        for s in (-1, 1): box(.4, .022, .13, .04, s * .165, .03, "#e8edf5", b=.006); box(.42, .03, .018, .04, s * .165, .155, "#2463b0", b=.005)
        box(.022, .33, .13, .235, 0, .03, "#e8edf5", b=.006)
        cyl(.016, .55, -.2, .1, .03, "#3a3f55"); box(.2, .05, .2, -.2, .09, .5, "#2463b0", b=.03, rough=.25, coat=.6); word("M", .2, -.2, .062, .605, "#ffffff", d=.01, b=.001, font="fat")
def arc(x, y, k=1):
    with at(x, y, 0, k=k):
        st = "#efe4cf"; box(.66, .34, .03, 0, 0, 0, "#dcd2bf", b=.008)
        ext([(-.27, 0), (-.1, 0), (-.1, .2)] + [(.1 * math.cos(a), .2 + .1 * math.sin(a)) for a in [math.pi - math.pi * i / 12 for i in range(1, 12)]] + [(.1, .2), (.1, 0), (.27, 0), (.27, .42), (-.27, .42)], .2, 0, 0, .03, st, b=.006, rough=.8)
        box(.6, .25, .03, 0, 0, .4, "#dcd2bf", b=.006); box(.53, .2, .1, 0, 0, .43, st, b=.01); box(.58, .23, .02, 0, 0, .525, "#dcd2bf", b=.005)
        for s in (-1, 1):
            for d in (.125, .245): cyl(.014, .34, s * d, -.112, .05, "#fff8ea", b=.002, seg=14)
        cyl(.005, .16, 0, 0, .54, "#8a93a6", b=.001)
        for i, c in enumerate(("#1f4fb5", "#ffd400", "#d8212d")): box(.035, .006, .07, .02 + i * .035, 0, .625, c, b=.001)
def gable(w, h, d, x, y, z, c):
    bm = bmesh.new(); a = [bm.verts.new((sx * w / 2, sy * d / 2, 0)) for sy in (-1, 1) for sx in (-1, 1)]; t = [bm.verts.new((0, sy * d / 2, h)) for sy in (-1, 1)]
    for f in ((a[0], a[1], t[0]), (a[3], a[2], t[1]), (a[0], t[0], t[1], a[2]), (a[1], a[3], t[1], t[0]), (a[0], a[2], a[3], a[1])): bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); finish(bm, M(c), Matrix.Translation((x, y, z)), soft=False)
def ateneu(x, y, k=1):
    with at(x, y, 0, k=k):
        st, rf = "#f3e7d0", "#8fa39b"; box(.95, .62, .03, 0, 0, 0, "#dcd2bf", b=.01)
        cyl(.3, .26, 0, .08, .03, st, b=.008, seg=48); cyl(.315, .025, 0, .08, .28, "#dcd2bf", b=.006, seg=48); cyl(.25, .1, 0, .08, .3, st, b=.006, seg=48)
        for i in range(12): a = math.pi * (i + .5) / 12 + math.pi; ball(.022, .25 * math.cos(a), .08 + .25 * math.sin(a), .35, "#3a4258", seg=12)
        cyl(.265, .02, 0, .08, .395, "#dcd2bf", b=.005, seg=48); ball(.24, 0, .08, .41, rf, sz=.78, rough=.4, metal=.2, seg=40); cyl(.05, .06, 0, .08, .585, st, b=.006); ball(.045, 0, .08, .65, rf, sz=.9, rough=.4, metal=.2); cyl(.006, .06, 0, .08, .68, "#ffcf3f", b=.001)
        for s in (-1, 1): box(.2, .36, .22, s * .36, .08, .03, st, b=.01); box(.22, .38, .02, s * .36, .08, .25, "#dcd2bf", b=.005)
        box(.44, .16, .025, 0, -.22, .03, "#dcd2bf", b=.004)
        for i in range(6): cyl(.018, .2, -.18 + i * .072, -.25, .055, "#fff8ea", b=.003, seg=18)
        box(.46, .17, .025, 0, -.21, .255, "#dcd2bf", b=.005); gable(.46, .1, .17, 0, -.21, .28, st)
def taxi(x, y, rz=0, k=1):
    with at(x, y, 0, rz=rz, k=k):
        car("#ffc21f"); box(.1, .05, .04, -.015, 0, .235, "#ffffff", b=.01, emit=.5)
        for i in range(10): box(.022, .004, .022, -.1 + i * .022, -.1, .1 + (i % 2) * .022, "#1c1e26", b=0)
def home(x, y, k=1):
    with at(x, y, 0, k=k):
        box(.62, .5, .03, 0, 0, 0, "#cfe8b2", b=.01); box(.46, .36, .34, 0, .03, .03, "#fff1d6", b=.015)
        for s in (-1, 1):
            with at(0, .03, .62, ry=s * 46): box(.42, .46, .035, s * .21, 0, -.02, "#c8402f", b=.01)
        ext([(-.23, 0), (.23, 0), (0, .24)], .34, 0, .03, .365, "#fff1d6", b=.003)
        box(.11, .03, .2, .09, -.155, .03, "#2f7d55", b=.012); window(-.1, .12, -.15, w=.12, h=.11, frame="#2f7d55", lit="#ffdf8a"); ring(.045, .012, 0, -.15, .47, "#2f7d55", rx=90)
        box(.07, .07, .2, .13, .1, .52, "#b5654a", b=.01); ball(.035, .135, .1, .77, "#ffffff", rough=1); ball(.05, .165, .1, .85, "#ffffff", rough=1); ball(.036, .215, .1, .93, "#ffffff", rough=1)
        for dx in (-.26, .27): plant(dx, -.2)
def wheel(x, y):
    with at(x, y):
        cyl(.34, .05, c="#fff3dd", b=.014)
        for s in (-1, 1): box(.05, .05, .62, s * .1, .05, .04, "#8a5a33", b=.014, ry=-s * 9)
        with at(0, 0, .6):
            n = 12; cs = ["#e2374b", "#ffc857", "#39a0ed", "#4fa557", "#b39cf0", "#ff7a2f"]
            for i in range(n):
                a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
                ext([(0, 0)] + [(.34 * math.cos(a0 + (a1 - a0) * j / 5), .34 * math.sin(a0 + (a1 - a0) * j / 5)) for j in range(6)], .05, 0, 0, 0, cs[i % 6], b=.002)
            ring(.345, .026, c="#ffcf3f", rx=90, rough=.25, metal=.3); cyl(.06, .09, 0, .045, 0, "#ffcf3f", rx=90, rough=.25, metal=.3)
            for i in range(n): a = 2 * math.pi * i / n; ball(.018, .345 * math.cos(a), -.03, .345 * math.sin(a), "#fff6d6", emit=1.2, seg=12)
        ext([(-.05, .1), (.05, .1), (0, 0)], .03, 0, -.03, .92, "#2c3140", b=.006)
def barrier(x, y):
    with at(x, y):
        box(.84, .62, .03, 0, 0, 0, "#cfc8bd", b=.01); box(.34, .3, .46, -.2, .1, .03, "#f4f6fa", b=.02); box(.4, .36, .05, -.2, .1, .49, "#2463b0", b=.015); box(.24, .02, .17, -.2, -.05, .25, "#22344f", b=.008, rough=.1, coat=.7)
        ball(.05, -.2, .1, .57, "#4aa3ff", emit=2, sz=.8)
        box(.07, .07, .24, .06, -.14, .03, "#2c3140", b=.014)
        with at(.06, -.18, .24, ry=-14):
            for i in range(6): box(.085, .03, .045, .03 + i * .085 - .04, 0, 0, "#e2374b" if i % 2 == 0 else "#ffffff", b=.006)
        with at(.28, .12): 
            cyl(.014, .5, c="#dfe4ec"); pts = [(.13 * math.cos(math.pi / 8 + i * math.pi / 4), .13 * math.sin(math.pi / 8 + i * math.pi / 4)) for i in range(8)]
            ext([(p * 1.12, q * 1.12) for p, q in pts], .02, 0, -.012, .58, "#ffffff", b=.003); ext(pts, .026, 0, -.016, .58, "#e2374b", b=.003); word("STOP", .09, 0, -.036, .58, "#ffffff", d=.006, b=.001, wide=.2)
def counter(x, y):
    with at(x, y):
        box(.56, .3, .3, 0, .08, 0, "#d8c7a8", b=.014); box(.6, .34, .035, 0, .08, .3, "#8a5a33", b=.01); box(.5, .02, .26, 0, .1, .335, "#cfe9f5", b=.006, rough=.05, coat=1)
        box(.62, .3, .16, 0, .1, .6, "#2463b0", b=.02); word("GHIȘEU", .14, 0, -.055, .685, "#ffffff", d=.01, b=.001, wide=.52)
        for s in (-1, 1): box(.03, .03, .6, s * .28, .2, 0, "#8a5a33", b=.006)
        with at(-.08, .13, .22): ball(.05, 0, 0, .2, "#f2c49b"); ball(.054, 0, .014, .215, "#a8a8b3"); ring(.018, .004, -.02, -.05, .2, "#2c3140", rx=90, seg=20, sub=8); ring(.018, .004, .022, -.05, .2, "#2c3140", rx=90, seg=20, sub=8)
