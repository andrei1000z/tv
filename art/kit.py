# Trusa de construit: forme simple cu muchii rotunjite, materiale, cameră, lumină. 1 unitate = o căsuță de pe tablă.
import bpy, bmesh, math, os, json
from mathutils import Matrix, Vector
PHI = math.radians(41); SIN, COS = math.sin(PHI), math.cos(PHI)
PX = 225  # pixeli pe unitate
HERE = os.path.dirname(os.path.abspath(__file__))
STACK = [Matrix.Identity(4)]
MATS = {}
SCN = None

def lin(c):
    c = c.lstrip("#"); v = [int(c[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v] + [1]
def mat(c, rough=.5, metal=0, emit=0, coat=0, alpha=1):
    k = (c, rough, metal, emit, coat, alpha)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; i = b.inputs
    i["Base Color"].default_value = lin(c); i["Roughness"].default_value = rough; i["Metallic"].default_value = metal
    if emit: i["Emission Color"].default_value = lin(c); i["Emission Strength"].default_value = emit
    if coat: i["Coat Weight"].default_value = coat; i["Coat Roughness"].default_value = .15
    if alpha < 1: i["Transmission Weight"].default_value = 1 - alpha; i["IOR"].default_value = 1.2
    MATS[k] = m; return m

class at:
    def __init__(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1):
        r = math.radians
        s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(r(rz), 4, "Z") @ Matrix.Rotation(r(ry), 4, "Y") @ Matrix.Rotation(r(rx), 4, "X") @ Matrix.Scale(k, 4)
    def __enter__(s): STACK.append(STACK[-1] @ s.m)
    def __exit__(s, *a): STACK.pop()

def put(data, m, local=None, soft=True):
    o = bpy.data.objects.new("o", data); data.materials.append(m)
    o.matrix_world = STACK[-1] @ (local or Matrix.Identity(4)); SCN.collection.objects.link(o)
    if soft and data.__class__.__name__ == "Mesh":
        for p in data.polygons: p.use_smooth = True
        w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.mode = "FACE_AREA"; w.weight = 100; w.keep_sharp = False
    return o
def finish(bm, m, local=None, soft=True):
    me = bpy.data.meshes.new("m"); bm.normal_update(); bm.to_mesh(me); bm.free(); return put(me, m, local, soft)
def M(c, **k): return c if not isinstance(c, str) else mat(c, **k)

def box(w, d, h, x=0, y=0, z=0, c="#ffffff", b=.018, rx=0, ry=0, rz=0, **k):
    """z = baza; x, y = centrul"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * d, (v.co.z + .5) * h))
    b = min(b, w * .49, d * .49, h * .49)
    if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=b, segments=3, profile=.5, affect="EDGES")
    r = math.radians
    return finish(bm, M(c, **k), Matrix.Translation((x, y, z)) @ Matrix.Rotation(r(rz), 4, "Z") @ Matrix.Rotation(r(ry), 4, "Y") @ Matrix.Rotation(r(rx), 4, "X"))
def cyl(r, h, x=0, y=0, z=0, c="#ffffff", r2=None, b=.008, seg=40, rx=0, ry=0, rz=0, **k):
    """z = baza; r2 = raza de sus"""
    r2 = r if r2 is None else r2
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=max(r2, 1e-4), depth=h)
    for v in bm.verts: v.co.z += h / 2
    b = min(b, h * .45, r * .45 if r else 1, r2 * .45 if r2 > .002 else 1)
    if b > 0:
        caps = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and (r2 > .002 or e.verts[0].co.z < h / 2)]
        bmesh.ops.bevel(bm, geom=caps, offset=b, segments=3, profile=.5, affect="EDGES")
    q = math.radians
    return finish(bm, M(c, **k), Matrix.Translation((x, y, z)) @ Matrix.Rotation(q(rz), 4, "Z") @ Matrix.Rotation(q(ry), 4, "Y") @ Matrix.Rotation(q(rx), 4, "X"))
def ball(r, x=0, y=0, z=0, c="#ffffff", sx=1, sy=1, sz=1, seg=32, rx=0, ry=0, rz=0, **k):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    q = math.radians
    return finish(bm, M(c, **k), Matrix.Translation((x, y, z)) @ Matrix.Rotation(q(rz), 4, "Z") @ Matrix.Rotation(q(ry), 4, "Y") @ Matrix.Rotation(q(rx), 4, "X") @ Matrix.Diagonal((sx, sy, sz, 1)))
def ring(R, r, x=0, y=0, z=0, c="#ffffff", rx=0, ry=0, rz=0, seg=64, sub=20, flat=1, **k):
    """inel; stă culcat (rx=90 îl ridică în picioare, cu fața spre noi)"""
    bm = bmesh.new(); vs = []
    for i in range(seg):
        a = 2 * math.pi * i / seg; row = []
        for j in range(sub):
            b = 2 * math.pi * j / sub; q = R + r * math.cos(b)
            row.append(bm.verts.new((q * math.cos(a), q * math.sin(a), r * math.sin(b) * flat)))
        vs.append(row)
    for i in range(seg):
        for j in range(sub): bm.faces.new((vs[i][j], vs[(i + 1) % seg][j], vs[(i + 1) % seg][(j + 1) % sub], vs[i][(j + 1) % sub]))
    q = math.radians
    return finish(bm, M(c, **k), Matrix.Translation((x, y, z)) @ Matrix.Rotation(q(rz), 4, "Z") @ Matrix.Rotation(q(ry), 4, "Y") @ Matrix.Rotation(q(rx), 4, "X"))
def ext(pts, d, x=0, y=0, z=0, c="#ffffff", b=.01, rx=90, ry=0, rz=0, **k):
    """contur plat, îngroșat; implicit în picioare, cu fața spre noi (punctele sunt x, z)"""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((px, py, -d / 2)) for px, py in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); up = [v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)]
    for v in up: v.co.z += d
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if b > 0: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.verts[0].co.z == e.verts[1].co.z], offset=b, segments=3, profile=.5, affect="EDGES")
    q = math.radians
    return finish(bm, M(c, **k), Matrix.Translation((x, y, z)) @ Matrix.Rotation(q(rz), 4, "Z") @ Matrix.Rotation(q(ry), 4, "Y") @ Matrix.Rotation(q(rx), 4, "X"))
def tube(pts, r, c="#ffffff", closed=False, **k):
    cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.resolution_u = 16; cu.use_fill_caps = True
    s = cu.splines.new("NURBS"); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_endpoint_u = not closed; s.use_cyclic_u = closed; s.order_u = min(4, len(pts))
    return put(cu, M(c, **k), soft=False)
FONTS = {}
def word(s, size, x=0, y=0, z=0, c="#ffffff", d=.02, font="sign", b=.003, rx=90, rz=0, wide=None, **k):
    """text în relief, centrat; wide = lățimea maximă"""
    if font not in FONTS: FONTS[font] = bpy.data.fonts.load(f"{HERE}/fonts/{font}.ttf")
    cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.font = FONTS[font]; cu.size = size; cu.extrude = d / 2; cu.bevel_depth = b; cu.bevel_resolution = 2
    cu.align_x = "CENTER"; cu.align_y = "CENTER"
    o = put(cu, M(c, **k), soft=False); bpy.context.view_layer.update()
    w = o.dimensions.x; f = min(1, wide / w) if wide and w else 1
    q = math.radians
    o.matrix_world = STACK[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(q(rz), 4, "Z") @ Matrix.Rotation(q(rx), 4, "X") @ Matrix.Diagonal((f, min(1, f * 1.25), 1, 1))
    return o

def fresh(w, h, cx, cv, samples=48, clear=True, sun=True, px=PX):
    """scenă goală; camera privește punctul de pe ecran (cx, cv), imagine w × h pixeli"""
    global SCN
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); FONTS.clear()
    SCN = bpy.context.scene; s = SCN
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02
    s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"; s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 3; s.cycles.glossy_bounces = 2; s.cycles.transmission_bounces = 3; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.film_transparent = clear; s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if clear else "RGB"; s.render.image_settings.color_depth = "8"; s.render.image_settings.compression = 15
    s.render.use_persistent_data = False
    c = bpy.data.cameras.new("cam"); c.type = "ORTHO"; c.sensor_fit = "HORIZONTAL"; c.ortho_scale = w / px; c.clip_end = 200
    o = bpy.data.objects.new("cam", c); s.collection.objects.link(o); s.camera = o
    o.rotation_euler = (math.pi / 2 - PHI, 0, 0)
    f = Vector((0, COS, -SIN)); u = Vector((0, SIN, COS))  # înainte, sus pe ecran
    o.location = Vector((cx, 0, 0)) + u * cv - f * 60
    wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes["Background"]; bg.inputs[0].default_value = lin("#dfe6ff"); bg.inputs[1].default_value = .62
    if sun:
        l = bpy.data.lights.new("sun", "SUN"); l.energy = 3.1; l.angle = math.radians(5); l.color = (1, .93, .82)
        lo = bpy.data.objects.new("sun", l); s.collection.objects.link(lo); lo.rotation_euler = Vector((.62, .46, -1)).to_track_quat("-Z", "Y").to_euler()
    return s
def catcher(z=0):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30)
    for v in bm.verts: v.co.z = z
    o = finish(bm, mat("#9aa49a", rough=1), soft=False); o.is_shadow_catcher = True; return o
def shoot(path, samples=None):
    if samples: SCN.cycles.samples = samples
    SCN.render.filepath = path; bpy.ops.render.render(write_still=True)
def sv(x, y, z=0): return x, y * SIN + z * COS
