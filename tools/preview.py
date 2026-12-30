import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene import *
data, tex, glb, out, views, spp, W = sys.argv[1:8]
a = Apt(data, tex, glb); a.build(); a.light(); setup(a.sc, int(spp), int(W), int(int(W)*.62))
print('TRIS', {g: sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in L) for g, L in a.groups.items()})
for o in a.groups['glass']: o.visible_shadow = o.visible_diffuse = False
bpy.ops.wm.save_as_mainfile(filepath=out+'/scene.blend')
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); a.sc.collection.objects.link(co); a.sc.camera = co; c.clip_start = .05
for v in views.split(','):
    if v == 'over':
        for o in a.groups['A']: o.hide_render = o.name.startswith('ceiling')
        co.location = (1.2, -10.5, 13.5); co.rotation_euler = (V((0, .3, 0))-co.location).to_track_quat('-Z', 'Y').to_euler(); c.angle = math.radians(48)
    else:
        for o in a.groups['A']: o.hide_render = False
        (x, z), (tx, tz) = a.d['rooms'][int(v)]['view']; co.location = (x, -z, 1.5); co.rotation_euler = (V((tx, -tz, 1.5-.16*math.hypot(tx-x, tz-z)))-co.location).to_track_quat('-Z', 'Y').to_euler(); c.angle = math.radians(82)
    a.sc.render.filepath = f'{out}/r{v}.png'; bpy.ops.render.render(write_still=True)
