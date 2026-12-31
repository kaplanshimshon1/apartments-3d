// גיאומטריה: בונה משטחים לפי חומר, ואז מאחדת. ציר x = ימינה בגיליון, z = למטה בגיליון (צד הכניסה), y = גובה. הכול במטרים
import * as THREE from 'three';
export const FL = 3, BASE = .85, W = 12.72, D = 9.58, OUT = 2.35;   // קומה, הגבהת הכניסה, חצי רוחב, חצי עומק, עומק מרפסת

// צבעים אחידים מתאחדים לחומר אחד, כדי לחסוך בציור
const PAINT = { white: [.84, .8, .75], brown: [.235, .195, .17], metal: [.2, .21, .22], wood: [.5, .33, .2], fabric: [.62, .58, .5], step: [.62, .59, .54], red: [.7, .12, .08], teal: [.05, .4, .36], yellow: [.85, .52, .08], blue: [.08, .25, .5], glassd: [.05, .08, .1] };
export class Geo {
  constructor(mirror = false) { this.m = {}; this.mirror = mirror; }
  quad(mat, a, b, c, d, uv, col = [1, 1, 1], nor) { // נגד כיוון השעון כשמסתכלים מבחוץ
    const F = PAINT[mat]; if (F) { mat = 'paint'; const t = c => c.map((v, i) => v * F[i]); col = Array.isArray(col[0]) ? col.map(t) : t(col); }
    const g = this.m[mat] ??= { p: [], n: [], u: [], c: [] }, f = this.mirror ? -1 : 1, P = [a, b, c, d].map(q => [q[0] * f, q[1], q[2]]);
    const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l * f);
    if (nor) n = [nor[0] * f, nor[1], nor[2]];
    for (const i of this.mirror ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { g.p.push(...P[i]); g.n.push(...n); g.u.push(...uv[i]); const k = Array.isArray(col[0]) ? col[i] : col; g.c.push(k[0], k[1], k[2]); }
  }
  // קיר אנכי מ-(x0,z0) ל-(x1,z1), החוץ מימין לכיוון ההליכה
  wall(mat, x0, z0, x1, z1, y0, y1, col, s = 1) {
    const L = Math.hypot(x1 - x0, z1 - z0), t = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? x0 : z0, k = Math.sign(Math.abs(x1 - x0) > Math.abs(z1 - z0) ? x1 - x0 : z1 - z0);
    this.quad(mat, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [[t * s, y0 * s], [(t + k * L) * s, y0 * s], [(t + k * L) * s, y1 * s], [t * s, y1 * s]], col);
  }
  flat(mat, x0, z0, x1, z1, y, up = true, col, s = 1) {
    const q = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], u = q.map(p => [p[0] * s, -p[2] * s]);
    up ? this.quad(mat, ...q, u, col) : this.quad(mat, q[3], q[2], q[1], q[0], [u[3], u[2], u[1], u[0]], col);
  }
  box(mat, x0, y0, z0, x1, y1, z1, col, faces = 'fblrtu', s = 1) {
    if (faces.includes('f')) this.wall(mat, x0, z1, x1, z1, y0, y1, col, s); if (faces.includes('b')) this.wall(mat, x1, z0, x0, z0, y0, y1, col, s);
    if (faces.includes('r')) this.wall(mat, x1, z1, x1, z0, y0, y1, col, s); if (faces.includes('l')) this.wall(mat, x0, z0, x0, z1, y0, y1, col, s);
    if (faces.includes('t')) this.flat(mat, x0, z0, x1, z1, y1, true, col, s); if (faces.includes('u')) this.flat(mat, x0, z0, x1, z1, y0, false, col, s);
  }
  poly(mat, pts, y, col, s = 1) { // משטח אופקי ממצולע
    const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
    for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { let [a, b, c] = t.map(i => pts[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b]; const q = [a, b, c, c].map(p => [p[0], y, p[1]]); this.quad(mat, ...q, q.map(p => [p[0] * s, -p[2] * s]), col, [0, 1, 0]); }
  }
  build() { const o = {}; for (const k in this.m) { const g = new THREE.BufferGeometry(), d = this.m[k]; g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); o[k] = g; } return o; }
}

let seed = 7; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; export const reseed = s => { seed = s; };
// צמח: ענפים מצולמים שיוצאים מהבסיס לכל הכיוונים
export function shrub(g, x, y, z, r, h, col = [.55, .72, .38], n = 6) {
  const t = [Math.min(1.7, (col[0] / col[1]) ** .8 * 1.12), 1, .85 + .3 * col[2] / col[1]], oak = rnd() < .5 ? 0 : .5; n = Math.round(n * 1.25);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd() * .9, tilt = i % 3 ? .35 + rnd() * .75 : rnd() * .3, L = h * (.8 + rnd() * .45), w = Math.max(r * .8, L * .42), ca = Math.cos(a), sa = Math.sin(a), f = rnd() * 3.14, dx = ca * Math.sin(tilt) * L, dy = Math.cos(tilt) * L, dz = sa * Math.sin(tilt) * L; let ux = -sa * Math.cos(f) + ca * Math.sin(f) * Math.cos(tilt), uz = ca * Math.cos(f) + sa * Math.sin(f) * Math.cos(tilt), uy = -Math.sin(f) * Math.sin(tilt); ux *= w; uy *= w; uz *= w;
    const bx = x + (rnd() - .5) * r * .5, bz = z + (rnd() - .5) * r * .5, by = y - .06 * h, k = .8 + rnd() * .35, lo = t.map(q => q * k * .5), hi = t.map(q => q * k); g.quad('leaf', [bx - ux, by - uy, bz - uz], [bx + ux, by + uy, bz + uz], [bx + ux + dx, by + uy + dy, bz + uz + dz], [bx - ux + dx, by - uy + dy, bz - uz + dz], [[oak, .503], [oak + .5, .503], [oak + .5, .997], [oak, .997]], [lo, lo, hi, hi], [ca * .5, .85, sa * .5]); }
}
// קיר חזית עם חלונות. side: f b r l. wins: [מרכז, רוחב, תחתית, גובה, סוג]
const DIR = { f: (a, y, o, c) => [a, y, c + o], b: (a, y, o, c) => [-a, y, c - o], r: (a, y, o, c) => [c + o, y, -a], l: (a, y, o, c) => [c - o, y, a] };
export function face(g, side, c, a0, a1, y0, y1, wins = [], mat = 'stone') { // a = לאורך הקיר, משמאל לימין כשמסתכלים מבחוץ
  const P = (a, y, o = 0) => DIR[side](a, y, o, c), xs = [...new Set([a0, a1, ...wins.flatMap(w => [w[0] - w[1] / 2, w[0] + w[1] / 2])])].filter(v => v >= a0 && v <= a1).sort((p, q) => p - q);
  const q = (m, A0, A1, Y0, Y1, o = 0, col) => { if (A1 - A0 > .001 && Y1 - Y0 > .001) g.quad(m, P(A0, Y0, o), P(A1, Y0, o), P(A1, Y1, o), P(A0, Y1, o), [[A0, Y0], [A1, Y0], [A1, Y1], [A0, Y1]], col); };
  for (let i = 0; i + 1 < xs.length; i++) { const m = (xs[i] + xs[i + 1]) / 2, w = wins.filter(v => Math.abs(m - v[0]) < v[1] / 2).sort((p, r) => p[2] - r[2]); let y = y0; for (const v of w) { q(mat, xs[i], xs[i + 1], y, v[2]); y = v[2] + v[3]; } q(mat, xs[i], xs[i + 1], y, y1); }
  for (const [m, w, y, h, t] of wins) { const l = m - w / 2, r = m + w / 2, e = -.2, s = [.8, .79, .77], T = y + h;
    g.quad(mat, P(l, y), P(l, y, e), P(l, T, e), P(l, T), [[0, y], [.2, y], [.2, T], [0, T]], s); g.quad(mat, P(r, y, e), P(r, y), P(r, T), P(r, T, e), [[0, y], [.2, y], [.2, T], [0, T]], s);
    g.quad(mat, P(l, T, e), P(r, T, e), P(r, T), P(l, T), [[l, 0], [r, 0], [r, .2], [l, .2]], [.55, .54, .53]); g.quad('white', P(l - .05, y, .04), P(r + .05, y, .04), P(r + .05, y, e), P(l - .05, y, e), [[0, 0], [1, 0], [1, 1], [0, 1]], [.86, .84, .8]);
    if (t === 'open') continue; const k = t === 'door' ? 0 : 1, v = Math.floor(rnd() * 4), u = v / 4;
    g.quad(k ? 'win' : 'door', P(l, y, e), P(r, y, e), P(r, T, e), P(l, T, e), [[u, 0], [u + .25, 0], [u + .25, 1], [u, 1]]); }
}
const rail = (g, pts, y, h = 1.05) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], L = Math.hypot(c - a, d - b);
  g.quad('rail', [a, y, b], [c, y, d], [c, y + h, d], [a, y + h, b], [[0, 0], [L / 1.2, 0], [L / 1.2, 1], [0, 1]]); const x0 = Math.min(a, c) - .025, x1 = Math.max(a, c) + .025, z0 = Math.min(b, d) - .025, z1 = Math.max(b, d) + .025; g.box('metal', x0, y + h - .05, z0, x1, y + h, z1); } };

// --- הדגמים. ידוע מהתוכניות: מרפסות מצטמצמות בכל קומה. המספרים = מרחק מציר הבניין במטרים
const B = { 1: [[-12.6, 0], [0, 12.6]], 2: [[-11.1, 0], [0, 11.1]], 3: [[-8.7, 0], [0, 8.7]], 4: [[-6.5, 0], [0, 6.5]], 5: [[-4.7, 0], [0, 4.7]] };       // חזית סימטרית, שתי דירות 4 חדרים
const C = { 1: [[-12.25, 3.3], [3.3, 12.6]], 2: [[-12.25, -.1], [3.3, 11.1]], 3: [[-9.45, -.1], [3.3, 9.9]], 4: [[-6.9, -.1], [3.3, 7.85]], 5: [[-4.4, 0], [3.3, 7.05]] }; // דירת 5 חדרים ודירת 3 חדרים
export const KINDS = {
  A21: { top: 5, front: C, back: B, last: 'pent' }, A25: { top: 6, front: C, back: B, last: 'pent' }, A3: { top: 6, front: C, back: B, last: 'duplex' }, A4: { top: 6, front: B, back: C, last: 'duplex' }, C: { top: 6, front: B, back: B, last: 'corner', from: 2 } };
const edge = (K, sz) => (sz > 0 ? K.front : K.back) === C ? 11.05 : 12.3;   // מעל דירת 3 החדרים הבניין צר יותר
const winB = f => [-1, 1].flatMap(s => [[s * 2.05, 2.7, .02, 2.25], [s * 5.45, 1.3, 1, 1.2], [s * 8.05, .5, 1.45, .75], f === 1 ? [s * 10.9, 1, .02, 2.2, 'door'] : [s * 10.7, 1.3, 1, 1.2]]);
const winC = f => [[f === 1 ? -11 : -10.6, f < 3 ? 1 : 1.3, f < 3 ? .02 : 1, f < 3 ? 2.2 : 1.2, f < 3 ? 'door' : ''], [-8.2, .5, 1.45, .75], [-5.9, 1.3, 1, 1.2], [-2.2, 3, .02, 2.25], [1.4, 1.2, 1, 1.2], [5.2, 2.8, .02, 2.25], [9.1, 1.3, 1, 1.2]];
const flip = w => w.map(v => [-v[0], ...v.slice(1)]);

// מיקומי המרפסות של כל דגם: דירה, קומה, גבולות. משמש גם לבחירה בלחיצה וגם למבט מהמרפסת
export function balconies(kind, mirror) {
  const K = KINDS[kind], s = mirror ? -1 : 1, out = [], add = (apt, f, x0, x1, z0, z1, dir, eye) => { const a = Math.min(x0 * s, x1 * s), b = Math.max(x0 * s, x1 * s); out.push({ apt, f, x0: a, x1: b, z0, z1, dir: [dir[0] * s, dir[1]], eye: [eye[0] * s, eye[1]], y: BASE + f * FL }); };
  if (kind === 'C') { // בגיליון של בניין 62 הדירות ממוספרות בלי היפוך, למרות שהחלק המסחרי נמצא בצד השני
    const mir = q => mirror ? 3 - q : q;
    for (const sz of [1, -1]) add(sz > 0 ? 2 : 3, 1, sz > 0 ? 2.7 : .15, 12.55, sz > 0 ? D : -D - OUT, sz > 0 ? D + OUT : -D, [0, sz], [6, sz * (D + .65)]);   // דירות 2 ו-3, מתחת ל-4 ו-5
    for (const [f, e] of [[2, 8.6], [3, 8.6], [4, 6.9], [5, 4.7]]) for (const [q, sx, sz] of [[0, -1, 1], [1, -1, -1], [2, 1, -1], [3, 1, 1]]) { const z0 = sz > 0 ? D : -D - OUT, z1 = sz > 0 ? D + OUT : -D; add(4 * (f - 1) + mir(q), f, sx > 0 ? .1 : -e, sx > 0 ? e : -.1, z0, z1, [0, sz], [sx * 2.2, sz * (D + .65)]); }
    for (const [q, sx, sz] of [[0, -1, 1], [1, -1, -1], [2, 1, -1], [3, 1, 1]]) add(20 + mir(q), 6, sx > 0 ? W - 3.2 : -W, sx > 0 ? W : 3.2 - W, sz > 0 ? D - 3.45 : -D, sz > 0 ? D : 3.45 - D, [0, sz], [sx * (W - 1.4), sz * (D - 1.7)]);
    return out; }
  const n = K.last === 'pent' ? K.top - 1 : 5;
  for (let f = 1; f <= n; f++) {
    const [fl, fr] = K.front[f], [bl, br] = K.back[f], liv = (set, q, side) => set === B ? side * 2.05 : side < 0 ? -2.2 : 5.2;
    for (const [q, r, sd, z] of [[0, fl, -1, 1], [1, bl, -1, -1], [2, br, 1, -1], [3, fr, 1, 1]]) add(4 * f + q, f, r[0] + .08, r[1] - .08, z > 0 ? D : -D - OUT, z > 0 ? D + OUT : -D, [0, z], [liv(z > 0 ? K.front : K.back, q, sd), z * (D + .65)]);
    if (f === 1) for (const [set, q, z] of [[K.front, 3, 1], [K.back, 2, -1]]) if (set === C) { const o = out.find(v => v.apt === 4 + q), a = 11.1 * s, b = 12.6 * s; o.side = [s, 0]; o.wing = { x0: Math.min(a, b), x1: Math.max(a, b), z0: z > 0 ? 6.2 : -D, z1: z > 0 ? D : -6.2 }; }   // מרפסת דירת 3 החדרים ממשיכה לצד הבניין
  }
  if (K.last === 'pent') for (const sd of [-1, 1]) add(4 * K.top + (sd > 0 ? 1 : 0), K.top, sd < 0 ? -12.23 : 0, sd < 0 ? 0 : 11.05, 6, D, [0, 1], [sd * 5.5, D - 1.9]);
  else for (const [q, sx, sz] of [[0, -1, 1], [1, -1, -1], [2, 1, -1], [3, 1, 1]]) add(24 + q, 6, sx > 0 ? 9.25 : -12.3, sx > 0 ? edge(K, sz) : -9.25, sz > 0 ? 6.3 : -D, sz > 0 ? D : -6.3, [sx, 0], [sx > 0 && edge(K, sz) < 12 ? 9.85 : sx * 10.7, sz * 7.9]);
  return out;
}

export function tower(kind, mirror) {
  reseed((kind.charCodeAt(1) || 60) * 91 + (mirror ? 5 : 0) + kind.length); const g = new Geo(mirror), K = KINDS[kind], shop = kind === 'C', y = f => BASE + f * FL, last = K.last === 'duplex' ? 7 : K.top, full = K.last === 'pent' || shop ? K.top : 6;
  const wf = (set, f, front) => { const w = f === 0 ? (front ? winC(9).filter(v => v[0] < 3).concat([[5.5, 2.4, .02, 2.45, 'open'], [9.6, .8, 1.2, 1]]) : winB(9)) : set === B ? winB(f) : front ? winC(f) : flip(winC(f)); return w.map(v => [v[0], v[1], v[2] + y(f), v[3], v[4]]); };
  // קומות רגילות
  for (let f = 0; f < full; f++) {
    const a = y(f) - (f ? 0 : BASE), b = y(f + 1), F = K.front, Bk = K.back, half = shop && f < 2;
    const fw = F === B || shop ? [-12.5, 12.5] : [-12.23, 11.1], bw = Bk === B || shop ? [-12.5, 12.5] : [-12.23, 11.1];
    if (half) { // בבניין 62 החצי הימני של שתי הקומות התחתונות הוא החלק המסחרי. כאן "ימין" הפוך, כי הדגם הוא תמונת ראי
      const w = wf(F, f ? 9 : 0, true); face(g, 'f', D, 0, 12.5, a, b, f ? winB(9).filter(v => v[0] > 0).map(v => [v[0], v[1], v[2] + y(f), v[3], v[4]]) : w.filter(v => v[0] > 2)); face(g, 'b', -D, -12.5, 0, a, b, winB(9).filter(v => v[0] < 0).map(v => [v[0], v[1], v[2] + y(f), v[3]]));
    } else { face(g, 'f', D, ...fw, a, b, wf(F, f, true)); face(g, 'b', -D, -bw[1], -bw[0], a, b, wf(Bk, f, false)); }
    for (const [s, n] of [[1, 'r'], [-1, 'l']]) { if (half && s < 0) continue;
      const fx = s > 0 ? fw[1] : -fw[0], bx = s > 0 ? bw[1] : -bw[0], q = z => -s * z, S = (c, z0, z1, w = [], m) => { const [p, r] = [q(z0), q(z1)].sort((i, j) => i - j); face(g, n, s * c, p, r, a, b, w.map(v => [q(v[0]), v[1], v[2] + y(f), v[3], v[4]]), m); };
      S(bx, -D, -6, f === 1 && s > 0 && Bk === C && !shop ? [[-6.95, .95, .02, 2.2, 'door']] : []); S(W, -6, -1.6, [[-3.7, 1.15, 1, 1.15]]); S(11, -1.6, 1.66, [], 'louver'); S(W, 1.66, 6.2, f || s < 0 ? [[3.9, 1.15, 1, 1.15]] : [[3.4, 1, 1.4, .7]]); S(fx, 6.2, D, f === 1 && s > 0 && F === C && !shop ? [[6.95, .95, .02, 2.2, 'door']] : []);
      const j = (z, x0, x1, f1) => { const [p, r] = [s * x0, s * x1].sort((i, k) => i - k); f1 ? face(g, 'f', z, p, r, a, b) : face(g, 'b', z, -r, -p, a, b); };
      if (W - bx > .02) j(-6, bx, W, false); j(-1.6, 11, W, true); j(1.66, 11, W, false); if (W - fx > .02) j(6.2, fx, W, true);
    }
  }
  const slab = (x0, x1, z0, z1, yy, soft = [.72, .7, .67]) => { g.box('brown', x0, yy - .34, z0, x1, yy, z1, undefined, 'fblr'); g.flat('white', x0, z0, x1, z1, yy - .34, false, soft); g.flat('deck', x0, z0, x1, z1, yy + .01, true); };
  const eyes = shop ? [-2.2, 2.2, 6] : [-2.2, -2.05, 2.05, 5.2];   // לא שמים שיח גבוה מול מי שעומד במרפסת
  const green = (x0, x1, z, yy, d) => { for (let x = x0 + .4; x < x1 - .3; x += .55 + rnd() * .5) if (rnd() < .8) shrub(g, x, yy, z, .34, .42 + rnd() * .25, [.4 + rnd() * .25, .56, .24]); { const x = x0 + .7 + rnd() * (x1 - x0 - 1.4); if (eyes.every(e => Math.abs(e - x) > 1.9)) shrub(g, x, yy + .2, z - d * .15, .45, 1.35, [.4, .58, .28], 11); } g.box('brown', x0 + .12, yy, Math.min(z - .16, z + .16), x1 - .12, yy + .26, Math.max(z - .16, z + .16), [.8, .8, .8], 'fbt'); };
  const list = balconies(kind, false), lastF = K.last === 'pent' ? K.top - 1 : 5, beam = (x0, y0, z0, x1, y1, z1) => g.box('brown', Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1));
  for (const s of [1, -1]) {
    const set = shop ? B : s > 0 ? K.front : K.back, zi = s * D, zo = s * (D + OUT), z0 = Math.min(zi, zo), z1 = Math.max(zi, zo), er = zo - s * .06;
    for (const b of list.filter(q => q.f <= lastF && !(shop && q.f < 2) && (q.z0 + q.z1) * s > 0)) {
      const yy = y(b.f), L = Math.abs(b.x0) < .3 || Math.abs(b.x0 - 3.38) < .02, R = Math.abs(b.x1) < .3 && b.x1 > -.09 || Math.abs(b.x1 - 3.22) < .02; slab(b.x0 - .08, b.x1 + .08, z0, z1, yy);
      const p = [[b.x1, er], [b.x0, er]]; if (!R) p.unshift([b.x1, zi]); if (!L) p.push([b.x0, zi]); rail(g, p, yy); green(b.x0 + .1, b.x1 - .1, zo - s * .28, yy, s);
    }
    if (set === C) { const yy = y(1); slab(11.1, 12.6, s > 0 ? 6.2 : -D, s > 0 ? D : -6.2, yy); rail(g, [[12.52, s * 6.2], [12.52, s * D]], yy); for (let z = 6.6; z < 9.6; z += .6) shrub(g, 12.28, yy, s * z, .3, .45 + rnd() * .3, [.42 + rnd() * .2, .56, .26]); g.box('brown', 12.1, yy, s > 0 ? 6.3 : -D - .1, 12.44, yy + .26, s > 0 ? D + .1 : -6.3, [.8, .8, .8], 'fblrt'); }
    const cols = set === B ? [-4.7, 4.3] : [-6.9, 3.25], topY = y(lastF + 1), low = shop ? 0 : 0, f0 = shop ? 2 : 1;
    for (const x of cols) beam(x, (shop && x < 0 ? y(2) - .3 : 0) * low + (shop && x < 0 ? 6 : y(1) - .34), zo, x + .4, topY + .15, zo + s * .42);
    beam(cols[0], topY - .3, zo, cols[1] + .4, topY + .15, zo + s * .42); for (const x of [cols[0], (cols[0] + cols[1]) / 2, cols[1]]) beam(x, topY - .3, zi, x + .4, topY + .15, zo);
    const fin = set === B ? 0 : 3.3; g.box('white', fin - .1, y(f0), z0 + (s < 0 ? .3 : 0), fin + .1, topY - .34, z1 - (s > 0 ? .3 : 0), [.93, .91, .87], 'fblr');
  }
  if (!shop) { g.box('stone', 2.36, 0, D, 2.62, y(1) - .34, D + OUT, undefined, 'fblr'); g.box('metal', 2.62, BASE + .55, D + .15, 2.86, BASE + 1.75, D + 1.75, [1.6, 1.6, 1.6], 'frtub'); } // הקיר והתיבות ליד הכניסה, כמו בתוכנית
  else g.box('stone', 2.36, 0, D, 2.62, y(2) - .34, D + OUT, undefined, 'fblr');
  if (shop) for (let i = 0; i < 1; i++) { slab(2.4, 12.6, D, D + OUT, y(1)); rail(g, [[12.6, D], [12.6, D + OUT - .06], [2.7, D + OUT - .06]], y(1)); green(2.9, 12.3, D + OUT - .3, y(1), 1); slab(.1, 12.6, -D - OUT, -D, y(1)); rail(g, [[12.6, -D], [12.6, .06 - D - OUT], [.1, .06 - D - OUT]], y(1)); }
  // הקומות העליונות
  const T = K.top, yt = y(T), par = .75, deckAt = h => { for (const [set, a, b] of [[K.front, 6.2, D], [K.back, -D, -6]]) { const c = set === C && !shop; g.flat('deck', c ? -12.23 : -12.5, a, c ? 11.1 : 12.5, b, h); } for (const [x, a, b] of [[W, -6, -1.6], [11, -1.6, 1.66], [W, 1.66, 6.2]]) g.flat('deck', -x, a, x, b, h); }, roof = (x0, x1, z0, z1, yy) => { g.flat('roof', x0, z0, x1, z1, yy); for (const [a, b, c, d] of [[x0, z0, x1, z0 + .2], [x0, z1 - .2, x1, z1], [x0, z0 + .2, x0 + .2, z1 - .2], [x1 - .2, z0 + .2, x1, z1 - .2]]) g.box('stone', a, yy, b, c, yy + par, d, undefined, 'fblrt'); };
  const mass = (x0, x1, z0, z1, a, b, w = {}, cap = true) => { face(g, 'f', z1, x0, x1, a, b, w.f); face(g, 'b', z0, -x1, -x0, a, b, w.b); face(g, 'r', x1, -z1, -z0, a, b, w.r); face(g, 'l', x0, z0, z1, a, b, w.l); if (cap) roof(x0, x1, z0, z1, b); };
  const perg = (x0, x1, z0, z1, yy) => { g.box('brown', x0, yy - .3, z0, x1, yy, z0 + .3); g.box('brown', x0, yy - .3, z1 - .3, x1, yy, z1); g.box('brown', x0, yy - .3, z0, x0 + .3, yy, z1); g.box('brown', x1 - .3, yy - .3, z0, x1, yy, z1); };
  const plants = (x, z, yy, n = 3) => { for (let i = 0; i < n; i++) shrub(g, x + (rnd() - .5) * 1.6, yy, z + (rnd() - .5) * 1.2, .55, 1 + rnd() * .7, [.4, .6, .3], 10); };
  if (K.last === 'pent') {
    const b = yt + FL, w = v => v.map(q => [q[0], q[1], q[2] + yt, q[3], q[4]]);
    deckAt(yt + .01);
    mass(-12.5, -1.3, -D, -6, yt, b, { b: w([[3.2, 1.3, 1, 1.2], [5.6, 1.3, 1, 1.2], [8.05, .5, 1.45, .75], [10.8, 1.3, 1, 1.2]]) }); mass(1.3, 12.5, -D, -6, yt, b, { b: w([[-3.2, 1.3, 1, 1.2], [-5.6, 1.3, 1, 1.2], [-8.05, .5, 1.45, .75], [-10.8, 1.3, 1, 1.2]]) });
    mass(-W, W, -6, -1.6, yt, b, { r: w([[3.7, 1.15, 1, 1.15]]), l: w([[-3.7, 1.15, 1, 1.15]]), b: w([[0, 1.8, .02, 2.2, 'door']]) }); mass(-10.95, 10.95, -1.6, 1.75, yt, b, { r: w([[0, 1.6, 1, 1.2]]), l: w([[0, 1.6, 1, 1.2]]) });
    for (const s of [-1, 1]) { const [p, q] = s > 0 ? [1.9, 9.25] : [-9.25, -1.9]; mass(p, q, 1.75, 6.03, yt, b, { f: w([[s * 5.6, 4.2, .02, 2.3]]), [s > 0 ? 'r' : 'l']: w([[s > 0 ? -3.9 : 3.9, 2.6, .02, 2.3]]) }); perg(p - .3, q + .3, 6.03, 8.3, b + .05); plants(s > 0 ? 10.1 : -11.2, 8.4, yt, 4); plants(s * 1.2, 8.7, yt, 2);
      g.box('stone', s > 0 ? .1 : -.25, yt, 3.5, s > 0 ? .25 : -.1, yt + 1.9, D, undefined, 'fblrt'); table(g, s * 5.4, 7.7, yt); }
    g.box('stone', -1.9, yt, 1.75, 1.9, b, 2.6, undefined, 'fbt'); const z = D - .08; rail(g, [[-W + .1, 1.75], [-W + .1, 6.2], [-12.15, 6.2], [-12.15, z], [11.02, z], [11.02, 6.2], [W - .1, 6.2], [W - .1, 1.75]], yt + .12, 1); g.box('stone', -12.23, yt, D - .2, 11.1, yt + .12, D, undefined, 'fbt'); rail(g, [[1.3, .1 - D], [-1.3, .1 - D]], yt);
  } else if (K.last === 'duplex') {
    const b = yt + FL, e = b + FL, w = (v, h = yt) => v.map(q => [q[0], q[1], q[2] + h, q[3], q[4]]); deckAt(yt + .01);
    for (const s of [1, -1]) { const [z0, z1] = s > 0 ? [6.2, D] : [-D, -6], n = s > 0 ? 'f' : 'b', V = h => [[-6.3, 2.4, .02 + .6, 1.65], [-1.7, 1.3, 1, 1.2], [1.7, 1.3, 1, 1.2], [6.3, 2.4, .02 + .6, 1.65]];
      mass(-9.2, 9.2, z0, z1, yt, b, { [n]: w(V()), r: w([[-(z0 + z1) / 2, 2.2, .02, 2.3]]), l: w([[(z0 + z1) / 2, 2.2, .02, 2.3]]) }, false); mass(-6.6, 6.6, z0, z1, b, e, { [n]: w([[-4.7, 1.3, 1, 1.2], [-1.7, 1.3, 1, 1.2], [1.7, 1.3, 1, 1.2], [4.7, 1.3, 1, 1.2]], b), r: w([[-(z0 + z1) / 2, 1.8, .02, 2.3]], b), l: w([[(z0 + z1) / 2, 1.8, .02, 2.3]], b) }); g.flat('deck', -9.2, z0, 9.2, z1, b + .01);
      for (const q of [1, -1]) { const zz = s > 0 ? D - .08 : .08 - D, zi = s * 6.2, E = q > 0 ? edge(K, s) : 12.3, X = q * (E - .06); rail(g, q * s > 0 ? [[X, zi], [X, zz], [q * 9.2, zz]] : [[q * 9.2, zz], [X, zz], [X, zi]], yt); rail(g, [[q * 9.1, zi], [q * 9.1, zz], [q * 6.6, zz]], b); perg(Math.min(q * 9.2, q * (E + .1)), Math.max(q * 9.2, q * (E + .1)), z0, z1, b); perg(Math.min(q * 6.6, q * 9.4), Math.max(q * 6.6, q * 9.4), z0, z1, e); plants(q * (E - .85), s * 8.8, yt, 2); plants(q * 8.4, s * 8.9, b, 2); } }
    mass(-W, W, -6, -1.6, yt, e, { r: [yt, b].flatMap(h => w([[3.7, 1.15, 1, 1.15]], h)), l: [yt, b].flatMap(h => w([[-3.7, 1.15, 1, 1.15]], h)) }); mass(-W, W, 1.66, 6.2, yt, e, { r: [yt, b].flatMap(h => w([[-3.9, 1.15, 1, 1.15]], h)), l: [yt, b].flatMap(h => w([[3.9, 1.15, 1, 1.15]], h)) });
    for (const s of [1, -1]) { face(g, s > 0 ? 'r' : 'l', s * 11, -1.66, 1.6, yt, b, [], 'louver'); g.flat('deck', s > 0 ? 7.5 : -11, -1.6, s > 0 ? 11 : -7.5, 1.66, b + .01); rail(g, [[s * 10.95, 1.66], [s * 10.95, -1.6]], b); } mass(-7.5, 7.5, -1.6, 1.66, b, e, { r: w([[-1, 1, .02, 2.2, 'door'], [1, 1, .02, 2.2, 'door']], b), l: w([[-1, 1, .02, 2.2, 'door'], [1, 1, .02, 2.2, 'door']], b) });
  } else {
    const b = yt + FL, w = v => v.map(q => [q[0], q[1], q[2] + yt, q[3], q[4]]); deckAt(yt + .01);
    mass(-W, W, -6.13, 6.13, yt, b, { r: w([[3.7, 1.15, 1, 1.15], [-3.9, 1.15, 1, 1.15]]), l: w([[-3.7, 1.15, 1, 1.15], [3.9, 1.15, 1, 1.15]]), f: w([[-11, 2, .02, 2.3], [11, 2, .02, 2.3], [-1.2, 1.8, .02, 2.3], [1.2, 1.8, .02, 2.3]]), b: w([[-11, 2, .02, 2.3], [11, 2, .02, 2.3], [-1.2, 1.8, .02, 2.3], [1.2, 1.8, .02, 2.3]]) });
    for (const s of [1, -1]) { const [z0, z1] = s > 0 ? [6.13, D] : [-D, -6.13], n = s > 0 ? 'f' : 'b'; for (const q of [1, -1]) { const [p, r] = q > 0 ? [2.53, W - 3.2] : [3.2 - W, -2.53]; mass(p, r, z0, z1, yt, b, { [n]: w([[q * s * (s > 0 ? s : -1) * 6.6 * (s > 0 ? 1 : 1), 1.3, 1, 1.2]].map(v => [s > 0 ? q * 6.6 : -q * 6.6, ...v.slice(1)])) }); const X = q * (W - .08), zz = s * (D - .08), xi = q * (W - 3.2); rail(g, [[xi, zz], [X, zz], [X, s * 6.13]], yt); perg(Math.min(xi, q * (W + .4)), Math.max(xi, q * (W + .4)), s > 0 ? 6.13 : -8.2, s > 0 ? 8.2 : -6.13, b - .15); plants(q * (W - .9), s * 8.6, yt, 2); } rail(g, [[-2.53, s * (D - .08)], [2.53, s * (D - .08)]], yt); g.box('stone', -.1, yt, z0, .1, yt + 1.9, z1, undefined, 'fblrt'); }
  }
  const R = y(last + 1); g.box('stone', -3.3, R, -1.9, 4.6, R + 2.7, 2.3, undefined, 'fblr'); g.flat('roof', -3.3, -1.9, 4.6, 2.3, R + 2.7);
  for (const x of [-10.2, 7.2]) for (let z = -5.4; z < (K.last === 'pent' ? -2 : 5); z += 1.5) if (Math.abs(z + .3) > 2.3 || Math.abs(x) < 10) { if (z > -2.4 && z < 1.8) continue; g.quad('solar', [x, R + .35, z + 1], [x + 3, R + .35, z + 1], [x + 3, R + 1, z], [x, R + 1, z], [[0, 0], [3, 0], [3, 1], [0, 1]]); g.quad('metal', [x, R + 1, z], [x + 3, R + 1, z], [x + 3, R + .05, z + .04], [x, R + .05, z + .04], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  if (shop) commercial(g);
  return g;
}
function table(g, x, z, y) { g.box('wood', x - .9, y + .7, z - .45, x + .9, y + .75, z + .45); for (const [a, b] of [[-.8, -.35], [.8, -.35], [-.8, .35], [.8, .35]]) g.box('metal', x + a - .03, y, z + b - .03, x + a + .03, y + .7, z + b + .03, undefined, 'fblr'); for (const s of [-1, 1]) for (const d of [-.5, .3]) { g.box('fabric', x + d - .2, y + .4, z + s * .8 - .22, x + d + .24, y + .47, z + s * .8 + .22); g.box('fabric', x + d - .2, y + .47, z + s * 1.02 - .03, x + d + .24, y + .85, z + s * 1.02 + .03); } }

// החלק המסחרי של בניין 62, לפי אותה תוכנית כמו הסיור בחנויות. מוגדר בצד שמאל כי הדגם נבנה כתמונת ראי
export const SHOP = [[.05, 9.58], [-22.3, 9.58], [-25.1, 8.9], [-27.1, 6.9], [-27.8, 4.1], [-27.8, -20.4], [-15.4, -20.4], [-15.4, -12.4], [.05, -12.4]];
function commercial(g) {
  const H = 6, gl = 5; const P = SHOP, n = P.length;
  g.poly('deck', P, H + .02); 
  for (let i = 0; i < n; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % n], L = Math.hypot(x1 - x0, z1 - z0); if (i === n - 1) continue;
    const glass = i < 5, k = glass ? Math.max(1, Math.round(L / 5.6)) : 1, at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], q = (m, a, b, ya, yb, o = 0) => { const [p, r] = [at(a), at(b)], nx = (z1 - z0) / L * o, nz = -(x1 - x0) / L * o; g.quad(m, [r[0] + nx, ya, r[1] + nz], [p[0] + nx, ya, p[1] + nz], [p[0] + nx, yb, p[1] + nz], [r[0] + nx, yb, r[1] + nz], [[b * L, ya], [a * L, ya], [a * L, yb], [b * L, yb]].map(m === 'shopwin' ? (v => [v[0] / 1.5, v[1] / 5]) : v => v)); };
    if (!glass) { q('stone', 0, 1, 0, H + .1); } else for (let j = 0; j < k; j++) { const a = j / k, b = (j + 1) / k, e = L > 5 ? .1 / k * 1.6 : .02 / k; q('stone', a, a + e, 0, H + .1); q('stone', b - e, b, 0, H + .1); q('stone', a + e, b - e, gl, H + .1); q('shopwin', a + e, b - e, .02, gl, .22); }
    if (i < 8) rail(g, [[x0, z0], [x1, z1]].map(([x, z]) => [x * .995, z]), H + .1); }
  // הסטיו: עמודים וגג לאורך הצד הארוך ומסביב לפינה
  const out = [[-22.6, 11.9], [-26.4, 10.9], [-29.2, 8], [-30.9, 4.2], [-30.9, -20.4]], inn = [[-22.3, 9.58], [-25.1, 8.9], [-27.1, 6.9], [-27.8, 4.1], [-27.8, -20.4]];
  for (let i = 0; i + 1 < out.length; i++) { const [a, b, c, d] = [inn[i], inn[i + 1], out[i + 1], out[i]]; for (const [y, up] of [[H + .02, 1], [5.35, 0]]) { const q = [a, b, c, d].map(p => [p[0], y, p[1]]), u = q.map(p => [p[0], p[2]]); up ? g.quad('deck', q[0], q[1], q[2], q[3], u, undefined, [0, 1, 0]) : g.quad('white', q[3], q[2], q[1], q[0], u, [.8, .78, .74], [0, -1, 0]); }
    g.quad('stone', [c[0], 5.35, c[1]], [d[0], 5.35, d[1]], [d[0], H + .2, d[1]], [c[0], H + .2, c[1]], [[0, 0], [5, 0], [5, .8], [0, .8]]); rail(g, [d, c], H + .1); }
  for (const [x, z] of [[-26, 10.6], [-28.9, 7.6], [-30.5, 3.6], [-30.5, -1], [-30.5, -5.8], [-30.5, -10.6], [-30.5, -15.4], [-30.5, -20]]) g.box('stone', x - .35, 0, z - .35, x + .35, 5.4, z + .35, undefined, 'fblr');
  for (let i = 0; i < 16; i++) shrub(g, -15.5 - rnd() * 10, H, -18 + rnd() * 24, .8, 1.5 + rnd(), [.4, .6, .3], 12); for (const z of [-8, 0, 5]) table(g, -19, z, H);
}

// הלובי, לפי תוכנית קומה 0. L ממיר נקודה מהגיליון (בסריקה שממנה נמדד) למטרים
const L = ([x, y]) => [W - (1667 - x) / 102.4, D - (1417 - y) / 102.4];
export function lobbyPlan(kind) {
  const hall = kind === 'A4' ? [[541, 40], [383, 40]] : [[541, 175], [613, 175], [613, 36], [122, 36], [122, 175], [383, 175]];
  return [[772, 1387], [1074, 1387], [1074, 645], [541, 645], ...hall, [383, 783], [655, 783], [655, 993], [772, 993]].map(L);
}
export function lobby(kind, mirror, number) {
  const g = new Geo(mirror), P = lobbyPlan(kind), H = 2.72, n = P.length, A4 = kind === 'A4';
  const lamps = [[920, 1270], [920, 1070], [920, 860], [760, 715], [600, 715], [460, 640], [460, 480], [460, 320], ...(A4 ? [[460, 140]] : [[460, 105], [270, 105]])].map(p => [...L(p), 2.6, 1]), sky = [[860, 1390], [930, 1390], [1000, 1390]].flatMap(p => [.7, 1.7].map(h => [L(p)[0], L(p)[1] + .1, h, 1.5]));
  const hit = (ax, az, bx, bz) => { for (let i = 0; i < n; i++) { const [cx, cz] = P[i], [dx, dz] = P[(i + 1) % n], d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) continue; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d; if (t > .002 && t < .985 && u > 0 && u < 1) return true; } return false; };
  const light = (x, y, z, N, dim = 1) => { let a = .40, b = .39, c = .375; const X = x + N[0] * .06, Z = z + N[2] * .06; // תאורת תקרה ואור יום מהכניסה, עם הסתרה של קירות
    for (const [lx, lz, ly, k] of [...lamps, ...sky]) { const vx = lx - x, vy = ly - y, vz = lz - z, r = Math.hypot(vx, vy, vz) + .001, cs = Math.max(0, (vx * N[0] + vy * N[1] + vz * N[2]) / r); if (cs <= 0 || hit(X, Z, lx, lz)) continue; const e = k * cs / (1.1 + r * r) * (k > 1 ? .7 : 1.05); a += e * (k > 1 ? .95 : 1); b += e * .97; c += e * (k > 1 ? 1.05 : .88); }
    let ao = 1; ao *= .82 + .18 * Math.min(1, (N[1] > .5 ? 2 : y) / .5); ao *= .86 + .14 * Math.min(1, (N[1] < -.5 ? 2 : H - y) / .4); return [a, b, c].map(v => Math.min(1.12, v * ao * dim)); };
  const patch = (mat, a, b, c, d, N, us, dim) => { const U = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), V = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), nu = Math.max(1, Math.ceil(U / .35)), nv = Math.max(1, Math.ceil(V / .35)), Q = (s, t) => a.map((v, i) => v + (b[i] - v) * s + (d[i] - v) * t), G = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = Q(i / nu, j / nv); G.push([p, light(...p, N, dim), [us ? us[0] + (us[2] - us[0]) * i / nu : i / nu * U, us ? us[1] + (us[3] - us[1]) * j / nv : j / nv * V]]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = [j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i].map(q => G[q]); g.quad(mat, ...k.map(q => q[0]), k.map(q => q[2]), k.map(q => q[1]), N); } };
  // קיר פנימי בין שתי נקודות, עם פתחים: [התחלה, סוף, גובה, חומר]
  const side = (a, b, holes = [], mat = 'l_wall') => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, N = [-dz, 0, dx], at = (t, y, o = 0) => [a[0] + dx * t + N[0] * o, y, a[1] + dz * t + N[2] * o];
    const put = (m, t0, t1, y0, y1, o, us, dim) => t1 - t0 > .01 && patch(m, at(t0, y0, o), at(t1, y0, o), at(t1, y1, o), at(t0, y1, o), N, us, dim); let t = 0;
    for (const [s, e, h, m, o = .0] of [...holes].sort((p, q) => p[0] - q[0])) { put(mat, t, s, 0, H, 0); put(mat, s, e, h, H, 0); if (m) put(m, s, e, 0, h, o, [0, 0, 1, 1]); t = e; } put(mat, t, len, 0, H, 0); };
  // הולכים סביב החדר כך שהפנים בצד שמאל של הקיר
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  for (let i = 0; i < n; i++) { const a = P[(i + 1) % n], b = P[i], h = [], len = near(a, b), on = (x, y, w, hh, m, o) => { const c = L([x, y]), t = ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / len, dist = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / len; if (dist < .12 && t > w / 2 - .06 && t < len - w / 2 + .06) h.push([Math.max(0, t - w / 2), Math.min(len, t + w / 2), hh, m, o]); };
    on(927.5, 1387, 2.4, 2.45, ''); on(541, 331, 1.1, 2.15, 'l_lift'); on(541, 525, 1.1, 2.15, 'l_lift'); on(383, 718, .98, 2.1, 'l_door'); if (A4) { on(541, 108, .98, 2.1, 'l_door'); on(383, 108, .98, 2.1, 'l_door'); on(383, 320, .98, 2.1, 'l_fire'); } else { on(613, 108, .98, 2.1, 'l_door'); on(122, 108, .98, 2.1, 'l_door'); on(383, 552, .98, 2.1, 'l_fire'); on(383, 282, 1.15, 2.3, 'l_cab'); }
    on(1008, 645, 1, 2.1, 'l_fire'); on(1074, 1328, .98, 2.1, 'l_fire'); on(772, 1045, .9, 2.4, 'l_cab'); on(772, 1178, 1.45, 2.4, 'l_cab'); on(772, 1322, 1.15, 2.4, 'l_cab'); on(655, 893, 1.85, 2.4, 'l_cab');
    const right = Math.abs(a[0] - L([1074, 0])[0]) < .01 && Math.abs(b[0] - a[0]) < .01; side(a, b, h, right ? 'l_slat' : 'l_wall'); }
  for (const [m, y, up] of [['l_floor', 0, 1], ['l_ceil', H, 0]]) { const xs = [...new Set(P.map(p => p[0]))].sort((p, q) => p - q), zs = [...new Set(P.map(p => p[1]))].sort((p, q) => p - q), inside = (x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [a, b] = P[i], [q, w] = P[j]; if (b > z !== w > z && x < (q - a) * (z - b) / (w - b) + a) c = !c; } return c; };
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) if (inside((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) { const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]]; up ? patch(m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0, -z1, x1, -z0]) : patch(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], [x0, z0, x1, z1]); } }
  for (const [x, z] of lamps) { g.box('l_lamp', x - .3, H - .02, z - .3, x + .3, H - .012, z + .3, undefined, 'u'); g.box('l_dark', x - .33, H - .03, z - .33, x + .33, H - .001, z + .33, undefined, 'fblr'); }
  const lit = (mat, x0, y0, z0, x1, y1, z1, k = 1, s = 1) => { const c = light((x0 + x1) / 2, y1, (z0 + z1) / 2, [0, 1, 0]).map(v => v * k); for (const [f, d] of [['t', 1], ['f', .8], ['b', .8], ['l', .72], ['r', .72], ['u', .4]]) g.box(mat, x0, y0, z0, x1, y1, z1, c.map(v => v * d), f, s); };
  { const wall = L([1074, 0])[0], zc = L([0, 1000])[1]; lit('l_oak', wall - .5, .38, zc - 1, wall - .06, .46, zc + 1); lit('l_dark', wall - .46, 0, zc - .9, wall - .1, .38, zc - .82); lit('l_dark', wall - .46, 0, zc + .82, wall - .1, .38, zc + .9); lit('l_fab', wall - .49, .46, zc - .98, wall - .07, .54, zc + .98);   // ספסל
    for (const z of [zc - 1.55, zc + 1.55]) { lit('l_pot', wall - .6, 0, z - .22, wall - .16, .5, z + .22); reseed(31 + (z > zc ? 9 : 0)); shrub(g, wall - .38, .45, z, .42, 1.25, [.42, .56, .3], 16); }
    const px = L([1074, 0])[0] - .035, pz = zc; g.quad('l_sign', [px, 1.05, pz - 1], [px, 1.05, pz + 1], [px, 2.05, pz + 1], [px, 2.05, pz - 1], mirror ? [[0, 0], [1, 0], [1, 1], [0, 1]].map(q => [1 - q[0], q[1]]) : [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]); }
  { const [mx, mz] = L([800, 1240]); lit('l_mat', L([830, 0])[0], 0, L([0, 1260])[1], L([1020, 0])[0], .015, L([0, 1370])[1]); }
  // דלת הזכוכית של הכניסה, פתוחה, וזכוכית קבועה לידה
  { const z = L([0, 1400])[1], a = L([805, 0])[0], b = L([925, 0])[0], c = L([1050, 0])[0]; for (const [x0, x1] of [[a, a + .05], [b - .03, b + .03], [c - .05, c]]) lit('l_dark', x0, 0, z - .04, x1, 2.45, z + .04); lit('l_dark', a, 2.4, z - .04, c, 2.46, z + .04); lit('l_dark', b, 0, z - .03, c, .06, z + .03); g.quad('l_glass', [b, .05, z], [c, .05, z], [c, 2.4, z], [b, 2.4, z], [[0, 0], [1, 0], [1, 1], [0, 1]]); g.quad('l_glass', [a + .03, .05, z], [a + .03, .05, z + 1.1], [a + .03, 2.4, z + 1.1], [a + .03, 2.4, z], [[0, 0], [1, 0], [1, 1], [0, 1]]); lit('l_dark', a, 0, z + 1.06, a + .05, 2.4, z + 1.12); }
  return { geo: g, plan: P.map(p => [p[0] * (mirror ? -1 : 1), p[1]]), at: (x, y) => { const p = L([x, y]); return [p[0] * (mirror ? -1 : 1), p[1]]; } };
}
export const DOOR = L([865, 1400]), LIFT = L([541, 428]);
