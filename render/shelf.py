# The shelf bay: three lit shelves (Owned, Favorites, Wishlist) floating across a window on space. The app stands the real bottles on them.
#   blender -b -P render/shelf.py -- <out.png> <width> <samples>
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from bpy_extras.object_utils import world_to_camera_view as wc

out, W, S = sys.argv[sys.argv.index("--") + 1:][:3]
ROOM_W, ROOM_H, BACK = 9.6, 4.6, 5.0
NICHE_W, NICHE_H, SHELVES = 6.6, 0.98, (3.10, 1.88, 0.66)   # z of each shelf surface, top row first

M["shelf"] = material("shelf", (0.02, 0.022, 0.03), metal=0.5, rough=0.08, coat=1.0)
M["gold_soft"] = material("gold_soft", emit=GOLD, power=1.8)

box("floor", (0, -3.25, -0.05), (30, 17.5, 0.1), "floor", bevel=0)
for x in (-3.4, 0, 3.4): box("floor_seam", (x, 0, 0.001), (0.016, 10, 0.004), "seam", 0)
# back wall: one great window on the nebula, with the shelves floating across it
OPEN_W, OPEN_H, OPEN_Z = 7.7, 3.75, 2.23
wall = wall_with_hole("back", ROOM_W + 1, ROOM_H, [(0, OPEN_Z - ROOM_H / 2, OPEN_W, OPEN_H, 0.75)], 0.55, "wall"); wall.location = (0, BACK + 0.275, ROOM_H / 2)
for off, r, mt in ((0.16, 0.034, "violet"), (0.40, 0.010, "seam")):
    tube("rim", [(x, BACK - 0.015, OPEN_Z + z) for x, z in rounded_rect(OPEN_W + 2 * off, OPEN_H + 2 * off, 0.75 + off, 16)], r, mt)
tube("rim_in", [(x, BACK + 0.57, OPEN_Z + z) for x, z in rounded_rect(OPEN_W - 0.05, OPEN_H - 0.05, 0.75, 16)], 0.022, "gold")
for z in SHELVES:
    box("shelf_board", (0, BACK + 0.2, z - 0.03), (NICHE_W + 0.5, 0.5, 0.05), "shelf", 0.012)
    box("shelf_lip", (0, BACK - 0.056, z - 0.030), (NICHE_W + 0.44, 0.012, 0.016), "gold", 0)
    box("shelf_under", (0, BACK + 0.2, z - 0.062), (NICHE_W + 0.1, 0.05, 0.012), "gold_soft", 0)
for x in (-NICHE_W / 2 - 0.2, NICHE_W / 2 + 0.2): tube("hanger", [(x, BACK + 0.2, OPEN_Z - OPEN_H / 2 + 0.02), (x, BACK + 0.2, OPEN_Z + OPEN_H / 2 - 0.02)], 0.018, "metal", closed=False)
# side walls with tall windows, cyan on one side and amber on the other
for sx, glow in ((-1, "cyan"), (1, "amber")):
    w = wall_with_hole("side", 14, ROOM_H, [(2.2, -0.1, 3.4, 3.3, 0.7)], 0.4, "wall")
    w.matrix_world = Matrix(((0, 0, sx, sx * (ROOM_W / 2 + 0.2)), (1, 0, 0, 0.0), (0, 1, 0, ROOM_H / 2), (0, 0, 0, 1)))
    tube("win_ring", [(sx * (ROOM_W / 2 - 0.015), 2.2 + x, ROOM_H / 2 - 0.1 + z) for x, z in rounded_rect(3.62, 3.52, 0.8, 14)], 0.028, glow)
box("ceiling", (0, 0, ROOM_H + 0.05), (ROOM_W, 12, 0.1), "wall", 0)
tube("ceil_ring", [(x, 0.4 + y, ROOM_H - 0.03) for x, y in rounded_rect(7.4, 7.6, 1.3, 14)], 0.03, "warm")
# a round plinth in front, echoing the boarding pads
for r, th in ((1.15, 0.026), (0.92, 0.010)): tube("ring", [(r * math.cos(a), 2.3 + r * math.sin(a), 0.012) for a in [math.tau * i / 96 for i in range(96)]], th, "gold")
area((0, 0.5, ROOM_H - 0.2), (0, 0, 0), 6, 95, (0.74, 0.76, 1.0), 6)
area((0, -4.5, 2.6), (math.radians(80), 0, 0), 6, 45, (0.86, 0.84, 1.0), 2)

cam_data = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_data); scene.collection.objects.link(cam); scene.camera = cam
cam_data.lens = 25; cam_data.sensor_width = 36
cam.location = (0, -3.0, 2.12); cam.rotation_euler = ((Vector((0, BACK, 2.12)) - cam.location).to_track_quat("-Z", "Y")).to_euler()
size(int(W)); cy.samples = int(S); bpy.context.view_layer.update()
for i, z in enumerate(SHELVES):
    a = wc(scene, cam, Vector((-NICHE_W / 2 + 0.12, BACK + 0.14, z + 0.003))); b = wc(scene, cam, Vector((NICHE_W / 2 - 0.12, BACK + 0.14, z + NICHE_H - 0.1)))
    print(f"SHELF {i} x0={a.x:.4f} x1={b.x:.4f} floor={1 - a.y:.4f} top={1 - b.y:.4f}")
scene.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
