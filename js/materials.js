import * as THREE from 'three';

function tex(size, meters, draw, aniso) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / meters, 1 / meters);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
const noise = (g, n, a, size, w = 2, h = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '60,45,30'},${rnd() * a})`; g.fillRect(rnd() * size, rnd() * size, w, h); } };
// אריחים: nx על ny באריח טקסטורה אחד, עם רובה דקה ושינויי גוון קלים
const tiles = (nx, ny, vary, grout) => (g, z) => {
  g.fillStyle = grout; g.fillRect(0, 0, z, z);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = 255 - rnd() * vary | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * z / nx + 1, j * z / ny + 1, z / nx - 2, z / ny - 2); }
  for (let i = 0; i < 26; i++) { const x = rnd() * z, y = rnd() * z, r = 30 + rnd() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rnd() > .5 ? 'rgba(255,255,255,.07)' : 'rgba(110,95,75,.035)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
};
const grain = (g, z) => { g.fillStyle = '#eee'; g.fillRect(0, 0, z, z); for (let i = 0; i < 900; i++) { const v = rnd() > .45 ? '90,60,35' : '255,255,255'; g.fillStyle = `rgba(${v},${rnd() * .09})`; g.fillRect(rnd() * z, 0, .6 + rnd() * 2.4, z); } };
const weave = (g, z) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, z, z); noise(g, 9000, .16, z, 2, 1); };

export function makeMaterials(aniso) {
  const T = { floor: tex(1024, 1.6, tiles(2, 2, 7, '#c9c6c0'), aniso), wet: tex(512, 1.2, tiles(2, 2, 12, '#bdbab4'), aniso), wall: tex(512, 1.2, tiles(2, 4, 7, '#cfccc6'), aniso), out: tex(512, .8, tiles(2, 2, 16, '#aaa69c'), aniso), wood: tex(512, .9, grain, aniso), cloth: tex(256, .35, weave, aniso) };
  const map = { floor: ['floor', .38], wetfloor: ['wet', .5], wettile: ['wall', .28], outfloor: ['out', .85], wood: ['wood', .6], wood2: ['wood', .6], entry: ['wood', .6], sofa: ['cloth', 1], cushion: ['cloth', 1], rug: ['cloth', 1], bedA: ['cloth', 1], bedB: ['cloth', 1], bedC: ['cloth', 1], linen: ['cloth', 1] };
  const M = {};
  const std = (k, o) => M[k] = new THREE.MeshStandardMaterial({ roughness: .7, ...o });
  for (const k in map) std(k, { map: T[map[k][0]], roughness: map[k][1] });
  for (const k of ['wall', 'parapet', 'cap', 'pot', 'plant', 'plant2', 'book1', 'book2', 'book3', 'book4', 'book5']) std(k, { roughness: .92 });
  for (const k of ['front', 'front2', 'door', 'mamad']) std(k, { roughness: .5 });
  std('upper', { roughness: .55 }); std('counter', { roughness: .25 }); std('white', { roughness: .3 }); std('ceil', { color: '#fbfaf6', emissive: '#fff8ec', emissiveIntensity: .26, roughness: .95 });
  std('metal', { metalness: .75, roughness: .3 }); std('frame', { metalness: .4, roughness: .45 }); std('dark', { roughness: .6 }); std('screen', { roughness: .15 });
  std('gold', { color: '#c8a95a', metalness: .5, roughness: .4 }); std('mirror', { metalness: .95, roughness: .06 });
  std('lamp', { color: '#fff3dc', emissive: '#ffdfae', emissiveIntensity: .7 }); std('spot', { color: '#fff', emissive: '#fff4e0', emissiveIntensity: 2 });
  std('glass', { transparent: true, opacity: .22, roughness: .05, metalness: .1, depthWrite: false });
  M.shade = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const b = document.createElement('canvas'); b.width = b.height = 128; const g = b.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(35,26,18,.5)'; g.fillRect(17, 17, 94, 94);
  M.blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(b), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  M._wood = T.wood;
  return M;
}
export function applyStyle(M, c) {
  for (const k in c) if (M[k]?.color) M[k].color.set(c[k]);
  M.front2.color.set(c.linen);
  const w = c.upper === c.wood; M.upper.map = w ? M._wood : null; M.upper.needsUpdate = true;
}
