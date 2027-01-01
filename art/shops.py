# Cele 18 afaceri. Fiecare are un parter cu vitrină, etaje care se adaugă și o figură mare pe acoperiș.
from kit import *
import random

def window(x, z, y, w=.13, h=.17, c="#2b3a55", frame="#ffffff", lit=None):
    box(w + .035, .03, h + .035, x, y, z, frame, b=.008)
    box(w, .03, h, x, y - .008, z + .0175, lit or c, b=.006, rough=.12, coat=.6)
def awning(w, y, z, a, b, n=9, d=.135):
    with at(0, y, z, rx=30):
        s = w / n
        for i in range(n):
            cx = -w / 2 + s * (i + .5); col = a if i % 2 == 0 else b
            box(s + .001, d, .02, cx, -d / 2, 0, col, b=.004)
    yy = y - d * math.cos(math.radians(30)); zz = z - d * math.sin(math.radians(30))
    for i in range(n):
        cx = -w / 2 + s * (i + .5); col = a if i % 2 == 0 else b
        cyl(s * .495, .014, cx, yy + .012, zz + .012, col, b=.003, seg=24, rx=90)
def crown(w, d, z, c):  # margine de acoperiș
    t = .035
    box(w, t, .05, 0, -d / 2 + t / 2, z, c, b=.01); box(w, t, .05, 0, d / 2 - t / 2, z, c, b=.01)
    box(t, d, .05, -w / 2 + t / 2, 0, z, c, b=.01); box(t, d, .05, w / 2 - t / 2, 0, z, c, b=.01)
def bulbs(w, y, z, n, c="#ffd75e"):
    for i in range(n): ball(.016, -w / 2 + w * (i + .5) / n, y, z, c, seg=12, emit=1.6)
def plant(x, y, z=0, k=1):
    with at(x, y, z, k=k):
        cyl(.04, .07, c="#b8583a", r2=.05, b=.006); ball(.065, 0, 0, .12, "#3f8f4e"); ball(.045, .03, -.02, .16, "#55ab5c")

W, D, GF, FL = .86, .56, .5, .27   # lățime, adâncime, parter, etaj
def shop(sign, level, wall, wall2, trim, aw, icon, glass="#22344f", signc="#ffffff", signbg=None, font="sign", door=1, extra=None):
    """wall = parter, wall2 = etaje, trim = accente, aw = (dungă, dungă)"""
    y0 = -D / 2
    box(W + .04, D + .04, .03, 0, 0, 0, "#cfc8bd", b=.008)
    box(W, D, GF, 0, 0, .03, wall, b=.022)
    # vitrină și ușă
    sx = -.1 * door
    box(.5, .03, .24, sx, y0, .06, "#ffffff", b=.008); box(.465, .03, .205, sx, y0 - .008, .0775, glass, b=.006, rough=.1, coat=.7)
    box(.16, .03, .25, .27 * door, y0, .03, trim, b=.01); box(.11, .03, .15, .27 * door, y0 - .008, .1, glass, b=.006, rough=.1, coat=.7)
    ball(.012, .27 * door - .055, y0 - .03, .12, "#ffd75e", seg=12)
    awning(W - .01, y0 + .005, .37, *aw)
    z = .03 + GF
    for f in range(level):
        w, d = W - .05 - .03 * (f % 2), D - .05
        box(w + .05, d + .05, .03, 0, 0, z, trim, b=.01)
        box(w, d, FL, 0, 0, z + .03, wall2 if f % 2 == 0 else wall, b=.02)
        for i in (-1, 0, 1): window(i * .25, z + .07, -d / 2, h=.15, lit="#ffdf8a" if (f * 3 + i + 1) % 4 == 1 else None)
        if f == 1:  # balcon
            box(.66, .1, .02, 0, -d / 2 - .05, z + .045, "#ffffff", b=.006)
            for i in range(9): box(.012, .012, .07, -.32 + i * .08, -d / 2 - .092, z + .06, "#ffffff", b=.003)
            box(.66, .018, .014, 0, -d / 2 - .092, z + .125, "#ffffff", b=.004)
        z += FL + .03
    w = W if not level else W - .02
    box(w + .03, D + .01, .035, 0, 0, z, trim, b=.012); crown(w + .03, D + .01, z + .03, trim)
    # firma: în față, deasupra copertinei
    sb = signbg or trim
    sz = .385
    box(W + .01, .05, .175, 0, y0 - .012, sz, sb, b=.018); word(sign, .165, 0, y0 - .041, sz + .09, signc, d=.012, b=.0012, wide=W - .1, font=font)
    if level >= 3: bulbs(W - .04, y0 - .045, sz + .182, 12)
    if extra: extra(level, y0, z)
    k = [1.15, 1.18, 1.22, 1.34][level]
    with at(0, .02, z + .05, k=k): icon(level)
    return z

# ---------- figurile de pe acoperiș (cam jumătate de unitate înălțime) ----------
def i_covrig(l):
    for s in (0, 1):
        pts = [(.17 * math.cos(a) + 0, .03 * math.sin(a * 9 + s * math.pi) * .8, .215 + .17 * math.sin(a) + .02 * math.cos(a * 9 + s * math.pi)) for a in [2 * math.pi * i / 72 for i in range(72)]]
        tube(pts, .047, "#b86a24", closed=True, rough=.35, coat=.5)
    rnd = random.Random(4)
    for i in range(46):
        a = rnd.random() * 2 * math.pi; r = .17 + (rnd.random() - .5) * .09
        ball(.0095, r * math.cos(a), -.062 + abs(r - .17) * .35, .215 + r * math.sin(a), "#fff1cf", sx=1.5, seg=8, rz=rnd.random() * 90)
def i_gogoasa(l):
    ball(.2, 0, 0, .17, "#d98a3a", sz=.72, rough=.5); ball(.196, 0, 0, .19, "#fffaf0", sx=.93, sy=.93, sz=.68, rough=.9)
    ball(.055, .03, -.1, .29, "#c9203f", sz=.7, rough=.2, coat=.8); ball(.03, .075, -.135, .25, "#c9203f", rough=.2, coat=.8)
def i_shaorma(l):
    with at(0, 0, .04, ry=14):
        cyl(.09, .25, c="#d9dde4", r2=.115, b=.01, rough=.3, metal=.5); cyl(.113, .2, z=.235, c="#efcf97", r2=.13, b=.012, rough=.7)
        for i in range(5): ring(.1 + i * .005, .004, z=.05 + i * .045, c="#aab1bd", rough=.3)
        rnd = random.Random(2)
        for i in range(22):
            a = rnd.random() * 6.28; r = rnd.random() * .1
            ball(.03 + rnd.random() * .015, r * math.cos(a), r * math.sin(a), .44 + rnd.random() * .035, ["#5fb04a", "#8fcf5f", "#e2452f", "#fff3dd", "#8a4a22", "#f2c230"][i % 6], seg=12)
def i_foarfeca(l):
    with at(0, 0, .25, ry=0):
        for s in (-1, 1):
            with at(0, .012 * s, 0, ry=24 * s):
                ext([(-.028, -.02), (.028, -.02), (.02, .2), (0, .25), (-.02, .2)], .022, c="#e8edf5", b=.005, rough=.2, metal=.6)
                ring(.062, .022, -.0, 0, -.115, "#e23b52", rx=90, rough=.3, coat=.6); box(.03, .03, .06, 0, 0, -.06, "#e23b52", b=.01)
        cyl(.02, .07, 0, .035, 0, "#ffd75e", rx=90)
def i_oja(l):
    box(.21, .15, .22, 0, 0, .0, "#ff4f9a", b=.045, rough=.1, coat=1); cyl(.05, .04, z=.215, c="#f3d3e2"); cyl(.062, .24, z=.245, c="#2a1a2e", r2=.05, b=.014, rough=.25, coat=.5)
def i_gantera(l):
    with at(0, 0, .17, ry=90):
        cyl(.03, .5, z=-.25, c="#dfe4ec", rough=.25, metal=.7)
        for s in (-1, 1):
            cyl(.15, .07, z=s * .15 - .035, c="#2c3140", b=.018, rough=.45); cyl(.115, .06, z=s * .215 - .03, c="#f2b632", b=.014, rough=.4)
def car(c, top="#dceaf5", taxi=False, k=1):
    with at(k=k):
        box(.46, .2, .1, 0, 0, .05, c, b=.04, rough=.25, coat=.8); box(.27, .175, .1, -.015, 0, .135, c, b=.04, rough=.25, coat=.8)
        box(.235, .18, .065, -.015, 0, .145, "#27364f", b=.022, rough=.1, coat=.8); box(.275, .15, .05, -.015, 0, .146, "#27364f", b=.02, rough=.1, coat=.8); box(.03, .182, .07, -.015, 0, .145, c, b=.008)
        for x in (-.14, .14):
            for y in (-.095, .095): cyl(.05, .03, x, y + .015, .05, "#22242c", rx=90, rough=.8); cyl(.026, .036, x, y + .018, .05, "#e7ebf2", rx=90, rough=.3, metal=.5)
        ball(.02, .225, -.06, .105, "#fff3c4", sx=.5, emit=1); ball(.018, -.226, -.06, .105, "#ff4b3e", sx=.5, emit=.6)
def i_masina(l):
    car("#39a0ed", k=1.02)
    rnd = random.Random(5)
    for i in range(17):
        x = (rnd.random() - .5) * .46; z = .2 + rnd.random() * .11 - abs(x) * .28
        ball(.03 + rnd.random() * .04, x, -.06 + rnd.random() * .1, z, "#f6fbff", seg=18, rough=.15, coat=1)
def i_roata(l):
    with at(0, 0, .21):
        ring(.145, .065, c="#23252d", rx=90, rough=.75); cyl(.105, .05, 0, .025, 0, "#dfe5ee", rx=90, rough=.25, metal=.6)
        for i in range(5):
            a = i * 2 * math.pi / 5; cyl(.017, .056, .055 * math.cos(a), .029, .055 * math.sin(a), "#3b4152", rx=90, b=.003)
        cyl(.022, .06, 0, .031, 0, "#ff7a2f", rx=90)
def i_pompa(l):
    box(.2, .15, .4, -.03, 0, 0, "#ee4035", b=.03, rough=.3, coat=.6); box(.14, .03, .1, -.03, -.07, .25, "#f4f7fb", b=.008); box(.1, .034, .05, -.03, -.073, .275, "#22344f", b=.004)
    box(.22, .17, .03, -.03, 0, .395, "#ffffff", b=.01)
    tube([(.07, 0, .12), (.17, -.01, .05), (.2, -.02, .2), (.16, -.02, .34), (.1, -.02, .31)], .014, "#23252d"); box(.045, .035, .09, .1, -.03, .25, "#ffd34d", b=.01)
def i_cafea(l):
    cyl(.2, .022, z=.0, c="#ffffff", b=.008, rough=.2, coat=.6); cyl(.1, .2, z=.03, c="#ffffff", r2=.15, b=.015, rough=.2, coat=.6); cyl(.128, .012, z=.216, c="#6b3a1e", rough=.3)
    ring(.055, .02, .17, 0, .14, "#ffffff", rx=90, rough=.2, coat=.6); ball(.03, .0, -.02, .226, "#f2dcc0", sz=.2)
    for i, x in enumerate((-.05, .03)): tube([(x, 0, .27), (x + .03, 0, .31), (x - .02, 0, .36), (x + .015, 0, .42)], .011, "#ffffff", rough=.9)
def i_tort(l):
    cyl(.215, .02, z=0, c="#ffffff", b=.006); cyl(.185, .13, z=.02, c="#ffd0dd", b=.02); cyl(.125, .11, z=.15, c="#fff3e0", b=.018)
    for i in range(12):
        a = i * math.pi / 6; ball(.027, .165 * math.cos(a), .165 * math.sin(a), .152, "#ffffff", seg=14); 
    for i in range(7):
        a = i * 2 * math.pi / 7 + .3; ball(.024, .09 * math.cos(a), .09 * math.sin(a), .27, "#d81f3c", seg=14, rough=.15, coat=1)
    cyl(.012, .09, z=.26, c="#6fc3ff", b=.003); ball(.018, 0, 0, .368, "#ffb42e", sz=1.6, seg=12, emit=2.2)
def i_inghetata(l):
    cyl(.012, .23, z=0, c="#d79a4e", r2=.105, b=.004, rough=.7); ring(.1, .016, z=.225, c="#c98a3f")
    ball(.098, -.05, 0, .29, "#ff8fb3", rough=.6); ball(.098, .055, -.01, .3, "#8be0c2", rough=.6); ball(.1, 0, .01, .4, "#fff0cf", rough=.6); ball(.028, .01, -.01, .505, "#d81f3c", rough=.15, coat=1)
def i_popica(l):
    prof = [(0, 0), (.05, 0), (.075, .05), (.088, .12), (.075, .19), (.042, .27), (.034, .31), (.046, .36), (.05, .4), (.035, .44), (0, .455)]
    def lathe(x, k=1):
        bm = bmesh.new(); seg = 32; rows = []
        import bisect
        P = [prof[0]]
        for i in range(len(prof) - 1):
            for t in (.25, .5, .75, 1):
                p0 = prof[max(0, i - 1)]; p1 = prof[i]; p2 = prof[i + 1]; p3 = prof[min(len(prof) - 1, i + 2)]
                P.append(tuple(.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in (0, 1)))
        for r, z in P: rows.append([bm.verts.new((max(r, .0005) * math.cos(6.2832 * s / seg), max(r, .0005) * math.sin(6.2832 * s / seg), z)) for s in range(seg)])
        for a, b in zip(rows, rows[1:]):
            for s in range(seg): bm.faces.new((a[s], a[(s + 1) % seg], b[(s + 1) % seg], b[s]))
        finish(bm, mat("#ffffff", rough=.2, coat=.7), Matrix.Translation((x, 0, 0)) @ Matrix.Scale(k, 4))
        ring(.0385 * k, .008 * k, x, 0, .285 * k, "#e2374b"); ring(.0365 * k, .008 * k, x, 0, .315 * k, "#e2374b")
    lathe(-.06); ball(.115, .11, -.05, .115, "#3c49c8", rough=.1, coat=1)
    for dx, dz in ((0, .06), (.035, .045), (.012, .025)): ball(.014, .08 + dx, -.142 + dz * .3, .15 + dz, "#161d52", seg=12)
def i_popcorn(l):
    bm_n = 12
    for i in range(bm_n):
        a = 2 * math.pi * i / bm_n; c = "#e2374b" if i % 2 else "#ffffff"
        a2 = 2 * math.pi * (i + 1) / bm_n; r1, r2, h = .105, .15, .26
        bm = bmesh.new(); v = [bm.verts.new(p) for p in ((r1 * math.cos(a), r1 * math.sin(a), 0), (r1 * math.cos(a2), r1 * math.sin(a2), 0), (r2 * math.cos(a2), r2 * math.sin(a2), h), (r2 * math.cos(a), r2 * math.sin(a), h))]
        bm.faces.new(v); finish(bm, mat(c), soft=False)
    rnd = random.Random(8)
    for i in range(44):
        a = rnd.random() * 6.28; r = .14 * math.sqrt(rnd.random()); h = .265 + (.14 - r) * .75 + rnd.random() * .02
        ball(.032 + rnd.random() * .012, r * math.cos(a), r * math.sin(a), h, "#fff2c9" if i % 3 else "#ffdf86", seg=10, rough=.8)
def i_umbrela(l, a="#ff6b4a", b="#ffffff"):
    with at(ry=-10):
        cyl(.013, .42, c="#ffffff", b=.003); n = 10
        for i in range(n):
            bm = bmesh.new(); c0 = 2 * math.pi * i / n; c1 = 2 * math.pi * (i + 1) / n; top = bm.verts.new((0, 0, .47)); rows = [[top]]
            for k in range(1, 7):
                t = k / 6; r = .25 * math.sin(t * math.pi / 2); z = .33 + .14 * math.cos(t * math.pi / 2)
                rows.append([bm.verts.new((r * math.cos(c0 + (c1 - c0) * j / 4), r * math.sin(c0 + (c1 - c0) * j / 4), z)) for j in range(5)])
            for j in range(4): bm.faces.new((top, rows[1][j], rows[1][j + 1]))
            for p, q in zip(rows[1:], rows[2:]):
                for j in range(4): bm.faces.new((p[j], q[j], q[j + 1], p[j + 1]))
            finish(bm, mat(a if i % 2 else b, rough=.6))
        ball(.02, 0, 0, .48, a, seg=14)
def i_pat(l):
    box(.42, .24, .07, 0, 0, .05, "#8a5a33", b=.015); box(.39, .225, .07, 0, -.003, .1, "#ffffff", b=.03); box(.24, .235, .075, .07, -.004, .105, "#3f6fd8", b=.03); box(.1, .16, .05, -.13, 0, .165, "#fff6df", b=.024)
    box(.035, .25, .24, -.21, 0, .02, "#8a5a33", b=.014); box(.03, .25, .15, .21, 0, .02, "#8a5a33", b=.014)
def star(x, y, z, r, c="#ffcf3f", d=.03):
    ext([(r * (1 if i % 2 == 0 else .45) * math.sin(i * math.pi / 5), r * (1 if i % 2 == 0 else .45) * math.cos(i * math.pi / 5)) for i in range(10)], d, x, y, z, c, b=.006, rough=.25, metal=.3, coat=.5)

# ---------- simbolurile cartierelor ----------
def ribbon(pts, widths, c, th=.012):
    """panglică: puncte (x, z) în planul xz, lățime pe y"""
    bm = bmesh.new(); rows = [(bm.verts.new((x, -w / 2, z)), bm.verts.new((x, w / 2, z))) for (x, z), w in zip(pts, widths)]
    for p, q in zip(rows, rows[1:]): bm.faces.new((p[0], q[0], q[1], p[1]))
    o = finish(bm, M(c, rough=.55)); m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = th; m.offset = 0; return o
def i_microfon(l):
    with at(0, 0, .02, ry=18):
        cyl(.045, .3, c="#2c3140", r2=.066, b=.012, rough=.35, coat=.5); cyl(.075, .035, z=.29, c="#ffcf3f", b=.01, rough=.2, metal=.5); ball(.1, 0, 0, .39, "#d7dde8", rough=.3, metal=.55)
        for a in range(0, 180, 30): ring(.1, .005, z=.39, c="#8a93a6", rx=90, rz=a, seg=40, sub=6)
        for z in (-.05, 0, .05): ring(math.sqrt(.01 - z * z), .005, z=.39 + z, c="#8a93a6", seg=40, sub=6)
def i_flori(l):
    cyl(.01, .26, c="#fff3dd", r2=.15, b=.006, rough=.8); cs = ["#e2374b", "#ffcf3f", "#ff8fb3", "#ffffff", "#b06be8", "#ff7a2f", "#e2374b"]
    for i, (x, y, z) in enumerate(((0, -.03, .4), (-.1, -.05, .34), (.1, -.05, .345), (-.05, -.11, .29), (.06, -.11, .285), (-.13, .03, .3), (.13, .03, .3))):
        for k in range(7):
            a = k * 2 * math.pi / 7; ball(.032, x + .04 * math.cos(a), y - .02, z + .04 * math.sin(a), cs[i], sy=.6, seg=12, rough=.7)
        ball(.026, x, y - .035, z, "#ffd75e" if cs[i] != "#ffcf3f" else "#8a4a22", seg=12)
    for x in (-.14, 0, .14): ball(.06, x, -.04, .245, "#4fa557", sz=.6, seg=14)
def i_minge(l):
    R = .19; ball(R, 0, 0, .19, "#ffffff", rough=.35, coat=.4, seg=48); g = (1 + 5 ** .5) / 2
    vs = [Vector(v).normalized() for v in [(0, s1, s2 * g) for s1 in (-1, 1) for s2 in (-1, 1)] + [(s1, s2 * g, 0) for s1 in (-1, 1) for s2 in (-1, 1)] + [(s2 * g, 0, s1) for s1 in (-1, 1) for s2 in (-1, 1)]]
    rot = Matrix.Rotation(.35, 3, "Z") @ Matrix.Rotation(.5, 3, "X")
    for v in vs:
        v = rot @ v; q = v.to_track_quat("Z", "Y").to_matrix().to_4x4(); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=.066, radius2=.062, depth=.012)
        finish(bm, M("#8c1d3f", rough=.35, coat=.4), Matrix.Translation(Vector((0, 0, .19)) + v * (R - .006)) @ q, soft=False)
def rail(c, c2, sign, long=.48):
    box(long, .17, .2, 0, 0, .05, c, b=.03, rough=.25, coat=.7); box(long - .03, .174, .075, 0, 0, .145, "#1d2c45", b=.012, rough=.1, coat=.8); box(long + .002, .172, .03, 0, 0, .085, c2, b=.008)
    for i in range(4): box(.014, .178, .08, -long / 2 + .1 + i * .1, 0, .142, c, b=.003)
    box(long * .9, .13, .02, 0, 0, .25, "#e7ebf2", b=.008)
    for x in (-.16, -.08, .08, .16): cyl(.034, .18, x, .09, .04, "#2c2e38", rx=90, b=.005, seg=20)
    ball(.016, long / 2, -.05, .1, "#fff3c4", sx=.5, emit=1.5); word(sign, .05, 0, -.09, .225, "#ffffff", d=.004, b=.0006, wide=long * .5)
def i_metrou(l): rail("#e8edf5", "#2463b0", "M2")
def i_tramvai(l):
    rail("#e2374b", "#fff3dd", "21"); box(.5, .174, .045, 0, 0, .05, "#8c2432", b=.012)
    tube([(-.06, 0, .27), (0, 0, .33), (-.05, 0, .38), (.05, 0, .38)], .008, "#3a3f55")
def i_carucior(l):
    with at(0, 0, .09):
        m = dict(rough=.25, metal=.6); c = "#cfd6e2"
        for z, w in ((0, .25), (.07, .29), (.14, .33), (.21, .37)):
            for y in (-.11, .11): cyl(.007, w, -w / 2 + .03, y, z, c, ry=90, b=.001, seg=10, **m)
            for x in (-w / 2 + .03, w / 2 + .03): cyl(.007, .22, x, .11, z, c, rx=90, b=.001, seg=10, **m)
        for i in range(6):
            t = i / 5; 
            for y in (-.11, .11): tube([(-.095 + t * .25, y, 0), (-.155 + t * .37, y, .21)], .005, c, **m)
        tube([(-.155, -.11, .21), (-.23, -.11, .25), (-.23, .11, .25), (-.155, .11, .21)], .012, "#e2374b")
        tube([(-.08, -.1, 0), (-.1, -.1, -.05), (.13, -.1, -.05)], .008, c, **m); tube([(-.08, .1, 0), (-.1, .1, -.05), (.13, .1, -.05)], .008, c, **m)
        for x in (-.09, .13):
            for y in (-.1, .1): cyl(.028, .02, x, y + .01, -.065, "#2c2e38", rx=90, seg=18, b=.004)
        for x, z, r, k in ((-.05, .12, .065, "#ff7a2f"), (.07, .13, .07, "#4fa557"), (.16, .16, .055, "#e2374b"), (.02, .2, .055, "#ffcf3f")): ball(r, x, 0, z, k, seg=18)
def i_barca(l):
    ext([(-.22, .1), (.22, .1), (.14, 0), (-.13, 0)], .17, 0, 0, .02, "#e2374b", b=.022, rough=.25, coat=.6); box(.36, .18, .02, 0, 0, .115, "#ffffff", b=.008); cyl(.011, .42, -.02, 0, .1, "#8a5a33", b=.002)
    ext([(.0, 0), (.2, .02), (.0, .33)], .012, 0, 0, .15, "#ffffff", b=.003); ext([(-.035, .02), (-.17, .03), (-.035, .25)], .012, 0, 0, .15, "#ffe3a3", b=.003)
def i_semafor(l):
    cyl(.025, .12, c="#3a3f55"); box(.17, .13, .4, 0, 0, .1, "#2c3140", b=.035, rough=.4)
    for z, c, e in ((.415, "#ff3b30", 2.2), (.3, "#ffb52e", .5), (.185, "#35b35a", .4)): cyl(.046, .02, 0, -.06, z, c, rx=90, emit=e, rough=.2); ext([(.058 * math.cos(a), .046 + .014 * math.sin(a)) for a in [math.pi * i / 10 for i in range(11)]], .03, 0, -.078, z + .002, "#1c1f2a", b=.003)
def i_cort(l):
    for s in (-1, 1):
        with at(0, 0, .33, ry=s * 52): box(.42, .36, .016, s * .21, 0, -.01, "#ff7a2f" if s < 0 else "#ff9447", b=.005)
    ext([(-.24, 0), (.24, 0), (0, .31)], .3, 0, .0, .01, "#ffd9a3", b=.002); ext([(-.1, 0), (.1, 0), (0, .24)], .02, 0, -.155, .01, "#4a2c1a", b=.002)
    for s in (-1, 1): ext([(0, 0), (s * .1, 0), (0, .24)] if s > 0 else [(0, 0), (0, .24), (-.1, 0)], .012, s * .02, -.17, .01, "#ffb36b", b=.002)
    cyl(.008, .06, 0, -.17, .31, "#8a5a33"); ext([(0, 0), (.09, .025), (0, .05)], .006, .005, -.17, .325, "#e2374b", b=.001)
def i_lebada(l):
    ball(.19, 0, 0, .1, "#ffffff", sx=1.15, sy=.75, sz=.5, rough=.3, coat=.6); box(.17, .14, .06, -.02, 0, .15, "#e2374b", b=.02); box(.03, .14, .12, -.1, 0, .17, "#e2374b", b=.012)
    tube([(.15, 0, .1), (.22, 0, .2), (.13, 0, .3), (.14, 0, .42), (.2, 0, .41)], .036, "#ffffff", rough=.3, coat=.6); ball(.05, .2, 0, .4, "#ffffff", sx=1.15, rough=.3); cyl(.022, .07, .24, 0, .395, "#ff9a2e", r2=.006, ry=98, b=.003); ball(.009, .225, -.042, .415, "#1c1e26", seg=10)
    with at(-.17, 0, .13, ry=-35): ball(.07, 0, 0, 0, "#ffffff", sx=1.3, sy=.6, sz=.5)
def i_mici(l):
    cyl(.24, .025, z=.0, c="#ffffff", b=.01, rough=.2, coat=.6); cyl(.2, .01, z=.022, c="#eef1f6", b=.003)
    for i, (x, y, z, r) in enumerate(((-.07, -.03, .065, 72), (.01, -.05, .065, 80), (.09, -.04, .065, 95), (-.03, .0, .135, 84), (.05, -.01, .135, 92))):
        with at(x, y, z, rz=r):
            cyl(.04, .2, -.1, 0, 0, "#7a3f1f", ry=90, b=.02, rough=.5, coat=.3)
            for k in (-.05, 0, .05): box(.012, .05, .01, k, 0, .034, "#3f1d0c", b=.002)
    cyl(.05, .05, .15, -.11, .025, "#ffffff", r2=.06, b=.006); ball(.05, .15, -.11, .075, "#f2b21f", sz=.45, rough=.25, coat=.5); ball(.07, -.15, -.11, .06, "#e0a860", sx=1.1, sz=.65, rough=.9)
    for i, x in enumerate((-.04, .05)): tube([(x, .02, .22), (x + .03, .02, .27), (x - .02, .02, .32), (x + .01, .02, .37)], .01, "#ffffff", rough=1)
def i_roatamare(l):
    for s in (-1, 1): box(.03, .03, .32, s * .075, .03, 0, "#ffffff", b=.008, ry=-s * 14)
    with at(0, 0, .3):
        ring(.205, .012, c="#ffffff", rx=90); ring(.13, .007, c="#ffffff", rx=90); cyl(.03, .07, 0, .035, 0, "#ffcf3f", rx=90); cs = ["#e2374b", "#ffc857", "#39a0ed", "#4fa557", "#b39cf0", "#ff7a2f", "#ff8fb3", "#37c3e6"]
        for i in range(8):
            a = i * math.pi / 4 + .2; x, z = .205 * math.cos(a), .205 * math.sin(a); tube([(0, 0, 0), (x / 2, 0, z / 2), (x, 0, z)], .006, "#ffffff"); box(.07, .07, .055, x, -.01, z - .055, cs[i], b=.018, rough=.3, coat=.5)
def i_palat(l):
    box(.46, .22, .03, 0, 0, 0, "#dfe4ec", b=.008); box(.42, .18, .17, 0, .01, .03, "#fff6e6", b=.008); box(.45, .21, .02, 0, .01, .2, "#dfe4ec", b=.005)
    for i in range(6): cyl(.014, .17, -.18 + i * .072, -.085, .03, "#ffffff", b=.002, seg=18)
    ext([(-.13, 0), (.13, 0), (0, .07)], .2, 0, .0, .22, "#fff6e6", b=.004); box(.2, .12, .05, 0, .03, .22, "#c8402f", b=.01)
    cyl(.007, .2, 0, .02, .28, "#8a93a6", b=.001)
    for i, c in enumerate(("#1f4fb5", "#ffd400", "#d8212d")): box(.05, .008, .1, .03 + i * .05, .02, .375, c, b=.001)
def i_avion(l):
    with at(0, 0, .2, ry=-14, rz=8):
        ball(.075, 0, 0, 0, "#ffffff", sx=3.4, rough=.2, coat=.8, seg=40); ball(.05, .18, 0, .03, "#1d2c45", sx=1.1, sz=.7, rough=.1)
        ext([(-.05, -.02), (.07, -.02), (-.03, -.27), (-.1, -.27)], .018, 0, 0, -.015, "#e2374b", b=.005, rx=0); ext([(-.05, .02), (-.1, .27), (-.03, .27), (.07, .02)], .018, 0, 0, -.015, "#e2374b", b=.005, rx=0)
        ext([(-.24, .03), (-.15, .03), (-.23, .17), (-.28, .17)], .016, 0, 0, 0, "#e2374b", b=.005); ext([(-.25, -.1), (-.19, -.1), (-.17, 0), (-.19, .1), (-.25, .1)], .014, 0, 0, .03, "#e2374b", b=.004, rx=0)
        for i in range(6): ball(.011, -.1 + i * .045, -.072, .012, "#39a0ed", seg=10)
        for y in (-.13, .13): cyl(.026, .09, -.05, y, -.045, "#dfe4ec", ry=90, b=.006)
def i_ochelari(l):
    with at(0, 0, .16, rx=-8):
        for s in (-1, 1):
            ext([(s * .125 + .105 * math.cos(a) * (1 - .12 * math.sin(a)), .09 * math.sin(a)) for a in [2 * math.pi * i / 28 for i in range(28)]], .03, 0, 0, 0, "#ffcf3f", b=.008, rough=.2, metal=.5)
            ext([(s * .125 + .088 * math.cos(a) * (1 - .12 * math.sin(a)), .074 * math.sin(a)) for a in [2 * math.pi * i / 28 for i in range(28)]], .03, 0, -.008, 0, "#2a1a4a", b=.006, rough=.04, coat=1)
            tube([(s * .225, 0, .04), (s * .24, .1, .045), (s * .235, .2, .0)], .012, "#ffcf3f", rough=.2, metal=.5)
        tube([(-.03, -.005, .03), (0, -.01, .05), (.03, -.005, .03)], .012, "#ffcf3f", rough=.2, metal=.5)
def i_bolid(l):
    with at(k=1.06):
        ext([(-.24, .03), (.25, .03), (.25, .075), (.1, .105), (.04, .17), (-.1, .17), (-.18, .115), (-.24, .115)], .2, 0, 0, .02, "#ffb400", b=.022, rough=.12, coat=1)
        ext([(.085, .11), (.03, .16), (-.09, .16), (-.145, .115)], .206, 0, 0, .02, "#1d2233", b=.004, rough=.05, coat=1); box(.03, .21, .012, -.23, 0, .165, "#1d2233", b=.004); box(.02, .02, .04, -.225, -.07, .13, "#1d2233", b=.002); box(.02, .02, .04, -.225, .07, .13, "#1d2233", b=.002)
        for x in (-.145, .15):
            for y in (-.1, .1): cyl(.052, .032, x, y + .016, .052, "#1c1e26", rx=90); cyl(.03, .038, x, y + .019, .052, "#e7ebf2", rx=90, rough=.2, metal=.7)
        ball(.02, .245, -.065, .085, "#fff3c4", sx=.5, emit=1.5)
def i_trandafir(l):
    tube([(0, 0, 0), (.015, 0, .12), (-.01, 0, .26)], .014, "#2f7d3e"); 
    for s, z in ((-1, .1), (1, .15)):
        with at(0, 0, z, ry=s * 55): ball(.06, 0, 0, .06, "#4fa557", sx=.55, sy=.25, sz=1.1, seg=18)
    with at(0, 0, .35):
        ball(.085, 0, 0, 0, "#c4122f", sz=1.05, rough=.6)
        for r, n, k, dz in ((.07, 5, .075, -.02), (.1, 6, .08, -.045)):
            for i in range(n): a = 2 * math.pi * i / n + r * 20; ball(k, r * math.cos(a), r * math.sin(a), dz, "#e2233f" if i % 2 else "#d31a37", sz=1.1, rough=.6, seg=20)
        for i in range(10): t = i / 10; ball(.018, .035 * t * math.cos(t * 12), .035 * t * math.sin(t * 12) - .02, .085 - t * .01, "#ff5a6e", seg=10)
def i_diamant(l):
    bm = bmesh.new(); n = 8; t = [bm.verts.new((.1 * math.cos(6.2832 * i / n + .39), .1 * math.sin(6.2832 * i / n + .39), .33)) for i in range(n)]; g = [bm.verts.new((.19 * math.cos(6.2832 * i / n), .19 * math.sin(6.2832 * i / n), .25)) for i in range(n)]; p = bm.verts.new((0, 0, .02))
    bm.faces.new(t)
    for i in range(n): j = (i + 1) % n; bm.faces.new((g[i], g[j], t[i])); bm.faces.new((t[i], g[j], t[j])); bm.faces.new((g[j], g[i], p))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); finish(bm, mat("#7fe3ff", rough=.02, coat=1, emit=.25), soft=False); cyl(.09, .03, c="#ffcf3f", b=.008, rough=.2, metal=.5)
def star(x, y, z, r, c="#ffcf3f", d=.03):
    ext([(r * (1 if i % 2 == 0 else .45) * math.sin(i * math.pi / 5), r * (1 if i % 2 == 0 else .45) * math.cos(i * math.pi / 5)) for i in range(10)], d, x, y, z, c, b=.006, rough=.25, metal=.3, coat=.5)
def pine(x, y, h=.5, c="#2f7a46"):
    cyl(.022, .1, x, y, 0, "#7a4a28", b=.004)
    for i in range(3): cyl(h * (.3 - i * .065), h * .42, x, y, .07 + i * h * .24, [c, "#37894f", "#419a5a"][i], r2=.004, b=.006, seg=20)

def bloc(sign, wall, wall2, trim, aw, icon, door=1): return lambda l: shop(sign, l, wall, wall2, trim, aw, icon, door=door)
SHOPS = {
    "ferentari": bloc("FERENTARI", "#ffc857", "#ffe3a3", "#d9642b", ("#d9642b", "#fff3dd"), i_microfon),
    "rahova": bloc("RAHOVA", "#ffb36b", "#ffe3a3", "#c2452d", ("#ffffff", "#f27a3d"), i_flori, -1),
    "giulesti": bloc("GIULEȘTI", "#f9a03f", "#ffe3a3", "#a8321f", ("#8c1d3f", "#fff3dd"), i_minge),
    "berceni": bloc("BERCENI", "#ffb3c7", "#ffe1ea", "#c7325a", ("#c7325a", "#ffffff"), i_metrou),
    "pantelimon": bloc("PANTELIMON", "#f78fb9", "#ffe1ea", "#a3246b", ("#ffffff", "#f25c9a"), i_carucior, -1),
    "colentina": bloc("COLENTINA", "#e8739f", "#ffe1ea", "#7d1f4d", ("#e2374b", "#ffffff"), i_tramvai),
    "crangasi": bloc("CRÂNGAȘI", "#a9d4fa", "#e2f0fc", "#3579c9", ("#3579c9", "#ffffff"), i_barca),
    "militari": bloc("MILITARI", "#8fc3f5", "#d9ebfb", "#2463b0", ("#ffffff", "#ffb52e"), i_semafor, -1),
    "taberei": bloc("DR. TABEREI", "#6fa8e8", "#d9ebfb", "#1d4488", ("#ff7a2f", "#ffffff"), i_cort),
    "titan": bloc("TITAN", "#b4e3a0", "#dff4e3", "#3f8a3f", ("#3f8a3f", "#ffffff"), i_lebada),
    "obor": bloc("OBOR", "#9ed9b0", "#dff4e3", "#2f7d55", ("#e2374b", "#f7ead8"), i_mici, -1),
    "tineretului": bloc("TINERETULUI", "#7ccfae", "#dff4e3", "#1f6e5c", ("#ffc857", "#ffffff"), i_roatamare),
    "cotroceni": bloc("COTROCENI", "#cdbcf7", "#efe8fd", "#6b4fd0", ("#6b4fd0", "#ffffff"), i_palat),
    "baneasa": bloc("BĂNEASA", "#b39cf0", "#e7defb", "#4a35a0", ("#e2374b", "#ffffff"), i_avion, -1),
    "floreasca": bloc("FLOREASCA", "#9a80e6", "#e7defb", "#3a2683", ("#ffcf3f", "#ffffff"), i_ochelari),
    "dorobanti": bloc("DOROBANȚI", "#e86a5e", "#fff1de", "#8c2432", ("#f2c14e", "#8c2432"), i_bolid),
    "herastrau": bloc("HERĂSTRĂU", "#e0554f", "#fff1de", "#7a1a2c", ("#ffffff", "#e2374b"), i_trandafir, -1),
    "primaverii": bloc("PRIMĂVERII", "#d84c4c", "#fff1de", "#b8862b", ("#ffcf3f", "#8c2432"), i_diamant),
}
KIOSKS = {
    "covrigi": lambda l: shop("COVRIGI", 0, "#fff3dd", "#ffe3a3", "#b5591f", ("#b5591f", "#ffffff"), i_covrig),
    "shaorma": lambda l: shop("SHAORMA", 0, "#fff3dd", "#ffe3a3", "#4b8a3a", ("#4b8a3a", "#ffffff"), i_shaorma),
    "gogosi": lambda l: shop("GOGOȘI", 0, "#fff3dd", "#ffe3a3", "#e2647f", ("#e2647f", "#ffffff"), i_gogoasa),
}
