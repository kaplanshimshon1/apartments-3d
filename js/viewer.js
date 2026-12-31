import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// open(type, mirror, dims, north, opt): מציג דירה אחת (או קומה אחת בדופלקס). mirror = הדירה בבניין הזה היא תמונת ראי של המודל. מחזיר פונקציה שסוגרת הכול.
// opt.mode = איך להתחיל ('over', 'top', 'walk' או 'stairs'), opt.stairs = { name, go(walk) } המעבר לקומה השנייה
export async function open(type, mirror, dims = {}, north = 0, opt = {}) {
const DIR = `models/${type}/`, off = new AbortController(), on = { signal: off.signal };
const $ = id => document.getElementById(id), stage = $('stage'); let alive = true, raf = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
const canvas = renderer.domElement; stage.prepend(canvas); $('load').hidden = false; $('load').textContent = 'טוען את הדירה…';
const close = () => { alive = false; off.abort(); cancelAnimationFrame(raf); ro?.disconnect(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); $('labels').replaceChildren(); $('rooms').replaceChildren(); document.body.classList.remove('walk'); delete window.apt; };
let ro = null; try {
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200); camera.rotation.order = 'YXZ';

// --- טעינה, עם התקדמות אמיתית
const progress = e => { if (alive && e.total) $('load').textContent = `טוען את הדירה… ${Math.min(99, Math.round(e.loaded / e.total * 100))}%`; };
async function lightmap(n) {
  const r = await fetch(DIR + n + (phone ? '-s' : '') + '.webp'); if (!r.ok) throw new Error(`${n} ${r.status}`);
  const b = await r.blob();
  const t = new THREE.Texture(await createImageBitmap(b, { colorSpaceConversion: 'none' }));
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const [A, gltf, lightA, lightB] = await Promise.all([fetch(DIR + 'plan.json').then(r => r.json()), loader.loadAsync(DIR + 'model.glb', progress), lightmap('light'), lightmap('light-furniture')]);
if (!alive) return close;
let lightEmpty = null;
// תמונת ראי: הופכים את ציר x של כל נתוני התוכנית, והמודל עצמו מוצג הפוך
const flipR = ([a, b, c, d]) => mirror ? [-c, b, -a, d] : [a, b, c, d], flipP = ([x, z]) => [mirror ? -x : x, z];
for (const r of A.rooms) { r.poly = r.poly.map(flipP); r.label = flipP(r.label); r.view = r.view.map(flipP); r.dims = dims[r.name] || r.dims; }
A.walls = A.walls.map(flipR); A.passages = A.passages.map(flipR); A.core = flipR(A.core);
if (A.stairs) { A.stairs.arrive = A.stairs.arrive.map(flipP); A.stairs.steps = A.stairs.steps.map(q => [...flipR(q), q[4]]); }

// --- חומרים: כל האור כבר מחושב במפות האור. מהסביבה מגיעות רק השתקפויות
const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.25), wallsMat = [], all = [], roof = [];
const furniture = new THREE.Group(), house = new THREE.Group(); scene.add(house, furniture); if (mirror) house.scale.x = furniture.scale.x = -1;
const patch = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
  .replace('irradiance += getIBLIrradiance( geometryNormal );', '')
  .replace('irradiance += lightMapIrradiance;', `#ifdef USE_NORMALMAP
    vec3 upV = normalize( ( viewMatrix * vec4( ${mirror ? '-.35' : '.35'}, .8, .45, 0. ) ).xyz ); lightMapIrradiance *= clamp( 1. + 1.1 * ( dot( normal, upV ) - dot( nonPerturbedNormal, upV ) ), .4, 1.6 );
    #endif
    irradiance += lightMapIrradiance * vec3( .93, 1., 1.13 );   // איזון לבן`)
  .replace('radiance += iblRadiance;', 'radiance += iblRadiance * mix( 1., clamp( dot( lightMapTexel.rgb, vec3( 3.2 ) ), 0., 1. ), 1. - material.roughness * .3 );'))
  .replace('#include <tonemapping_fragment>', `#if NUM_CLIPPING_PLANES > 0
    if ( dot( texture2D( lightMap, vLightMapUv ).rgb, vec3( 1. ) ) < .012 ) gl_FragColor.rgb = vec3( .103, .083, .063 );   // פנים של קיר או ארון חתוך
    #endif
    #include <tonemapping_fragment>`); }; };
const caps = new THREE.MeshBasicMaterial({ color: '#5a5147', side: THREE.BackSide, clippingPlanes: [cut] });
gltf.scene.updateMatrixWorld(true);
const owned = {}, own = (g, m) => owned[g + m.uuid] ??= m.clone();   // עותק נפרד למבנה ולריהוט, כי לכל אחד מפת אור משלו
const meshes = []; gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
for (const o of meshes) {
  let top = o; while (top.parent && top.parent !== gltf.scene) top = top.parent;
  const g = top.name[0], n = o.material.name, m = o.material = g === 'g' || g === 'C' ? o.material : own(g, o.material); o.matrix.copy(o.matrixWorld); o.matrix.decompose(o.position, o.quaternion, o.scale);
  (g === 'B' ? furniture : house).add(o); if (n === 'mirror') m.color.set('#eef2f2'); m.side = m.alphaTest ? THREE.DoubleSide : THREE.FrontSide;
  if (g === 'g') { m.transparent = true; m.opacity = .13; m.depthWrite = false; m.roughness = .02; m.metalness = 0; m.color.set('#dcebee'); m.side = THREE.DoubleSide; }
  else if (g === 'C') { o.material = new THREE.MeshBasicMaterial({ color: n === 'cap' ? '#ffffff' : '#cfc6b4', vertexColors: n === 'cap' });
    if (n === 'cap') { // יציקת הבטון נמצאת מיד מתחת לריצוף. מורידים אותה מעט וצובעים בגוון הריצוף כדי שלא תציץ דרכו
      const q = o.geometry.attributes.position, N = o.geometry.attributes.normal, P = new Float32Array(q.count * 3), K = new Float32Array(q.count * 3), dark = new THREE.Color('#5a5147'), tile = new THREE.Color('#f4e6cc'), v = new THREE.Vector3(), inv = o.matrix.clone().invert();
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrix); const up = v.y < 0 && v.y > -.02; if (up) v.y = -.07; (up && N && Math.abs(N.getY(i)) > .5 ? tile : dark).toArray(K, i * 3); v.applyMatrix4(inv).toArray(P, i * 3); }
      o.geometry = o.geometry.clone(); o.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.geometry.setAttribute('color', new THREE.BufferAttribute(K, 3)); o.geometry.computeBoundingSphere(); } }
  else { m.lightMap = g === 'B' ? lightB : lightA; m.lightMapIntensity = 4 * Math.PI; patch(m); if (g === 'A') wallsMat.push(m); for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = renderer.capabilities.getMaxAnisotropy(); }
  all.push(o.material); if (n === 'ceil' || n === 'roof') roof.push(o);
  if (g !== 'g') { const c = new THREE.Mesh(o.geometry, caps); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.userData.cap = true; c.visible = false; (g === 'B' ? furniture : house).add(c); }
}
const capMeshes = []; scene.traverse(o => { if (o.userData.cap) capMeshes.push(o); });

// שמיים רכים, בלי להמציא נוף שלא קיים
const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false,
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(vec3(.93,.94,.92),vec3(.50,.70,.90),smoothstep(-.02,.7,h));c=mix(c,vec3(.80,.78,.73),smoothstep(.0,-.12,h));gl_FragColor=vec4(pow(c,vec3(2.2)),1.);\n#include <colorspace_fragment>\n}' })); scene.add(sky);

// השתקפויות: מצלמים את החדר עצמו מהמרכז שלו
const pm = new THREE.PMREMGenerator(renderer), cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cube = new THREE.CubeCamera(.1, 200, cubeRT), envs = {};
function reflect(i) {
  if (!envs[i]) {
    const r = A.rooms[i], keep = roof.map(o => o.visible), s = sky.visible; roof.forEach(o => { o.visible = true; }); sky.visible = true; scene.environment = null;
    cube.position.set(r.label[0], 1.35, r.label[1]); cube.update(renderer, scene); envs[i] = pm.fromCubemap(cubeRT.texture).texture; roof.forEach((o, j) => { o.visible = keep[j]; }); sky.visible = s;
  }
  scene.environment = envs[i];
}
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [q, w] = p[j]; if (b > y !== w > y && x < (q - a) * (y - b) / (w - b) + a) c = !c; } return c; };
const roomAt = (x, z) => A.rooms.findIndex(r => inside(r.poly, x, z));

const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = !still; orbit.maxPolarAngle = 1.4; orbit.minDistance = 3; orbit.maxDistance = A.big ? 95 : 45;

const state = { mode: 'over', low: false, furniture: true, labels: true };
try { const s = JSON.parse(localStorage.getItem('apt3d') || '{}'); for (const k of ['low', 'furniture', 'labels']) if (typeof s[k] === 'boolean') state[k] = s[k]; } catch {}

// --- ממשק
$('rooms').innerHTML = A.rooms.map((r, i) => `<button data-i="${i}"><b></b><span dir="ltr"></span></button>`).join('');
[...$('rooms').children].forEach((b, i) => { b.children[0].textContent = A.rooms[i].name; b.children[1].textContent = A.rooms[i].dims; });
if (opt.stairs) { const b = document.createElement('button'), x = document.createElement('b'); b.className = 'stairs'; x.textContent = opt.stairs.name; b.append(x); b.onclick = () => opt.stairs.go(state.mode === 'walk'); $('rooms').append(b); }
const labels = A.rooms.map(r => { const d = document.createElement('div'); d.className = 'label'; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = r.name; s.textContent = r.dims; s.dir = 'ltr'; d.append(b); if (r.dims) d.append(s); $('labels').append(d); return { d, p: new THREE.Vector3(r.label[0], .9, r.label[1]) }; });

const EXP = r => (r.exposure || (r.wet ? 1.35 : 1)) * (state.furniture || r.wet ? 1 : .7);   // חדר ריק בהיר יותר
let fresh = false, yaw = 0, pitch = 0, fly = null, dirty = 3, room = -1; const keys = {};
const poke = () => { dirty = 3; };
async function refresh() {
  const walk = state.mode === 'walk', low = state.low && !walk;
  roof.forEach(o => { o.visible = walk; }); capMeshes.forEach(o => { o.visible = low; }); sky.visible = walk; furniture.visible = state.furniture;
  renderer.localClippingEnabled = low; for (const m of all) { const c = low ? [cut] : null; if (!!m.clippingPlanes !== low) { m.clippingPlanes = c; m.needsUpdate = true; } }
  scene.background = walk ? null : new THREE.Color('#e9e0cf'); if (!walk) renderer.toneMappingExposure = .86;
  $('labels').hidden = walk || !state.labels; orbit.enabled = !walk; document.body.classList.toggle('walk', walk);
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === state.mode);
  for (const k of ['furniture', 'labels', 'low']) $('t-' + k).checked = state[k];
  $('hint').textContent = walk ? (phone ? 'גוררים כדי להסתכל מסביב, נוגעים ברצפה כדי ללכת לשם' : 'גוררים כדי להסתכל מסביב, לוחצים על הרצפה או על החצים כדי ללכת') : 'גוררים כדי לסובב, גלגלת או צביטה להגדלה. לחיצה על חדר נכנסת אליו';
  try { localStorage.setItem('apt3d', JSON.stringify(state)); } catch {}
  poke();
  if (!state.furniture && !lightEmpty) lightEmpty = await lightmap('light-empty'); // בלי רהיטים גם הצללים שלהם נעלמים
  const L = state.furniture ? lightA : lightEmpty; if (wallsMat[0].lightMap !== L) { for (const m of wallsMat) m.lightMap = L; for (const k in envs) delete envs[k]; room = -1; }
  poke();
}
function overview(top) {
  state.mode = top ? 'top' : 'over'; mark(-1); room = 0; reflect(0); refresh();
  let [x0, z0, x1, z1] = A.core; if (top && A.big) for (const r of A.rooms) for (const [x, z] of r.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  camera.fov = 38; const a = camera.aspect, t = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2 - (top ? .3 : .55));
  const half = Math.tan(camera.fov * Math.PI / 360), d = Math.max(((z1 - z0) / 2 + (top ? 1 : A.stairs ? .7 : .2)) / half, ((x1 - x0) / 2 + 1) / (half * a)) * 1.04 + 1.5;
  camera.position.copy(t).add(top ? new THREE.Vector3(0, d, .01) : new THREE.Vector3(mirror ? -.07 : .07, .84, .54).normalize().multiplyScalar(d));
  orbit.target.copy(t); camera.updateProjectionMatrix(); orbit.update(); fly = null;
}
function enter(i) {
  const [[x, z], [tx, tz]] = A.rooms[i].view; state.mode = 'walk'; mark(i); refresh();
  camera.fov = camera.aspect < 1 ? 78 : 64; camera.updateProjectionMatrix();
  camera.position.set(x, 1.55, z); yaw = Math.atan2(x - tx, z - tz); pitch = A.rooms[i].wet ? -.4 : -.13; fly = null; fresh = true;
}
function arrive() { const [[x, z], [tx, tz]] = A.stairs.arrive; enter(Math.max(0, roomAt(x, z))); camera.position.set(x, 1.55, z); yaw = Math.atan2(x - tx, z - tz); }   // מגיעים מהמדרגות
function mark(i) { [...$('rooms').children].forEach((b, j) => { b.setAttribute('aria-pressed', i === j); if (i === j) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); }
$('modes').onclick = e => { const m = e.target.closest('button')?.dataset.mode; if (m === 'walk') enter(0); else if (m) overview(m === 'top'); };
$('rooms').onclick = e => { const b = e.target.closest('button'); if (b?.dataset.i) enter(+b.dataset.i); };
for (const k of ['furniture', 'labels', 'low']) $('t-' + k).onchange = e => { state[k] = e.target.checked; refresh(); };

// --- תנועה בסיור
const R = .2, blocked = (x, z) => A.walls.some(([a, b, c, d]) => x > a - R && x < c + R && z > b - R && z < d + R) || (roomAt(x, z) < 0 && !A.passages.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d));
const wall = (x, z) => A.walls.some(([a, b, c, d]) => x > a - .06 && x < c + .06 && z > b - .06 && z < d + .06);
const clear = (p, q) => { const n = Math.ceil(p.distanceTo(q) / .04); for (let i = 1; i < n; i++) { const x = p.x + (q.x - p.x) * i / n, z = p.z + (q.z - p.z) * i / n; if (A.walls.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)) return false; } return true; };
const ray = new THREE.Raycaster(), P = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(); let drag = null;
canvas.addEventListener('pointerdown', e => { poke(); if (state.mode !== 'walk') return; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag) return; const f = camera.fov * Math.PI / 180 / stage.clientHeight; yaw += (e.clientX - drag.x) * f; pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - drag.y) * f)); drag.x = e.clientX; drag.y = e.clientY; poke(); });
canvas.addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('pointerup', e => {
  if (!drag) return; const tap = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7; drag = null; if (!tap) return;
  const b = canvas.getBoundingClientRect(); P.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
  ray.setFromCamera(P, camera); if (opt.stairs && onStairs()) return opt.stairs.go(true);
  if (!ray.ray.intersectPlane(ground, hit) || blocked(hit.x, hit.z)) return;
  const to = new THREE.Vector3(hit.x, 1.55, hit.z); if (!clear(camera.position, to)) return;
  if (still) { camera.position.copy(to); poke(); } else fly = { a: camera.position.clone(), b: to, t: 0 };
});
function onStairs() { // האם הלחיצה פגעה במדרגה, בלי קיר באמצע
  const { origin: o, direction: d } = ray.ray;
  for (let t = .1; t < 9; t += .04) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    if (A.stairs.steps.some(([a, b, c, e, h]) => x > a && x < c && z > b && z < e && y < h)) return true;
    if (y > A.height || (y < 0 && A.stairs.dir === 'up') || (y > 0 && A.walls.some(([a, b, c, e]) => x > a && x < c && z > b && z < e))) return false; }
  return false;
}
const NAV = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => { if (state.mode === 'walk' && NAV[e.code] && !e.target.closest?.('input')) { keys[NAV[e.code]] = 1; e.preventDefault(); poke(); } }, on);
addEventListener('keyup', e => { if (NAV[e.code]) keys[NAV[e.code]] = 0; }, on);
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; }, on);
for (const b of $('pad').children) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = 1; poke(); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { keys[k] = 0; }); }

let last = 0; const v = new THREE.Vector3();
function tick(now) {
  raf = requestAnimationFrame(tick); const dt = Math.min((now - last) / 1000, .05); last = now;
  if (state.mode === 'walk') {
    const p = camera.position;
    if (fly) { fly.t = Math.min(1, fly.t + dt / Math.max(.5, fly.a.distanceTo(fly.b) / 3)); p.lerpVectors(fly.a, fly.b, fly.t * fly.t * (3 - 2 * fly.t)); if (fly.t === 1) fly = null; poke(); }
    const mv = (keys.f || 0) - (keys.b || 0), tn = (keys.l || 0) - (keys.r || 0);
    if (tn) { yaw += tn * 1.7 * dt; poke(); }
    if (mv) { fly = null; const s = 1.7 * dt * mv, dx = -Math.sin(yaw) * s, dz = -Math.cos(yaw) * s; const tight = blocked(p.x, p.z), stop = tight ? wall : blocked; if (!stop(p.x + dx, p.z)) p.x += dx; if (!stop(p.x, p.z + dz)) p.z += dz; poke(); }
    camera.rotation.set(pitch, yaw, 0);
    const r = roomAt(p.x, p.z); if (r >= 0 && r !== room) { if (room >= 0) mark(r); room = r; reflect(r); }
    const ex = r < 0 ? .95 : EXP(A.rooms[r]), d = ex - renderer.toneMappingExposure;   // החשיפה מסתגלת לחדר, כמו העין
    if (Math.abs(d) > .004) { renderer.toneMappingExposure += fresh || still ? d : d * Math.min(1, dt * 3); poke(); } fresh = false;
  } else if (orbit.update()) poke();
  if (dirty <= 0) return; dirty--;       // מציירים רק כשמשהו השתנה, כדי לחסוך סוללה
  renderer.render(scene, camera);
  { const e = camera.matrixWorld.elements, a = north * Math.PI / 180, x = Math.sin(a), z = -Math.cos(a), t = Math.atan2(x * e[0] + z * e[2], x * (e[4] - e[8]) + z * (e[6] - e[10])) * 180 / Math.PI; // מצפן
    $('needle').setAttribute('transform', `rotate(${t.toFixed(1)})`); for (const q of $('needle').querySelectorAll('text')) q.setAttribute('transform', `rotate(${(-t).toFixed(1)})`); }
  if (!$('labels').hidden) { const put = []; for (const l of labels) { // תווית שעולה על תווית קודמת מוסתרת
    v.copy(l.p).project(camera); const x = (v.x + 1) / 2 * stage.clientWidth, y = (1 - v.y) / 2 * stage.clientHeight; l.w ||= l.d.offsetWidth; l.h ||= l.d.offsetHeight;
    const hit = put.some(q => Math.abs(q.x - x) < (q.w + l.w) / 2 - 6 && Math.abs(q.y - y) < (q.h + l.h) / 2 - 4); if (!hit) put.push({ x, y, w: l.w, h: l.h });
    l.d.style.visibility = hit ? 'hidden' : ''; l.d.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; } }
}
let first = true;
ro = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (first) { first = false; if (opt.mode === 'stairs' && A.stairs) arrive(); else if (opt.mode === 'walk') enter(0); else overview(opt.mode === 'top'); } poke(); });
ro.observe(stage);
canvas.addEventListener('webglcontextrestored', () => { for (const k in envs) delete envs[k]; room = -1; poke(); });
$('load').hidden = true; raf = requestAnimationFrame(tick);
window.apt = { enter, overview, state, refresh, camera, renderer, look: (x, z, tx, tz, p = -.13) => { camera.position.set(x, 1.55, z); yaw = Math.atan2(x - tx, z - tz); pitch = p; poke(); } };
return close;
} catch (e) { if (!alive) return close; close(); throw e; }
}
