# Clădirile de pe tablă, pe bucăți: parterul, etajele și acoperișul de hotel ale fiecărei grupe de culoare,
# plus figura fiecărui cartier. Jocul le pune una peste alta, așa că blocul crește etaj cu etaj.
from kit import *
from shops import *
import random

W, D, GF, FL, HT = .64, .42, .31, .155, .05   # lățime, adâncime, parter, etaj, acoperișul hotelului
# grupă: perete, perete deschis, accent, dungile copertinei
PAL = [("#c99a74", "#ecd3b8", "#7a4a2c", ("#7a4a2c", "#fff3dd")), ("#9fd6f5", "#dff2fd", "#3f93c9", ("#3f93c9", "#ffffff")), ("#f29ac4", "#fde0ee", "#c23b80", ("#ffffff", "#e0559c")), ("#ffbe7a", "#ffe6c7", "#d96b12", ("#f28c28", "#ffffff")),
       ("#f08a84", "#fde0dc", "#b31c30", ("#d7263d", "#ffffff")), ("#ffdf70", "#fff4cc", "#d19a0a", ("#f0b400", "#ffffff")), ("#8fd1a2", "#e0f4e5", "#1f7d45", ("#2e9e5b", "#ffffff")), ("#8ea6ea", "#dfe6fb", "#243f9b", ("#ffcf3f", "#2b4fb8"))]
def parter(g):
    wall, wall2, trim, aw = PAL[g]; y0 = -D / 2
    box(W + .05, D + .05, .025, 0, 0, 0, "#cfc8bd", b=.006); box(W, D, GF - .045, 0, 0, .02, wall, b=.014)
    box(.36, .024, .15, -.08, y0, .05, "#ffffff", b=.006); box(.33, .024, .122, -.08, y0 - .006, .064, "#22344f", b=.004, rough=.1, coat=.7)
    for i, c in enumerate(("#ffdf8a", "#ff9b7a", "#9be0c2")): box(.06, .02, .05 + .02 * (i % 2), -.17 + i * .09, y0 - .012, .066, c, b=.008, emit=.35)
    box(.12, .024, .185, .2, y0, .022, trim, b=.008); box(.08, .024, .11, .2, y0 - .006, .078, "#22344f", b=.004, rough=.1, coat=.7); ball(.009, .158, y0 - .022, .09, "#ffd75e", seg=10)
    awning(W - .01, y0 + .004, GF - .05, *aw, n=7, d=.1); box(W + .035, D + .035, .03, 0, 0, GF - .03, trim, b=.01)
def etaj(g, v):
    wall, wall2, trim, aw = PAL[g]; w, d = W - .03, D - .03; y0 = -d / 2
    box(w, d, FL - .02, 0, 0, 0, wall2 if v == 0 else wall, b=.01)
    for i in (-1, 0, 1): window(i * .195, .022, y0, w=.1, h=.075, lit="#ffdf8a" if (i + v) % 3 == 0 else None)
    if v:
        box(.52, .07, .014, 0, y0 - .03, .016, "#ffffff", b=.004); box(.52, .012, .012, 0, y0 - .06, .062, "#ffffff", b=.003)
        for i in range(9): box(.009, .009, .04, -.25 + i * .0625, y0 - .06, .026, "#ffffff", b=.002)
    box(W + .01, D + .01, .025, 0, 0, FL - .025, trim, b=.008)
def hotel():
    g, g2 = "#ffcf3f", "#e0a010"; box(W + .05, D + .05, .03, 0, 0, 0, g, b=.01, rough=.25, metal=.35); crown(W + .05, D + .05, .026, g2)
    box(W - .02, .04, .15, 0, -D / 2 - .012, .024, "#8c1230", b=.014); word("HOTEL", .15, 0, -D / 2 - .035, .1, "#ffe9a8", d=.012, b=.001, wide=W - .1, font="fat", emit=.5)
    bulbs(W - .04, -D / 2 - .03, .182, 9)
    for s in (-1, 1):
        cyl(.007, .26, s * (W / 2 - .01), D / 2 - .03, .03, "#f4f6fa", b=.001); ext([(0, 0), (.1, .03), (0, .07)], .008, s * (W / 2 - .01), D / 2 - .03, .21, "#e2374b", b=.001)

# ---------- figurile noi ----------
def i_fantana(l=0):
    cyl(.23, .075, c="#e7ebf2", b=.018); cyl(.19, .07, z=.012, c="#38bfe0", rough=.05, coat=1); cyl(.04, .17, z=.06, c="#e7ebf2", b=.01); cyl(.06, .05, z=.2, c="#e7ebf2", r2=.13, b=.008); cyl(.11, .02, z=.235, c="#8fe3f7", rough=.05)
    for i in range(9):
        a = i * 2 * math.pi / 9
        for j in range(5): t = j / 4; ball(.016 - .002 * j, (.03 + .15 * t) * math.cos(a), (.03 + .15 * t) * math.sin(a), .33 + .14 * t - .34 * t * t, "#e8fbff", seg=10, rough=.1)
    for z in (.3, .35, .4): ball(.022, 0, 0, z, "#ffffff", seg=12, rough=.1)
def i_disco(l=0):
    cyl(.13, .03, c="#2c3140", b=.01); cyl(.014, .08, z=.03, c="#dfe4ec", rough=.2, metal=.6); R, rnd = .19, random.Random(3); ball(R - .008, 0, 0, .28, "#6b7390", rough=.3, metal=.5)
    cs = ["#ffffff", "#dfe8ff", "#b9ccff", "#ffd0ef", "#c9fff2", "#fff3b0", "#a8b3cc", "#ff9ad6", "#8fd8ff"]
    for j in range(1, 10):
        la = math.pi * j / 10 - math.pi / 2; n = max(5, int(22 * math.cos(la)))
        for i in range(n):
            lo = 2 * math.pi * (i + .5 * (j % 2)) / n; v = Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
            for q in bm.verts: q.co = Vector((q.co.x * .048, q.co.y * .048, q.co.z * .01))
            finish(bm, mat(rnd.choice(cs), rough=.08, coat=1, emit=.12), Matrix.Translation(Vector((0, 0, .28)) + v * R) @ v.to_track_quat("Z", "Y").to_matrix().to_4x4(), soft=False)
    star(.19, -.1, .44, .05, "#fff3b0", d=.01); star(-.2, -.1, .2, .035, "#ffd0ef", d=.01)
def i_laptop(l=0):
    box(.42, .27, .025, 0, -.02, .01, "#c9d1de", b=.01, rough=.3, metal=.4); box(.35, .13, .006, 0, .0, .033, "#2c3140", b=.002); box(.12, .07, .005, 0, -.105, .033, "#aab3c4", b=.002)
    with at(0, .11, .03, rx=-14):
        box(.42, .02, .29, 0, 0, 0, "#c9d1de", b=.01, rough=.3, metal=.4); box(.385, .012, .25, 0, -.008, .02, "#15233c", b=.004, emit=.05)
        for i, (h, c) in enumerate(((.06, "#39a0ed"), (.1, "#37c3a0"), (.08, "#ffcf3f"), (.14, "#ff7a2f"), (.19, "#e2374b"))): box(.045, .01, h, -.13 + i * .065, -.014, .045, c, b=.003, emit=.6)
def i_girafa(l=0):
    y, b = "#ffc63a", "#9a5a1e"; cyl(.17, .05, c="#4fa557", b=.016, rough=.9); tube([(-.06, 0, .0), (-.045, 0, .14), (.0, 0, .28), (.03, 0, .39)], .062, y, rough=.6)
    with at(.055, 0, .43, ry=14): ball(.078, 0, 0, 0, y, sx=1.25, sz=.88, rough=.6); ball(.058, .1, 0, -.022, "#ffe0a0", sx=1.15, sz=.8, rough=.6); ball(.009, .155, -.022, -.01, "#4a2c1a", seg=8)
    for s in (-1, 1):
        cyl(.01, .07, .02, s * .03, .485, y, b=.002); ball(.018, .02, s * .03, .565, b, seg=14); ball(.016, .085, s * .066, .455, "#ffffff", seg=14); ball(.01, .093, s * .076, .457, "#1c1e26", seg=10)
        with at(-.005, s * .075, .465, rx=-s * 62): ball(.04, 0, 0, 0, y, sx=.5, sy=.35, sz=1, seg=16)
    for a, z, r in ((-90, .07, .027), (-60, .15, .024), (-110, .17, .026), (-80, .24, .022), (-130, .28, .02), (-75, .32, .019), (-140, .09, .022), (-35, .24, .02)):
        x0 = -.06 + .09 * (z / .39) ** 1.3; q = math.radians(a)
        with at(x0 + .057 * math.cos(q), .057 * math.sin(q), z, rz=a): ball(r, 0, 0, 0, b, sx=.35, seg=14, rough=.7)
def i_rata(l=0):
    y = "#ffd02b"; ball(.18, 0, 0, .13, y, sx=1.2, sy=.92, sz=.74, rough=.25, coat=.7); ball(.075, -.2, 0, .2, y, sx=1.1, sy=.7, sz=.8, ry=-35, rough=.25, coat=.7)
    for s in (-1, 1): ball(.1, -.03, s * .145, .15, "#ffbe12", sx=1.15, sy=.35, sz=.62, rough=.25, coat=.7)
    ball(.118, .1, 0, .32, y, rough=.25, coat=.7); ball(.05, .215, 0, .3, "#ff7a1f", sx=1.25, sy=1.15, sz=.42, rough=.3, coat=.5); ball(.03, .06, 0, .44, y, sx=1.3, sy=.5, sz=.7, seg=16)
    for s in (-1, 1): ball(.02, .175, s * .07, .355, "#1c1e26", seg=14, rough=.1, coat=1); ball(.007, .188, s * .077, .363, "#ffffff", seg=8)

# cartier → (grupă, figură, scară)
HOODS = {
    "ferentari": (0, i_microfon, .98), "rahova": (0, i_flori, 1), "giulesti": (1, i_minge, 1.05), "pantelimon": (1, i_carucior, .95), "berceni": (1, i_covrig, 1.05),
    "colentina": (2, i_rata, 1), "crangasi": (2, i_barca, 1), "militari": (2, i_semafor, .98), "taberei": (3, i_cort, 1), "titan": (3, i_lebada, 1), "dristor": (3, i_shaorma, .92),
    "obor": (4, i_mici, 1.02), "tineretului": (4, i_roatamare, .95), "unirii": (4, i_fantana, 1), "cotroceni": (5, i_palat, 1), "centru": (5, i_disco, .95), "baneasa": (5, i_girafa, .86),
    "pipera": (6, i_laptop, 1.05), "floreasca": (6, i_ochelari, 1.05), "dorobanti": (6, i_bolid, 1), "herastrau": (7, i_trandafir, 1), "primaverii": (7, i_diamant, 1.12)}
if __name__ == "__main__":   # o planșă de probă cu toate
    import sys
    px = int(sys.argv[1]); names = list(HOODS); cols = 11; fresh(int(cols * 1.0 * px), int(4.9 * px), (cols - 1) / 2, 1.95, samples=int(sys.argv[2]), clear=False, px=px)
    with at(): box(60, 60, .1, 5, 0, -.1, "#8fd081", b=0, rough=1)
    for i, n in enumerate(names):
        g, f, k = HOODS[n]; r = i // cols; lv = (i % 6)
        with at(i % cols, 3.7 - r * 2.9): 
            z = 0
            if lv > 0 or r == 1:
                parter(g); z = GF
                for l in range(min(4, lv)):
                    with at(z=z): etaj(g, l % 2)
                    z += FL
                if lv == 5:
                    with at(z=z): hotel()
                    z += HT
            with at(z=z, k=k): f(0)
    shoot(sys.argv[3])
