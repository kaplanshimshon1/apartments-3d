# שלב 2: מכין טקסטורות. python tools/textures.py <תיקיית glb של Poly Haven> <out>
import sys, json, struct, io, os
import numpy as np
from PIL import Image, ImageFilter
G, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True)
def maps(n):
    b = open(f'{G}/{n}.glb', 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+l]); o = 20+l+8
    def im(t):
        v = j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]; s = o+v.get('byteOffset', 0)
        return Image.open(io.BytesIO(b[s:s+v['byteLength']])).convert('RGB')
    m = j['materials'][0]; p = m['pbrMetallicRoughness']
    return im(p['baseColorTexture']), im(m['normalTexture']), im(p['metallicRoughnessTexture'])
def tint(im, rgb, contrast=1.0):  # שומר על המרקם ומחליף את הגוון הממוצע
    a = np.asarray(im, float)/255; g = a/a.mean((0, 1)); g = 1+(g-1)*contrast
    return Image.fromarray((np.clip(g*np.array(rgb)/255, 0, 1)*255).astype('uint8'))
def save(im, n): im.resize((im.width//2*2, im.height//2*2)).save(f'{O}/{n}.png')
c, n, r = maps('wall.oak'); save(tint(c, (200, 154, 104), 1), 'oak'); save(n, 'oak_n'); save(tint(c, (150, 108, 70), .9), 'oakdark')
c, n, r = maps('fabric.linen'); save(n, 'linen_n')
for k, v in dict(sofa=(205, 192, 172), cushion=(78, 118, 148), linen=(240, 236, 228), bedA=(112, 146, 170), bedB=(208, 160, 92), bedC=(134, 160, 124), chairfab=(112, 142, 134), clay=(190, 108, 74), curtain=(240, 235, 225)).items(): save(tint(c, v), k)
c, n, r = maps('floor.carpet-wool'); save(tint(c, (198, 178, 148), 1), 'rug'); save(n, 'rug_n')
c, n, r = maps('wall.plaster-white'); save(n, 'plaster_n')
# --- אריחי פורצלן: עננות רכה, ורידים עדינים, רובה דקה
rng = np.random.default_rng(4)
def cloud(N, beta):
    f = np.fft.fftfreq(N); k = np.sqrt(f[:, None]**2+f[None]**2); k[0, 0] = 1
    x = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N)))/k**beta).real; x -= x.mean(); return x/x.std()
def tiles(name, N, nx, ny, rgb, amp, vein, grout, gpx, bump=2):
    img = np.zeros((N, N, 3)); mask = np.ones((N, N)); tw, th = N//nx, N//ny; big = [cloud(N, 1.5), cloud(N, 1.1), cloud(N, 1.7)]
    for i in range(nx):
        for j in range(ny):
            ox, oy = rng.integers(0, N, 2); A = [np.roll(b, (oy, ox), (0, 1))[:th, :tw] for b in big]
            v = np.exp(-(np.abs(A[2]+.25*A[1])/.035)); t = 1+amp*A[0]+amp*.35*A[1]-vein*v+rng.normal()*.006
            warm = np.stack([t*(1+.006*A[0]), t, t*(1-.008*A[0])], -1); img[j*th:(j+1)*th, i*tw:(i+1)*tw] = warm*np.array(rgb)/255
    for i in range(nx+1): x = i*tw; mask[:, max(0, x-gpx):x+gpx] = 0
    for j in range(ny+1): y = j*th; mask[max(0, y-gpx):y+gpx, :] = 0
    m = mask[..., None]; img = img*m+np.array(grout)/255*(1-m)
    Image.fromarray((np.clip(img, 0, 1)*255).astype('uint8')).save(f'{O}/{name}.png')
    h = np.asarray(Image.fromarray((mask*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6)), float)/255*bump
    gx = (np.roll(h, 1, 1)-np.roll(h, -1, 1)); gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0)); nn = np.stack([gx, gy, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    Image.fromarray(((nn*.5+.5)*255).astype('uint8')).save(f'{O}/{name}_n.png')
tiles('floor', 2048, 2, 2, (214, 203, 186), .022, .05, (178, 168, 152), 2)
tiles('wetfloor', 1024, 2, 2, (188, 180, 168), .03, .05, (150, 143, 132), 2)
tiles('wettile', 1024, 1, 4, (238, 232, 221), .014, .07, (205, 198, 186), 1)
tiles('outfloor', 1024, 2, 2, (200, 186, 163), .024, .04, (150, 138, 120), 3)
s = np.clip(.93+.012*cloud(512, 1.2)+.02*(rng.random((512, 512)) > .985), 0, 1); Image.fromarray((np.stack([s, s*.985, s*.955], -1)*255).astype('uint8')).save(f'{O}/counter.png')

# --- תמונות: נופים מופשטים בשכבות
def art(name, w, h, pal, seed):
    g = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w]/h; c = [np.array([int(p[i:i+2], 16) for i in (0, 2, 4)])/255 for p in pal]
    img = c[0]*(1-y[..., None])+c[1]*y[..., None]; n = cloud(max(w, h), 1.3)[:h, :w]
    for i, col in enumerate(c[2:]):
        a, b, f = g.uniform(.03, .1), g.uniform(0, 6), g.uniform(1.5, 4); line = .42+.13*i+a*np.sin(x*f+b)+a*.4*np.sin(x*f*2.7+b*2)
        m = np.clip((y-line)*60, 0, 1)[..., None]; shade = 1+.05*n[..., None]+.25*np.clip(y-line, 0, 1)[..., None]; img = img*(1-m)+np.clip(col*shade, 0, 1)*m
    img = img*(1+.015*n[..., None]); p = int(.07*min(w, h)); f = np.ones((h, w, 1)); f[:p] = f[-p:] = 0; f[:, :p] = f[:, -p:] = 0; img = img*f+.95*(1-f)
    Image.fromarray((np.clip(img, 0, 1)*255).astype('uint8')).save(f'{O}/{name}.png')
art('art1', 1024, 640, ['f3e3c8', 'eec9a0', 'c9d3d3', '8fb0bd', '54829a', 'd8a262', 'a9703f'], 2)
art('art2', 512, 720, ['f1ead8', 'e9d2b0', 'cfd9c9', '8ea98d', '5f8068', 'c98f55'], 5)
art('art3', 512, 720, ['e9eef0', 'd5e0e4', 'a9c3cf', '6b95ab', '3d6780', 'd9b07a'], 9)
