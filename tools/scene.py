# שלב 3: בונה ב-Blender את הסצנה המלאה (גיאומטריה, חומרים, ריהוט רך, תאורה).
import bpy, bmesh, json, base64, math, random, sys
import numpy as np
from mathutils import Matrix, Vector
V = Vector
def B(x, y, z): return (x, -z, y)            # three (y למעלה) -> blender (z למעלה)

class Apt:
    def __init__(s, data, tex, glb):
        s.d = json.load(open(data)); s.tex = tex; s.glb = glb; s.mats = {}
        bpy.ops.wm.read_factory_settings(use_empty=True); s.sc = bpy.context.scene
        s.groups = {'A': [], 'B': [], 'C': [], 'glass': []}   # A מבנה, B ריהוט, C גג וחתכי קירות (בלי מפת אור)
        random.seed(3)
    # ---------- חומרים: (טקסטורה, גודל במטרים, חספוס, מתכתיות, normal, עוצמה) או צבע
    T = dict(floor=('floor', 1.6, .24, 0, 'floor_n', .6), wetfloor=('wetfloor', 1.2, .38, 0, 'wetfloor_n', .6), wettile=('wettile', 1.2, .16, 0, 'wettile_n', .7), outfloor=('outfloor', .8, .6, 0, 'outfloor_n', 1),
             oak=('oak', 1.1, .42, 0, 'oak_n', .35), oakdark=('oakdark', 1.0, .45, 0, 'oak_n', .35), sofa=('sofa', .5, .95, 0, 'linen_n', 1.2), cushion=('cushion', .45, .95, 0, 'linen_n', 1.2), linen=('linen', .5, .95, 0, 'linen_n', .8),
             bedA=('bedA', .5, .95, 0, 'linen_n', 1), bedB=('bedB', .5, .95, 0, 'linen_n', 1), bedC=('bedC', .5, .95, 0, 'linen_n', 1), chairfab=('chairfab', .4, .95, 0, 'linen_n', 1.2), clay=('clay', .45, .95, 0, 'linen_n', 1.2), curtain=('curtain', .6, .95, 0, 'linen_n', .8), rug=('rug', .7, 1, 0, 'rug_n', 1.5), counter=('counter', 1.3, .18, 0, None, 0), art1=('art1', 1, .6, 0, None, 0), art2=('art2', 1, .6, 0, None, 0), art3=('art3', 1, .6, 0, None, 0))
    C = dict(wall=('f1ebe0', .92, 0), ceil=('f8f5ee', .95, 0), parapet=('e3d9c5', .95, 0), roof=('e3d9c5', .95, 0), cap=('4d463d', .95, 0), white=('f6f5f1', .18, 0), front=('e9e2d4', .38, 0), front2=('eee8dc', .4, 0), door=('f2eee5', .4, 0), mamad=('dfdcd3', .45, 0), entry=('5b4533', .5, 0),
             metal=('c4c2bd', .28, 1), frame=('3e4145', .42, .3), dark=('26272a', .5, 0), screen=('0e0f11', .08, 0), mirror=('e6ecec', .03, 1), gold=('c9a04c', .35, 1), spot=('fff6e6', .5, 0), lampshade=('f7e9cf', .9, 0),
             book1=('6b2025', .55, 0), book2=('1d3358', .55, 0), book3=('1f4a34', .55, 0), book4=('5c3a1e', .55, 0), book5=('1b1b1d', .55, 0), ceramic=('ebe5da', .3, 0), lemon=('efc02c', .45, 0), orange=('e27a1f', .45, 0), apple=('b9382a', .3, 0))
    ALIAS = dict(wood='oak', upper='oak', wood2='oakdark')
    def mat(s, k):
        k = s.ALIAS.get(k, k)
        if k in s.mats: return s.mats[k]
        m = bpy.data.materials.new(k); m.use_nodes = True; N = m.node_tree; P = N.nodes['Principled BSDF']; s.mats[k] = m
        if k in s.T:
            t, size, r, me, nn, ns = s.T[k]
            uv = N.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'; mp = N.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1/size, 1/size, 1); N.links.new(uv.outputs[0], mp.inputs[0])
            def im(f, cs):
                i = N.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{s.tex}/{f}.png', check_existing=True); i.image.colorspace_settings.name = cs; N.links.new(mp.outputs[0], i.inputs[0]); return i
            N.links.new(im(t, 'sRGB').outputs[0], P.inputs['Base Color']); P.inputs['Roughness'].default_value = r
            if nn: n = N.nodes.new('ShaderNodeNormalMap'); n.inputs[0].default_value = ns; N.links.new(im(nn, 'Non-Color').outputs[0], n.inputs[1]); N.links.new(n.outputs[0], P.inputs['Normal'])
        elif k == 'glass':
            P.inputs['Base Color'].default_value = (.8, .9, .92, 1); P.inputs['Alpha'].default_value = .12; P.inputs['Roughness'].default_value = .02
        else:
            h, r, me = s.C[k]; c = [((int(h[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (0, 2, 4)]
            P.inputs['Base Color'].default_value = (*c, 1); P.inputs['Roughness'].default_value = r; P.inputs['Metallic'].default_value = me
        return m
    # ---------- עזרי גיאומטריה
    def obj(s, name, verts, faces, mat, uvs=None, group='B', smooth=False, M=None):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], [tuple(int(i) for i in f) for f in faces]); me.update()
        if M is not None: me.transform(M)
        o = bpy.data.objects.new(name, me); s.sc.collection.objects.link(o); me.materials.append(s.mat(mat))
        u = me.uv_layers.new(name='UVMap')
        if uvs is not None: u.data.foreach_set('uv', np.asarray(uvs, np.float32).ravel())
        else: s.boxuv(me)
        if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        s.groups[group].append(o); return o
    def boxuv(s, me):
        u = me.uv_layers['UVMap']
        for p in me.polygons:
            n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
            for li in p.loop_indices:
                c = me.vertices[me.loops[li].vertex_index].co; u.data[li].uv = (c.x, c.y) if a == 2 else (c.y, c.z) if a == 0 else (c.x, c.z)
    def apply(s, o):
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
    def rbox(s, w, d, h, c, mat, M, r=.03, crown=0, seg=3, group='B', wob=0):  # קופסה רכה. c = מרכז התחתית
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, w*.49, d*.49, h*.49), segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
        if crown or wob:
            L = [e for e in bm.edges if e.calc_length() > .09]; 
            for _ in range(3):
                L = [e for e in bm.edges if e.calc_length() > .13]
                if L: bmesh.ops.subdivide_edges(bm, edges=L, cuts=1, use_grid_fill=True)
            for v in bm.verts:
                fx = max(0, 1-(2*v.co.x/w)**2); fy = max(0, 1-(2*v.co.y/d)**2); fz = max(0, 1-(2*v.co.z/h)**2)
                if abs(v.co.z) > h*.3: v.co.z += math.copysign(crown*fx*fy, v.co.z)
                if abs(v.co.y) > d*.3: v.co.y += math.copysign(crown*.5*fx*fz, v.co.y)
                if wob: v.co += V((math.sin(v.co.y*19+c[0]*7), math.sin(v.co.x*17+c[1]*5), math.sin(v.co.x*13+v.co.y*11+c[0]*3)))*wob
        bmesh.ops.translate(bm, vec=(c[0], c[1], c[2]+h/2), verts=bm.verts)
        me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('r', me); s.sc.collection.objects.link(o); me.materials.append(s.mat(mat)); me.uv_layers.new(name='UVMap'); s.boxuv(me)
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.transform(M); s.groups[group].append(o); return o
    def cone(s, r0, r1, h, c, mat, M, seg=20, tilt=(0, 0), group='B'):
        vs = [(c[0]+r*math.cos(2*math.pi*i/seg)+(tilt[0] if z else 0), c[1]+r*math.sin(2*math.pi*i/seg)+(tilt[1] if z else 0), c[2]+z) for z, r in ((0, r0), (h, r1)) for i in range(seg)]
        fs = [(i, (i+1) % seg, seg+(i+1) % seg, seg+i) for i in range(seg)]+[tuple(range(seg-1, -1, -1)), tuple(range(seg, 2*seg))]
        o = s.obj('c', vs, fs, mat, group=group, M=M); 
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
        return o
    def pillow(s, w, d, h, M, mat, n=20, pinch=.05):
        vs, fs, uv = [], [], []
        for sg in (1, -1):
            for j in range(n+1):
                for i in range(n+1):
                    u, v = 2*i/n-1, 2*j/n-1; t = ((1-u**4)*(1-v**4))**.55
                    e = 1-pinch*(1-abs(u*v)); wr = .006*math.sin(9*u+5*v)*math.sin(7*v-3*u)*t
                    vs.append((u*w/2*(1-pinch*(1-v*v)*(abs(u)**6)), v*d/2*(1-pinch*(1-u*u)*(abs(v)**6)), sg*(h/2*t+wr)))
            o0 = 0 if sg > 0 else (n+1)**2
            for j in range(n):
                for i in range(n):
                    a = o0+j*(n+1)+i; q = [a, a+1, a+n+2, a+n+1]; fs.append(q if sg > 0 else q[::-1])
        o = s.obj('p', vs, fs, mat, M=M, smooth=True); return s.weld(o, .0005)
    def weld(s, o, d):
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d); bm.to_mesh(o.data); bm.free(); return o
    def model(s, name, M, group='B', retint=None):  # דגם מוכן של Poly Haven
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{s.glb}/{name}.glb'); new = set(bpy.data.objects)-before; bpy.context.view_layer.update()
        keep = []
        for o in new:
            if o.type == 'MESH':
                me = o.data.copy() if o.data.users > 1 else o.data; me.transform(o.matrix_world); o.data = me; o.parent = None; o.matrix_world = Matrix(); me.transform(M); me.uv_layers[0].name = 'UVMap'
                me.materials[0].name = name+'_'+str(len(keep)) if not me.materials[0].name.startswith(name) else me.materials[0].name; s.groups[group].append(o); keep.append(o)
        for o in new:
            if o.type != 'MESH': bpy.data.objects.remove(o)
        return keep
    # ---------- רהיטים. חזית לכיוון -y, גב ב-y=0
    def sofa(s, w, M):
        for x in (-w/2+.14, w/2-.14):
            for y in (-.12, -.84): s.cone(.018, .024, .13, (x, y, 0), 'oak', M)
        s.rbox(w-.04, .88, .2, (0, -.48, .12), 'sofa', M, .035); s.rbox(w-.04, .2, .62, (0, -.12, .14), 'sofa', M, .06)
        for q in (-1, 1): s.rbox(.17, .92, .46, (q*(w/2-.085), -.47, .13), 'sofa', M, .055, wob=.002)
        n = 3; cw = (w-.35)/n
        for i in range(n):
            x = -(w-.35)/2+(i+.5)*cw
            s.rbox(cw-.008, .68, .17, (x, -.57, .31), 'sofa', M, .05, crown=.02, wob=.0025)
            s.rbox(cw-.012, .17, .44, (0, 0, 0), 'sofa', M @ Matrix.Translation((x, -.27, .465)) @ Matrix.Rotation(-.17, 4, 'X'), .065, crown=.045, wob=.003)
        for x, a, m, sz in ((-w/2+.4, .22, 'cushion', .47), (-w/2+.74, -.1, 'clay', .42), (w/2-.42, -.25, 'cushion', .47)):
            s.pillow(sz, sz, .17, M @ Matrix.Translation((x, -.45, .5+sz*.47)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.pi/2-.32, 4, 'X'), m)
    def chair(s, M):
        for x in (-1, 1):
            s.cone(.013, .019, .44, (x*.2, -.2, 0), 'oak', M, 12, (-x*.02, .02)); s.cone(.013, .019, .44, (x*.19, .2, 0), 'oak', M, 12, (-x*.02, -.03))
        s.rbox(.4, .4, .025, (0, 0, .425), 'oak', M, .01); s.rbox(.47, .46, .075, (0, -.01, .435), 'chairfab', M, .035, crown=.012)
        n, k = 16, 10; vs = []; fs = []          # משענת מעוגלת
        for off in (0, .045):
            for j in range(k+1):
                for i in range(n+1):
                    a = (i/n-.5)*1.75; z = .56+.29*j/k; r = .27+off; rr = 1-.35*(abs(a)/.88)**4*(abs(j/k-.5)*2)**3
                    vs.append((math.sin(a)*r*.93, math.cos(a)*r-.05+.05*j/k, .705+(z-.705)*rr))
        m = (n+1)*(k+1)
        for j in range(k):
            for i in range(n): a = j*(n+1)+i; fs += [(a, a+1, a+n+2, a+n+1), (m+a, m+a+n+1, m+a+n+2, m+a+1)]
        ring = [i for i in range(n+1)]+[j*(n+1)+n for j in range(1, k+1)]+[k*(n+1)+i for i in range(n-1, -1, -1)]+[j*(n+1) for j in range(k-1, 0, -1)]
        for a, b in zip(ring, ring[1:]+ring[:1]): fs.append((a, m+a, m+b, b))
        o = s.obj('back', vs, fs, 'chairfab', M=M, smooth=True); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .018; bv.segments = 3; bv.limit_method = 'ANGLE'; bv.angle_limit = .9; s.apply(o)
        for x in (-.13, .13): s.cone(.011, .011, .2, (x, .2, .44), 'oak', M, 10, (0, .01))
    def bed(s, M, col, seed):
        w, l = .92, 2.02
        s.rbox(w+.06, .06, .98, (0, -.035, 0), 'oak', M, .012); s.rbox(w+.04, l, .2, (0, -l/2-.06, .13), 'oak', M, .012)
        for x in (-1, 1):
            for y in (-.3, -l+.1): s.cone(.022, .026, .14, (x*(w/2-.07), y, 0), 'oak', M, 14)
        s.rbox(w-.02, l-.04, .2, (0, -l/2-.05, .3), 'linen', M, .06, crown=.006)
        s.pillow(.66, .44, .17, M @ Matrix.Translation((0, -.36, .565)) @ Matrix.Rotation(.12, 4, 'X'), 'linen', pinch=.03)
        d = s.duvet(seed); me = d.copy(); o = bpy.data.objects.new('duvet', me); s.sc.collection.objects.link(o); me.materials.append(s.mat(col)); me.transform(M); s.groups['B'].append(o)
        # קיפול הציפה בצד הכרית
        s.rbox(w+.08, .3, .035, (0, -.78, .535), 'linen', M, .017, crown=.006, wob=.006)
    _duv = {}
    def duvet(s, seed):
        if seed in s._duv: return s._duv[seed]
        W, L, st = 1.42, 1.48, .032; nx, ny = int(W/st), int(L/st); rnd = random.Random(seed)
        vs = [(-W/2+W*i/nx+.004*rnd.random(), -.66-L*j/ny, .56+.02*rnd.random()+.035*math.sin(i*.23+seed)*math.sin(j*.19+seed*2)) for j in range(ny+1) for i in range(nx+1)]
        fs = [(j*(nx+1)+i, (j+1)*(nx+1)+i, (j+1)*(nx+1)+i+1, j*(nx+1)+i+1) for j in range(ny) for i in range(nx)]
        me = bpy.data.meshes.new('d'); me.from_pydata(vs, [], fs); u = me.uv_layers.new(name='UVMap')
        for lp in me.loops: c = me.vertices[lp.vertex_index].co; u.data[lp.index].uv = (c.x, c.y)
        o = bpy.data.objects.new('d', me); s.sc.collection.objects.link(o)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(.94, 2.02, .36), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.05, segments=3, affect='EDGES'); bmesh.ops.translate(bm, vec=(0, -1.07, .32), verts=bm.verts)
        cm = bpy.data.meshes.new('col'); bm.to_mesh(cm); bm.free(); c = bpy.data.objects.new('col', cm); s.sc.collection.objects.link(c); c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = .012; c.collision.cloth_friction = 25
        m = o.modifiers.new('cl', 'CLOTH'); q = m.settings; q.quality = 6; q.mass = .5; q.tension_stiffness = q.compression_stiffness = 25; q.shear_stiffness = 12; q.bending_stiffness = 1.6; q.air_damping = 2; m.collision_settings.distance_min = .008; m.collision_settings.use_self_collision = False; m.point_cache.frame_end = 45
        for f in range(1, 46): s.sc.frame_set(f)
        s.apply(o); s.sc.frame_set(1); bpy.data.objects.remove(c)
        so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .032; so.offset = 1; sm = o.modifiers.new('m', 'SMOOTH'); sm.factor = .5; sm.iterations = 3; s.apply(o)
        o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); me = o.data; me.materials.clear(); bpy.data.objects.remove(o); s._duv[seed] = me; return me
    def curtain(s, x0, x1, y, h, M, waves):
        n = int(waves*14); rows = 6; vs = []; ln = [0]
        for j in range(rows+1):
            for i in range(n+1):
                t = i/n; a = .032*(1+.35*math.sin(t*9)); z = h*j/rows; k = 1-.25*j/rows
                vs.append((x0+(x1-x0)*t+.012*math.sin(t*waves*12.5+1), y+a*k*math.sin(t*waves*2*math.pi+.4*math.sin(t*5)), .015+z))
        fs = [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(rows) for i in range(n)]
        o = s.obj('curtain', vs, fs, 'curtain', M=M, smooth=True); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .004; s.apply(o)
    # ---------- בניית הסצנה
    def build(s):
        d = s.d; by = {}
        for m in d['meshes']:
            if m['mat'] == 'spot': continue
            g = 'glass' if m['mat'] == 'glass' else 'C' if m['mat'] == 'cap' or (m['group'], m['mat']) == ('ceiling', 'parapet') else 'B' if m['group'] == 'furniture' else 'A'
            by.setdefault((g, m['group'], m['mat']), []).append((np.frombuffer(base64.b64decode(m['pos']), np.float32).reshape(-1, 3), np.frombuffer(base64.b64decode(m['uv']), np.float32).reshape(-1, 2)))
        for (g, grp, mk), L in by.items():
            p = np.concatenate([a for a, _ in L]); u = np.concatenate([b for _, b in L]).copy()
            if mk == 'glass' or grp in ('full', 'floors', 'ceiling') or True:
                q = np.stack([p[:, 0], -p[:, 2], p[:, 1]], -1)
            o = s.obj(f'{grp}_{mk}', q, np.arange(len(q)).reshape(-1, 3), 'roof' if grp == 'ceiling' and mk == 'parapet' else mk, uvs=u, group=g); s.weld(o, .0002)
            if grp in ('fixtures', 'furniture') and mk not in ('glass', 'gold', 'screen', 'mirror') and not mk.startswith('book') or (grp == 'full' and mk in ('door', 'white', 'mamad', 'entry')):
                bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts, edges=bm.edges, delimit={'UV'}); bm.to_mesh(o.data); bm.free()
                b = o.modifiers.new('b', 'BEVEL'); b.width = .0022; b.segments = 1; b.limit_method = 'ANGLE'; b.angle_limit = .7; b.harden_normals = False; s.apply(o)
        seed = 0
        for it in d['items']:
            t = it['t']; M = Matrix.Translation(B(it['x'], 0, it['z'])) @ Matrix.Rotation(it['rot'], 4, 'Z'); T = lambda x=0, y=0, z=0, a=0: M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z')
            if t == 'sofa': s.sofa(it['w'], M)
            elif t == 'chair': s.chair(M @ Matrix.Rotation(random.uniform(-.06, .06), 4, 'Z'))
            elif t == 'bed': seed += 1; s.bed(M, it['c'], seed % 2+1)
            elif t == 'rug': s.rbox(it['w'], it['d'], .014, (0, -it['d']/2, 0), 'rug', M, .006, seg=2)
            elif t == 'coffee':
                s.rbox(it['w'], it['d'], .035, (0, -it['d']/2, .37), 'oak', M, .012)
                for x in (-1, 1): s.rbox(.04, it['d']-.1, .37, (x*(it['w']/2-.12), -it['d']/2, .014), 'oak', M, .008)
                s.model('decor.vase-ceramic', T(-.25, -.33, .405)); s.model('plant.table', T(.2, -.26, .405))
            elif t == 'night':
                w = it['w']; s.rbox(w, .38, .34, (0, -.19, .14), 'oak', M, .008); s.rbox(w-.03, .012, .145, (0, -.384, .155), 'front2', M, .004); s.rbox(w-.03, .012, .145, (0, -.384, .315), 'front2', M, .004)
                for x in (-1, 1):
                    for y in (-.06, -.32): s.cone(.012, .016, .14, (x*(w/2-.05), y, 0), 'oak', M, 12)
                s.cone(.055, .03, .2, (0, -.18, .48), 'ceramic', M, 24); s.cone(.115, .085, .17, (0, -.18, .7), 'lampshade', M, 28); s.cone(.008, .008, .05, (0, -.18, .67), 'gold', M, 8)
            elif t == 'plant': s.model(random.choice(['plant.floor-tall', 'plant.floor-02']), T(0, 0, 0, random.uniform(0, 6)))
            elif t == 'round': s.model('outdoor.table-set', T(0, 0, 0, math.pi/2))
        s.extras()
    def extras(s):
        d = s.d; H = d['height']; I = Matrix()
        # וילונות פשתן: בצד הפנימי של דלתות ההזזה והיציאה למרפסת
        for o in d['openings']:
            a, b, c, e = o['r']
            if o['k'] == 'slider' and e-b > c-a:   # דלת הזזה בקיר צד. הווילון בצד של החדר
                xx = a-.1 if s.indoor(a-.3, (b+e)/2) else c+.1; M = Matrix.Translation((xx, 0, 0)) @ Matrix.Rotation(-math.pi/2, 4, 'Z')
                s.curtain(b-.1, b+.5, 0, H-.03, M, 6); s.curtain(e-.38, e+.16, 0, H-.03, M, 5); s.rbox(e-b+.34, .05, .03, ((b+e)/2, 0, H-.03), 'white', M, .005)
            elif o['k'] == 'slider':
                yy = -(e+.1); s.curtain(a-.22, a+.5, yy, H-.03, I, 6); s.curtain(c-.38, c+.24, yy, H-.03, I, 5); s.rbox(c-a+.6, .05, .03, ((a+c)/2, yy, H-.03), 'white', I, .005)
        # מנורה תלויה מעל כל שולחן אוכל, ותמונות על הקירות (מוגדרות בקובץ הדירה)
        for it in d['decor']:
            M = Matrix.Translation(B(it['x'], it.get('y', 0), it['z'])) @ Matrix.Rotation(it['rot'], 4, 'Z')
            if it['t'] == 'pendant': s.model('light.pendant-modern', M @ Matrix.Translation((0, 0, H-.96)))
            if it['t'] == 'model': s.model(it['m'], M)
            if it['t'] == 'fruit':
                for i, (x, y, z, k) in enumerate(((.045, .03, .05, 'orange'), (-.05, .035, .05, 'lemon'), (0, -.055, .05, 'apple'), (.065, -.045, .055, 'lemon'), (-.065, -.04, .055, 'orange'), (.005, .01, .105, 'orange'))):
                    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=.038); bmesh.ops.scale(bm, vec=(1.22 if k == 'lemon' else 1, 1, .95), verts=bm.verts); bmesh.ops.translate(bm, vec=(x, y, z), verts=bm.verts)
                    s.obj('fr', [v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], k, M=M, smooth=True); bm.free()
            if it['t'] == 'board':
                T = M @ Matrix.Translation((0, -.05, 0)) @ Matrix.Rotation(-.16, 4, 'X'); s.rbox(.26, .022, .4, (0, 0, 0), 'oakdark', T, .008); s.rbox(.2, .016, .3, (.12, -.035, 0), 'oak', T, .007)
            if it['t'] == 'art':
                w, h = it['w'], it['h']; f = .022
                for x in (-1, 1): s.rbox(f, .03, h+2*f, (x*(w+f)/2, -.015, -f), 'oak', M, .003, seg=1)
                for z in (-f, h): s.rbox(w, .03, f, (0, -.015, z), 'oak', M, .003, seg=1)
                s.obj('art', [(-w/2, -.018, 0), (w/2, -.018, 0), (w/2, -.018, h), (-w/2, -.018, h)], [(0, 1, 2, 3)], it['c'], uvs=[(0, 0), (1, 0), (1, 1), (0, 1)], M=M)
    def indoor(s, x, z):
        def ins(P):
            c = False
            for (a, b), (q, w) in zip(P, P[-1:]+P[:-1]):
                if (b > z) != (w > z) and x < (q-a)*(z-b)/(w-b)+a: c = not c
            return c
        return any(not r['out'] and ins(r['poly']) for r in s.d['rooms'])
    def light(s, overview=False):
        d = s.d; sc = s.sc
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.78, .88, 1, 1); bg.inputs[1].default_value = .7
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = 5; l.angle = .03; l.color = (1, .87, .7); o = bpy.data.objects.new('sun', l); o.rotation_euler = V((.3, -1, -.72)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
        def area(x, y, z, sx, sy, dr, e, col):
            l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = e; l.color = col; o = bpy.data.objects.new('a', l); o.location = (x, y, z); o.rotation_euler = V(dr).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False; sc.collection.objects.link(o)
        for q in d['openings']:   # אור יום רך מהחלונות
            if q['k'] == 'door': continue
            a, b, c, e = q['r']; cx, cz = (a+c)/2, (b+e)/2; hz = c-a > e-b; ln = c-a if hz else e-b; h = q['head']-q['sill']; z = q['sill']+h/2
            if hz: dr = (0, -1, -.25) if s.indoor(cx, e+.3) else (0, 1, -.25)   # לתוך החדר
            else: dr = (-1, 0, -.2) if s.indoor(a-.3, cz) else (1, 0, -.2)
            off = V(dr).normalized()*.17; area(cx+off.x, -cz+off.y, z, ln*.9, h*.9, dr, 13*ln*h, (.93, .97, 1))
        for r in d['rooms']:      # תאורת תקרה חמימה
            if r['out'] or not r['label']: continue
            P = np.array(r['poly']); x0, z0 = P.min(0); x1, z1 = P.max(0); A = .5*abs(sum(P[i][0]*P[(i+1) % len(P)][1]-P[(i+1) % len(P)][0]*P[i][1] for i in range(len(P)))); x, z = r['label']
            area(x, -z, d['height']-.03, min(1.3, (x1-x0)*.5), min(1.3, (z1-z0)*.5), (0, 0, -1), 2.5*A+5, (1, .87, .71))
        for x, z, *y in d['halls']: area(x, -z, y[0] if y else d['height']-.03, 1.6, .5, (0, 0, -1), 10, (1, .87, .71))   # מסדרון
def setup(sc, spp, x, y):
    sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 7; sc.cycles.diffuse_bounces = 5; sc.cycles.sample_clamp_indirect = 6; sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    sc.render.resolution_x = x; sc.render.resolution_y = y; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .45
