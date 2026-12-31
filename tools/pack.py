# שלב 5א: מפות האור (npy) -> WebP. python tools/pack.py <bake dir> <out dir>
import sys, numpy as np
from PIL import Image
I, O = sys.argv[1:3]; R = 4.0
def shift(a, dy, dx): return np.roll(a, (dy, dx), (0, 1))
D8 = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]
def heal(p, reach=7, edge=2):
    # חלקי קיר שמוסתרים מאחורי קיר אחר יוצאים שחורים וזולגים לקו החיבור. ממלאים אותם מהאור השכן
    dark = p.max(-1) < .006; bad = dark.copy()
    for _ in range(edge): b = bad.copy(); [np.logical_or(b, shift(bad, *d), out=b) for d in D8]; bad = b
    ok = ~bad; out = np.where(ok[..., None], p, 0)
    for _ in range(reach):
        acc = np.zeros_like(p); w = np.zeros(ok.shape, np.float32)
        for d in D8: m = shift(ok, *d); acc += shift(out, *d)*m[..., None]; w += m
        new = ~ok & (w > 0); out[new] = acc[new]/w[new][:, None]; ok |= new
    return np.where(ok[..., None], np.where((bad)[..., None], np.maximum(out, p), p), p)
import os
for k, n, q in (('A', 'light', 90), ('B', 'light-furniture', 90), ('A0', 'light-empty', 82), ('E', 'light-street', 90), ('R', 'light-roof', 88), ('T', 'light-tower', 86)):   # שלוש האחרונות רק בחלק המסחרי
    if not os.path.exists(f'{I}/{k}.npy'): continue
    p = np.clip(np.flipud(heal(np.load(f'{I}/{k}.npy').astype(np.float32)))/R, 0, 1)
    s = np.where(p <= .0031308, p*12.92, 1.055*p**(1/2.4)-.055); s += (np.random.default_rng(1).random(s.shape[:2])[..., None]-.5)/255
    im = Image.fromarray((np.clip(s, 0, 1)*255+.5).astype('uint8')); im.save(f'{O}/{n}.webp', quality=q, method=5)
    im.resize((im.width//2,)*2, Image.LANCZOS).save(f'{O}/{n}-s.webp', quality=q-4, method=5)
