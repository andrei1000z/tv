# Cei opt pioni: lucruri de prin casă și de pe stradă, fiecare pe talpa lui colorată.
from kit import *
from shops import i_umbrela, star
COL = dict(ibric="#e5383b", gaina="#ff8c1a", cascaval="#ffc917", muraturi="#2fa84f", radio="#17b3b0", porumbel="#2f6fe0", umbrela="#8a4fe0", papuc="#ff5c9e")
def base(c): cyl(.2, .05, c=c, b=.016, rough=.35, coat=.5); cyl(.172, .012, z=.046, c="#ffffff", b=.003)
def ibric():
    c = COL["ibric"]; base(c)
    with at(0, 0, .058):
        cyl(.13, .2, c=c, r2=.1, b=.02, rough=.15, coat=1); cyl(.1, .05, z=.198, c=c, r2=.115, b=.006, rough=.15, coat=1); ring(.113, .009, z=.248, c="#1f2230"); cyl(.104, .02, z=.234, c="#7a4220", rough=.3)
        tube([(.1, 0, .19), (.2, 0, .24), (.29, 0, .33)], .018, "#1f2230", rough=.4); ext([(-.1, .25), (-.155, .262), (-.1, .19)], .05, 0, 0, 0, c, b=.008, rough=.15, coat=1)
        for a, z in ((-90, .1), (-60, .15), (-120, .155), (-45, .07), (-135, .075), (-90, .175), (-75, .05), (-105, .05)):
            r = .13 - (z / .2) * .03; q = math.radians(a); ball(.016, (r - .002) * math.cos(q), (r - .002) * math.sin(q), z, "#ffffff", sz=1, seg=14, rough=.2)
def gaina():
    c = COL["gaina"]; base(c)
    with at(.01, 0, .058, rz=-22):
        for y in (-.035, .035): cyl(.009, .07, 0, y, 0, "#ffc02e", b=.001); box(.05, .035, .01, -.012, y, 0, "#ffc02e", b=.004)
        ball(.14, .0, 0, .17, c, sx=1.15, sy=.86, sz=.9, rough=.8); ball(.085, -.11, 0, .285, c, rough=.8); ball(.09, -.055, 0, .225, c, rough=.8)
        for i, (x, z, r) in enumerate(((.13, .25, .06), (.165, .29, .05), (.175, .225, .05))): ball(r, x, 0, z, "#ffffff" if i == 1 else "#d96a0a", sx=1, sy=.45, sz=1.1, rough=.8)
        for s in (-1, 1): ball(.085, .03, s * .1, .175, "#ffb066", sx=1.15, sy=.4, sz=.75, rough=.8); ball(.013, -.168, s * .045, .305, "#1c1e26", seg=12)
        cyl(.024, .06, -.185, 0, .275, "#ffd23e", r2=.004, ry=-95, b=.002)
        for x, z, r in ((-.135, .365, .024), (-.105, .378, .028), (-.072, .37, .024)): ball(r, x, 0, z, "#e2233f", sy=.6, seg=16)
        ball(.02, -.175, 0, .235, "#e2233f", sy=.7, sz=1.4, seg=14)
def cascaval():
    c = COL["cascaval"]; base(c)
    with at(0, 0, .06, rz=14):
        ext([(-.17, -.1), (.17, -.1), (.17, .1)], .19, 0, 0, .095, "#ffd23e", b=.016, rx=0, rough=.45); 
        bm = None
        for x, z, r in ((-.02, .11, .034), (.07, .06, .028), (.105, .145, .026), (-.085, .05, .02), (.02, .03, .016)): cyl(r, .012, x, -.101, z, "#e09a10", rx=90, b=.002, rough=.7)
        ext([(-.17, 0), (.17, 0), (.17, .19), (-.17, .19)], .01, 0, -.1, .0, "#ffd23e", b=.002, rough=.45) if False else None
        for x, y, r in ((.06, -.03, .026), (.12, .04, .022), (-.04, -.06, .018)): cyl(r, .012, x, y, .182, "#e09a10", b=.002, rough=.7)
def muraturi():
    c = COL["muraturi"]; base(c)
    with at(0, 0, .058):
        cyl(.13, .25, c="#bfe8c0", b=.03, rough=.08, coat=1)
        for i, (a, z, rx, k) in enumerate(((-90, .1, 8, c), (-60, .11, -10, "#3f9a3f"), (-120, .12, 12, "#4fae45"), (-35, .12, 4, c), (-145, .1, -6, "#3f9a3f"), (-75, .19, 80, "#4fae45"), (-110, .2, 100, c), (-90, .04, 88, "#e2452f"))):
            q = math.radians(a)
            with at(.098 * math.cos(q), .098 * math.sin(q), z, rz=a + 90, ry=rx): ball(.038, 0, 0, 0, k, sz=1.7, seg=18, rough=.25, coat=.8)
        cyl(.135, .028, z=.246, c="#e8edf5", b=.008); cyl(.145, .035, z=.265, c="#e2374b", b=.012, rough=.8); cyl(.18, .012, z=.25, c="#e2374b", r2=.14, b=.004, rough=.9)
        for i in range(12): q = i * math.pi / 6; ball(.016, .165 * math.cos(q), .165 * math.sin(q), .257, "#ffffff", seg=10)
def radio():
    c = COL["radio"]; base(c)
    with at(0, 0, .058, rz=-8):
        box(.36, .15, .24, 0, 0, .012, c, b=.035, rough=.25, coat=.7); box(.325, .012, .2, 0, -.073, .032, "#fff3dd", b=.01, rough=.6)
        cyl(.072, .012, -.075, -.074, .132, c, rx=90, b=.004)
        for r in (.02, .04, .058): ring(r, .0045, -.075, -.087, .132, "#fff3dd", rx=90, seg=32, sub=8)
        box(.1, .012, .045, .09, -.078, .165, "#2c3140", b=.005); box(.006, .014, .036, .105, -.081, .169, "#ff4b3e", b=.001)
        for x, k in ((.065, "#e2374b"), (.118, "#ffc917")): cyl(.022, .024, x, -.072, .092, k, rx=90, b=.005)
        for x in (-.12, .12): cyl(.018, .02, x, 0, 0, "#2c3140")
        cyl(.007, .24, .13, .02, .24, "#dfe4ec", ry=-28, b=.001); ball(.014, .017, .02, .452, "#e2374b", seg=14); tube([(-.13, 0, .25), (-.13, 0, .3), (.06, 0, .3), (.06, 0, .25)], .01, "#2c3140")
def porumbel():
    c = COL["porumbel"]; base(c)
    with at(0, 0, .058, rz=-20):
        for y in (-.03, .03): cyl(.008, .06, .0, y, 0, "#ff7a6b", b=.001); box(.05, .03, .01, -.012, y, 0, "#ff7a6b", b=.004)
        with at(.02, 0, .155, ry=22): ball(.125, 0, 0, 0, c, sx=1.35, sy=.82, sz=.85, rough=.6)
        with at(.18, 0, .12, ry=18): box(.16, .09, .03, 0, 0, 0, "#1d3f8f", b=.012)
        for s in (-1, 1):
            with at(.05, s * .085, .17, ry=20): ball(.1, 0, 0, 0, "#8fb4ff", sx=1.25, sy=.32, sz=.62, rough=.6); box(.03, .012, .07, .05, s * .03, -.035, "#1d3f8f", b=.004)
        ball(.075, -.1, 0, .25, "#33c48a", sz=.8, rough=.3, coat=.5); ball(.072, -.115, 0, .325, c, rough=.6); cyl(.016, .055, -.175, 0, .318, "#2c3140", r2=.004, ry=-98, b=.001); ball(.014, -.17, 0, .333, "#ffffff", seg=12)
        for s in (-1, 1): ball(.017, -.145, s * .052, .342, "#ff9a2e", seg=14); ball(.009, -.156, s * .058, .344, "#1c1e26", seg=10)
def umbrela():
    c = COL["umbrela"]; base(c)
    with at(0, 0, .055, k=.92):
        i_umbrela(0, c, "#d9c4ff"); tube([(0, 0, .02), (0, 0, .0), (.03, 0, -.0)], .013, "#8a5a33")
def papuc():
    c = COL["papuc"]; base(c)
    with at(.0, .0, .175, ry=-34, rz=0, k=1.16):
        prof = [(.215 * math.cos(a) * (1 + .0 * math.cos(a)), (.095 - .018 * math.cos(a) * -1) * math.sin(a)) for a in [2 * math.pi * i / 36 for i in range(36)]]
        ext(prof, .035, 0, 0, 0, "#ffffff", b=.012, rx=0, rough=.8); ext([(x * .93, y * .9) for x, y in prof], .03, 0, 0, .018, "#ffd3e4", b=.01, rx=0, rough=.95)
        n = 16
        for j in range(7):
            x = .035 + j * .026; w = .1 - abs(j - 2) * .004; tube([(x, w * math.cos(math.pi * i / n) * 1.02, .01 + .095 * math.sin(math.pi * i / n) * (1 - j * .035)) for i in range(n + 1)], .019, c, rough=.9)
        for i in range(22):
            import random; rnd = random.Random(i); u, v = rnd.random() * 6.28, rnd.random() * 1.5; ball(.022, .11 + .032 * math.cos(u) * math.cos(v), .032 * math.sin(u) * math.cos(v), .118 + .032 * math.sin(v), "#ffffff", seg=10, rough=1)
TOKENS = dict(ibric=ibric, gaina=gaina, cascaval=cascaval, muraturi=muraturi, radio=radio, porumbel=porumbel, umbrela=umbrela, papuc=papuc)
if __name__ == "__main__":
    import sys
    fresh(1760, 440, 0, 0, samples=32, clear=False, px=360)
    box(60, 60, .1, 0, 0, -.1, "#4b4760", b=0, rough=1)
    for i, n in enumerate(TOKENS):
        with at((i - 3.5) * .6, -.33): TOKENS[n]()
    shoot("out/tok.png")
