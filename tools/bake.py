# שלב 4: מחשב את האור (Cycles) ושומר אותו כמפות אור + מודל GLB.
# python tools/bake.py data.json tex glb out size spp
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene import *
data, tex, glb, out, size, spp = sys.argv[1:7]; size = int(size); spp = int(spp); os.makedirs(out, exist_ok=True)
t0 = time.time(); log = lambda *a: print('##', f'{time.time()-t0:.0f}s', *a, flush=True)
a = Apt(data, tex, glb); a.build(); a.light(); setup(a.sc, spp, 64, 64); sc = a.sc
def sel(objs, act=None):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = act or objs[0]
def join(objs, name):
    for o in objs:
        for u in list(o.data.uv_layers):
            if u.name != 'UVMap': o.data.uv_layers.remove(u)
    sel(objs); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o
J = {g: join(a.groups[g], g) for g in ('A', 'B', 'C', 'glass')}
J['glass'].visible_shadow = J['glass'].visible_diffuse = False
def shrink(o):                    # מרפסת ענקית: פחות פיקסלים למטר, כדי שיישארו מספיק לחדרים
    if not a.d.get('big') or o.name != 'A': return
    bpy.ops.object.mode_set(mode='OBJECT'); me = o.data; k = [i for i, m in enumerate(me.materials) if m.name == 'outfloor'][0]; u = me.uv_layers['LM'].data
    for f in me.polygons:
        if f.material_index == k:
            for i in f.loop_indices: u[i].uv = u[i].uv*.4
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
def unwrap(o, size):
    if 'LM' not in o.data.uv_layers: o.data.uv_layers.new(name='LM')
    o.data.uv_layers.active = o.data.uv_layers['LM']; sel([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); shrink(o); bpy.ops.uv.pack_islands(rotate=True, margin_method='ADD', margin=1.1/size, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    log('unwrap', o.name, len(o.data.polygons), 'area', round(sum(p.area for p in o.data.polygons)))
metal = {}
for m in bpy.data.materials:      # מתכות: נאפות כאילו הן מט, כדי לדעת כמה אור מגיע אליהן
    q = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if q:
        i = q.inputs['Metallic']; metal[m.name] = (i.default_value, i.links[0].from_socket if i.links else None)
        if i.links: m.node_tree.links.remove(i.links[0])
        i.default_value = 0
def raw(o, name, size, spp):
    img = bpy.data.images.new(name, size, size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for ms in o.material_slots:
        N = ms.material.node_tree; n = N.nodes.get('BAKE') or N.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = img; N.nodes.active = n
    sel([o]); o.data.uv_layers.active = o.data.uv_layers['LM']; sc.cycles.samples = spp
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=4, margin_type='EXTEND', use_clear=True); return img
def cull(o):                      # מוחק פאות שאף קרן אור לא מגיעה אליהן (בתוך ארונות, בין קירות)
    n = 1024; unwrap(o, n); img = raw(o, 'cull', n, 12); p = np.empty(n*n*4, np.float32); img.pixels.foreach_get(p); p = p.reshape(n, n, 4)[..., :3].max(-1); bpy.data.images.remove(img)
    me = o.data; u = np.empty(len(me.loops)*2, np.float32); me.uv_layers['LM'].data.foreach_get('uv', u); u = u.reshape(-1, 2); rng = np.random.default_rng(0); dead = []
    for f in me.polygons:
        c = u[f.loop_start:f.loop_start+f.loop_total]; k = 12 if f.area < .05 else 160; w = rng.dirichlet(np.ones(len(c)), k); q = np.clip((w@c*n).astype(int), 0, n-1)
        if p[q[:, 1], q[:, 0]].max() < 2e-3: dead.append(f.index)
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in dead], context='FACES'); bm.to_mesh(me); bm.free(); log('culled', o.name, len(dead))
J['B'].hide_render = True; cull(J['A']); J['B'].hide_render = False; cull(J['B'])
unwrap(J['A'], size); unwrap(J['B'], size)
def denoise(img, name):   # מצלמים את המפה כמישור זוהר ומפעילים את מסיר הרעש של Cycles
    s2 = bpy.data.scenes.new('dn'); me = bpy.data.meshes.new('q'); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='UVMap')
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = c
    o = bpy.data.objects.new('q', me); s2.collection.objects.link(o); m = bpy.data.materials.new('e'); m.use_nodes = True; N = m.node_tree; N.nodes.clear(); e = N.nodes.new('ShaderNodeEmission'); i = N.nodes.new('ShaderNodeTexImage'); i.image = img; i.interpolation = 'Closest'; u2 = N.nodes.new('ShaderNodeOutputMaterial'); N.links.new(i.outputs[0], e.inputs[0]); N.links.new(e.outputs[0], u2.inputs[0]); me.materials.append(m)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; co = bpy.data.objects.new('c', c); co.location = (0, 0, 1); s2.collection.objects.link(co); s2.camera = co
    s2.render.engine = 'CYCLES'; s2.cycles.samples = 1; s2.cycles.use_denoising = True; s2.cycles.denoising_input_passes = 'RGB'; s2.cycles.filter_width = .01; s2.render.resolution_x = s2.render.resolution_y = size; s2.view_settings.view_transform = 'Raw'; s2.render.image_settings.file_format = 'OPEN_EXR'; s2.render.image_settings.color_depth = '32'; s2.render.filepath = f'{out}/{name}.exr'
    bpy.ops.render.render(write_still=True, scene=s2.name); d = bpy.data.images.load(f'{out}/{name}.exr'); p = np.empty(size*size*4, np.float32); d.pixels.foreach_get(p); bpy.data.scenes.remove(s2); return p.reshape(size, size, 4)[..., :3]
def bake(o, name, sz, spp):
    global size; size = sz; img = raw(o, name, sz, spp); log('baked', name); p = denoise(img, name)
    np.save(f'{out}/{name}.npy', p.astype(np.float16)); log('denoised', name, 'pct', np.percentile(p.max(-1), [5, 50, 90, 99, 99.9]).round(2)); bpy.data.images.remove(img)
ONLY = os.environ.get('ONLY') == 'B'   # רק תאורת הרהיטים, כשהדירה עצמה לא השתנתה
S0 = size
if not ONLY: bake(J['A'], 'A', S0, spp)
bake(J['B'], 'B', S0, spp)
J['B'].hide_render = True
if not ONLY: bake(J['A'], 'A0', min(2048, max(1024, S0*2//3)), spp)
J['B'].hide_render = False
for m in bpy.data.materials:
    if m.name in metal:
        i = m.node_tree.nodes['Principled BSDF'].inputs['Metallic']; i.default_value = metal[m.name][0]
        if metal[m.name][1]: m.node_tree.links.new(metal[m.name][1], i)
for m in bpy.data.materials:
    if m.node_tree and m.node_tree.nodes.get('BAKE'): m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
for g in 'C', 'glass': [J[g].data.uv_layers.remove(u) for u in list(J[g].data.uv_layers) if u.name == 'LM']
for o in J.values(): o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True
sel(list(J.values())); bpy.ops.export_scene.gltf(filepath=f'{out}/raw.glb', use_selection=True, export_yup=True, export_animations=False, export_apply=False, export_tangents=False, export_cameras=False, export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=f'{out}/baked.blend'); log('done', os.path.getsize(f'{out}/raw.glb')>>20, 'MB')
