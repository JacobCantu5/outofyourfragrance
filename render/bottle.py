# Renders the bottles that no shop photo covers, with studio lighting and a transparent background.
#   blender -b -P render/bottle.py -- <bottle-id> <out.png> <height> <samples>
# Units: 1 = 1 cm.
import bpy, bmesh, math, sys, os
from mathutils import Vector

bid, out, H, S = (sys.argv[sys.argv.index("--") + 1:] + [None] * 4)[:4]
H, S = int(H), int(S)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

SPECS = {
    # shape: slab = flat rectangular bottle; round = disc bottle
    "chanel-bleu-de-chanel": dict(w=6.1, h=8.2, d=3.0, r=0.28, glass=(0.012, 0.022, 0.055), juice=None, cap="black", cap_size=(3.0, 3.3, 2.6), collar="steel",
                                  text=[("BLEU", 0.86, 1.3), ("DE", 0.36, 0.48), ("CHANEL", 0.86, -0.42), ("PARIS", 0.27, -2.75)], ink=(0.86, 0.88, 0.92), label=None),
    "chanel-coco-mademoiselle": dict(w=5.8, h=7.6, d=2.7, r=0.42, glass=None, juice=(1.0, 0.70, 0.50), cap="crystal", cap_size=(2.9, 2.2, 2.2), collar="silver",
                                     text=[("COCO", 0.60, 0.95), ("MADEMOISELLE", 0.40, 0.18), ("CHANEL", 0.50, -0.75), ("PARIS", 0.20, -1.35)], ink=(0.05, 0.05, 0.05), label=(4.2, 4.1)),
    "chanel-no-5": dict(w=5.7, h=7.4, d=2.7, r=0.36, glass=None, juice=(1.0, 0.76, 0.28), cap="crystal", cap_size=(2.7, 2.0, 2.0), collar="black",
                        text=[("N°5", 0.95, 0.95), ("CHANEL", 0.56, -0.15), ("PARIS", 0.27, -0.85), ("EAU DE PARFUM", 0.20, -1.40)], ink=(0.03, 0.03, 0.03), label=(4.1, 4.3)),
    "chanel-chance-eau-tendre": dict(round=True, rad=3.75, d=2.5, juice=(1.0, 0.60, 0.60), cap="clear_silver", cap_size=(2.5, 2.3, 2.1), collar="silver",
                                     text=[("CHANCE", 0.70, 0.35), ("CHANEL", 0.36, -0.55), ("EAU TENDRE", 0.27, -1.15)], ink=(0.30, 0.27, 0.28), label=None),
}
P = SPECS[bid]

def mat(name, color=(1, 1, 1), metal=0.0, rough=0.05, trans=0.0, ior=1.5, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    for k, v in {"Base Color": (*color, 1), "Metallic": metal, "Roughness": rough, "Transmission Weight": trans, "IOR": ior, "Coat Weight": coat}.items(): b.inputs[k].default_value = v
    return m

def absorb(m, color, density):
    nt = m.node_tree; v = nt.nodes.new("ShaderNodeVolumeAbsorption"); v.inputs["Color"].default_value = (*color, 1); v.inputs["Density"].default_value = density
    nt.links.new(v.outputs[0], nt.nodes["Material Output"].inputs["Volume"]); return m

glass = mat("glass", (0.985, 0.99, 1.0), trans=1, rough=0.0, ior=1.46)
steel, silver = mat("steel", (0.30, 0.32, 0.36), 1, 0.22), mat("silver", (0.82, 0.82, 0.84), 1, 0.16)
black = mat("black", (0.008, 0.009, 0.012), 0.0, 0.16, coat=1.0)
crystal = mat("crystal", (0.99, 0.99, 1.0), trans=1, rough=0.0, ior=1.52)

def add(bm, name, m, bevel=0.0, seg=5, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); me.materials.append(m)
    if bevel:
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = seg; md.limit_method = "ANGLE"
    if smooth:
        for p in me.polygons: p.use_smooth = True
        o.modifiers.new("wn", "WEIGHTED_NORMAL").keep_sharp = False
    return o

def slab(name, size, center, m, bevel, seg=6):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); bmesh.ops.translate(bm, vec=center, verts=bm.verts)
    return add(bm, name, m, bevel, seg)

def disc(name, rad, depth, center, m, bevel, n=128):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=rad, radius2=rad, depth=depth)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=__import__("mathutils").Matrix.Rotation(math.pi / 2, 3, "X"), verts=bm.verts); bmesh.ops.translate(bm, vec=center, verts=bm.verts)
    return add(bm, name, m, bevel, 8)

def text(body, size, z, y, color, track=1.12):
    c = bpy.data.curves.new("t", "FONT"); c.body = body; c.size = size * 1.38; c.align_x = "CENTER"; c.align_y = "CENTER"; c.space_character = track; c.extrude = 0.004
    f = os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts", "arialbd.ttf")
    if os.path.exists(f): c.font = bpy.data.fonts.load(f)
    o = bpy.data.objects.new("t", c); scene.collection.objects.link(o); c.materials.append(mat("ink", color, rough=0.45)); o.location = (0, y, z); o.rotation_euler = (math.pi / 2, 0, 0)

# ---------- body ----------
if P.get("round"):
    R, D = P["rad"], P["d"]; cz = R; top = 2 * R - 0.10; front = -D / 2
    disc("body", R, D, (0, 0, cz), glass, 0.75)
    disc("juice", R - 0.42, D - 0.65, (0, 0, cz), absorb(mat("juice", (1, 1, 1), trans=1, rough=0, ior=1.34), P["juice"], 1.6), 0.55)
    bm = bmesh.new()  # silver band around the disc
    bmesh.ops.create_cone(bm, cap_ends=False, segments=160, radius1=R + 0.05, radius2=R + 0.05, depth=0.55)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=__import__("mathutils").Matrix.Rotation(math.pi / 2, 3, "X"), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, cz), verts=bm.verts)
    b = add(bm, "band", silver); md = b.modifiers.new("s", "SOLIDIFY"); md.thickness = 0.09
else:
    W, HH, D = P["w"], P["h"], P["d"]; top = HH; front = -D / 2; cz = HH / 2
    if P["glass"]:   # opaque-looking deep navy glass
        slab("body", (W, D, HH), (0, 0, cz), mat("navy", P["glass"], 0.0, 0.055, coat=1.0), P["r"], 8)
        slab("shoulder", (W - 0.9, D - 0.9, 0.10), (0, 0, HH + 0.02), black, 0.04)
    else:
        slab("body", (W, D, HH), (0, 0, cz), glass, P["r"], 8)
        lvl = 0.93
        slab("juice", (W - 0.42, D - 0.60, (HH - 0.85) * lvl), (0, 0, 0.42 + (HH - 0.85) * lvl / 2), absorb(mat("juice", (1, 1, 1), trans=1, rough=0, ior=1.34), P["juice"], 1.6), 0.26)
        tube = bmesh.new(); bmesh.ops.create_cone(tube, cap_ends=True, segments=24, radius1=0.09, radius2=0.09, depth=HH - 1.0); bmesh.ops.translate(tube, vec=(0, 0, HH / 2 + 0.25), verts=tube.verts)
        add(tube, "tube", mat("tube", (0.9, 0.9, 0.9), rough=0.2, trans=0.5))

if P["label"]:
    lw, lh = P["label"]; m_l = mat("label", (0.93, 0.92, 0.89), rough=0.5)
    slab("label_edge", (lw + 0.10, 0.012, lh + 0.10), (0, front - 0.006, cz - 0.1), mat("edge", (0.03, 0.03, 0.03), rough=0.5), 0)
    slab("label", (lw, 0.02, lh), (0, front - 0.012, cz - 0.1), m_l, 0)
for body, size, z, *_ in P["text"]: text(body, size, cz + z, front - (0.03 if P["label"] else 0.006), P["ink"])

# ---------- collar and cap ----------
cw, ch, cd = P["cap_size"]
cm = {"steel": steel, "silver": silver, "black": black}[P["collar"]]
if P["cap"] == "black":
    slab("collar", (cw - 0.12, cd - 0.12, 0.20), (0, 0, top + 0.12), cm, 0.03)
    slab("cap", (cw, cd, ch), (0, 0, top + 0.24 + ch / 2), black, 0.14, 6)
    slab("cap_ring", (cw + 0.02, cd + 0.02, 0.09), (0, 0, top + 0.42), steel, 0.02)
else:
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=0.98, radius2=0.98, depth=0.62); bmesh.ops.translate(bm, vec=(0, 0, top + 0.26), verts=bm.verts); add(bm, "neck", cm, 0.05)
    z0 = top + 0.58
    if P["cap"] == "crystal":   # emerald-cut stopper
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(cw, cd, ch), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, z0 + ch / 2), verts=bm.verts)
        add(bm, "cap", crystal, 0.42, 1, smooth=False)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=0.62, radius2=0.62, depth=ch * 0.62); bmesh.ops.translate(bm, vec=(0, 0, z0 + ch * 0.31), verts=bm.verts); add(bm, "stem", cm, 0.05)
    else:
        slab("cap_core", (cw - 0.75, cd - 0.75, ch - 0.7), (0, 0, z0 + (ch - 0.7) / 2), silver, 0.10)
        slab("cap", (cw, cd, ch), (0, 0, z0 + ch / 2), crystal, 0.16, 4)

# ---------- studio ----------
w = bpy.data.worlds.new("studio"); scene.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes["Background"]
bg.inputs["Color"].default_value = (0.80, 0.84, 0.92, 1); bg.inputs["Strength"].default_value = 0.10

def panel(loc, size, power, color=(1, 1, 1), look=(0, 0, 5), glossy=True):
    l = bpy.data.lights.new("p", "AREA"); l.energy = power; l.color = color; l.shape = "RECTANGLE"; l.size, l.size_y = size
    o = bpy.data.objects.new("p", l); scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; o.visible_glossy = glossy
panel((-17, -12, 11), (4, 22), 4200); panel((17, -9, 9), (3, 22), 3000, (0.95, 0.97, 1)); panel((0, -6, 27), (14, 10), 2400)

def card(loc, size, strength, rot=0.0, name="card", grad=False):
    """Glowing card: only seen in reflections and through glass, never directly."""
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5); bmesh.ops.scale(bm, vec=(size[0], size[1], 1), verts=bm.verts)
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; e = t.nodes.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = strength
    t.links.new(e.outputs[0], t.nodes["Material Output"].inputs["Surface"])
    if grad:  # bright low centre fading to dark edges
        tc = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (2 / size[0], 1.7 / size[1], 1); mp.inputs["Location"].default_value = (0, 0.12, 0)
        g = t.nodes.new("ShaderNodeTexGradient"); g.gradient_type = "SPHERICAL"; mr = t.nodes.new("ShaderNodeMapRange"); mr.inputs["From Max"].default_value = 0.75; mr.inputs["To Min"].default_value = strength * 0.16; mr.inputs["To Max"].default_value = strength
        t.links.new(tc.outputs["Object"], mp.inputs[0]); t.links.new(mp.outputs[0], g.inputs[0]); t.links.new(g.outputs["Fac"], mr.inputs[0]); t.links.new(mr.outputs[0], e.inputs["Strength"])
    o = add(bm, name, m, smooth=False); o.location = loc; o.rotation_euler = (math.pi / 2, rot, 0); o.visible_camera = False; o.visible_shadow = False; return o
if P.get("glass"):
    card((-6.0, -47, 10), (5.0, 30), 0.95, 0.22); card((3.5, -47, 10), (0.9, 30), 0.5, 0.22); panel((3, -40, 16), (14, 14), 7000, glossy=False)
else:
    # bright field: glowing card behind, dark surroundings, so refraction draws dark outlines
    card((0, 9, 5.5), (13, 17), 2.6, name="back", grad=True); card((-6.5, -47, 10), (3.6, 30), 0.7, 0.2); panel((3, -40, 16), (14, 14), 10000, glossy=False)

total = top + 0.6 + ch
cam_d = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", cam_d); scene.collection.objects.link(cam); scene.camera = cam
cam_d.lens = 110; cam.location = (0, -48, total / 2 + 1.6); cam.rotation_euler = (Vector((0, 0, total / 2)) - cam.location).to_track_quat("-Z", "Y").to_euler()

scene.render.engine = "CYCLES"; cy = scene.cycles; cy.device = "CPU"; cy.samples = S; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.015; cy.use_denoising = True
cy.max_bounces = 16; cy.transmission_bounces = 16; cy.glossy_bounces = 8
scene.render.film_transparent = True; cy.film_transparent_glass = False
scene.view_settings.view_transform = "AgX"; scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.resolution_x = scene.render.resolution_y = H
scene.render.image_settings.file_format = "PNG"; scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = os.path.abspath(out)
bpy.ops.render.render(write_still=True)
