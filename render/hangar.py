# Builds the outofyourfragrance hangar and renders it with Cycles.
#   blender -b -P render/hangar.py -- still  <out.png> <width> <samples>
#   blender -b -P render/hangar.py -- launch <left|right|center> <out_dir> <width> <samples> <frames> [first] [last]
# Units are metres. Camera looks along +Y. Left = Men's (cyan), right = Women's (amber).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

args = sys.argv[sys.argv.index("--") + 1:]
mode = args[0]

# ---------- room ----------
# main hall: x -4.6..4.6, y -6..9, z 0..5
HALL_W, HALL_H, Y0, Y1 = 9.2, 5.0, -6.0, 9.0
box("floor", (0, 6, -0.05), (46, 34, 0.1), "floor", bevel=0)
for y in (-2.2, 1.0, 4.2, 7.4): box("floor_seam", (0, y, 0.001), (9.2, 0.018, 0.004), "seam", 0)
for x in (-1.75, 1.75): box("floor_seam", (x, 1.5, 0.001), (0.018, 15, 0.004), "seam", 0)

# ceiling with a recessed, rounded light trough
box("ceiling_top", (0, 1.5, HALL_H + 0.35), (HALL_W, 15.4, 0.1), "wall", 0)
cw = wall_with_hole("ceiling", HALL_W, 15.4, [(0, 0.0, 6.2, 12.2, 1.3)], 0.12, "wall")
cw.rotation_euler = (0, 0, 0); cw.location = (0, 1.5, HALL_H)
tube("trough", [(x, y + 1.5, HALL_H + 0.09) for x, y in rounded_rect(6.36, 12.36, 1.38, 14)], 0.05, "warm")
tube("trough2", [(x, y + 1.5, HALL_H - 0.075) for x, y in rounded_rect(6.12, 12.12, 1.26, 14)], 0.018, "warm_soft")
for y in (-2.4, 0.6, 3.6, 6.0): box("ceil_seam", (0, y, HALL_H + 0.295), (6.2, 0.022, 0.01), "seam", 0)
for x in (-1.3, 1.3): box("ceil_seam", (x, 1.5, HALL_H + 0.295), (0.022, 12.2, 0.01), "seam", 0)

# side walls: big rounded openings into the ship bays
BAY_W, BAY_H, BAY_Y = 7.4, 3.75, 1.7
for sx, glow in ((-1, "cyan"), (1, "amber")):
    w = wall_with_hole("side", 15.4, HALL_H, [(0.2 * -1, -0.42, BAY_W, BAY_H, 0.85)], 0.42, "wall")
    # local X -> world Y, local Y -> world Z
    w.matrix_world = Matrix(((0, 0, sx, sx * (HALL_W / 2 + 0.21)), (1, 0, 0, 1.9), (0, 1, 0, HALL_H / 2), (0, 0, 0, 1)))
    for off, r, mt in ((0.16, 0.034, glow), (0.42, 0.012, "seam")):
        pts = [(sx * (HALL_W / 2 - 0.015), 1.7 + x, 2.08 + z) for x, z in rounded_rect(BAY_W + 2 * off, BAY_H + 2 * off, 0.85 + off, 14)]
        tube("bay_ring", [(p[0], p[1], max(p[2], 0.02)) for p in pts], r, mt)
    pts = [(sx * (HALL_W / 2 + 0.44), 1.7 + x, 2.08 + z) for x, z in rounded_rect(BAY_W - 0.04, BAY_H - 0.04, 0.85, 14)]
    tube("bay_inner", [(p[0], p[1], max(p[2], 0.02)) for p in pts], 0.022, glow)
    # skirting light and upper cove
    box("cove", (sx * (HALL_W / 2 - 0.12), 1.5, HALL_H - 0.18), (0.24, 15, 0.36), "wall", 0.11)
    # sliding glass leaf, parked at the far edge of the opening
    gl = material("glass", (0.92, 0.97, 1.0), rough=0.0, trans=1.0); gl.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.12
    box("glass", (sx * (HALL_W / 2 + 0.24), 5.02, 2.02), (0.035, 0.72, 3.7), gl, 0.0)
    box("glass_frame", (sx * (HALL_W / 2 + 0.24), 4.64, 2.02), (0.07, 0.06, 3.72), "metal", 0.012)
    # panel seams on the wall beyond the opening
    for y in (6.3, 7.7): box("wseam", (sx * (HALL_W / 2 - 0.003), y, 2.5), (0.012, 0.018, 5), "seam", 0)

# doorway to the shelf bay: x, z centre, width, height
DOOR = (3.62, 1.42, 1.25, 2.5)
# end wall with a rounded gateway to the viewing bridge
ew = wall_with_hole("end", HALL_W + 0.4, HALL_H, [(0, -0.55, 3.7, 3.2, 0.62), (DOOR[0], DOOR[1] - HALL_H / 2, DOOR[2], DOOR[3], 0.3)], 0.5, "wall"); ew.location = (0, Y1 + 0.25, HALL_H / 2)
GZ = HALL_H / 2 - 0.55
tube("gate_ring", [(x, Y1 - 0.02, max(GZ + z, 0.03)) for x, z in rounded_rect(3.98, 3.48, 0.75, 14)], 0.03, "warm")
tube("gate_ring2", [(x, Y1 - 0.01, max(GZ + z, 0.03)) for x, z in rounded_rect(4.5, 4.0, 0.98, 14)], 0.010, "seam")
tube("gate_in", [(x, Y1 + 0.5, max(GZ + z, 0.03)) for x, z in rounded_rect(3.68, 3.18, 0.62, 14)], 0.018, "warm_soft")
for x in (-3.3,): box("eseam", (x, Y1 - 0.003, 2.5), (0.018, 0.012, 5), "seam", 0)
box("eseam", (0, Y1 - 0.003, 4.35), (9, 0.012, 0.018), "seam", 0)

# the shelf bay glimpsed through its doorway
tube("door_ring", [(DOOR[0] + x, Y1 - 0.02, max(DOOR[1] + z, 0.03)) for x, z in rounded_rect(DOOR[2] + 0.2, DOOR[3] + 0.2, 0.4, 12)], 0.026, "gold")
box("shelf_floor", (3.75, 10.9, 0.01), (1.75, 2.8, 0.02), "dark", 0)
box("shelf_back", (3.75, 12.3, 1.6), (1.8, 0.1, 3.3), "panel", 0); box("shelf_side", (4.62, 10.9, 1.6), (0.08, 2.8, 3.3), "panel", 0); box("shelf_side", (2.94, 10.9, 1.22), (0.06, 2.8, 2.44), "panel", 0); box("shelf_top", (3.75, 10.9, 3.2), (1.8, 2.8, 0.1), "panel", 0)
for z in (0.7, 1.25, 1.8, 2.35):
    box("shelf_board", (3.75, 12.08, z), (1.6, 0.34, 0.03), "metal", 0.004); box("shelf_light", (3.75, 12.23, z + 0.03), (1.5, 0.02, 0.02), "gold", 0)
    for i in range(6):
        w = random.uniform(0.10, 0.15); t = random.uniform(0.20, 0.32); col = random.choice([(0.8, 0.45, 0.15), (0.2, 0.35, 0.6), (0.6, 0.12, 0.2), (0.85, 0.75, 0.55), (0.1, 0.1, 0.12), (0.35, 0.55, 0.45)])
        bm = material("mini", col, rough=0.08, coat=1.0, emit=col, power=0.25); x = 3.12 + i * 0.25
        box("mini", (x, 12.06, z + 0.015 + t / 2), (w, 0.08, t), bm, 0.012); box("mini_cap", (x, 12.06, z + 0.045 + t), (w * 0.4, 0.05, 0.07), "metal", 0.006)

# bridge outside the gateway: railings, light strips, and a framed window on space
box("bridge_ceiling", (0, 13.2, 3.75), (5.4, 7.6, 0.2), "wall", 0.05)
for sx in (-1, 1):
    box("bridge_wall", (sx * 2.75, 13.2, 3.1), (0.3, 7.6, 1.3), "wall", 0.12)
    box("bridge_strip", (sx * 1.95, 13.2, 3.63), (0.07, 7.2, 0.03), "warm", 0)
    box("bridge_floor_strip", (sx * 2.15, 13.2, 0.012), (0.05, 7.4, 0.02), "warm_soft", 0)
    tube("rail", [(sx * 1.95, 9.9, 1.05), (sx * 1.95, 16.6, 1.05)], 0.035, "metal", closed=False)
    tube("rail", [(sx * 1.95, 9.9, 0.62), (sx * 1.95, 16.6, 0.62)], 0.016, "metal", closed=False)
    for y in (9.9, 11.6, 13.3, 15.0, 16.6): tube("post", [(sx * 1.95, y, 0), (sx * 1.95, y, 1.05)], 0.022, "metal", closed=False)
tube("rail_end", [(-1.95, 16.6, 1.05), (1.95, 16.6, 1.05)], 0.035, "metal", closed=False)
box("bridge_end_strip", (0, 16.75, 0.02), (4.2, 0.05, 0.03), "warm", 0)
ww = wall_with_hole("window", 14, 8, [(0, -0.3, 9.0, 5.0, 1.2)], 0.4, "wall"); ww.location = (0, 18.4, 2.4)

# ---------- ship bays ----------
for sx in (-1, 1): box("bay_fill", (sx * 4.81, 9.95, 2.5), (0.42, 0.9, 5), "wall", 0)
for sx, glow in ((-1, "cyan"), (1, "amber")):
    cx = sx * 10.6
    box("bay_ceiling", (cx, 3.2, 4.9), (11.6, 15, 0.2), "wall", 0)
    box("bay_near", (cx, -4.3, 2.4), (11.6, 0.3, 5), "wall", 0)
    bw = wall_with_hole("bay_window", 11.6, 5, [(0.0, -0.1, 8.6, 3.3, 0.9)], 0.4, "wall"); bw.location = (cx, 10.4, 2.45)
    tube("bay_window_ring", [(cx + x, 10.16, 2.35 + z) for x, z in rounded_rect(8.9, 3.6, 1.05, 14)], 0.035, glow)
    ow = wall_with_hole("bay_outer", 15, 5, [(0.0, -0.1, 10.0, 3.3, 0.9)], 0.4, "wall")
    ow.matrix_world = Matrix(((0, 0, sx, sx * 16.4), (1, 0, 0, 3.2), (0, 1, 0, 2.45), (0, 0, 0, 1)))
    for y in (0.2, 3.6, 7.0): box("bay_light", (cx, y, 4.78), (7.5, 0.10, 0.03), "warm", 0)
    tube("bay_ceiling_ring", [(cx + x, 3.4 + y, 4.75) for x, y in rounded_rect(9.4, 11.2, 1.4, 14)], 0.03, glow)
    # landing ring under the ship
    for r, th in ((3.3, 0.030), (2.7, 0.014)):
        tube("land_ring", [(cx - sx * 1.2 + r * math.cos(a), 4.9 + r * math.sin(a), 0.012) for a in [math.tau * i / 96 for i in range(96)]], th, glow)

# ---------- boarding pads in the hall ----------
PADS = {"left": (-2.75, 2.0), "right": (2.75, 2.0), "center": (0.0, 5.3)}
for side, glow in (("left", "cyan"), ("right", "amber"), ("center", "violet")):
    px, py = PADS[side]
    def circle(r, a0=0, a1=math.tau, n=120): return [(px + r * math.cos(a0 + (a1 - a0) * i / n), py + r * math.sin(a0 + (a1 - a0) * i / n), 0.012) for i in range(n)]
    tube("pad", circle(1.32), 0.040, glow); tube("pad", circle(1.02), 0.013, glow)
    for k in range(3): tube("pad_arc", circle(1.55, k * math.tau / 3 + 0.35, k * math.tau / 3 + 1.55, 40), 0.014, glow, closed=False)
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, radius=0.98, segments=96)
    o = obj_from(bm, "pad_plate", material("plate", (0.045, 0.047, 0.052), metal=0.8, rough=0.28)); o.location = (px, py, 0.006)
    # guide strip from the pad to the bay
    if side == "center":
        for dx in (-0.55, 0.55): box("guide", (dx, 7.6, 0.008), (0.035, 1.5, 0.012), glow, 0)
        continue
    sx = -1 if side == "left" else 1
    for dy in (-0.55, 0.55): box("guide", (sx * 4.35, py + dy, 0.008), (0.75, 0.035, 0.012), glow, 0)

# ---------- ships ----------
def loft(name, sections, mat, sub=2):
    """sections: list of (y, z_center, half_width, half_height_top, half_height_bottom, power)"""
    bm = bmesh.new(); N = 20; rings = []
    for (y, zc, hw, ht, hb, pw) in sections:
        ring = []
        for i in range(N):
            a = math.tau * i / N; c, s = math.cos(a), math.sin(a)
            x = hw * math.copysign(abs(c) ** pw, c); z = (ht if s > 0 else hb) * math.copysign(abs(s) ** pw, s)
            ring.append(bm.verts.new((x, y, zc + z)))
        rings.append(ring)
    for r1, r2 in zip(rings, rings[1:]):
        for i in range(N): bm.faces.new((r1[i], r1[(i + 1) % N], r2[(i + 1) % N], r2[i]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from(bm, name, mat, smooth=True, subsurf=sub)

def wing(name, sx, root_y, tip, mat, z=1.35, thick=0.16):
    bm = bmesh.new()
    r0, r1 = root_y; tx, ty0, ty1, tz = tip
    v = [bm.verts.new(p) for p in ((sx*0.75, r0, z+thick), (sx*0.75, r1, z+thick), (sx*tx, ty1, tz+0.03), (sx*tx, ty0, tz+0.03), (sx*0.75, r0, z-thick), (sx*0.75, r1, z-thick), (sx*tx, ty1, tz-0.03), (sx*tx, ty0, tz-0.03))]
    for f in ((0,1,2,3), (7,6,5,4), (0,3,7,4), (1,5,6,2), (3,2,6,7), (0,4,5,1)): bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from(bm, name, mat, bevel=0.05)

def ship(side):
    dark = side == "left"
    hull, trim, glow = ("hull_dark", "hull_dark2", "cyan") if dark else ("hull_pearl", "hull_pearl2", "amber")
    before = set(scene.collection.objects)
    # nose at -Y, tail at +Y in local space
    if dark:   # long, low, blade-like
        loft("body", [(-4.3,1.30,0.05,0.04,0.04,1), (-3.9,1.32,0.34,0.16,0.14,.9), (-2.9,1.38,0.70,0.34,0.30,.85), (-1.5,1.45,0.98,0.52,0.44,.8), (0.2,1.50,1.12,0.62,0.52,.75), (1.8,1.52,1.05,0.60,0.50,.75), (3.0,1.52,0.80,0.46,0.40,.8), (3.6,1.52,0.55,0.32,0.28,.85)], hull)
        loft("canopy", [(-2.75,1.62,0.05,0.04,0.04,1), (-2.3,1.70,0.36,0.17,0.1,.95), (-1.3,1.86,0.55,0.30,0.1,.95), (-0.1,1.98,0.52,0.28,0.1,.95), (0.9,2.02,0.26,0.12,0.1,1), (1.2,2.02,0.05,0.04,0.04,1)], "canopy")
        for s in (-1, 1):
            wing("wing", s, (-0.6, 3.0), (3.0, 2.0, 3.5, 1.15), hull); wing("fin", s, (-3.1, -1.9), (1.55, -2.3, -1.8, 1.3), trim, z=1.36, thick=0.05)
            loft("pod", [(-1.2,1.28,0.05,0.05,0.05,1), (-0.7,1.28,0.27,0.24,0.24,1), (1.0,1.28,0.36,0.33,0.33,1), (2.9,1.28,0.34,0.31,0.31,1), (3.7,1.28,0.25,0.23,0.23,1)], trim).location.x = s * 1.42
            tube("line", [(s*0.50,-3.45,1.36),(s*0.80,-2.6,1.42),(s*1.07,-1.3,1.5),(s*1.17,0.2,1.55),(s*1.13,1.6,1.57)], 0.018, glow, closed=False)
            tube("wing_line", [(s*1.05,-0.55,1.42),(s*2.98,1.98,1.17)], 0.016, glow, closed=False)
            tube("engine", [(s*1.42+0.21*math.cos(a), 3.73, 1.28+0.19*math.sin(a)) for a in [math.tau*i/32 for i in range(32)]], 0.03, glow)
            # intake light, the oval signature seen from the hall
            tube("intake", [(s*(1.42+0.365*math.cos(t)*0+0.36), 0.55+0.62*math.cos(t), 1.28+0.15*math.sin(t)) for t in [math.tau*i/40 for i in range(40)]], 0.024, glow)
    else:      # softer, swan-like
        loft("body", [(-4.1,1.42,0.05,0.05,0.05,1), (-3.7,1.44,0.38,0.22,0.20,1), (-2.7,1.50,0.78,0.44,0.38,.95), (-1.3,1.56,1.12,0.64,0.52,.92), (0.3,1.60,1.26,0.74,0.58,.9), (1.8,1.62,1.12,0.68,0.54,.92), (3.0,1.66,0.72,0.46,0.38,.95), (3.9,1.74,0.28,0.18,0.16,1), (4.2,1.78,0.05,0.04,0.04,1)], hull)
        loft("canopy", [(-2.6,1.78,0.05,0.04,0.04,1), (-2.15,1.90,0.42,0.19,0.1,1), (-1.1,2.08,0.66,0.32,0.1,1), (0.2,2.20,0.60,0.28,0.1,1), (1.1,2.24,0.28,0.12,0.1,1), (1.4,2.24,0.05,0.04,0.04,1)], "canopy")
        for s in (-1, 1):
            wing("wing", s, (-0.2, 2.6), (2.9, 2.6, 3.7, 1.95), hull, z=1.5, thick=0.17)
            loft("pod", [(-0.9,1.30,0.05,0.05,0.05,1), (-0.4,1.30,0.30,0.27,0.27,1), (1.1,1.30,0.40,0.36,0.36,1), (2.7,1.32,0.32,0.29,0.29,1), (3.4,1.34,0.22,0.2,0.2,1)], hull).location.x = s * 1.45
            tube("line", [(s*0.55,-3.3,1.47),(s*0.90,-2.3,1.53),(s*1.18,-1.1,1.6),(s*1.30,0.3,1.65),(s*1.20,1.6,1.68)], 0.018, glow, closed=False)
            tube("trim", [(s*0.52,-3.3,1.40),(s*0.88,-2.3,1.44),(s*1.16,-1.1,1.50),(s*1.285,0.3,1.54)], 0.022, "hull_pearl2", closed=False)
            tube("wing_line", [(s*1.15,-0.12,1.60),(s*2.88,2.58,1.97)], 0.016, glow, closed=False)
            tube("engine", [(s*1.45+0.18*math.cos(a), 3.43, 1.34+0.17*math.sin(a)) for a in [math.tau*i/32 for i in range(32)]], 0.03, glow)
            tube("intake", [(s*(1.45+0.40), 0.75+0.62*math.cos(t), 1.30+0.17*math.sin(t)) for t in [math.tau*i/40 for i in range(40)]], 0.024, glow)
    # landing gear
    for (gx, gy) in ((0, -2.2), (-0.85, 1.9), (0.85, 1.9)):
        tube("gear", [(gx, gy, 1.15), (gx, gy - 0.12, 0.14)], 0.055, "metal", closed=False); box("foot", (gx, gy - 0.12, 0.06), (0.34, 0.5, 0.09), "dark", 0.03)
    root = bpy.data.objects.new("ship_" + side, None); scene.collection.objects.link(root)
    for o in set(scene.collection.objects) - before - {root}: o.parent = root
    return root

L = ship("left"); R = ship("right")
L.location = (-9.0, 5.5, 0.1); L.rotation_euler = (0, 0, math.radians(74)); L.scale = (1.15,) * 3
R.location = (9.0, 5.5, 0.1); R.rotation_euler = (0, 0, math.radians(-74)); R.scale = (1.15,) * 3

# ---------- sign ----------
def sign():
    c = bpy.data.curves.new("sign", "FONT"); c.body = "outofyourfragrance"; c.align_x = "CENTER"; c.align_y = "CENTER"
    c.size = 0.74; c.extrude = 0.025; c.bevel_depth = 0.004; c.space_character = 1.06
    f = os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts", "bahnschrift.ttf")
    if os.path.exists(f): c.font = bpy.data.fonts.load(f)
    o = bpy.data.objects.new("sign", c); scene.collection.objects.link(o); c.materials.append(M["sign"])
    o.location = (0, Y1 - 0.12, 4.42 - 0.03); o.rotation_euler = (math.pi / 2, 0, 0)
sign()

# ---------- lights ----------
area((0, 1.5, 4.85), (0, 0, 0), 5.4, 170, (1, 0.93, 0.85), 11)
area((0, -4.8, 3.2), (math.radians(68), 0, 0), 6, 70, (1, 0.94, 0.88), 2)
area((0, 13, 3.5), (0, 0, 0), 4, 60, (1, 0.93, 0.86), 6)
for sx, col in ((-1, (0.55, 0.86, 1.0)), (1, (1.0, 0.76, 0.52))):
    area((sx * 9.5, 3.0, 4.6), (0, 0, 0), 8, 260, col, 9)
    area((sx * 6.0, 1.0, 1.6), (math.radians(90), 0, math.radians(-sx * 70)), 3, 60, col, 2)

# ---------- camera ----------
cam_data = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_data); scene.collection.objects.link(cam); scene.camera = cam
cam_data.lens = 21; cam_data.sensor_width = 36; cam_data.clip_end = 500
EYE, LOOK = Vector((0, -4.6, 2.18)), Vector((0, 9, 2.06))
def aim(eye, look, roll=0.0):
    q = (look - eye).to_track_quat("-Z", "Y"); cam.location = eye; cam.rotation_euler = (q.to_matrix() @ Matrix.Rotation(roll, 3, "Z")).to_euler()
aim(EYE, LOOK)

def project():
    bpy.context.view_layer.update()
    from bpy_extras.object_utils import world_to_camera_view as wc
    for k, (px, py) in PADS.items():
        c = wc(scene, cam, Vector((px, py, 0))); rx = wc(scene, cam, Vector((px + 1.32, py, 0))); f = wc(scene, cam, Vector((px, py - 1.32, 0)))
        print(f"PAD {k} x={c.x:.4f} y={1 - c.y:.4f} rx={abs(rx.x - c.x):.4f} ry={abs(f.y - c.y):.4f}")

    c = wc(scene, cam, Vector((DOOR[0], Y1, DOOR[1]))); e = wc(scene, cam, Vector((DOOR[0] + DOOR[2] / 2, Y1, DOOR[1] + DOOR[3] / 2)))
    print(f"DOOR x={c.x:.4f} y={1 - c.y:.4f} rx={abs(e.x - c.x):.4f} ry={abs(e.y - c.y):.4f}")

if mode == "still":
    out, w, s = args[1], int(args[2]), int(args[3]); size(w); cy.samples = s; project()
    scene.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
elif mode == "launch":
    side, out, w, s, n = args[1], args[2], int(args[3]), int(args[4]), int(args[5]); first = int(args[6]) if len(args) > 6 else 0; last = int(args[7]) if len(args) > 7 else n - 1
    size(w); cy.samples = s; cy.adaptive_threshold = 0.05; sx = -1 if side == "left" else 1
    fl = bpy.data.objects["floor"]
    if side == "center":
        # down the hall, through the gateway, along the bridge and out of its window
        fl.scale.y = 29.5 / 34; fl.location.y = 3.75
        for o in list(scene.collection.objects):
            if o.name.split(".")[0] == "rail_end": bpy.data.objects.remove(o)
        area((0, 13, 3.5), (0, 0, 0), 3, 60, (0.72, 0.62, 1.0), 7)
    else:
        # only open space outside the bay window
        for o in list(scene.collection.objects):
            if o.name.split(".")[0] in ("window", "bridge_ceiling", "bridge_wall", "bridge_strip", "bridge_floor_strip", "rail", "post", "rail_end", "bridge_end_strip"): bpy.data.objects.remove(o)
        fl.scale.y = 20.6 / 34; fl.location.y = 0.0
        (L if sx < 0 else R).location.z -= 50  # we are aboard this one, so it leaves the bay
    for i in range(first, last + 1):
        # seen from the cockpit: sit in the bay, then accelerate out through its window with a light bank
        t = i / (n - 1); q = 0.12 * t + 0.88 * t ** 2.6
        eye = Vector((sx * (10.6 + 0.25 * math.sin(math.pi * t)), -1.6 + 15.4 * q, 2.0 + 0.45 * t * t))
        look = eye + Vector((sx * 0.6 * math.sin(math.pi * t), 12, 0.25 + 0.7 * t))
        roll = -sx * 0.13 * math.sin(math.pi * t)
        if side == "center":
            eye = Vector((0.12 * math.sin(math.pi * t), 0.6 + 20.6 * q, 1.95 + 0.2 * t * t)); look = eye + Vector((0, 12, 0.2 * t)); roll = 0.10 * math.sin(math.tau * t)
        aim(eye, look, roll=roll)
        scene.render.filepath = os.path.join(os.path.abspath(out), f"{side}_{i:03d}.png"); bpy.ops.render.render(write_still=True)
