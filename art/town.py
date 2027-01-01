# Orășelul: tava, strada, parcul din mijloc și obiectele de la colțuri. Clădirile vin separat, peste.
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
def ateneu(x, y, k=1):
    with at(x, y, 0, k=k):
        st, rf = "#f3e7d0", "#8fa39b"; box(.95, .62, .03, 0, 0, 0, "#dcd2bf", b=.01)
        cyl(.3, .26, 0, .08, .03, st, b=.008, seg=48); cyl(.315, .025, 0, .08, .28, "#dcd2bf", b=.006, seg=48); cyl(.25, .1, 0, .08, .3, st, b=.006, seg=48)
        for i in range(12): a = math.pi * (i + .5) / 12 + math.pi; ball(.022, .25 * math.cos(a), .08 + .25 * math.sin(a), .35, "#3a4258", seg=12)
        cyl(.265, .02, 0, .08, .395, "#dcd2bf", b=.005, seg=48); ball(.24, 0, .08, .41, rf, sz=.78, rough=.4, metal=.2, seg=40); cyl(.05, .06, 0, .08, .585, st, b=.006); ball(.045, 0, .08, .65, rf, sz=.9, rough=.4, metal=.2); cyl(.006, .06, 0, .08, .68, "#ffcf3f", b=.001)
        for s in (-1, 1): box(.2, .36, .22, s * .36, .08, .03, st, b=.01); box(.22, .38, .02, s * .36, .08, .25, "#dcd2bf", b=.005)
        box(.44, .16, .025, 0, -.22, .03, "#dcd2bf", b=.004)
        for i in range(6): cyl(.018, .2, -.18 + i * .072, -.25, .055, "#fff8ea", b=.003, seg=18)
        box(.46, .17, .025, 0, -.21, .255, "#dcd2bf", b=.005); ext([(-.23, 0), (.23, 0), (0, .1)], .17, 0, -.21, .28, st, b=.005)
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

TABLE = "#56102a"
GRASS, GRASS2, WALK, ROAD, TRAY = "#79bd68", "#6db35d", "#efe3cf", "#4b4760", "#b5743f"
def build():
    box(60, 40, .2, 5.5, 8, -.55, TABLE, b=0, rough=.8)
    slab(rrect(-.86, -.34, 11.86, 7.3, .42), -.35, .33, TRAY, b=.03, rough=.6)
    slab(rrect(-.84, -.32, 11.84, 7.28, .4), -.05, .05, GRASS, b=.012, rough=.95)
    slab(rrect(-.05, -.05, 11.05, 6.05, .16), -.03, .035, WALK, b=.008, rough=.9)
    slab(rrect(0, 0, 11, 6, .12), -.02, .03, ROAD, b=.004, rough=.9)
    slab(rrect(1.0, 1.0, 10.0, 5.0, .1), -.01, .03, WALK, b=.006, rough=.9)
    slab(rrect(1.04, 2.02, 9.96, 4.96, .1), 0, .032, GRASS, b=.006, rough=.95)
    slab(rrect(1.0, 6.0, 10.0, 7.02, .05), -.02, .04, WALK, b=.006, rough=.9)
    for cx, cy, rx, ry, sd in ((5.6, 3.3, .9, .4, 1), (9.2, 3.0, .6, .5, 2), (1.6, 3.2, .45, .5, 5), (5.5, 4.4, 2.6, .25, 7)): slab(blob(cx, cy, rx, ry, sd), .001, .0325, GRASS2, b=.001, rough=.95)
    # lacul, cu barcă, lebede și insulă
    slab(blob(3.35, 3.5, 1.5, .62, 3), .0, .04, "#f3e2b5", b=.006, rough=1); slab(blob(3.35, 3.5, 1.4, .54, 3), .005, .04, "#38b6dc", b=.004, rough=.06, coat=1)
    with at(2.85, 3.5, .05):
        ext([(-.17, .07), (.17, .07), (.11, 0), (-.11, 0)], .13, c="#e2374b", b=.012); cyl(.008, .34, 0, 0, .03, "#8a5a33"); ext([(.012, 0), (.17, .02), (.012, .27)], .008, 0, 0, .08, "#ffffff", b=.001)
    with at(4.05, 3.55, .04, k=.5): i_lebada(0)
    with at(3.55, 3.72, .04, k=.36): i_lebada(0)
    # piațeta cu fântână
    slab(blob(6.95, 3.45, .85, .5, 9), .0, .038, "#f3e2b5", b=.006, rough=1)
    with at(6.95, 3.45, .03):
        cyl(.3, .1, c="#dfe4ec", b=.02); cyl(.25, .09, z=.02, c="#38bfe0", rough=.05, coat=1); cyl(.045, .2, z=.08, c="#dfe4ec"); cyl(.13, .035, z=.27, c="#dfe4ec", r2=.15); cyl(.125, .02, z=.294, c="#8fe3f7", rough=.05)
        for i in range(10):
            a = i * math.pi / 5
            for j in range(4): ball(.014, (.09 + j * .04) * math.cos(a), (.09 + j * .04) * math.sin(a), .33 - j * j * .02, "#e8fbff", seg=10, rough=.1)
    for x, y, rz in ((6.3, 3.25, 20), (7.6, 3.2, -20)):
        with at(x, y, .03, rz=rz): box(.28, .09, .02, 0, 0, .07, "#b0713a", b=.006); box(.28, .02, .07, 0, .045, .1, "#b0713a", b=.006); box(.02, .08, .07, -.1, 0, 0, "#3a3f55", b=.003); box(.02, .08, .07, .1, 0, 0, "#3a3f55", b=.003)
    person(6.45, 3.62, "#39a0ed"); person(7.5, 3.7, "#ffc857", "#c9762e"); person(7.63, 3.66, "#e2374b", k=.7); person(5.0, 3.35, "#4fa557", "#2b2b33"); person(5.15, 3.42, "#b39cf0", "#8a4a2a")
    word("BLOC CU BLOC", .5, 5.35, 4.55, .22, "#fff6e6", d=.15, b=.008, font="fat")
    arc(1.72, 4.12, 1.12); ateneu(8.85, 3.95, 1.12)
    for x, y, k, t in ((1.22, 4.66, .8, 0), (1.3, 3.3, .95, 0), (1.45, 2.6, 1, 1), (2.35, 4.66, .85, 2), (7.95, 4.65, .8, 2), (9.72, 4.6, .9, 0), (9.65, 3.5, .9, 1), (9.3, 3.0, 1, 0), (8.45, 3.05, .8, 2), (5.55, 3.0, .9, 2), (5.35, 2.7, 1, 0), (4.75, 2.65, .95, 1), (6.0, 2.5, 1, 0), (2.4, 2.5, 1, 0), (3.6, 2.5, 1, 1), (4.2, 2.6, .9, 2), (7.1, 2.5, 1, 1), (8.1, 2.5, .9, 0), (5.55, 3.75, .8, 0), (2.2, 4.0, .55, 0), (1.25, 4.05, .5, 0)): tree(x, y, k, t)
    for x, y in ((6.0, 4.05), (7.75, 3.95), (4.95, 3.9), (1.95, 3.35)): lamp(x, y)
    rnd = random.Random(11)
    for i in range(80):
        x, y = 1.2 + rnd.random() * 8.6, 2.2 + rnd.random() * 2.7
        if ((x - 3.35) / 1.65) ** 2 + ((y - 3.5) / .75) ** 2 < 1 or ((x - 6.95) / 1.0) ** 2 + ((y - 3.45) / .65) ** 2 < 1 or 4.25 < y < 4.8 and 2.7 < x < 8.0 or abs(x - 8.85) < .6 and abs(y - 3.95) < .5 or abs(x - 1.72) < .45 and abs(y - 4.12) < .3: continue
        ball(.018, x, y, .045, ["#ffffff", "#ffd75e", "#ff8fb3", "#b39cf0"][i % 4], seg=10)
    # colțurile și laturile
    home(-.43, .5, 1.0)
    counter(11.43, .62); person(11.2, .22, "#e2374b", "#2b2b33"); person(11.4, .1, "#ffc857", "#8a4a2a"); person(11.58, -.02, "#4fa557", "#d9d9df")
    for n, x, y in (("covrigi", 11.43, 1.66), ("shaorma", 11.43, 4.55), ("gogosi", -.43, 4.55)):
        with at(x, y, 0, k=.72): shops.KIOSKS[n](0)
    banana(11.43, 2.72); metro(11.43, 3.62); banana(-.43, 3.66); metro(-.43, 2.66); banana(-.43, 1.62)
    wheel(10.55, 6.5); barrier(.45, 6.5)
    for x, y, k, t in ((-.5, 5.55, .95, 0), (-.5, 6.3, 1, 1), (11.5, 5.6, .95, 2), (11.45, 6.5, 1, 0), (-.25, 6.95, .9, 2), (11.2, 6.98, .9, 1), (.95, 7.1, .8, 0), (10.02, 7.1, .8, 2)): tree(x, y, k, t)
    for x in (1.0, 4.0, 7.0, 10.0): lamp(x, 6.07)
if __name__ == "__main__":
    px = int(sys.argv[1]); spp = int(sys.argv[2]); out = sys.argv[3]; lv = sys.argv[4] if len(sys.argv) > 4 else ""
    fresh(int(12.8 * px), int(7.2 * px), 5.5, 2.3, samples=spp, clear=False, px=px); build()
    if lv:
        names = list(shops.SHOPS)
        for i, n in enumerate(names):
            l = int(lv[i % len(lv)])
            with at(*((i + 1.5, 1.45) if i < 9 else (9.5 - (i - 9), 6.45))): shops.SHOPS[n](l)
    t = time.time(); shoot(out); print("secunde", round(time.time() - t, 1))
