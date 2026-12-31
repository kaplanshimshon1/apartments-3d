# שמיים, דשא, אדמה, עלים וקליפה. python tools/hood/nature.py <aframe-enviropacks/asset> <ez-tree/src> <פלט>
import sys, numpy as np
from PIL import Image, ImageFilter
A, E, O = sys.argv[1:4]
F = lambda im: np.asarray(im, float)/255
I = lambda a: Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8'))
# --- שמיים: צילום 360, בלי חוטי החשמל, העצים והבתים שבאופק
s = Image.open(f'{A}/backstops/abandoned_tank_farm_02.jpg').convert('RGB'); W, H = 4096, 1024; s = s.crop((0, 0, s.width, s.height//2)).resize((W, H), Image.LANCZOS)
def wrap(im, f, p=64): a = np.asarray(im); return np.asarray(f(Image.fromarray(np.concatenate([a[:, -p:], a, a[:, :p]], 1))))[:, p:-p]
c = Image.fromarray(wrap(s, lambda i: i.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.MinFilter(13)))); a, cl = F(s), F(c); d = (cl-a).max(-1)
big = F(Image.fromarray(wrap(s, lambda i: i.filter(ImageFilter.GaussianBlur(3)))))
yy = np.arange(H)[:, None]/H; dark = (a[..., 2] < .60+.13*yy) | (a[..., 2] < a[..., 0]+.0) & (a[..., 2] < .85); dark &= yy > .55; wire = (d > .035) & (yy > .12); m = (dark | wire)
m[int(.955*H):] = True
M = Image.fromarray((m*255).astype('uint8')); M = wrap(M, lambda i: i.filter(ImageFilter.MaxFilter(9))) > 0
low = wrap(Image.fromarray((((dark)*255).astype('uint8'))), lambda i: i.filter(ImageFilter.MaxFilter(21))) > 0; M |= low
w = (~M).astype(float); col = a*w[..., None]; lv = [(col, w)]
while lv[-1][0].shape[0] > 4: x, q = lv[-1]; lv.append((x.reshape(x.shape[0]//2, 2, x.shape[1]//2, 2, 3).mean((1, 3)), q.reshape(q.shape[0]//2, 2, q.shape[1]//2, 2).mean((1, 3))))
r = lv[-1][0]/np.maximum(lv[-1][1], 1e-6)[..., None]
for x, q in lv[-2::-1]:
    h, k = q.shape; u = np.stack([np.asarray(Image.fromarray(np.concatenate([r[:, -2:, i], r[:, :, i], r[:, :2, i]], 1).astype('float32')).resize((k+8, h), Image.BICUBIC))[:, 4:-4] for i in range(3)], -1); t = np.clip(q*1.0, 0, 1)[..., None]; r = np.where(t > .01, x/np.maximum(q, 1e-6)[..., None]*t+u*(1-t), u)
soft = F(Image.fromarray((M*255).astype('uint8')).filter(ImageFilter.GaussianBlur(4)))[..., None]; r = a*(1-soft)+r*soft
hz = np.array([.80, .855, .90]); k = np.clip((yy-.80)/.2, 0, 1)[..., None]**1.5; r = r*(1-k*.85)+hz*k*.85   # אובך אופק
g = r.mean(-1, keepdims=True); r = g+(r-g)*1.12; I(r).save(f'{O}/sky.webp', quality=88, method=6)
sun = np.unravel_index(np.argmax(np.asarray(I(a[200:800]).convert('L').filter(ImageFilter.GaussianBlur(20)))), (600, W)); print('sun u,elev', sun[1]/W, 90-(sun[0]+200)/H*90, 'horizon', r[-3].mean(0))
# --- דשא ואדמה, צילום עם גבעולים נוספים בקנה מידה קרוב
def blur(a, r):
    f = np.fft.fft2(a, axes=(0, 1)); y = np.fft.fftfreq(a.shape[0])[:, None]; x = np.fft.fftfreq(a.shape[1])[None]; k = np.exp(-2*(np.pi*r)**2*(x*x+y*y)); return np.fft.ifft2(f*k[..., None], axes=(0, 1)).real
for n, t, q in (('grass', (.36, .44, .20), 82), ('dirt', (.42, .33, .25), 80)):
    x = F(Image.open(f'{E}/app/public/{n}{"_color" if n == "dirt" else ""}.jpg').convert('RGB')); x = x/np.clip(blur(x, 90), .02, None); l = x.mean(-1, keepdims=True); x = l+(x-l)*.8; I((1+(x-1)*.8)*np.array(t)).save(f'{O}/{n}.webp', quality=q, method=6)
# --- עלים: ארבעה ענפים בגיליון אחד, הצבע נמרח מעבר לקצוות כדי שלא יהיה שוליים
S = 512; at = np.zeros((2*S, 2*S, 4))
for i, n in enumerate(('ash', 'oak', 'pine', 'aspen')):
    im = Image.open(f'{E}/lib/assets/leaves/{n}_color.png').convert('RGBA'); bb = im.getchannel('A').getbbox(); print(n, bb); z = np.asarray(im.resize((S, S), Image.LANCZOS), float)/255
    al = z[..., 3]; c = z[..., :3]*al[..., None]; r = np.zeros_like(c); q = np.zeros((S, S)); 
    for rad in (0, 2, 5, 12, 40):
        b, bw = (c, al) if not rad else (blur(c, rad).clip(0), blur(al[..., None], rad)[..., 0].clip(0)); t = np.clip(bw*(4 if rad else 1), 0, 1)*(1-q); r += b/np.maximum(bw, 1e-4)[..., None]*t[..., None]; q += t
    r += (c.sum((0, 1))/al.sum())*(1-q)[..., None]
    if n == 'aspen': l = r.mean(-1, keepdims=True); r = l*np.array([1.25, .62, .42])*1.0+(r-l)*.15
    at[(i//2)*S:(i//2+1)*S, (i % 2)*S:(i % 2+1)*S] = np.concatenate([r, al[..., None]], -1)
Image.fromarray((np.clip(at, 0, 1)*255).astype('uint8'), 'RGBA').save(f'{O}/leaves.webp', quality=86, method=6, exact=True)
Image.open(f'{E}/lib/assets/bark/willow_color_1k.jpg').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{O}/bark.webp', quality=80, method=6)
