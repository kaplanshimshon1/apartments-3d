# מחשב את האור (Cycles) של החלק המסחרי ושומר מפות אור + GLB. python tools/shop/bake.py tex glb out scale spp planOut
import time, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import *
tex, glb, out, scale, spp, planf = sys.argv[1:7]; scale = float(scale); spp = int(spp); os.makedirs(out, exist_ok=True)
SIZE = {k: int(v*scale) for k, v in dict(A=4096, E=4096, B=3072, R=2048, T=3072, A0=3072).items()}
t0 = time.time(); log = lambda *a: print('##', f'{time.time()-t0:.0f}s', *a, flush=True)
a = Shop(tex, glb); a.build(); a.light(); setup(a.sc, spp, 64, 64); sc = a.sc; json.dump(a.plan(), open(planf, 'w'), ensure_ascii=False, separators=(',', ':'))
N = a.mats['leaf'].node_tree; c = N.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; N.links.new(c.outputs[0], N.nodes['Principled BSDF'].inputs['Base Color'])
def sel(L): bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode != 'OBJECT' else 0; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]
def join(L, name):
    for o in L:
        for u in list(o.data.uv_layers):
            if u.name != 'UVMap': o.data.uv_layers.remove(u)
    sel(L); bpy.ops.object.join() if len(L) > 1 else 0; o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o
import re
for L in a.groups.values():      # דגם שמופיע כמה פעמים: חומר אחד משותף
    for o in L:
        for sl in o.material_slots:
            b = bpy.data.materials.get(re.sub(r'\.\d{3}$', '', sl.material.name))
            if b: sl.material = b
J = {g: join(L, g) for g, L in a.groups.items()}; J['glass'].visible_shadow = J['glass'].visible_diffuse = False; J['L'].visible_shadow = False; J['C'].hide_render = True
for g in 'ERT': a.weld(J[g], .0005) if 0 else None
DENS = dict(grass=.1, asphalt=.35, pave=.75, line=.3, curb=.4, soffit=.7, deck=.7, louver=.4)     # כמה פיקסלים למטר ביחס לקיר
def unwrap(o, size):
    me = o.data
    if 'LM' not in me.uv_layers: me.uv_layers.new(name='LM')
    me.uv_layers.active = me.uv_layers['LM']; sel([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    if o.name in 'ER':
        u = me.uv_layers['LM'].data; far = lambda c: abs(c.x) > 32 or c.y < -17 or c.y > 26
        k = {i: DENS.get(m.name, 1) for i, m in enumerate(me.materials)}
        for f in me.polygons:
            q = k[f.material_index]*(.3 if far(f.center) and me.materials[f.material_index].name in ('pave', 'curb') else 1)
            if q != 1:
                for i in f.loop_indices: u[i].uv = u[i].uv*q
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='ADD', margin=1.1/size, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); log('unwrap', o.name, len(me.polygons), 'area', round(sum(p.area for p in me.polygons)))
metal = {}
for m in bpy.data.materials:
    q = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if q:
        i = q.inputs['Metallic']; metal[m.name] = (i.default_value, i.links[0].from_socket if i.links else None)
        if i.links: m.node_tree.links.remove(i.links[0])
        i.default_value = 0
def raw(o, size, spp):
    img = bpy.data.images.new('i', size, size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for ms in o.material_slots: N = ms.material.node_tree; n = N.nodes.get('BAKE') or N.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = img; N.nodes.active = n
    sel([o]); o.data.uv_layers.active = o.data.uv_layers['LM']; sc.cycles.samples = spp; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=4, margin_type='EXTEND', use_clear=True); return img
def cull(o):
    n = 2048; unwrap(o, n); img = raw(o, n, 6); p = np.empty(n*n*4, np.float32); img.pixels.foreach_get(p); p = p.reshape(n, n, 4)[..., :3].max(-1); bpy.data.images.remove(img); me = o.data; u = np.empty(len(me.loops)*2, np.float32); me.uv_layers['LM'].data.foreach_get('uv', u); u = u.reshape(-1, 2); rng = np.random.default_rng(0); dead = []
    for f in me.polygons:
        c = u[f.loop_start:f.loop_start+f.loop_total]; w = rng.dirichlet(np.ones(len(c)), 12 if f.area < .05 else 160); q = np.clip((w@c*n).astype(int), 0, n-1)
        if p[q[:, 1], q[:, 0]].max() < 2e-3: dead.append(f.index)
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in dead], context='FACES'); bm.to_mesh(me); bm.free(); log('culled', o.name, len(dead))
def denoise(img, size, name):
    s2 = bpy.data.scenes.new('dn'); me = bpy.data.meshes.new('q'); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='UVMap')
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = c
    o = bpy.data.objects.new('q', me); s2.collection.objects.link(o); m = bpy.data.materials.new('e'); m.use_nodes = True; N = m.node_tree; N.nodes.clear(); e = N.nodes.new('ShaderNodeEmission'); i = N.nodes.new('ShaderNodeTexImage'); i.image = img; i.interpolation = 'Closest'; u2 = N.nodes.new('ShaderNodeOutputMaterial'); N.links.new(i.outputs[0], e.inputs[0]); N.links.new(e.outputs[0], u2.inputs[0]); me.materials.append(m)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; co = bpy.data.objects.new('c', c); co.location = (0, 0, 1); s2.collection.objects.link(co); s2.camera = co
    s2.render.engine = 'CYCLES'; s2.cycles.samples = 1; s2.cycles.use_denoising = True; s2.cycles.denoising_input_passes = 'RGB'; s2.cycles.filter_width = .01; s2.render.resolution_x = s2.render.resolution_y = size; s2.view_settings.view_transform = 'Raw'; s2.render.image_settings.file_format = 'OPEN_EXR'; s2.render.image_settings.color_depth = '32'; f = s2.render.filepath = f'{out}/{name}.exr'
    bpy.ops.render.render(write_still=True, scene=s2.name); d = bpy.data.images.load(f); p = np.empty(size*size*4, np.float32); d.pixels.foreach_get(p); bpy.data.scenes.remove(s2); bpy.data.images.remove(d); os.remove(f); return p.reshape(size, size, 4)[..., :3]
def bake(o, name):
    size = SIZE[name]; img = raw(o, size, spp); p = denoise(img, size, name); np.save(f'{out}/{name}.npy', p.astype(np.float16)); bpy.data.images.remove(img); log('baked', name, np.percentile(p.max(-1), [5, 50, 90, 99, 99.9]).round(2))
J['B'].hide_render = True; [cull(J[g]) for g in 'AERT']; J['B'].hide_render = False; cull(J['B'])
for g in 'AERTB': unwrap(J[g], SIZE[g]); bake(J[g], g)
J['B'].hide_render = True; bake(J['A'], 'A0'); J['B'].hide_render = False
for m in bpy.data.materials:
    if m.name in metal:
        i = m.node_tree.nodes['Principled BSDF'].inputs['Metallic']; i.default_value = metal[m.name][0]
        if metal[m.name][1]: m.node_tree.links.new(metal[m.name][1], i)
    if m.node_tree and m.node_tree.nodes.get('BAKE'): m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
for g in 'KLVW': [J[g].data.uv_layers.remove(u) for u in list(J[g].data.uv_layers)]
for o in J.values():
    if not len(o.data.uv_layers): continue
    o.hide_render = False; o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True
sel(list(J.values())); bpy.ops.export_scene.gltf(filepath=f'{out}/raw.glb', use_selection=True, export_yup=True, export_animations=False, export_apply=False, export_tangents=False, export_cameras=False, export_lights=False, export_vertex_color='ACTIVE'); log('done', os.path.getsize(f'{out}/raw.glb')>>20, 'MB')
