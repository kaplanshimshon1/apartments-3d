// עצים לפי ez-tree (MIT), מדוללים לשתי רמות פירוט. node tools/hood/trees.mjs <ez-tree.es.js> <פלט>
import { writeFileSync } from 'fs'; import { pathToFileURL } from 'url';
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) };
const { Tree } = await import(pathToFileURL(process.argv[2]).href); const meta = [], bin = []; let off = 0;
const push = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); bin.push(b); const o = off; off += b.length; const p = (4 - off % 4) % 4; if (p) { bin.push(Buffer.alloc(p)); off += p; } return [o, a.length]; };
const SP = [['ash', 'Ash Medium', 6.6, 0], ['oak', 'Oak Medium', 6.2, 1], ['ash2', 'Ash Small', 5.4, 0], ['pine', 'Pine Small', 8.5, 2], ['red', 'Aspen Small', 6, 3]];
let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
for (const [name, preset, H, cell] of SP) for (const lod of [0, 1]) {
  s = 5; const t = new Tree(); t.loadPreset(preset); const o = t.options; o.leaves.billboard = 'single'; o.bark.textured = false;
  const sec = lod ? [6, 4, 3, 3] : [10, 6, 4, 3], seg = lod ? [5, 3, 2, 1] : [9, 5, 3, 2]; for (let i = 0; i < 4; i++) { o.branch.sections[i] = seg[i]; o.branch.segments[i] = sec[i]; } t.generate();
  const B = t.branchesMesh.geometry, L = t.leavesMesh.geometry, P = L.attributes.position.array, n = P.length / 12; let top = 0; for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]); const k = H / top;
  // דילול עלים: שומרים חלק ומגדילים אותם בהתאם
  const want = lod ? 210 : 1000, keep = Math.min(1, want / n), g = Math.min(2.9, (1 / keep) ** (lod ? .5 : .5) * 1.15), q = [], c = [0, 0, 0]; for (let i = 0; i < n; i++) if (R() < keep) q.push(i);
  const pos = [], uv = []; const mid = q.map(i => [0, 1, 2].map(a => (P[i * 12 + a] + P[i * 12 + 3 + a] + P[i * 12 + 6 + a] + P[i * 12 + 9 + a]) / 4)); for (const m of mid) for (let a = 0; a < 3; a++) c[a] += m[a] / mid.length;
  const U = L.attributes.uv.array; q.forEach((i, j) => { const b = mid[j]; for (let v = 0; v < 4; v++) { for (let a = 0; a < 3; a++) pos.push((b[a] + (P[i * 12 + v * 3 + a] - b[a]) * g) * k); uv.push(U[i * 8 + v * 2], U[i * 8 + v * 2 + 1]); } });
  let idx = [...B.index.array], bp = [...B.attributes.position.array].map(v => v * k), bn = B.attributes.normal.array, bu = B.attributes.uv.array;
  if (lod) { const f = []; for (let i = 0; i < idx.length; i += 3) { const p = [0, 1, 2].map(j => idx[i + j] * 3), d = (a, b) => Math.hypot(bp[a] - bp[b], bp[a + 1] - bp[b + 1], bp[a + 2] - bp[b + 2]); if (Math.min(d(p[0], p[1]), d(p[1], p[2]), d(p[0], p[2])) > .035) f.push(idx[i], idx[i + 1], idx[i + 2]); } idx = f; }
  const map = new Map(), vp = [], vn = [], vu = [], vi = idx.map(i => { if (!map.has(i)) { map.set(i, map.size); vp.push(bp[i * 3], bp[i * 3 + 1], bp[i * 3 + 2]); vn.push(bn[i * 3], bn[i * 3 + 1], bn[i * 3 + 2]); vu.push(bu[i * 2], bu[i * 2 + 1]); } return map.get(i); });
  const i16 = a => Int16Array.from(a, v => Math.round(Math.max(-32767, Math.min(32767, v * 2000)))); // 0.5 מ"מ
  meta.push({ name, lod, cell, c: c.map(v => +(v * k).toFixed(2)), lp: push(i16(pos)), lu: push(Uint8Array.from(uv, v => Math.round(v))), bp: push(i16(vp)), bn: push(Int8Array.from(vn, v => Math.round(v * 127))), bu: push(Float32Array.from(vu)), bi: push(Uint16Array.from(vi)) }); console.log(name, lod, 'leaves', n, '->', q.length, 'g', g.toFixed(2), 'branch tris', idx.length / 3, 'k', k.toFixed(3));
}
const h = Buffer.from(JSON.stringify(meta)), pad = Buffer.alloc((4 - (h.length + 4) % 4) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(h.length + pad.length); writeFileSync(process.argv[3], Buffer.concat([len, h, pad, ...bin])); console.log('bytes', off);
