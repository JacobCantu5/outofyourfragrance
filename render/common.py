# Shared materials, geometry helpers, space backdrop and render settings for the Blender scenes.
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, Matrix

CYAN, AMBER, WHITE, VIOLET, GOLD = (0.02, 0.62, 1.0), (1.0, 0.40, 0.11), (1.0, 0.86, 0.72), (0.36, 0.16, 1.0), (1.0, 0.66, 0.24)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(7)

# ---------- materials ----------
def material(name, color=(0.8, 0.8, 0.8), metal=0.0, rough=0.4, coat=0.0, emit=None, power=0.0, trans=0.0, bump=0.0, bump_scale=60):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.06
    b.inputs["Transmission Weight"].default_value = trans
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = power
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = bump_scale
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = 0.01
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m

M = {
    "wall": material("wall", (0.80, 0.77, 0.73), rough=0.38, coat=0.25),
    "panel": material("panel", (0.70, 0.67, 0.63), rough=0.45),
    "seam": material("seam", (0.06, 0.06, 0.065), rough=0.6),
    "metal": material("metal", (0.55, 0.55, 0.57), metal=1, rough=0.22),
    "dark": material("dark", (0.03, 0.032, 0.037), metal=0.6, rough=0.35),
    "warm": material("warm", emit=WHITE, power=6),
    "warm_soft": material("warm_soft", emit=WHITE, power=2.4),
    "cyan": material("cyan", emit=CYAN, power=5.5),
    "amber": material("amber", emit=AMBER, power=5.0),
    "violet": material("violet", emit=VIOLET, power=7.0),
    "gold": material("gold", emit=GOLD, power=4.0),
    "sign": material("sign", emit=(1.0, 0.93, 0.84), power=4.5),
    "hull_dark": material("hull_dark", (0.018, 0.022, 0.030), metal=0.75, rough=0.20, coat=1.0),
    "hull_dark2": material("hull_dark2", (0.05, 0.06, 0.075), metal=0.85, rough=0.32),
    "hull_pearl": material("hull_pearl", (0.86, 0.80, 0.74), metal=0.15, rough=0.20, coat=1.0),
    "hull_pearl2": material("hull_pearl2", (0.55, 0.42, 0.33), metal=0.9, rough=0.28),
    "canopy": material("canopy", (0.004, 0.006, 0.010), metal=0.2, rough=0.03, coat=1.0),
}

def floor_material():
    m = material("floor", (0.032, 0.033, 0.037), metal=0.25, rough=0.2, coat=0.5)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.6; n.inputs["Detail"].default_value = 8
    r = nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = 0.3; r.inputs["From Max"].default_value = 0.7
    r.inputs["To Min"].default_value = 0.13; r.inputs["To Max"].default_value = 0.30
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"]); nt.links.new(n.outputs["Fac"], r.inputs["Value"]); nt.links.new(r.outputs["Result"], b.inputs["Roughness"])
    return m
M["floor"] = floor_material()

# ---------- geometry helpers ----------
def obj_from(bm, name, mat, smooth=False, bevel=0.0, subsurf=0):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    if mat: me.materials.append(M[mat] if isinstance(mat, str) else mat)
    if bevel:
        md = o.modifiers.new("bevel", "BEVEL"); md.width = bevel; md.segments = 3; md.limit_method = "ANGLE"
    if subsurf:
        md = o.modifiers.new("sub", "SUBSURF"); md.levels = subsurf; md.render_levels = subsurf
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o

def box(name, center, size, mat, bevel=0.02, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = obj_from(bm, name, mat, bevel=bevel); o.location = center
    if rot: o.rotation_euler = rot
    return o

def rounded_rect(w, h, r, n=10):
    pts = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts

def tube(name, pts, radius, mat, closed=True, flat=None):
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = radius; c.bevel_resolution = 3
    s = c.splines.new("POLY"); s.points.add(len(pts) - 1); s.use_cyclic_u = closed
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new(name, c); scene.collection.objects.link(o); c.materials.append(M[mat]); return o

def wall_with_hole(name, w, h, holes, thick, mat):
    """Flat wall in XZ (facing -Y) with rounded holes, solidified."""
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = thick / 2; c.bevel_depth = 0.02; c.bevel_resolution = 2
    def add(pts):
        s = c.splines.new("POLY"); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    add([(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)])
    for (cx, cy, hw, hh, r) in holes: add([(cx + x, cy + y) for x, y in rounded_rect(hw, hh, r)])
    o = bpy.data.objects.new(name, c); scene.collection.objects.link(o); c.materials.append(M[mat])
    o.rotation_euler = (math.pi / 2, 0, 0); return o

# ---------- space ----------
def space():
    w = bpy.data.worlds.new("space"); scene.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
    N = nt.nodes.new; out = N("ShaderNodeOutputWorld"); bg = N("ShaderNodeBackground"); tc = N("ShaderNodeTexCoord")
    def stars(scale, cut, power):
        v = N("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = scale
        r = N("ShaderNodeMapRange"); r.inputs["From Min"].default_value = cut; r.inputs["From Max"].default_value = 0.0; r.inputs["To Max"].default_value = 1
        wn = N("ShaderNodeTexWhiteNoise"); p = N("ShaderNodeMath"); p.operation = "POWER"; p.inputs[1].default_value = 6
        m = N("ShaderNodeMath"); m.operation = "MULTIPLY"; m2 = N("ShaderNodeMath"); m2.operation = "MULTIPLY"; m2.inputs[1].default_value = power
        nt.links.new(tc.outputs["Generated"], v.inputs["Vector"]); nt.links.new(v.outputs["Distance"], r.inputs["Value"])
        nt.links.new(v.outputs["Color"], wn.inputs["Vector"]); nt.links.new(wn.outputs["Value"], p.inputs[0])
        nt.links.new(r.outputs["Result"], m.inputs[0]); nt.links.new(p.outputs["Value"], m.inputs[1]); nt.links.new(m.outputs["Value"], m2.inputs[0]); return m2
    s1, s2 = stars(230, 0.11, 14), stars(75, 0.04, 40)
    add = N("ShaderNodeMath"); nt.links.new(s1.outputs[0], add.inputs[0]); nt.links.new(s2.outputs[0], add.inputs[1])
    # nebula band
    mp = N("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0.0, 0.55, 0.0); nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    sep = N("ShaderNodeSeparateXYZ"); nt.links.new(mp.outputs["Vector"], sep.inputs["Vector"])
    band = N("ShaderNodeMath"); band.operation = "ABSOLUTE"; off = N("ShaderNodeMath"); off.inputs[1].default_value = -0.10
    nt.links.new(sep.outputs["Z"], off.inputs[0]); nt.links.new(off.outputs[0], band.inputs[0])
    br = N("ShaderNodeMapRange"); br.interpolation_type = "SMOOTHSTEP"; br.inputs["From Min"].default_value = 0.30; br.inputs["From Max"].default_value = 0.0; nt.links.new(band.outputs[0], br.inputs["Value"])
    n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 5.5; n.inputs["Detail"].default_value = 12; n.inputs["Roughness"].default_value = 0.62; nt.links.new(tc.outputs["Generated"], n.inputs["Vector"])
    ramp = N("ShaderNodeValToRGB"); e = ramp.color_ramp.elements; e[0].position = 0.36; e[0].color = (0, 0, 0, 1); e[1].position = 0.80; e[1].color = (1.5, 1.15, 0.95, 1)
    q = e.new(0.55); q.color = (0.07, 0.10, 0.24, 1); q = e.new(0.66); q.color = (0.48, 0.30, 0.42, 1)
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    mul = N("ShaderNodeVectorMath"); mul.operation = "SCALE"; nt.links.new(ramp.outputs["Color"], mul.inputs[0]); nt.links.new(br.outputs["Result"], mul.inputs["Scale"])
    base = N("ShaderNodeVectorMath"); base.inputs[1].default_value = (0.0015, 0.0025, 0.007); nt.links.new(mul.outputs[0], base.inputs[0])
    tot = N("ShaderNodeVectorMath"); nt.links.new(base.outputs[0], tot.inputs[0]); nt.links.new(add.outputs[0], tot.inputs[1])
    nt.links.new(tot.outputs[0], bg.inputs["Color"]); bg.inputs["Strength"].default_value = 1.0; nt.links.new(bg.outputs[0], out.inputs["Surface"])
space()

# ---------- lights ----------
def area(loc, rot, size, power, color, sy=None):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = color; l.size = size
    if sy: l.shape = "RECTANGLE"; l.size_y = sy
    o = bpy.data.objects.new("a", l); scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.visible_camera = False; o.visible_glossy = False; return o

# ---------- render ----------
scene.render.engine = "CYCLES"; cy = scene.cycles
cy.device = "CPU"; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"
cy.max_bounces = 8; cy.diffuse_bounces = 4; cy.glossy_bounces = 4; cy.transmission_bounces = 6; cy.sample_clamp_indirect = 6; cy.caustics_reflective = False; cy.caustics_refractive = False
scene.render.use_persistent_data = True
scene.view_settings.view_transform = "AgX"; scene.view_settings.look = "AgX - Medium High Contrast"; scene.view_settings.exposure = 0.0
scene.render.image_settings.file_format = "PNG"

def size(w): scene.render.resolution_x = w; scene.render.resolution_y = int(w * 9 / 16) // 2 * 2; scene.render.resolution_percentage = 100

