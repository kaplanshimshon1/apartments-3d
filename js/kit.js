// אוסף צורות פשוטות לפי חומר, ומאחד אותן לגוף אחד לכל חומר (כדי שירוץ מהר גם בטלפון).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export class Kit {
  constructor() { this.buckets = new Map(); this.m = new THREE.Matrix4(); }
  place(x, z, rot = 0) { this.m.makeRotationY(rot).setPosition(x, 0, z); return this; }
  add(geo, mat, x, y, z, rot) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    const t = new THREE.Matrix4();
    if (rot) t.makeRotationFromEuler(new THREE.Euler(...rot));
    t.setPosition(x, y, z);
    g.applyMatrix4(t.premultiply(this.m));
    g.deleteAttribute('uv');
    if (!this.buckets.has(mat)) this.buckets.set(mat, []);
    this.buckets.get(mat).push(g);
  }
  // w רוחב, h גובה, d עומק. x,z = מרכז, y = תחתית. r = עיגול פינות
  box(w, h, d, x, y, z, mat, r = 0) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    this.add(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
  }
  cyl(r, h, x, y, z, mat, rot, r2 = r, seg = 24) {
    this.add(new THREE.CylinderGeometry(r2, r, h, seg), mat, x, y + h / 2, z, rot);
  }
  sph(r, x, y, z, mat, sy = 1) { const g = new THREE.SphereGeometry(r, 20, 14); g.scale(1, sy, 1); this.add(g, mat, x, y, z); }
  build(mats) {
    const group = new THREE.Group();
    for (const [key, list] of this.buckets) {
      if (!mats[key]) throw new Error('חומר לא מוגדר: ' + key);
      const g = mergeGeometries(list); planarUV(g);
      const mesh = new THREE.Mesh(g, mats[key]);
      mesh.castShadow = key !== 'glass'; mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}
// מיפוי טקסטורה במטרים אמיתיים, כדי שאריח של 80 ס"מ יהיה 80 ס"מ בכל מקום
export function planarUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
