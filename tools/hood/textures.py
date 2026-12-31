# חומרי השכונה: צילומי CC0 (Poly Haven) שנחתכים לאבנים, מרצפות ואספלט. python tools/hood/textures.py <תיקיית צילומים> <פלט>
import sys, os, numpy as np
from PIL import Image, ImageFilter
A, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True); R = np.random.default_rng(3)
def photo(p, n=2048): return np.asarray(Image.open(f'{A}/{p}').convert('RGB').resize((n, n), Image.LANCZOS), float)/255
def blur(a, r):   # טשטוש מחזורי
    f = np.fft.fft2(a, axes=(0, 1)); y = np.fft.fftfreq(a.shape[0])[:, None]; x = np.fft.fftfreq(a.shape[1])[None]; k = np.exp(-2*(np.pi*r)**2*(x*x+y*y)); k = k[..., None] if a.ndim == 3 else k; return np.fft.ifft2(f*k, axes=(0, 1)).real
def cloud(h, w, b, s=0):
    r = np.random.default_rng(s); y = np.fft.fftfreq(h)[:, None]*h; x = np.fft.fftfreq(w)[None]*w; k = np.sqrt(x*x+y*y); k[0, 0] = 1; q = np.fft.ifft2(np.fft.fft2(r.normal(size=(h, w)))/k**b).real; q -= q.mean(); return q/q.std()
lum = lambda a: a@np.array([.3, .59, .11])
def flat(a, r=60): g = a/np.clip(blur(a, r), .05, None); return g   # בלי הכתמים הגדולים, רק המרקם
def save(a, n, q=84): Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8')).save(f'{O}/{n}.webp', quality=q, method=6)
def normal(h, n, k):
    gx = (np.roll(h, 1, 1)-np.roll(h, -1, 1))*k; gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; L = np.sqrt(gx*gx+gy*gy+1); save(np.stack([gx/L, gy/L, 1/L], -1)*.5+.5, n+'_n', 74)
sand = photo('sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg'); sandL = lum(flat(sand, 50)); sandC = flat(sand, 50)/sandL[..., None]
rock = photo('rock_05_2k_jpg/rock_05_diff_2k.jpg'); rockL = lum(flat(rock, 40))
def blocks(name, W, H, courses, lens, cols, joint, amp, bump, var, bulge=0, q=84, zoom=1., edge=3.):
    img = np.zeros((H, W, 3)); hgt = np.zeros((H, W)); y0 = 0
    hs = np.array(courses, float); ys = np.round(np.concatenate([[0], np.cumsum(hs)/hs.sum()])*H).astype(int)
    for r in range(len(hs)):
        y0, y1 = ys[r], ys[r+1]; xs = [0]
        while xs[-1] < W-lens[0]*.6: xs.append(xs[-1]+R.uniform(*lens))
        xs = np.array(xs[:-1]+[W]) if W-xs[-1] < lens[0]*.8 else np.array(xs+[W]); xs = np.round(xs).astype(int); off = int(R.integers(0, W))
        for a, b in zip(xs[:-1], xs[1:]):
            h, w = y1-y0, b-a; sy, sx = R.integers(0, 2048, 2); yy = (np.arange(h)*zoom+sy).astype(int) % 2048; xx = (np.arange(w)*zoom+sx).astype(int) % 2048
            if R.random() < .5: xx = xx[::-1]
            if R.random() < .5: yy = yy[::-1]
            d = sandL[np.ix_(yy, xx)]; c = np.array(cols[R.choice(len(cols))])/255*(1+var*R.normal()); u = np.minimum(np.arange(w)+.5, w-np.arange(w)-.5)[None]+R.normal(size=(1, w)).cumsum(1)*0; v = np.minimum(np.arange(h)+.5, h-np.arange(h)-.5)[:, None]
            e = np.minimum(u, v)-joint/2+(d-1)*edge; m = np.clip(e/2, 0, 1); t = c*(1+amp*(d-1))[..., None]*(1+.5*(sandC[np.ix_(yy, xx)]-1)); g = .35+.65*np.clip(e/7, 0, 1)
            col = t*m[..., None]*(.86+.14*np.clip(e/6, 0, 1))[..., None]+np.array([.66, .61, .55])*(1-m[..., None])*.86; ix = (np.arange(a, b)+off) % W
            img[y0:y1][:, ix] = col; hgt[y0:y1][:, ix] = m*3+m*(d-1)*bump+bulge*np.clip(e/14, 0, 1)**.6
    save(img, name, q); normal(hgt, name, .5)
C1 = [(226, 213, 196)]*4+[(219, 205, 188)]*2+[(231, 218, 203)]*2+[(214, 203, 190), (224, 206, 187)]
blocks('stone', 2048, 1024, [1]*8, (260, 560), C1, 3, .95, 7, .018, zoom=1.3)                              # 4.8 על 2.4 מ'
blocks('fence', 1536, 768, [1, 1.25, .9, 1.1], (150, 380), [(221, 206, 186), (210, 194, 173), (228, 214, 196), (203, 190, 172)], 6, 1.5, 26, .035, bulge=5, zoom=1.5, edge=9)   # 1.8 על .9 מ'
blocks('coping', 1024, 256, [1], (330, 520), [(226, 214, 198)], 4, .8, 5, .015)
def pavers(name, N, nx, ny, cols, var, jc, bond=.5, amp=.55, j=3):
    img = np.zeros((N, N, 3)); h = np.zeros((N, N)); ys = np.round(np.linspace(0, N, ny+1)).astype(int); xs = np.round(np.linspace(0, N, nx+1)).astype(int); st = cloud(N, N, 1.2, 8)
    for r in range(ny):
        off = int((r % 2)*bond*N/nx)
        for c in range(nx):
            y0, y1, x0, x1 = ys[r], ys[r+1], xs[c], xs[c+1]; H, W = y1-y0, x1-x0; sy, sx = R.integers(0, 2048-H, 1)[0], R.integers(0, 2048-W, 1)[0]; d = rockL[sy:sy+H, sx:sx+W]
            u = np.minimum(np.arange(W)+.5, W-np.arange(W)-.5)[None]; v = np.minimum(np.arange(H)+.5, H-np.arange(H)-.5)[:, None]; e = np.minimum(u, v)-j/2; m = np.clip(e/1.5, 0, 1); k = np.array(cols[R.choice(len(cols))])/255*(1+var*R.normal())
            ix = (np.arange(x0, x1)+off) % N; img[y0:y1][:, ix] = (k*(1+amp*(d-1))[..., None]*(.8+.2*np.clip(e/5, 0, 1))[..., None])*m[..., None]+np.array(jc)/255*(1-m[..., None]); h[y0:y1][:, ix] = m*2.5+m*(d-1)*4+np.clip(e/5, 0, 1)*1.5
    save(img*(1+.05*st)[..., None], name); normal(h, name, .5)
pavers('pave', 1024, 10, 20, [(186, 174, 163), (177, 166, 157), (193, 180, 167), (169, 159, 152), (190, 171, 157)], .03, (112, 104, 97))      # 2 מ', מרצפות 10 על 20
pavers('brick', 1024, 10, 20, [(151, 146, 141), (142, 138, 134), (160, 153, 146), (134, 131, 129)], .03, (92, 88, 84))
pavers('cycle', 1024, 10, 20, [(171, 104, 84), (160, 95, 77), (181, 113, 91), (150, 90, 75)], .035, (110, 80, 68))
pavers('deck', 1024, 4, 4, [(181, 156, 134), (176, 151, 130), (186, 161, 139)], .012, (120, 104, 90), 0, .35)       # 2.4 מ'
# אספלט: חצץ דק מצילום הסלע, כתמים ותיקוני סלילה
N = 1024; f = np.asarray(Image.fromarray((np.clip(rockL/2, 0, 1)*255).astype('uint8')).resize((N//2, N//2), Image.LANCZOS), float)/127.5; f = np.tile(f, (2, 2)); sp = R.normal(size=(N, N)); sp = blur(sp, .7); sp /= sp.std(); sp2 = blur(R.normal(size=(N, N)), 1.3); sp2 /= sp2.std()
a = 1+.35*(f-1)+.10*sp+.10*np.clip(sp2-1.1, 0, 2)+.035*cloud(N, N, 1.1, 2); save(np.array([98, 97, 99])[None, None]/255*a[..., None], 'asphalt'); normal(sp*1.1+sp2*1.2+(f-1)*3, 'asphalt', .5)
# גג: יריעה בהירה מלוכלכת, וטיח
a = 1+.25*(f-1)+.05*cloud(N, N, 1.5, 5)+.02*sp; save(np.array([214, 210, 203])[None, None]/255*a[..., None], 'roof', 78)
a = 1+.18*(sandL[::2, ::2]-1)+.015*sp; save(np.array([255, 255, 255])[None, None]/255*.86*a[..., None], 'plaster', 78); normal((sandL[::2, ::2]-1)*6+sp*.4, 'plaster', .5)
# אדמה חרושה, עשב מצילום
g = photo('forrest_ground_03_2k_jpg/forrest_ground_03_diff_2k.jpg', 1024); gl = lum(flat(g, 90)); save(np.clip(gl[..., None]*.55*(1+.4*(flat(g, 90)/gl[..., None]-1)), 0, 1), 'soil', 80)
g = photo('aerial_grass_rock_2k_jpg/aerial_grass_rock_diff_2k.jpg', 1024); gl = lum(flat(g, 60)); save(np.clip(gl[..., None]*.55*(1+.5*(flat(g, 60)/gl[..., None]-1)), 0, 1), 'meadow', 80)
g = photo('bark_brown_02_2k_jpg/bark_brown_02_diff_2k.jpg', 512); save(np.clip(lum(flat(g, 60))[..., None]*np.array([.40, .34, .28]), 0, 1), 'bark', 78)
