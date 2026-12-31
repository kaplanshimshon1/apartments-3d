// הופך קובץ דירה (apartments/*.js) למודל תלת מימד.
import * as THREE from 'three';
import { Kit, planarUV } from './kit.js';
import { F } from './furniture.js';
import { stairs, shaft } from './stairs.js';

const ROT = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };

export function buildApartment(A, mats) {
  const U = A.unitsPerMeter, [ox, oy] = A.origin, H = A.height;
  const X = p => (p - ox) / U, Z = p => (p - oy) / U;
  const colliders = [];
  const rectBox = (k, [x0, y0, x1, y1], a, b, mat) => k.box((x1 - x0) / U, b - a, (y1 - y0) / U, X((x0 + x1) / 2), a, Z((y0 + y1) / 2), mat);

  // --- קירות, חלונות ודלתות. cut = גובה החיתוך (לתצוגת "קירות נמוכים")
  function structure(cut) {
    const k = new Kit(), top = Math.min(H, cut);
    const seg = (r, a, b, mat = 'wall') => { b = Math.min(b, cut); if (b > a) rectBox(k, r, a, b, mat); };
    const cap = r => rectBox(k, r, top, top + .004, 'cap');
    for (const r of A.walls) { seg(r, 0, r[4] || H); if (!r[4]) cap(r); }   // r[4] = קיר נמוך מהתקרה
    stairs(A, k, rectBox, X, Z);
    for (const [x0, y0, x1, y1, h] of A.parapets) { const r = [x0, y0, x1, y1]; seg(r, 0, h, 'parapet'); if (h < cut) seg([x0 - 1, y0 - 1, x1 + 1, y1 + 1], h, h + .04, 'white'); }
    for (const w of A.rails || []) for (let i = 1; i < w.pts.length; i++) { // מעקה מעוגל
      const [[a, b], [c, d]] = [w.pts[i - 1], w.pts[i]], n = Math.hypot(c - a, d - b), ox2 = (d - b) / n * w.t * U / 2, oy2 = -(c - a) / n * w.t * U / 2, l = n / U + .06;
      k.place(X((a + c) / 2 + ox2), Z((b + d) / 2 + oy2), -Math.atan2(d - b, c - a)); k.box(l, w.h, w.t, 0, 0, 0, 'parapet'); k.box(l, .04, w.t + .03, 0, w.h, 0, 'white'); k.box(l, .24, w.t, 0, -.25, 0, 'cap'); k.place(0, 0);
    }
    for (const o of A.openings) {
      const [x0, y0, x1, y1] = o.r, hz = x1 - x0 > y1 - y0;
      const a0 = hz ? x0 : y0, a1 = hz ? x1 : y1, c0 = hz ? y0 : x0, c1 = hz ? y1 : x1, f = .05 * U;
      const R = (a, b, c, d) => hz ? [a, c, b, d] : [c, a, d, b];
      if (o.sill) seg(o.r, 0, o.sill); if (o.sill >= cut) cap(o.r);
      if (o.head < cut) { seg(o.r, o.head, H); cap(o.r); }
      const mid = (c0 + c1) / 2, y = o.sill, hh = Math.min(o.head, cut);
      if (o.k === 'door') {
        for (const [a, b] of [[a0, a0 + 3], [a1 - 3, a1]]) seg(R(a, b, c0 - 1, c1 + 1), 0, o.head, o.glass ? 'frame' : o.mat || 'door');
        if (o.head < cut) seg(R(a0 + 3, a1 - 3, c0 - 1, c1 + 1), o.head - .04, o.head, o.glass ? 'frame' : o.mat || 'door');
        const [hx, hy] = o.hinge, [ex, ey] = o.end, t = .022 * U, m = o.mat || 'door', along = Math.abs(ex - hx) > Math.abs(ey - hy);
        const leaf = (p, q, lo, hi, mat, tt = t) => { const n = v => [hx + (ex - hx) * v, hy + (ey - hy) * v]; const [ax, ay] = n(p), [bx, by] = n(q);
          seg(along ? [Math.min(ax, bx), ay - tt, Math.max(ax, bx), ay + tt] : [ax - tt, Math.min(ay, by), ax + tt, Math.max(ay, by)], lo, hi, mat); };
        if (o.glass) { leaf(0, .1, .01, o.head - .05, 'frame'); leaf(.9, 1, .01, o.head - .05, 'frame'); leaf(0, 1, .01, .12, 'frame'); leaf(0, 1, o.head - .12, o.head - .05, 'frame'); leaf(.1, .9, .12, o.head - .12, 'glass', .3); }
        else leaf(0, 1, .01, o.head - .05, m);
        leaf(.84, .97, 1.0, 1.025, 'metal', t + 3.5); leaf(.9, .95, .94, 1.08, 'metal', t + .6);
        if (o.closed) colliders.push(o.r);
      } else {
        const inn = R(a0, a1, mid - .035 * U, mid + .035 * U), g = R(a0 + f, a1 - f, mid - .3, mid + .3);
        for (const [a, b] of [[a0, a0 + f], [a1 - f, a1]]) seg(R(a, b, mid - .035 * U, mid + .035 * U), y, o.head, 'frame');
        seg(inn, y, y + (y ? .05 : .025), 'frame'); if (o.head < cut) seg(inn, o.head - .05, o.head, 'frame');
        if (o.k === 'slider') { // כנף אחת פתוחה: שתי הכנפיים בצד אחד
          const m2 = (a0 + a1) / 2;
          for (const dd of [-1.6, 1.6]) for (const [a, b] of [[a0 + f, a0 + 2 * f], [m2 - f, m2]]) seg(R(a, b, mid + dd - 1, mid + dd + 1), .025, o.head - .05, 'frame');
          seg(R(a0 + 2 * f, m2 - f, mid - 1.8, mid - 1.4), .025, o.head - .05, 'glass'); colliders.push(R(a0, m2, c0, c1));
        } else {
          seg(g, y + .05, o.head - .05, 'glass');
          if (o.n !== 1) seg(R((a0 + a1) / 2 - 2, (a0 + a1) / 2 + 2, mid - 2, mid + 2), y, o.head, 'frame');
          if (o.sill) seg(R(a0 - 2, a1 + 2, c0 - 2, c1 + 2), y - .03, y, 'white');
          colliders.push(o.r);
        }
      }
    }
    // חיפוי קרמיקה בחדרים רטובים ופנלים בשאר החדרים
    for (const room of A.rooms) {
      if (room.out) continue;
      eachEdge(room.poly, (hz, c, a, b, inward) => {
        const cuts = A.openings.map(o => { const [x0, y0, x1, y1] = o.r; const [p, q, u, v] = hz ? [y0, y1, x0, x1] : [x0, x1, y0, y1];
          return c > p - 1 && c < q + 1 && v > a && u < b ? { a: Math.max(a, u), b: Math.min(b, v), o } : null; }).filter(Boolean).sort((p, q) => p.a - q.a);
        // קטעי גבול בין חדר לחדר בלי קיר (מעבר פתוח)
        const solid = (p, q) => A.walls.some(([x0, y0, x1, y1]) => { const m = (p + q) / 2, e = c - inward * 2; return hz ? m > x0 && m < x1 && e > y0 && e < y1 : m > y0 && m < y1 && e > x0 && e < x1; });
        const strip = (p, q, lo, hi, t, mat) => { if (q - p < .5) return; const t2 = t * U * inward, s = [Math.min(c, c + t2), Math.max(c, c + t2)]; seg(hz ? [p, s[0], q, s[1]] : [s[0], p, s[1], q], lo, hi, mat); };
        const wallPart = (p, q) => splitSolid(p, q, solid).forEach(([p2, q2]) => room.wet ? strip(p2, q2, 0, 2.2, .008, 'wettile') : strip(p2, q2, 0, .08, .012, 'white'));
        let cur = a;
        for (const s of cuts) { wallPart(cur, s.a); if (room.wet) { strip(s.a, s.b, 0, s.o.sill, .008, 'wettile'); if (s.o.head < 2.2) strip(s.a, s.b, s.o.head, 2.2, .008, 'wettile'); } else if (s.o.sill) strip(s.a, s.b, 0, .08, .012, 'white'); cur = Math.max(cur, s.b); }
        wallPart(cur, b);
      });
    }
    return k.build(mats);
  }

  // --- רצפות ותקרות
  const polyMesh = (poly, y, mat, flip) => {
    const s = new THREE.Shape(poly.map(([x, y2]) => new THREE.Vector2(X(x), -Z(y2))));
    const g = new THREE.ShapeGeometry(s).toNonIndexed(); g.rotateX(-Math.PI / 2);
    if (flip) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const v = [p.getX(i), p.getZ(i)]; p.setX(i, p.getX(i + 1)); p.setZ(i, p.getZ(i + 1)); p.setX(i + 1, v[0]); p.setZ(i + 1, v[1]); } g.computeVertexNormals(); }
    g.translate(0, y, 0); planarUV(g);
    const m = new THREE.Mesh(g, mats[mat]); m.receiveShadow = true; m.castShadow = flip; return m;
  };
  const floors = new THREE.Group(), ceiling = new THREE.Group(), slab = new Kit();
  for (const r of A.rooms) {
    const f = polyMesh(r.poly, r.wet ? .002 : 0, r.out ? 'outfloor' : r.wet ? 'wetfloor' : 'floor'); f.userData.walk = true; floors.add(f);
    if (!r.out) ceiling.add(polyMesh(r.ceil || r.poly, H, 'ceil', true));
  }
  for (const o of A.openings) if (!o.sill) { // ספים
    const [x0, y0, x1, y1] = o.r; const f = polyMesh([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], .001, 'floor'); f.userData.walk = true; floors.add(f);
    ceiling.add(polyMesh([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], H, 'ceil', true));
  }
  // מעברים פתוחים בין חדרים
  for (const [a, b, c, d] of A.passages || []) { const q = [[a, b], [c, b], [c, d], [a, d]]; floors.add(polyMesh(q, 0, 'floor')); ceiling.add(polyMesh(q, H, 'ceil', true)); }
  for (const r of [...A.walls, ...A.parapets, ...A.openings.map(o => o.r)]) rectBox(slab, r, -.25, -.002, 'cap');
  for (const r of A.rooms) for (const [a, b, c, d] of rectsOf(r.poly)) rectBox(slab, [a, b, c, d], -.25, -.004, 'cap');
  if (A.stairs?.dir === 'up') rectBox(slab, A.stairs.click, -.25, -.004, 'cap');
  floors.add(slab.build(mats));
  const pit = new Kit(); shaft(A, pit, rectBox); ceiling.add(pit.build(mats));

  // --- ריהוט
  const fixed = new Kit(), furn = new Kit(), shadeF = new THREE.Group(), shadeX = new THREE.Group();
  for (const it of A.items) {
    const k = it.fixed ? fixed : furn, rot = ROT[it.face], x = X(it.at[0]), z = Z(it.at[1]);
    if (!F[it.t]) throw new Error('רהיט לא מוכר: ' + it.t);
    k.place(x, z, rot);
    const [w, d, c = d / 2] = F[it.t](k, it);
    if (w) { // צל מגע רך מתחת לרהיט
      const s = new THREE.Mesh(new THREE.PlaneGeometry(w + .3, d + .3), mats.blob);
      s.rotation.set(-Math.PI / 2, 0, rot); s.position.set(x + Math.sin(rot) * c, .006, z + Math.cos(rot) * c); s.renderOrder = 1;
      (it.fixed ? shadeX : shadeF).add(s);
    }
  }
  const furniture = furn.build(mats); furniture.add(shadeF);
  const fixtures = fixed.build(mats); fixtures.add(shadeX);

  // הצללה רכה בפינות (רצפה ותקרה)
  floors.add(cornerShade(A, X, Z, U, .004, mats.shade, 1)); ceiling.add(cornerShade(A, X, Z, U, H - .003, mats.shade, -1));

  // גופי תאורה שקועים
  const spots = new Kit();
  for (const r of A.rooms) if (r.label) for (const d of [-40, 40]) { const wide = r.label[0] + d; if (!r.out && inside(r.poly, wide, r.label[1])) spots.cyl(.05, .01, X(wide), H - .008, Z(r.label[1]), 'spot'); }
  ceiling.add(spots.build(mats));
  // גג אטום מעל הדירה, כדי שהשמש תיכנס רק מהחלונות
  const roof = new Kit();
  for (const r of A.rooms) if (!r.out) for (const q of rectsOf(r.ceil || r.poly)) rectBox(roof, q, H + .005, H + .2, 'parapet');
  for (const r of [...A.walls, ...A.openings.map(o => o.r)]) if (r[1] > (A.front ?? 330) && !r[4]) rectBox(roof, r, H + .005, H + .2, 'parapet');
  ceiling.add(roof.build(mats));

  for (const r of A.walls) colliders.push(r);
  for (const r of A.parapets) colliders.push(r.slice(0, 4));
  for (const w of A.rails || []) for (const [x, y] of w.pts) colliders.push([x - 12, y - 12, x + 12, y + 12]);
  return { full: structure(99), low: structure(1.25), floors, ceiling, furniture, fixtures, colliders, X, Z, U, H };
}

export function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; }

function eachEdge(poly, fn) {
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length], hz = y0 === y1;
    const c = hz ? y0 : x0, a = hz ? Math.min(x0, x1) : Math.min(y0, y1), b = hz ? Math.max(x0, x1) : Math.max(y0, y1), m = (a + b) / 2;
    fn(hz, c, a, b, inside(poly, hz ? m : c + 1, hz ? c + 1 : m) ? 1 : -1);
  }
}
function splitSolid(p, q, solid) { // מחלק קטע לחלקים שיש מאחוריהם קיר
  const out = []; let s = null;
  for (let v = p; v < q; v += 1) { const e = Math.min(v + 1, q); if (solid(v, e)) { if (s === null) s = v; } else if (s !== null) { out.push([s, v]); s = null; } }
  if (s !== null) out.push([s, q]); return out;
}
function rectsOf(poly) { // פירוק מצולע למלבנים. ליד קשת נשארים רק מלבנים שכולם בפנים
  const xs = [...new Set(poly.map(p => p[0]))].sort((a, b) => a - b), ys = [...new Set(poly.map(p => p[1]))].sort((a, b) => a - b), out = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) if ([[xs[i] + .1, ys[j] + .1], [xs[i + 1] - .1, ys[j] + .1], [xs[i] + .1, ys[j + 1] - .1], [xs[i + 1] - .1, ys[j + 1] - .1]].every(p => inside(poly, ...p))) out.push([xs[i], ys[j], xs[i + 1], ys[j + 1]]);
  return out;
}
function cornerShade(A, X, Z, U, y, mat, up) {
  const pos = [], col = [];
  for (const r of A.rooms) if (!r.out) eachEdge(r.poly, (hz, c, a, b, inn) => {
    splitSolid(a, b, (p, q) => A.walls.some(([x0, y0, x1, y1]) => { const m = (p + q) / 2, e = c - inn * 2; return hz ? m > x0 && m < x1 && e > y0 && e < y1 : m > y0 && m < y1 && e > x0 && e < x1; })).forEach(([p, q]) => {
      const w = Math.min(.32 * U, (q - p) / 2), e = c + inn * w, P = (s, t) => hz ? [X(s), y, Z(t)] : [X(t), y, Z(s)];
      const v = [P(p, c), P(q, c), P(q, e), P(p, e)], al = [.3, .3, 0, 0];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...v[i]); col.push(.16, .13, .1, al[i]); }
    });
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const m = new THREE.Mesh(g, mat); m.renderOrder = 1; return m;
}
