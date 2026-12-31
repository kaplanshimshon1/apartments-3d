// שלב 1: הופך קובץ דירה לגיאומטריה גולמית (קירות, מטבח, ארונות) בשביל Blender.
// node tools/export.mjs <סוג> out.json plan.json   (הסוגים מוגדרים ב-apartments/types.js)
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
import * as THREE from 'three';
import { buildApartment } from './geometry/build.js';
const A = (await import(pathToFileURL(path.resolve('apartments/types.js')))).default[process.argv[2]]; if (!A) throw new Error('סוג לא מוכר');
const SOFT = new Set(['sofa', 'coffee', 'chair', 'plant', 'bed', 'night', 'round', 'rug']); // נבנים ב-Blender
const soft = A.items.filter(i => SOFT.has(i.t)); A.items = A.items.filter(i => !SOFT.has(i.t));
const mats = new Proxy({}, { get: (t, k) => t[k] ??= Object.assign(new THREE.MeshBasicMaterial(), { name: k }) });
const M = buildApartment(A, mats), out = { meshes: [], items: [], height: A.height, big: !!A.big, decor: [], openings: [], rooms: [] };
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
for (const g of ['full', 'floors', 'ceiling', 'fixtures', 'furniture']) M[g].updateMatrixWorld(true), M[g].traverse(o => {
  if (!o.isMesh || ['shade', 'blob'].includes(o.material.name)) return;
  const q = o.geometry.toNonIndexed ? (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry) : o.geometry;
  out.meshes.push({ group: g, mat: o.material.name, pos: b64(q.attributes.position.array), uv: b64(q.attributes.uv.array) });
});
const ROT = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
for (const i of soft) out.items.push({ ...i, x: M.X(i.at[0]), z: M.Z(i.at[1]), rot: ROT[i.face] });
for (const i of A.decor || []) out.decor.push({ ...i, x: M.X(i.at[0]), z: M.Z(i.at[1]), rot: ROT[i.face] });
for (const o of A.openings) { const [a, b, c, d] = o.r; out.openings.push({ k: o.inner ? 'door' : A.front && o.glass ? 'window' : o.k, sill: o.sill, head: o.head, r: [M.X(a), M.Z(b), M.X(c), M.Z(d)] }); }
out.halls = A.halls.map(([x, y, ...h]) => [M.X(x), M.Z(y), ...h]);
for (const r of A.rooms) out.rooms.push({ name: r.name, out: !!r.out, wet: !!r.wet, poly: r.poly.map(([x, y]) => [M.X(x), M.Z(y)]), label: r.label && [M.X(r.label[0]), M.Z(r.label[1])], view: r.view && r.view.map(([x, y]) => [M.X(x), M.Z(y)]) });
fs.writeFileSync(process.argv[3], JSON.stringify(out));
// plan.json: מה שהאתר צריך לדעת חוץ מהמודל (חדרים, מידות וקירות שעוצרים הליכה)
const n = v => +v.toFixed(3), rect = ([a, b, c, d]) => [M.X(a), M.Z(b), M.X(c), M.Z(d)].map(n);
fs.writeFileSync(process.argv[4], JSON.stringify({ height: A.height, core: rect([Math.min(...A.walls.map(w => w[0])), A.coreTop ?? Math.min(...A.walls.filter(w => w[1] > 330).map(w => w[1])) - (A.big ? 190 : 182), Math.max(...A.walls.map(w => w[2])), Math.max(...A.walls.map(w => w[3]))]), big: A.big,
  stairs: A.stairs && { dir: A.stairs.dir, arrive: A.stairs.arrive.map(([x, y]) => [n(M.X(x)), n(M.Z(y))]), steps: A.stairs.steps.map(([a, b, c, d, h]) => [...rect([a, b, c, d]), n(h - (A.stairs.dir === 'up' ? 0 : A.stairs.rise))]) },
  rooms: A.rooms.filter(r => !r.hidden).map(r => ({ name: r.name, dims: r.dims, wet: r.wet, out: r.out, exposure: r.exposure, label: [n(M.X(r.label[0])), n(M.Z(r.label[1]))], view: r.view.map(([x, y]) => [n(M.X(x)), n(M.Z(y))]), poly: r.poly.map(([x, y]) => [n(M.X(x)), n(M.Z(y))]) })),
  walls: M.colliders.map(rect), passages: [...A.openings.filter(o => !o.sill && !o.closed).map(o => o.r), ...(A.passages || [])].map(rect) })); console.log(out.meshes.map(m => m.group + '/' + m.mat).join(' '), out.items.length);
