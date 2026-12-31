# החלק המסחרי של בניין 62: בונה ב-Blender את הרחוב, החזיתות, החנויות והמגדל שמעל.
# הקואורדינטות הן מטרים מפינת הגיליון של "קומה 0" (קנ"מ 1:100): x ימינה (דרום), y למטה (מערב, הרחוב).
import sys, os, json, math, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from scene import *
OX, OY = 48, 26; CEIL, GLASS, DECK, TOP = 5.2, 5.0, 6.0, 6.35   # גובה תקרה, ראש הוויטרינה, מרפסת הגג, ראש המעקה הבנוי
CX, CY, CR = 51.3, 29.05, 7.1                                   # הקשת של הפינה, לפי התוכנית
FL = 3.0
Apt.T.update(stone=('stone', 3.0, .85, 0, 'stone_n', .8), pave=('pave', 3.2, .85, 0, 'pave_n', .8), deck=('deck', 3.0, .8, 0, 'deck_n', .7), asphalt=('asphalt', 5, .95, 0, None, 0), grass=('grass', 4, 1, 0, None, 0), books=('books', 1, .7, 0, None, 0), goods=('goods', 1, .6, 0, None, 0))
Apt.C.update(brown=('85776a', .85, 0), alu=('35322f', .45, .2), tglass=('333d44', .06, .2), curb=('c9c5bc', .9, 0), line=('eeeae0', .9, 0), stucco=('ded3c1', .95, 0), soil=('5d4a38', 1, 0), bench=('7d5a3c', .6, 0), lamp=('ffffff', 1, 0), leaf=('ffffff', 1, 0), bar=('38332f', 1, 0), steel=('d8d6d0', .4, 0), louver=('8d867d', .7, 0), soffit=('ece5d8', .9, 0))

COLS = [(45.15, 4.0, 0)][:0] + [(45.15, 13.95), (45.15, 19.0), (45.15, 29.0), (45.15, 33.23), (51.45, 8.9), (51.45, 13.95), (51.45, 19.0), (51.45, 29.0), (51.45, 33.23), (32.55, 14.57), (38.63, 14.57), (33.27, 18.0), (33.27, 29.8), (30.3, 29.53), (28.6, 27.7), (32.55, 33.23), (38.63, 33.23)]
ARC = [(61.8, y) for y in (3.86, 8.9, 13.95, 19.0, 24.05, 29.0)]
SB = [(4.55, 8.8), (9.6, 13.85), (14.65, 18.9), (19.7, 24.05), (24.75, 29.1)]           # ויטרינות לסטיו
WB = [(27.65, 32.0), (33.95, 38.3), (40.2, 44.55), (46.5, 50.85)]                       # ויטרינות לרחוב
SDOOR = [0, 1, 2, 3, 4]; WDOOR = [1, 3]
W = []                                                                                 # קירות להתנגשות [x0,y0,x1,y1]
UNITS = [('חנות 1', [(44.7, 4.26), (58.2, 4.26), (58.2, 9.25), (44.7, 9.25)]),
         ('חנות 2', [(44.7, 9.35), (58.2, 9.35), (58.2, 14.45), (39.55, 14.45), (39.55, 10.8), (44.7, 10.8)]),
         ('חנות 3', [(32.65, 14.55), (58.2, 14.55), (58.2, 19.5), (39.23, 19.5), (39.23, 18.1), (35.7, 18.1), (35.7, 24.05), (32.65, 24.05)]),
         ('חנות 4', [(39.23, 19.6), (58.2, 19.6), (58.2, 24.05), (35.7, 24.05), (35.7, 22.58), (39.23, 22.58)]),
         ('חנות 5', [(39.23, 24.35), (58.2, 24.35), (58.2, 30.1), (57.88, 31.4), (57.29, 32.62), (56.5, 33.72), (55.5, 34.6), (54.2, 35.3), (52.7, 35.75), (51.3, 35.83), (39.23, 35.83)]),
         ('חנות 6', [(26.65, 26.3), (31.85, 26.3), (31.85, 25.92), (35.7, 25.92), (35.7, 30.3), (39.13, 30.3), (39.13, 35.83), (26.7, 35.83), (26.7, 33.55), (23.4, 33.55), (23.4, 28.3), (26.65, 28.3)])]
MAMAD = [('ממ"ד 1', [(35.95, 18.4), (38.8, 18.4), (38.8, 22.2), (35.95, 22.2)]), ('ממ"ד 2', [(35.95, 26.2), (38.8, 26.2), (38.8, 30.0), (35.95, 30.0)])]
BACK = [(30.8, 12.64), (39.45, 12.64), (39.45, 14.45), (32.55, 14.45), (32.55, 24.35), (39.13, 24.35), (39.13, 25.82), (31.75, 25.82), (31.75, 26.2), (30.45, 26.2), (30.45, 22.1), (30.0, 22.1), (30.0, 15.25), (30.8, 15.25)]

class Shop(Apt):
    def __init__(s, tex, glb):
        s.tex, s.glb, s.mats = tex, glb, {}; bpy.ops.wm.read_factory_settings(use_empty=True); s.sc = bpy.context.scene
        # A פנים, B ריהוט, C חתכים, E חוץ בגובה הרחוב, R מרפסת הגג, T המגדל, K מעקות, L גופי תאורה, V צמחייה, W צמחייה על הגג
        s.groups = {k: [] for k in ('A', 'B', 'C', 'E', 'R', 'T', 'K', 'L', 'V', 'W', 'glass')}; random.seed(5)
    def P(s, x, y, z=0): return (x-OX, OY-y, z)
    def M(s, x, y, rot=0, z=0): return Matrix.Translation(s.P(x, y, z)) @ Matrix.Rotation(rot, 4, 'Z')
    def box(s, x0, y0, x1, y1, z0, z1, mat, g, skip=''):
        a, b = s.P(x0, y1), s.P(x1, y0); v = [(x, y, z) for z in (z0, z1) for x, y in ((a[0], a[1]), (b[0], a[1]), (b[0], b[1]), (a[0], b[1]))]
        f = dict(b=(3, 2, 1, 0), t=(4, 5, 6, 7), w=(0, 1, 5, 4), s=(1, 2, 6, 5), e=(2, 3, 7, 6), n=(3, 0, 4, 7)); return s.obj('b', v, [q for k, q in f.items() if k not in skip], mat, group=g)
    def poly(s, pts, z, mat, g, up=True):
        v = [s.P(x, y, z) for x, y in pts]; o = s.obj('p', v, [list(range(len(v)))], mat, group=g)
        if (o.data.polygons[0].normal.z > 0) != up: o.data.flip_normals()
        return o
    def prism(s, pts, z0, z1, mat, g, top=True, bot=True, sides=True):
        if top: s.poly(pts, z1, mat, g)
        if bot: s.poly(pts, z0, mat, g, False)
        if sides:
            A = .5*sum(p[0]*q[1]-q[0]*p[1] for p, q in zip(pts, pts[1:]+pts[:1])); P = pts if A < 0 else pts[::-1]; u = 0; v, f, uv = [], [], []
            for p, q in zip(P, P[1:]+P[:1]):
                L = math.dist(p, q); n = len(v); v += [s.P(*p, z0), s.P(*q, z0), s.P(*q, z1), s.P(*p, z1)]; f.append((n, n+1, n+2, n+3)); uv += [(u, z0), (u+L, z0), (u+L, z1), (u, z1)]; u += L
            s.obj('s', v, f, mat, uvs=uv, group=g)
    def wall(s, x0, y0, x1, y1, z0=0, z1=CEIL, mat='wall', g='A', hit=True):
        s.box(x0, y0, x1, y1, z0, z1, mat, g, 'bt' if z0 == 0 else ''); W.append([x0, y0, x1, y1]) if hit else 0
        if z1 == CEIL: s.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], CEIL-.004, 'cap', 'C')
    def wallv(s, x0, x1, y0, y1, door=None):   # קיר לאורך y עם פתח דלת
        s._door(x0, x1, y0, y1, door, True)
    def wallh(s, y0, y1, x0, x1, door=None): s._door(y0, y1, x0, x1, door, False)
    def _door(s, a0, a1, b0, b1, d, v):
        r = (lambda q0, q1: (a0, q0, a1, q1)) if v else (lambda q0, q1: (q0, a0, q1, a1))
        if not d: return s.wall(*r(b0, b1))
        s.wall(*r(b0, d[0])); s.wall(*r(d[1], b1)); s.box(*r(*d), 2.1, CEIL, 'wall', 'A', 't'); s.poly([(r(*d)[i], r(*d)[j]) for i, j in ((0, 1), (2, 1), (2, 3), (0, 3))], CEIL-.004, 'cap', 'C')
    def arc(s, r, a0, a1, n, cx=CX, cy=CY): return [(cx+r*math.sin(a0+(a1-a0)*i/n), cy+r*math.cos(a0+(a1-a0)*i/n)) for i in range(n+1)]
    def bar(s, p, q, w, h, z, mat, g):       # קורה בין שתי נקודות
        L = math.dist(p, q); a = math.atan2(-(q[1]-p[1]), q[0]-p[0]); M = Matrix.Translation(s.P((p[0]+q[0])/2, (p[1]+q[1])/2, z)) @ Matrix.Rotation(a, 4, 'Z')
        v = [(x*L/2, y*w/2, k*h) for k in (0, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; return s.obj('br', v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, group=g, M=M)
    def rail(s, pts, z, h=1.0, step=.13):
        vs, fs = [], []
        def post(x, y, w, z0, z1):
            n = len(vs); a = s.P(x, y); vs.extend([(a[0]+i*w, a[1]+j*w, k) for k in (z0, z1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); fs.extend([(n, n+1, n+5, n+4), (n+1, n+2, n+6, n+5), (n+2, n+3, n+7, n+6), (n+3, n, n+4, n+7)])
        for p, q in zip(pts, pts[1:]):
            L = math.dist(p, q); s.bar(p, q, .05, .035, z+h-.035, 'bar', 'K'); s.bar(p, q, .035, .025, z+.08, 'bar', 'K'); n = max(1, round(L/step))
            for i in range(n+1): t = i/n; post(p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t, .02 if i in (0, n) else .007, z, z+h-.03)
        s.obj('rl', vs, fs, 'bar', group='K')
    def glaze(s, p, q, door=None, panes=3):   # ויטרינה ישרה. door = מספר השמשה שנפתחת
        L = math.dist(p, q); at = lambda t: (p[0]+(q[0]-p[0])*t/L, p[1]+(q[1]-p[1])*t/L); w = L/panes; f = .06; vert = abs(p[0]-q[0]) < abs(p[1]-q[1])
        for i in range(panes+1):
            t = min(max(i*w, f/2), L-f/2); s.bar(at(t-f/2), at(t+f/2), .11, GLASS, 0, 'alu', 'E')
        for z, h in ((0, .07), (2.45, .07), (3.72, .05), (GLASS-.07, .07)):
            for i in range(panes):
                if z == 0 and i == door: continue
                s.bar(at(i*w+f/2), at((i+1)*w-f/2), .1, h, z, 'alu', 'E')
        for i in range(panes):
            for z0, z1 in ((.07, 2.45), (2.52, 3.72), (3.77, GLASS-.07)):
                a, b = at(i*w+f/2), at((i+1)*w-f/2)
                if i == door and z0 < 1: continue
                s.obj('g', [s.P(*a, z0), s.P(*b, z0), s.P(*b, z1), s.P(*a, z1)], [(0, 1, 2, 3)], 'glass', group='glass')
            if i != door: a, b = at(i*w), at((i+1)*w); W.append([min(a[0], b[0])-.05, min(a[1], b[1])-.05, max(a[0], b[0])+.05, max(a[1], b[1])+.05])
        if door is not None:                  # כנף ההזזה הפתוחה, חונה מאחורי השמשה השכנה
            nx, ny = ((-.12, 0) if vert else (0, -.12)); a, b = at((door+1)*w+.1), at((door+2)*w-.1); a, b = (a[0]+nx, a[1]+ny), (b[0]+nx, b[1]+ny)
            for t0, t1 in ((a, (a[0]+(b[0]-a[0])*.045, a[1]+(b[1]-a[1])*.045)), ((b[0]-(b[0]-a[0])*.045, b[1]-(b[1]-a[1])*.045), b)): s.bar(t0, t1, .04, 2.4, .02, 'alu', 'E')
            for z in (.02, 2.36): s.bar(a, b, .04, .06, z, 'alu', 'E')
            s.obj('g', [s.P(*a, .08), s.P(*b, .08), s.P(*b, 2.36), s.P(*a, 2.36)], [(0, 1, 2, 3)], 'glass', group='glass')

    # ---------- קומת הקרקע
    def ground(s):
        # חזית הסטיו (דרום) וחזית הרחוב (מערב): אומנות אבן, ויטרינות ומשקוף
        for i, (a, b) in enumerate([(3.88, 4.55), (8.8, 9.6), (13.85, 14.65), (18.9, 19.7), (24.05, 24.75), (29.1, 30.05)]): s.wall(58.0, a, 58.4, b, mat='stone', g='E')
        for i, (a, b) in enumerate(SB): s.glaze((58.25, a), (58.25, b), 1 if i in SDOOR else None); s.wall(58.0, a, 58.4, b, GLASS, CEIL, 'stone', 'E', False)
        for a, b in [(26.4, 27.65), (32.0, 33.95), (38.3, 40.2), (44.55, 46.5)]: s.wall(a, 35.83, b, 36.15, mat='stone', g='E')
        for i, (a, b) in enumerate(WB): s.glaze((a, 36.03), (b, 36.03), 1 if i in WDOOR else None); s.wall(a, 35.83, b, 36.15, GLASS, CEIL, 'stone', 'E', False)
        s.wall(50.85, 35.83, CX, 36.15, mat='stone', g='E')
        t1, t2 = math.radians(36.8), math.radians(81.6); out, inn = s.arc(CR, 0, t1, 14), s.arc(CR-.32, 0, t1, 14); s.prism(out+inn[::-1], 0, CEIL, 'stone', 'E', False, False); s.poly(out+inn[::-1], CEIL-.004, 'cap', 'C')
        for r in (out+inn, ): [W.append([x-.12, y-.12, x+.12, y+.12]) for x, y in s.arc(CR-.16, 0, t1, 26)]
        gl = s.arc(CR-.12, t1, t2, 4)
        for p, q in zip(gl, gl[1:]): s.glaze(p, q, None, 1); W.pop()
        for x, y in s.arc(CR-.12, t1, t2, 36): W.append([x-.1, y-.1, x+.1, y+.1])
        s.prism(s.arc(CR, t1, t2, 12)+s.arc(CR-.32, t1, t2, 12)[::-1], GLASS, CEIL, 'stone', 'E', False, True); s.poly(s.arc(CR, t1, t2, 12)+s.arc(CR-.32, t1, t2, 12)[::-1], CEIL-.004, 'cap', 'C')
        for x, y in ARC: s.wall(x, y, x+.6, y+.6, mat='stone', g='E')
        e = [(56.3, 35.85), (56.95, 35.85), (57.55, 35.42), (57.9, 35.86), (57.2, 36.18), (56.3, 36.18)]; s.prism(e, 0, CEIL, 'stone', 'E', False, False); s.poly(e, CEIL-.004, 'cap', 'C'); W.append([56.3, 35.5, 57.9, 36.18])
        # קירות מעטפת ומחיצות, לפי התוכנית
        for r in [(39.15, 3.88, 58.0, 4.26), (39.15, 4.26, 39.55, 12.26), (30.42, 12.26, 39.55, 12.64), (30.42, 12.64, 30.8, 15.25), (29.7, 15.25, 30.0, 22.1), (30.25, 22.1, 30.45, 26.3), (26.4, 26.1, 26.65, 28.3), (30.25, 26.2, 31.85, 26.3), (26.65, 26.1, 30.25, 26.3),
                  (23.15, 28.05, 26.4, 28.3), (23.15, 28.3, 23.4, 33.8), (23.4, 33.55, 26.4, 33.83), (26.4, 33.55, 26.7, 35.83),
                  (44.4, 4.26, 44.7, 10.8), (39.55, 7.5, 44.4, 7.8), (39.55, 10.5, 44.4, 10.8), (44.7, 9.25, 58.0, 9.35), (39.45, 12.64, 39.55, 14.45), (33.15, 14.45, 58.0, 14.55), (32.55, 15.17, 32.65, 24.05), (39.23, 19.5, 58.0, 19.6), (32.55, 24.05, 58.0, 24.35), (39.13, 24.35, 39.23, 35.83),
                  (31.75, 25.82, 35.7, 25.92), (26.45, 30.45, 26.7, 31.25)]: s.wall(*r)
        for x, y in COLS: s.wall(x-.012, y-.012, x+.612, y+.612)
        # ממ"דים, עם שתי דלתות כל אחד
        s.wallh(18.1, 18.4, 35.7, 39.23); s.wallv(38.8, 39.23, 18.4, 22.2); s.wallv(35.7, 35.95, 18.4, 22.2, (21.25, 22.05)); s.wallh(22.2, 22.58, 35.7, 39.23, (37.8, 38.6))
        s.wallh(25.82, 26.2, 35.7, 39.13, (37.8, 38.6)); s.wallv(38.8, 39.13, 26.2, 30.0); s.wallv(35.7, 35.95, 26.2, 30.0, (26.35, 27.15)); s.wallh(30.0, 30.3, 35.7, 39.13)
        # המעבר של הממ"ד אל המסדרון חוצה גם את קיר האורך
        for p in [u[1] for u in UNITS]+[m[1] for m in MAMAD]+[BACK]: s.poly(p, 0, 'floor', 'A'); s.poly(p, CEIL, 'ceil', 'A', False)
        for r in [(39.55, 4.26, 44.4, 7.5), (39.55, 7.8, 44.4, 10.5)]: s.poly([(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])], .0, 'soffit', 'C')
        for r in [(35.7, 21.25, 35.95, 22.05), (37.8, 22.2, 38.6, 22.58), (37.8, 25.82, 38.6, 26.2), (35.7, 26.35, 35.95, 27.15)]: s.poly([(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])], 0, 'floor', 'A')
        for y0, y1 in SB: s.poly([(58.2, y0), (58.42, y0), (58.42, y1), (58.2, y1)], 0, 'floor', 'A')
        for x0, x1 in WB: s.poly([(x0, 35.83), (x1, 35.83), (x1, 36.16), (x0, 36.16)], 0, 'floor', 'A')
        # חיפוי פנימי בהיר לאומנות האבן
        for a, b in [(4.26, 4.55), (8.8, 9.25), (9.35, 9.6), (13.85, 14.45), (14.55, 14.65), (18.9, 19.5), (19.6, 19.7), (24.35, 24.75), (29.1, 30.05)]: s.box(57.98, a, 58.0, b, 0, CEIL, 'wall', 'A', 'sbt')
        for a, b in [(26.7, 27.65), (32.0, 33.95), (38.3, 39.13), (39.23, 40.2), (44.55, 46.5), (50.85, CX)]: s.box(a, 35.81, b, 35.83, 0, CEIL, 'wall', 'A', 'wbt')
        q = s.arc(CR-.34, 0, t1, 14); v = []; f = []
        for i, (x, y) in enumerate(q): v += [s.P(x, y, 0), s.P(x, y, CEIL)]
        s.obj('ci', v, [(2*i+2, 2*i, 2*i+1, 2*i+3) for i in range(14)], 'wall', group='A')
        # דלתות הממ"ד, פתוחות
        for x, y, r in ((35.62, 22.05, math.pi), (38.6, 22.66, -math.pi/2), (38.6, 25.74, math.pi/2), (35.62, 26.35, math.pi)): s.box(*((x-.8, y-.03, x, y+.03) if abs(r) > 2 else (x-.03, y, x+.03, y+.8) if r < 0 else (x-.03, y-.8, x+.03, y)), .01, 2.08, 'mamad', 'A')
        for m in (0, 1):   # חלון ממ"ד
            y = (20.8, 27.6)[m]; s.box(38.78, y-.5, 38.8, y+.5, 1.0, 2.0, 'alu', 'A')
        # תאורה: פסים תלויים
        s.lights = []
        for n, p in UNITS:
            xs, ys = [q[0] for q in p], [q[1] for q in p]; k = {'חנות 1': [(6.75, 46, 57)], 'חנות 2': [(12.1, 41, 57)], 'חנות 3': [(17, 40.6, 57), (17.1, 33.9, 35), (21, 33.5, 35)], 'חנות 4': [(21.8, 40.2, 57), (23.3, 36, 38.8)], 'חנות 5': [(26.7, 40.5, 57), (31.6, 40.5, 56), (34.6, 40.5, 53)], 'חנות 6': [(28.0, 27.5, 35), (31.9, 24.4, 38.5), (34.6, 27.5, 38.5)]}[n]
            for y, x0, x1 in k:
                c = max(1, round((x1-x0)/2.9)); st = (x1-x0)/c
                for i in range(c):
                    x = x0+(i+.5)*st
                    if any(a-.1 < x < a+.7 and b-.2 < y < b+.8 for a, b in COLS): y += .9
                    ln = min(1.9, st*.8); s.box(x-ln/2, y-.05, x+ln/2, y+.05, 4.3, 4.36, 'lamp', 'L'); s.box(x-ln/2, y-.06, x+ln/2, y+.06, 4.36, 4.4, 'alu', 'A'); s.lights.append((x, y, 4.28, ln, 34))
                    for q in (-1, 1): s.box(x+q*ln*.4-.004, y-.004, x+q*ln*.4+.004, y+.004, 4.4, CEIL, 'bar', 'K', 'bt')
        for x, y in ((37.4, 20.3), (37.4, 28.1), (35, 13.6), (31.3, 17.5), (31.4, 21.5), (34.5, 25.1), (31, 24.8)): s.lights.append((x, y, CEIL-.05, .8, 16))
    # ---------- הרחוב
    def street(s):
        # הבניין בקומות הקרקע והראשונה, בצד המגורים
        wins = lambda y, z: [(s.tx(a), s.tx(b), z+1.0, z+2.35) for a, b in ((511, 555), (695, 738))]+[(s.tx(620), s.tx(637), z+1.4, z+2.35)]
        s.face('w', 33.92, 13.8, 26.4, 0, DECK, [(15.4, 16.5, 1.9, 2.9), (18.4, 19.0, 1.9, 2.9)]+wins(33.92, 3)+[(s.tx(783), s.tx(888), 3.05, 5.3)]+[(20.6, 22.4, .77, 3.0)], 'E')
        s.face('n', 13.8, 14.63, 33.92, 0, DECK, [(18.0, 19.1, 1.9, 2.9), (18.0, 19.1, 4.0, 5.0), (29.0, 30.1, 4.0, 5.0)], 'E')
        s.face('e', 14.63, 13.8, 30.4, 0, DECK, [(s.tx(a), s.tx(b), z+1, z+2.35) for z in (0, 3) for a, b in ((511, 555), (695, 738))]+[(s.tx(783), s.tx(888), z+.05, z+2.35) for z in (0, 3)], 'E')
        s.box(20.5, 34.5, 23.15, 36.3, 3.0, 3.3, 'brown', 'E'); s.box(12.9, 33.92, 26.39, 36.3, 2.75, 3.05, 'brown', 'E'); s.rail([(12.95, 33.95), (12.95, 36.25), (26.35, 36.25)], 3.05)
        s.wall(23.15, 33.83, 23.4, 36.15, 0, 2.75, 'stone', 'E')
        s.box(26.39, 33.83, 26.4, 36.15, 0, DECK-.8, 'stone', 'E', 'st')
        # רחבת הכניסה של המגורים והמדרגות
        s.box(12.4, 33.92, 23.15, 38.9, 0, .75, 'pave', 'E', 'b')
        for i in range(4): s.box(19.75, 38.9+i*.33, 23.15, 39.23+i*.33, 0, .75-.15*(i+1), 'pave', 'E', 'bn')
        s.box(23.15, 36.15, 23.4, 40.3, 0, 1.15, 'stone', 'E', 'b'); s.box(19.5, 38.0, 19.75, 40.3, 0, 1.15, 'stone', 'E', 'b')
        s.box(12.4, 38.9, 19.5, 40.3, 0, .7, 'stone', 'E', 'b'); s.poly([(12.6, 38.95), (19.45, 38.95), (19.45, 40.1), (12.6, 40.1)], .71, 'soil', 'E'); W.append([4, 33.9, 23.4, 40.3]); W.append([13, 14, 26.4, 33.9])
        # מדרכה, כביש ודשא. חלקים שאינם חופפים, כדי שאף משטח לא יהבהב
        K = 41.3; arcade = [(58.42, 4), (76, 4), (76, 34), (64, 41.3), (4, K), (4, 40.3), (23.4, 40.3), (23.4, 36.15), (CX, 36.17)]+s.arc(CR+.0, .05, math.radians(82), 16)+[(58.42, 30.05)]
        s.poly(arcade, 0, 'pave', 'E')
        cur = [(4, K), (64, K)]; s.poly([(4, K), (64, K), (64, K+.18), (4, K+.18)], .0, 'curb', 'E')
        s.poly([(64, 41.3), (76, 34), (76, K+.18), (64, K+.18)], 0, 'pave', 'E')
        s.box(-60, K+.18, 130, K+.181, -.14, 0, 'curb', 'E', 'btsne')
        s.poly([(-60, K+.18), (130, K+.18), (130, 52), (-60, 52)], -.14, 'asphalt', 'E')
        s.box(-60, 52, 130, 52.2, -.14, 0, 'curb', 'E', 'bsn'); s.poly([(-60, 52.2), (130, 52.2), (130, 56), (-60, 56)], 0, 'pave', 'E')
        s.poly([(-60, 56), (130, 56), (130, 120), (-60, 120)], 0, 'grass', 'E')
        s.poly([(-60, 40.3), (4, 40.3), (4, K+.18), (-60, K+.18)], 0, 'pave', 'E'); s.poly([(76, 34), (130, 34), (130, K+.18), (76, K+.18)], 0, 'pave', 'E')
        s.poly([(-60, -70), (12.4, -70), (12.4, 40.3), (-60, 40.3)], 0, 'grass', 'E'); s.poly([(76, -70), (130, -70), (130, 34), (76, 34)], 0, 'grass', 'E')
        s.poly([(12.4, -70), (76, -70), (76, 4), (39.15, 4), (39.15, 12.3), (30.4, 12.3), (30.4, 14.63), (12.4, 14.63)], 0, 'grass', 'E')
        for x in range(-58, 128, 6): s.poly([(x, 47.4), (x+3, 47.4), (x+3, 47.52), (x, 47.52)], -.135, 'line', 'E')
        for x in range(6, 66, 6): s.poly([(x, K+.2), (x+.1, K+.2), (x+.1, 43.7), (x, 43.7)], -.135, 'line', 'E')
        s.poly([(6, 43.7), (60.1, 43.7), (60.1, 43.8), (6, 43.8)], -.135, 'line', 'E')
        s.poly([(23.4, 33.83), (26.4, 33.83), (26.4, 36.15), (23.4, 36.15)], 0, 'pave', 'E'); s.poly([(13.8, 14.63), (29.7, 14.63), (29.7, 22.1), (30.25, 22.1), (30.25, 26.1), (26.4, 26.1), (26.4, 28.05), (23.15, 28.05), (23.15, 33.92), (13.8, 33.92)], 0, 'soffit', 'C')   # שטח המגורים, מחוץ לחלק המסחרי
        # ספסלים, ערוגות ועצים
        for x in (30.5, 36.2, 45.0): 
            s.box(x, 39.6, x+1.9, 40.05, .38, .45, 'bench', 'E'); [s.box(x+q, 39.65, x+q+.25, 40.0, 0, .38, 'curb', 'E', 'bt') for q in (.15, 1.5)]; W.append([x, 39.6, x+1.9, 40.05])
        for i, (x, y) in enumerate([(9, 40.2), (28.6, 40.2), (39.2, 40.2), (49.4, 40.2), (55.2, 40.2), (68, 31), (68, 20), (68, 9)]):
            if i: s.poly([(x-.6, y-.6), (x+.6, y-.6), (x+.6, y+.6), (x-.6, y+.6)], .006, 'soil', 'E'); W.append([x-.2, y-.2, x+.2, y+.2]); s.shrub(x, y, .55, .3, 'V', 200, (.30, .22, .36))
            s.tree(x, y, 5.6+.5*(i % 3), 1.75+.15*(i % 2), i)
        for i, (x, y) in enumerate([(-6, 34), (3, 27), (5, 10), (20, 5), (31, 4), (82, 26), (84, 8), (80, -10), (60, -12), (42, -9), (24, -14), (2, -8), (0, 60), (16, 61), (33, 60), (52, 61), (-20, 60), (-22, 2), (98, 30)]): s.tree(x, y, 7.5+i % 3, 2.9+.3*(i % 3), 20+i, dark=True)
        for i in range(9): s.shrub(13.1+i*.75, 39.5, .42, .5, 'V', 230, (.2, .33, .12), .7)
        for y in (6.6, 11.6, 16.7, 21.7, 26.7): pass
    # ---------- צמחייה: עלים אמיתיים, הצבע וההצללה בקודקודים
    def leaves(s, pts, size, base, g, c0, rad, seed):
        r = np.random.default_rng(seed); n = len(pts); d = r.normal(size=(n, 3)); d[:, 2] = abs(d[:, 2])*.6; d /= np.linalg.norm(d, axis=1)[:, None]; u = np.cross(d, r.normal(size=(n, 3))); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(d, u); z = size*r.uniform(.7, 1.3, n)[:, None]
        v = np.stack([pts-u*z, pts+w*z*.45, pts+u*z, pts-w*z*.45], 1).reshape(-1, 3); sun = np.array([.42, -.62, .66]); q = (pts-c0)/rad; k = np.clip(.62+.42*(q@sun), .22, 1.15)*r.uniform(.8, 1.15, n); col = np.array(base)[None]*k[:, None]*(1+.12*r.normal(size=(n, 1))*np.array([1, .3, .4])); s.vc(v, np.arange(4*n).reshape(-1, 4), np.repeat(col, 4, 0), g)
    def vc(s, v, f, col, g):
        o = s.obj('v', v, f, 'leaf', uvs=np.zeros((len(f)*len(f[0]), 2)), group=g); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.clip(col, 0, 1), np.ones(len(col))].astype(np.float32).ravel()); return o
    def tree(s, x, y, h, R, seed, dark=False, z=0, g='V'):
        r = np.random.default_rng(seed+50); p = np.array(s.P(x, y, z)); base = (.16, .25, .07) if dark else (.33, .42, .09); n = 10; th = h*.45
        def limb(a, b, r0, r1, k=7):
            a, b = np.array(a), np.array(b); d = (b-a)/np.linalg.norm(b-a); u = np.cross(d, (1, .3, .1)); u /= np.linalg.norm(u); w = np.cross(d, u); an = np.arange(k)*2*math.pi/k; ring = lambda c, q: c+q*(np.cos(an)[:, None]*u+np.sin(an)[:, None]*w); v = np.r_[ring(a, r0), ring(b, r1)]; sh = np.clip(.6+.4*(np.cos(an)[:, None]*u+np.sin(an)[:, None]*w)@np.array([.42, -.62, .5]), .3, 1); s.vc(v, [(i, (i+1) % k, k+(i+1) % k, k+i) for i in range(k)], np.array([.24, .18, .12])[None]*np.r_[sh, sh][:, None], g)
        limb(p, p+(0, 0, th), .09, .06); c = p+np.array([0, 0, h-R*.95]); tips = []
        for i in range(n):
            a = 2*math.pi*i/n+r.uniform(-.3, .3); q = c+np.array([math.cos(a)*R*r.uniform(.45, .8), math.sin(a)*R*r.uniform(.45, .8), r.uniform(-.7, .75)*R]); limb(p+(0, 0, th*r.uniform(.75, 1)), q, .035, .012, 4); tips.append((q, R*r.uniform(.35, .55)))
        limb(p+(0, 0, th), c+(0, 0, R*.7), .06, .015, 5); tips += [(c+(0, 0, R*.75), R*.5), (c, R*.6)]; N = 130 if dark else 260
        pts = np.concatenate([q+rr*(lambda e: e/np.linalg.norm(e, axis=1)[:, None]*r.uniform(.3, 1, (N, 1))**.5)(r.normal(size=(N, 3))) for q, rr in tips]); s.leaves(pts, .2 if dark else .105, base, g, c, R*1.2, seed)
    def shrub(s, x, y, R, h, g, n, col, z=0, seed=None):
        r = np.random.default_rng(int(x*31+y*17)); c = np.array(s.P(x, y, z)); e = r.normal(size=(n, 3)); e /= np.linalg.norm(e, axis=1)[:, None]; e[:, 2] = abs(e[:, 2]); s.leaves(c+e*np.array([R, R, h])*r.uniform(.6, 1, (n, 1)), .075, col, g, c, max(R, h), int(x*7+y))
    # ---------- המגדל
    def tx(s, px): return px/36.92+1.67
    def face(s, d, c, u0, u1, z0, z1, wins, g, mat='stone', depth=.16):   # חזית ישרה עם חלונות שקועים. d = לאן פונים
        us = sorted({u0, u1, *[w[0] for w in wins], *[w[1] for w in wins]}); vs, fs, uv = [], [], []; sg = 1 if d in 'ws' else -1
        def pt(u, z, i=0): q = c-sg*i; return s.P(u, q, z) if d in 'we' else s.P(q, u, z)
        def quad(p, t): n = len(vs); vs.extend(p); fs.append((n, n+1, n+2, n+3)); uv.extend(t)
        def Q(a, b, za, zb): p = [pt(a, za), pt(b, za), pt(b, zb), pt(a, zb)]; t = [(a, za), (b, za), (b, zb), (a, zb)]; fl = d in 'es'; quad(p[::-1] if fl else p, t[::-1] if fl else t)
        for a, b in zip(us, us[1:]):
            z = z0
            for w in sorted((w for w in wins if w[0] < (a+b)/2 < w[1]), key=lambda w: w[2]): Q(a, b, z, w[2]) if w[2] > z else 0; z = w[3]
            if z < z1: Q(a, b, z, z1)
        s.obj('f', vs, fs, mat, uvs=uv, group=g)
        for a, b, za, zb in wins:
            v = [pt(a, za), pt(b, za), pt(b, zb), pt(a, zb)]+[pt(a, za, depth), pt(b, za, depth), pt(b, zb, depth), pt(a, zb, depth)]; F = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]; fl = d in 'es'
            s.obj('rv', v, [q if fl else q[::-1] for q in F][::1], 'stucco', group=g); G = (4, 5, 6, 7); s.obj('gl', v, [G[::-1] if fl else G], 'tglass', group=g)
            ps = lambda i: (lambda u, z: pt(u, z, i)); i = depth-.05; w = .06
            def fr(ua, ub, zc, zd):
                p = [pt(ua, zc, i), pt(ub, zc, i), pt(ub, zd, i), pt(ua, zd, i)]; s.obj('fr', p, [(3, 2, 1, 0) if fl else (0, 1, 2, 3)], 'bar', group='K')
            fr(a, a+w, za, zb); fr(b-w, b, za, zb); fr(a, b, za, za+w); fr(a, b, zb-w, zb); 
            if b-a > .8: fr((a+b)/2-w/2, (a+b)/2+w/2, za, zb)
    def tower(s):
        X0, X1, Y0, Y1, G = 13.8, 39.05, 14.63, 33.92, 'T'; Z = DECK; H = 21; top = H+.9; XC = (X0+X1)/2+.05
        small = [(511, 555), (695, 738), (1097, 1141), (1279, 1323)]; tiny = [(620, 637), (1198, 1216)]; slide = [(783, 888), (945, 1050)]
        wn = lambda z: [(s.tx(a), s.tx(b), z+1, z+2.35) for a, b in small]+[(s.tx(a), s.tx(b), z+1.3, z+2.35) for a, b in tiny]+[(s.tx(a), s.tx(b), z+.05, z+2.35) for a, b in slide]
        W6 = [(XC-7.2, XC-6.1, 19, 20.35), (XC+6.1, XC+7.2, 19, 20.35)]
        for d, c in (('w', Y1), ('e', Y0)):
            w = [q for f in range(2, 6) for q in wn(f*FL)]; s.face(d, c, X0, X1, Z, 18, w, G)
            sg = 1 if d == 'w' else -1; c2 = c-sg*3.45; cc = c-sg*3.4
            s.face(d, c, X0+3.2, XC-2.53, 18, top, [W6[0]], G); s.face(d, c, XC+2.53, X1-3.2, 18, top, [W6[1]], G)      # קומה 6: מרפסות פינה ושקע במרכז
            s.face(d, c2, X0, X0+3.2, 18, top, [], G); s.face(d, c2, X1-3.2, X1, 18, top, [], G); s.face(d, cc, XC-2.53, XC+2.53, 18, top, [], G)
            y0, y1 = sorted((c, c2)); s.face('n', X0+3.2, y0, y1, 18, top, [(y0+.7, y1-.6, 18.05, 20.35)], G); s.face('s', X1-3.2, y0, y1, 18, top, [(y0+.7, y1-.6, 18.05, 20.35)], G)
            y0, y1 = sorted((c, cc)); s.face('s', XC-2.53, y0, y1, 18, top, [(y0+.8, y1-.6, 18.05, 20.35)], G); s.face('n', XC+2.53, y0, y1, 18, top, [(y0+.8, y1-.6, 18.05, 20.35)], G)
            Yo = c+sg*2.35; b = lambda x0, x1, ya, yb, z0, z1, m='brown', g=G, sk='': s.box(x0, min(ya, yb), x1, max(ya, yb), z0, z1, m, g, sk)
            for xa, xb in ((X0, X0+3.2), (X1-3.2, X1)):
                b(xa, xb, c, c2, 17.99, 18.0, 'deck', G, 'b'); yy = c-sg*.05; xo = xa+.05 if xa == X0 else xb-.05; xi = xb if xa == X0 else xa; b(xa, xb, c, c-sg*.12, 18, 18.12, 'stone', G, 'b'); s.rail([(xi, yy), (xo, yy), (xo, c2)], 18.12, .95)
                b(xa-(.5 if xa == X0 else 0), xb+(.5 if xa != X0 else 0), c-sg*1.4, c2, 20.5, 20.75, 'brown'); 
            b(XC-2.53, XC+2.53, c, cc, 17.99, 18, 'deck', G, 'b'); s.rail([(XC-2.53, c-sg*.05), (XC+2.53, c-sg*.05)], 18, 1.05); b(XC-.1, XC+.1, c, cc, 18, 19.8, 'stone')
            for f, e in ((3, 8.6), (4, 6.9), (5, 4.7)):               # מרפסות מדורגות
                b(XC-e, XC+e, c, Yo, f*FL-.32, f*FL, 'brown'); s.rail([(XC-e+.05, c), (XC-e+.05, Yo-sg*.05), (XC+e-.05, Yo-sg*.05), (XC+e-.05, c)], f*FL)
                for k in (-1, 1): 
                    for q in range(3): s.shrub(XC+k*(1.2+q*1.0), Yo-sg*.3, .4, .32, 'T' if 0 else 'W', 70, (.16, .27, .09), f*FL)
            for f in (2, 3, 4, 5): b(XC-.12, XC+.12, c, Yo, f*FL, f*FL+FL-.32, 'stucco')
            z0 = 6 if d == 'w' else 0
            for x in (XC-4.7, XC+4.35): b(x, x+.4, Yo, Yo+sg*.4, z0 if x > XC else 0, 18.45, 'brown')
            b(XC-4.7, XC+4.75, Yo, Yo+sg*.4, 18.45, 18.9); 
            for x in (XC-4.7, XC+4.35, XC-.2): b(x, x+.4, c, Yo, 18.45, 18.9)
        for d, c in (('n', X0), ('s', X1)):
            for ya, yb in ((Y0, 18.1), (18.1, 22.67), (22.67, 25.9), (25.9, 30.45), (30.45, Y1)):
                o = (.17 if d == 's' else -.17) if ya in (18.1, 25.9) else (-1.4 if d == 's' else 1.4) if ya == 22.67 else 0; m = (ya+yb)/2
                e6 = 18 if ya in (Y0, 30.45) else top; a, bb = ya, yb
                if ya == 22.67: s.face(d, c+o, ya, yb, Z, top, [], G, 'louver'); [s.box(min(c, c+o), q, max(c, c+o), q+.01, Z, top, 'stone', G, 'nsbt') for q in (ya, yb)]; continue
                wins = [(m-.55, m+.55, f*FL+1, f*FL+2.1) for f in range(2, 7)] if o else []
                s.face(d, c+o, ya, yb, Z, e6, wins, G)
                if o: [s.box(min(c, c+o), q, max(c, c+o), q+.01, Z, top, 'stone', G, 'nsbt') for q in (ya, yb-.01)]
                elif 1: a2, b2 = (Y0+3.45, 18.1) if ya == Y0 else (30.45, Y1-3.45); s.face(d, c, a2, b2, 18, top, [], G) if b2 > a2 else 0
        s.poly([(X0, Y0+3.45), (X0+3.2, Y0+3.45), (X0+3.2, Y0), (X1-3.2, Y0), (X1-3.2, Y0+3.45), (X1, Y0+3.45), (X1, Y1-3.45), (X1-3.2, Y1-3.45), (X1-3.2, Y1), (X0+3.2, Y1), (X0+3.2, Y1-3.45), (X0, Y1-3.45)], H+.3, 'stucco', G)
        s.box(23.5, 20.5, 31, 28, H+.3, H+2.9, 'stone', G, 'b')
    # ---------- מרפסת הגג של החלק המסחרי
    def terrace(s):
        ar = [(55.58+6.87*math.sin(a), 29.5+6.87*math.cos(a)) for a in np.linspace(math.radians(14.6), math.pi/2, 18)]
        out = [(26.4, 36.2), (57.3, 36.2)]+ar[1:]+[(62.45, 3.8), (39.1, 3.8), (39.1, 12.2), (30.4, 12.2), (30.4, 14.63), (26.4, 14.63)]
        s.poly(out, CEIL+.015, 'soffit', 'R', False); s.prism(out, CEIL+.015, TOP-.2, 'stone', 'R', False, False); s.poly(out, DECK, 'deck', 'R')
        rim = out[:-4]+[(39.1, 12.2)]
        for p, q in zip(rim, rim[1:]): s.bar(p, q, .32, TOP-DECK+.02, DECK-.02, 'stone', 'R')
        line = [(26.4, 36.12), (57.3, 36.12)]+[(x-.08, y-.02) for x, y in ar[1:]]+[(62.37, 3.88), (39.2, 3.88)]; s.rail(line, TOP, .8)
        s.box(39.3, 24.45, 62.2, 24.7, DECK, DECK+1.9, 'stone', 'R', 'b')
        for i, (x, y) in enumerate([(41, 26), (44.5, 26), (48, 26), (51.5, 26), (55, 26), (59.5, 26.2), (61, 10), (61, 16), (61, 21), (43, 23.4), (50, 23.4), (57, 23.4)]):
            s.box(x-.7, y-.35, x+.7, y+.35, DECK, DECK+.55, 'brown', 'R', 'b'); [s.shrub(x+q, y, .45, .75, 'W', 150, (.2, .32, .1), DECK+.5) for q in (-.35, .35)]
            if i % 3 == 0: s.tree(x, y, 3.0, .95, 70+i, z=DECK+.4, g='W')
        for x in (47, 52): s.box(x, 28.8, x+2.2, 29.7, DECK, DECK+.42, 'bench', 'R', 'b'); s.box(x, 30.6, x+2.2, 31.5, DECK, DECK+.42, 'bench', 'R', 'b'); s.box(x+.5, 29.95, x+1.7, 30.4, DECK, DECK+.32, 'soffit', 'R', 'b')
    # ---------- ריהוט החנויות: הצעה בלבד
    def shelf(s, x, y, rot, w, h, tex, wood='oak', n=6, d=.32):   # מדף קיר. גב בנקודה, חזית קדימה (-y)
        M = s.M(x, y, rot)
        for q in (-w/2, w/2-.03): s.lbox(M, q, -d, q+.03, -.002, 0, h, wood)
        s.lbox(M, -w/2+.03, -.02, w/2-.03, -.005, .02, h-.01, wood); st = (h-.1)/n
        for i in range(n+1): s.lbox(M, -w/2+.03, -d, w/2-.03, -.02, .06+i*st, .085+i*st, wood)
        for i in range(n): s.strip(M, -w/2+.05, w/2-.05, -d+.05, .085+i*st, st*.78, tex)
    def lbox(s, M, x0, y0, x1, y1, z0, z1, mat, g='B'):
        v = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]; return s.obj('l', v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, group=g, M=M)
    def strip(s, M, x0, x1, y, z, h, tex):
        o = random.random(); L = (x1-x0)/(1.6 if tex == 'books' else 4.4); k = lambda u, v: (u+o, v); s.obj('st', [(x0, y, z), (x1, y, z), (x1, y, z+h), (x0, y, z+h), (x0, y+.2, z+h*.97), (x1, y+.2, z+h*.97)], [(0, 1, 2, 3), (3, 2, 5, 4)], tex, uvs=[k(0, 0), k(L, 0), k(L, 1), k(0, 1), k(0, .3), k(L, .3), k(L, .34), k(0, .34)], group='B', M=M)
    def gondola(s, x, y, w, tex='goods'):
        for r in (0, math.pi): s.shelf(x, y, r, w, 1.55, tex, 'steel', 4, .42)
    def counter(s, x, y, rot, w):
        M = s.M(x, y, rot); s.lbox(M, -w/2, -.6, w/2, 0, .08, .92, 'oak'); s.lbox(M, -w/2+.05, -.55, w/2-.05, -.05, 0, .08, 'dark'); s.rbox(w+.08, .72, .045, (0, -.31, .92), 'counter', M, .008, seg=1)
    def mdl(s, n, x, y, rot=0, z=0, keep=1):
        L = s.model(n, s.M(x, y, rot, z))
        for o in L if keep < 1 else []: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = keep; s.apply(o)
    def furnish(s):
        # 1: ספרים
        for i in range(6): s.shelf(46+i*1.8, 4.27, 0, 1.78, 2.6, 'books'); s.shelf(46+i*1.8, 9.24, math.pi, 1.78, 2.6, 'books') if i != 3 else 0
        for i in range(2): s.shelf(44.71, 5.6+i*1.8, -math.pi/2+math.pi, 1.78, 2.6, 'books')
        for x in (48.4, 52): s.rbox(1.9, .95, .05, (0, 0, .74), 'oak', s.M(x, 6.75), .01); [s.rbox(.06, .8, .74, (q, 0, 0), 'oak', s.M(x, 6.75), .005) for q in (-.8, .8)]; [s.lbox(s.M(x-.7+k*.36, 6.6, .06*(k % 3-1)), -.12, -.17, .12, .17, .79, .79+.03*(1+(k*7) % 4), 'book%d' % (1+k % 5)) for k in range(5)]
        s.counter(55.3, 5.4, math.pi, 1.8)
        # 2: כלי בית ומתנות
        for x in (46.5, 48.2, 49.9, 53.4, 55.1): s.mdl('shelf.display-oak', x, 9.6, 0); [s.mdl(random.choice(['decor.vase-ceramic', 'decor.vase-tall']), x+q, 9.6, 0, z, .35) for q, z in ((-.28, .47), (.22, .47), (.0, .97))]
        for x in (41, 43): s.shelf(x, 10.81, 0, 1.9, 2.4, 'goods', n=5)
        for x in (46.8, 50.2): s.rbox(1.6, .9, .05, (0, 0, .8), 'oak', s.M(x, 12.2), .01); [s.rbox(.05, .05, .8, (a, b, 0), 'oak', s.M(x, 12.2), .004) for a in (-.72, .72) for b in (-.38, .38)]; [s.mdl(random.choice(['decor.vase-ceramic', 'decor.vase-tall', 'plant.table']), x+q, 12.2+.1*(-1)**k, k, .85, .4) for k, q in enumerate((-.5, -.1, .35, .6))]
        s.counter(41.7, 13.1, math.pi/2, 2.0)
        for x in (42.6, 44.5, 47.6, 49.4, 53.6, 55.4): s.shelf(x, 14.44, math.pi, 1.75, 2.0, 'goods', n=4)
        # 3 ו-4: מכולת
        for x in (42.3, 44.4+.05, 47.1, 49.2, 53.3): s.shelf(x, 14.56, 0, 2.05, 2.3, 'goods', 'steel', 5, .45)
        for x in (42.4, 46.2, 50.0): s.gondola(x, 17.35, 3.0)
        for y in (16.6, 18.7, 20.8): s.shelf(32.66, y, math.pi/2, 2.0, 2.3, 'goods', 'steel', 5, .45)
        for x in (41.5, 43.6, 47.6, 49.7, 51.8): s.shelf(x, 24.04, math.pi, 2.05, 2.3, 'goods', 'steel', 5, .45)
        for x in (43.0, 47.4): s.gondola(x, 21.7, 3.0)
        s.counter(54.8, 19.48, math.pi, 1.9) if 0 else s.counter(54.8, 18.75, 0, 1.9); s.counter(55.0, 23.3, 0, 1.9)
        # 5: מאפייה ובית קפה בפינה
        s.counter(43.6, 27.0, 0, 5.4); s.counter(41.0, 28.4, math.pi/2, 0.02) if 0 else None
        for i in range(3): s.shelf(41.8+i*1.8, 24.36, 0, 1.78, 2.3, 'goods', n=5)
        for k, (x, y) in enumerate([(48.6, 27.2), (54.6, 26.6), (48.4, 31.3), (54.4, 30.6), (49.4, 34.2), (42.4, 31.6), (43.4, 34.2), (53.2, 33.4)]):
            s.mdl('table.cafe-round', x, y); 
            for a in range(3 if k % 2 else 2): t = a*2*math.pi/(3 if k % 2 else 2)+k*.7; s.chair(s.M(x+.7*math.cos(t), y-.7*math.sin(t), t-math.pi/2))
        for x, y in ((50.8, 28.2), (40.2, 35.0), (56.2, 25.1), (50.9, 35.1)): s.mdl('plant.floor-tall', x, y, x, 0, .4)
        for x in (41.8, 43.6, 45.4): s.mdl('light.pendant-modern', x, 27.3, 0, 2.05, .4); s.box(x-.004, 27.296, x+.004, 27.304, 2.95, CEIL, 'bar', 'K', 'bt')
        # 6: אולם תצוגה לרהיטים
        def rug(x, y, w, d): s.rbox(w, d, .014, (0, 0, 0), 'rug', s.M(x, y), .006, seg=1)
        rug(29.6, 32.6, 3, 2.4); s.sofa(2.2, s.M(29.6, 34.2, math.pi)); s.mdl('table.coffee-round', 29.6, 32.3); s.mdl('chair.lounge-midcentury', 28.3, 31.1, -.6+math.pi, 0, .5); s.mdl('plant.floor-tall', 27.3, 34.9, 1, 0, .4)
        rug(35.8, 32.6, 3.2, 2.4); s.rbox(2, .95, .05, (0, 0, .71), 'oak', s.M(35.8, 32.6), .012); [s.rbox(.07, .07, .71, (a, b, 0), 'oak', s.M(35.8, 32.6), .006) for a in (-.9, .9) for b in (-.4, .4)]
        for q in (-.55, .55): s.mdl('chair.dining', 35.8+q, 31.9, math.pi, 0, .5); s.mdl('chair.dining', 35.8+q, 33.3, 0, 0, .5)
        s.mdl('cabinet.wood-modern', 25.0, 28.6, math.pi*0, 0, .4); s.mdl('chair.arm-modern', 24.8, 32.3, math.pi/2, 0, .5); s.mdl('plant.floor-02', 24, 33, 0, 0, .4); s.mdl('sofa.two-seat', 33.4, 26.5, 0, 0); s.mdl('table.side-tall', 34.8, 26.4); s.counter(29, 27.0, 0, 1.8)
    def build(s): s.ground(); s.street(); s.tower(); s.terrace(); s.furnish()
    def light(s):
        sc = s.sc; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .8, 1, 1); bg.inputs[1].default_value = .85
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = 4.6; l.angle = .012; l.color = (1, .88, .72); o = bpy.data.objects.new('sun', l); o.rotation_euler = V((-.42, .62, -.66)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
        for x, y, z, ln, e in s.lights:
            l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = ln; l.size_y = .25; l.energy = e*2.6; l.color = (1, .95, .87); o = bpy.data.objects.new('a', l); o.location = s.P(x, y, z); o.visible_camera = o.visible_glossy = False; sc.collection.objects.link(o)
    def plan(s):
        t = lambda p: [[round(x-OX, 3), round(y-OY, 3)] for x, y in p]; q = lambda x, y: [round(x-OX, 3), round(y-OY, 3)]
        area = lambda p: round(abs(.5*sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1]))))
        info = {'חנות 1': dict(label=(51.5, 6.8), sign=(59, 6.7), path=[(64.5, 9.2), (61, 6.75), (58.2, 6.68), (54.6, 7.6)], to=(46, 6.4)),
                'חנות 2': dict(label=(50, 12), sign=(59, 11.7), path=[(64.5, 14.8), (61, 11.8), (58.2, 11.72), (55, 13)], to=(45, 11.6)),
                'חנות 3': dict(label=(48, 16.6), sign=(59, 16.8), path=[(64.5, 20.0), (61, 16.85), (58.2, 16.78), (55.4, 16.4)], to=(44, 15.9)),
                'חנות 4': dict(label=(48, 21.8), sign=(59, 21.9), path=[(64.5, 25.0), (61, 21.95), (58.2, 21.9), (55.2, 21.2)], to=(42, 20.3)),
                'חנות 5': dict(label=(48, 30), sign=(57.6, 35.2), path=[(52.6, 41), (49.6, 38.2), (48.67, 36), (47.4, 33), (47.0, 29.6)], to=(55, 28.0)),
                'חנות 6': dict(label=(31.6, 31.6), sign=(36.1, 37), path=[(39.8, 41), (36.8, 38.4), (36.12, 36.3), (36.0, 35.2), (34.4, 33.9), (32.6, 32.8)], to=(28, 31.2))}
        rooms = [dict(name='הרחוב', out=1, dims='', poly=t([(4, 36.1), (51.3, 36.1)]+s.arc(CR-.1, .05, math.radians(82), 10)+[(58.15, 30), (62.4, 30), (62.4, 4), (76, 4), (76, 41), (76, 51), (4, 51)]), label=q(62, 44), view=[q(66.5, 45), q(49, 31)], exposure=.85),
                 dict(name='הסטיו', out=1, dims='', poly=t([(58.45, 4), (62.4, 4), (62.4, 30), (58.45, 30)]), label=q(60.2, 26), view=[q(60.2, 31.4), q(59.4, 10)], exposure=1.15)]
        for n, p in UNITS: i = info[n]; rooms.append(dict(name=n, dims=f'כ-{area(p)} מ"ר', poly=t(p), label=q(*i['label']), sign=q(*i['sign']), view=[q(*i['path'][-1]), q(*i['to'])], path=[q(*k) for k in i['path']], exposure=.8))
        for (n, p), v in zip(MAMAD, (((38.4, 21.8), (36.4, 18.8)), ((38.4, 26.6), (36.4, 29.6)))): rooms.append(dict(name=n, dims=f'כ-{area(p)} מ"ר', poly=t(p), label=q((p[0][0]+p[1][0])/2, (p[0][1]+p[2][1])/2), view=[q(*v[0]), q(*v[1])], exposure=1.05))
        rooms.append(dict(name='מסדרון אחורי', dims='', poly=t(BACK), label=q(33.8, 25.05), view=[q(38.7, 25.1), q(32, 25)], exposure=1.1))
        pas = [(35.6, 21.3, 36.05, 22.0), (37.85, 22.1, 38.55, 22.65), (37.85, 24.0, 38.55, 26.3), (35.6, 26.4, 36.05, 27.1)]+[(57.9, a+(b-a)/3, 58.6, b-(b-a)/3) for a, b in SB]+[(a+(b-a)/3, 35.7, b-(b-a)/3, 36.4) for i, (a, b) in enumerate(WB) if i in WDOOR]
        r = lambda k: [round(k[0]-OX, 3), round(k[1]-OY, 3), round(k[2]-OX, 3), round(k[3]-OY, 3)]
        return dict(kind='shop', height=CEIL, core=r((26.4, 3.9, 62.4, 36.2)), rooms=rooms, walls=[r(w) for w in W], passages=[r(p) for p in pas])
