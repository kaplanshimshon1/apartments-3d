# חומרי החוץ של החלק המסחרי. python tools/shop/textures.py <out>
import sys, numpy as np
from PIL import Image, ImageFilter
O = sys.argv[1]; rng = np.random.default_rng(7)
def cloud(N, beta):
    f = np.fft.fftfreq(N); k = np.sqrt(f[:, None]**2+f[None]**2); k[0, 0] = 1
    x = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N)))/k**beta).real; x -= x.mean(); return x/x.std()
def save(a, n): Image.fromarray((np.clip(a, 0, 1)*255).astype('uint8')).save(f'{O}/{n}.png')
def normal(h, n, k):
    gx = (np.roll(h, 1, 1)-np.roll(h, -1, 1))*k; gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; z = np.ones_like(h); L = np.sqrt(gx*gx+gy*gy+1); save(np.stack([gx/L, gy/L, z/L], -1)*.5+.5, n)
def courses(name, N, rows, cols, rgb, amp, grout, dark, bump, stagger=True, fine=.02):
    img = np.zeros((N, N, 3)); h = np.ones((N, N)); base = np.array(rgb)/255; c1, c2 = cloud(N, 1.4), cloud(N, .7); rh = N//rows
    for r in range(rows):
        off = int(rng.integers(0, N)) if stagger else 0; n = cols; cw = N//n
        for c in range(n):
            xs = (np.arange(cw)+off+c*cw) % N; t = 1+amp*rng.normal(); w = 1+.012*rng.normal(size=3)
            sx, sy = rng.integers(0, N, 2); q = np.ix_((np.arange(rh)+sy) % N, (np.arange(cw)+sx) % N)
            img[np.ix_(np.arange(r*rh, (r+1)*rh), xs)] = (base*t*w)[None, None]*(1+fine*1.6*c1[q]+fine*c2[q])[..., None]
            g = grout[1]; h[np.ix_(np.arange(r*rh, (r+1)*rh), xs[:g])] = 0
        h[r*rh:r*rh+grout[0]] = 0
    m = np.asarray(Image.fromarray((h*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)), float)/255
    img = img*(dark+(1-dark)*m)[..., None]; save(img, name); normal(m*bump+.05*c2, name+'_n', 1)
courses('stone', 1536, 8, 2, (222, 210, 192), .022, (6, 2), .62, 2)      # 3 מ', נדבכים של 37.5 ס"מ
courses('pave', 1024, 16, 8, (190, 178, 163), .06, (3, 3), .7, 1.4, fine=.03)   # 3.2 מ'
courses('deck', 1024, 5, 5, (205, 194, 176), .03, (3, 3), .7, 1.4, stagger=False)
a = cloud(1024, .35)*.05+cloud(1024, 1.3)*.03; save((np.array([84, 84, 88])/255)[None, None]*(1+a[..., None]), 'asphalt')
g = cloud(1024, .5)*.12+cloud(1024, 1.4)*.1; save(np.array([118, 132, 74])[None, None]/255*(1+g[..., None]*np.array([1, .8, .7])), 'grass')
def rows(name, W, H, pal, wmin, wmax, hmin, seed):   # שורת ספרים או קופסאות על מדף, בלי כיתוב
    r = np.random.default_rng(seed); img = np.full((H, W, 3), .13); x = 0
    while x < W:
        w = int(r.integers(wmin, wmax)); n = int(r.integers(1, 5)); c = pal[r.integers(len(pal))]; col = np.array([int(c[i:i+2], 16) for i in (0, 2, 4)])/255; hh = int(H*r.uniform(hmin, 1)); band = r.uniform(.12, .3)
        for _ in range(n):
            e = min(W, x+w); 
            if x >= W: break
            u = np.linspace(-1, 1, w)[:e-x]; s = (1-.45*np.abs(u)**4)[None, :, None]*r.uniform(.93, 1.05); img[H-hh:, x:e] = col*s
            b0 = H-int(hh*(1-band)); img[b0:b0+max(2, H//40), x:e] = np.array([.78, .64, .36])*s if name == 'books' else col*s*1.35; b1 = H-int(hh*band); img[b1:b1+max(2, H//40), x:e] = np.array([.78, .64, .36])*s if name == 'books' else col*s*.75
            x = e
    save(img, name)
rows('books', 2048, 256, ['6b2025', '1d3358', '1f4a34', '5c3a1e', '2a2a2d', '7a5a2c', '43244a'], 34, 62, .8, 3)
rows('goods', 4096, 256, ['cdb58c', 'd8d3c6', 'aebaae', 'b98f72', 'e2dccf', '9aa9b3', 'a9756a', 'c9ae78', 'c2a27c'], 90, 230, .55, 5)
