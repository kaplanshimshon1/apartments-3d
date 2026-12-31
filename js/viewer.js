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
const canvas = renderer.domElement; stage.prepend(canvas); $('load').hidden = false; $('load').textContent = 'טוען את ההדמיה…';
const close = () => { alive = false; off.abort(); cancelAnimationFrame(raf); ro?.disconnect(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); $('labels').replaceChildren(); $('rooms').replaceChildren(); document.body.classList.remove('walk'); delete window.apt; };
let ro = null; try {
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200); camera.rotation.order = 'YXZ';

// --- טעינה, עם התקדמות אמיתית
const progress = e => { if (alive && e.total) $('load').textContent = `טוען את ההדמיה… ${Math.min(99, Math.round(e.loaded / e.total * 100))}%`; };
async function lightmap(n) {
  const r = await fetch(DIR + n + (phone ? '-s' : '') + '.webp'); if (!r.ok) throw new Error(`${n} ${r.status}`);
  const b = await r.blob();
  const t = new THREE.Texture(await createImageBitmap(b, { colorSpaceConversion: 'none' }));
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const SHOP = !!opt.shop;   // החלק המסחרי: יש גם רחוב, חזיתות ומגדל, ולכל אחד מפת אור משלו
const [A, gltf, lightA, lightB, lightE, lightR, lightT] = await Promise.all([fetch(DIR + 'plan.json').then(r => r.json()), loader.loadAsync(DIR + 'model.glb', progress), lightmap('light'), lightmap('light-furniture'), ...(SHOP ? ['light-street', 'light-roof', 'light-tower'].map(lightmap) : [])]);
const LM = { A: lightA, B: lightB, E: lightE, R: lightR, T: lightT }, HAZE = new THREE.Color(.80, .87, .92);
if (SHOP) { camera.far = 600; scene.fog = new THREE.Fog(HAZE, 90, 330); }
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
const v0 = new THREE.Vector3(), owned = {}, own = (g, m) => owned[g + m.uuid] ??= m.clone();   // עותק נפרד למבנה ולריהוט, כי לכל אחד מפת אור משלו
const meshes = [], flat = {}; gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
for (const o of meshes) {
  let top = o; while (top.parent && top.parent !== gltf.scene) top = top.parent;
  const g = top.name[0], n = o.material.name, m = o.material = 'gCKLVW'.includes(g) ? o.material : own(g, o.material); o.matrix.copy(o.matrixWorld); o.matrix.decompose(o.position, o.quaternion, o.scale);
  (g === 'B' ? furniture : house).add(o); if (n === 'mirror') m.color.set('#eef2f2'); m.side = m.alphaTest ? THREE.DoubleSide : THREE.FrontSide;
  if (g === 'g') { m.transparent = true; m.opacity = .13; m.depthWrite = false; m.roughness = .02; m.metalness = 0; m.color.set('#dcebee'); m.side = THREE.DoubleSide; }
  else if ('KLVW'.includes(g)) { o.material = flat[g] ??= new THREE.MeshBasicMaterial({ color: { K: '#37322e', L: '#fffaf0' }[g] || '#ffffff', vertexColors: g === 'V' || g === 'W', side: g === 'V' || g === 'W' ? THREE.DoubleSide : THREE.FrontSide }); if (g === 'L') o.material.toneMapped = false; }   // מעקות, גופי תאורה וצמחייה
  else if (g === 'C') { o.material = new THREE.MeshBasicMaterial({ color: n === 'cap' ? '#ffffff' : '#cfc6b4', vertexColors: n === 'cap' });
    if (n === 'cap') { // יציקת הבטון נמצאת מיד מתחת לריצוף. מורידים אותה מעט וצובעים בגוון הריצוף כדי שלא תציץ דרכו
      const q = o.geometry.attributes.position, N = o.geometry.attributes.normal, P = new Float32Array(q.count * 3), K = new Float32Array(q.count * 3), dark = new THREE.Color('#5a5147'), tile = new THREE.Color('#f4e6cc'), v = new THREE.Vector3(), inv = o.matrix.clone().invert();
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrix); const up = v.y < 0 && v.y > -.02; if (up) v.y = -.07; (up && N && Math.abs(N.getY(i)) > .5 ? tile : dark).toArray(K, i * 3); v.applyMatrix4(inv).toArray(P, i * 3); }
      o.geometry = o.geometry.clone(); o.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.geometry.setAttribute('color', new THREE.BufferAttribute(K, 3)); o.geometry.computeBoundingSphere(); } }
  else { m.lightMap = LM[g]; m.lightMapIntensity = 4 * Math.PI; patch(m); if (g === 'A') wallsMat.push(m); for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = renderer.capabilities.getMaxAnisotropy(); }
  all.push(o.material); if (n === 'ceil' || n === 'roof' || (SHOP && 'RTWKL'.includes(g))) roof.push(o);
  if (SHOP && g === 'T') for (const [x, y, z] of [[-47, -6, 0], [-30, -6, -64], [12, -6, -70]]) { const c = o.clone(); c.position.add(v0.set(x, y, z)); house.add(c); roof.push(c); }   // בנייני השכונה, לפי ההדמיה של היזם
  if (g !== 'g' && !SHOP) { const c = new THREE.Mesh(o.geometry, caps); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.userData.cap = true; c.visible = false; (g === 'B' ? furniture : house).add(c); }
}
const capMeshes = []; scene.traverse(o => { if (o.userData.cap) capMeshes.push(o); });

const SKY = `varying vec3 p; float H(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);} float N(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);} float F(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*N(q);q=q*2.03+7.1;a*=.5;}return s;}
void main(){ vec3 d=normalize(p); float h=d.y; vec3 c=mix(vec3(.80,.87,.92),vec3(.27,.50,.80),smoothstep(-.02,.6,h)); if(h>.01){ vec2 q=d.xz/(h+.22)*1.25; float n=F(q+3.), k=smoothstep(.52,.76,n)*smoothstep(.02,.16,h), t=F(q+3.12); c=mix(c,mix(vec3(1.),vec3(.80,.85,.91),smoothstep(.0,.16,t-n+.06)),k*.92); } gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
#include <colorspace_fragment>
}`;
// שמיים רכים, בלי להמציא נוף שלא קיים
const sky = new THREE.Mesh(new THREE.SphereGeometry(SHOP ? 400 : 90, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false,
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: SHOP ? SKY : 'varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(vec3(.93,.94,.92),vec3(.50,.70,.90),smoothstep(-.02,.7,h));c=mix(c,vec3(.80,.78,.73),smoothstep(.0,-.12,h));gl_FragColor=vec4(pow(c,vec3(2.2)),1.);\n#include <colorspace_fragment>\n}' })); scene.add(sky);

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
const roomAt = (x, z) => { const i = A.rooms.findIndex(r => !r.out && inside(r.poly, x, z)); return i >= 0 ? i : A.rooms.findIndex(r => r.out && inside(r.poly, x, z)); };

const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = !still; orbit.maxPolarAngle = SHOP ? 1.5 : 1.4; orbit.minDistance = SHOP ? 12 : 3; orbit.maxDistance = SHOP ? 130 : A.big ? 95 : 45;

const state = { mode: 'over', low: false, furniture: true, labels: true };
try { const s = JSON.parse(localStorage.getItem('apt3d') || '{}'); for (const k of ['low', 'furniture', 'labels']) if (typeof s[k] === 'boolean') state[k] = s[k]; } catch {}

// --- ממשק
$('rooms').innerHTML = A.rooms.map((r, i) => `<button data-i="${i}"><b></b><span dir="ltr"></span></button>`).join('');
[...$('rooms').children].forEach((b, i) => { b.children[0].textContent = A.rooms[i].name; b.children[1].textContent = A.rooms[i].dims; });
if (opt.stairs) { const b = document.createElement('button'), x = document.createElement('b'); b.className = 'stairs'; x.textContent = opt.stairs.name; b.append(x); b.onclick = () => opt.stairs.go(state.mode === 'walk'); $('rooms').append(b); }
const labels = A.rooms.map(r => { const d = document.createElement('div'); d.className = 'label'; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = r.name; s.textContent = r.dims; s.dir = 'ltr'; d.append(b); if (r.dims) d.append(s); $('labels').append(d); if (SHOP) d.onclick = () => enter(A.rooms.indexOf(r));
  return { d, r, p: new THREE.Vector3(r.label[0], .9, r.label[1]) }; });

const EXP = r => (r.exposure || (r.wet ? 1.35 : 1)) * (state.furniture || r.wet || (SHOP && r.out) ? 1 : SHOP ? .85 : .7);   // חדר ריק בהיר יותר
let fresh = false, yaw = 0, pitch = 0, fly = null, dirty = 3, room = -1; const keys = {};
const poke = () => { dirty = 3; };
async function refresh() {
  const walk = state.mode === 'walk', low = state.low && !walk && !SHOP, open = walk || (SHOP && state.mode === 'over');   // open = רואים את השמיים והתקרה
  roof.forEach(o => { o.visible = open; }); capMeshes.forEach(o => { o.visible = low; }); sky.visible = open; furniture.visible = state.furniture;
  renderer.localClippingEnabled = low; for (const m of all) { const c = low ? [cut] : null; if (!!m.clippingPlanes !== low) { m.clippingPlanes = c; m.needsUpdate = true; } }
  scene.background = open ? null : new THREE.Color('#e9e0cf'); if (!walk) renderer.toneMappingExposure = SHOP ? (open ? .82 : .8) : .86;
  $('labels').classList.toggle('names', SHOP && open); if (SHOP) for (const l of labels) { l.w = l.h = 0; const s = open ? l.r.sign : !l.r.out && l.r.label; l.off = !s; if (s) l.p.set(s[0], open ? 3 + Math.max(0, 5 - A.rooms.indexOf(l.r)) * 1.7 : 1, s[1]); }
  $('labels').hidden = walk || !state.labels; orbit.enabled = !walk; document.body.classList.toggle('walk', walk);
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === state.mode);
  for (const k of ['furniture', 'labels', 'low']) $('t-' + k).checked = state[k];
  $('hint').textContent = SHOP && !walk ? (open ? 'גוררים כדי לסובב. לחיצה על שם של חנות נכנסת אליה מהרחוב' : 'כך נראה השטח מלמעלה, בלי הגג. לחיצה על חנות נכנסת אליה') : walk ? (phone ? 'גוררים כדי להסתכל מסביב, נוגעים ברצפה כדי ללכת לשם' : 'גוררים כדי להסתכל מסביב, לוחצים על הרצפה או על החצים כדי ללכת') : 'גוררים כדי לסובב, גלגלת או צביטה להגדלה. לחיצה על חדר נכנסת אליו';
  try { localStorage.setItem('apt3d', JSON.stringify(state)); } catch {}
  poke();
  if (!state.furniture && !lightEmpty) lightEmpty = await lightmap('light-empty'); // בלי רהיטים גם הצללים שלהם נעלמים
  const L = state.furniture ? lightA : lightEmpty; if (wallsMat[0].lightMap !== L) { for (const m of wallsMat) m.lightMap = L; for (const k in envs) delete envs[k]; room = -1; }
  poke();
}
function overview(top) {
  state.mode = top ? 'top' : 'over'; mark(-1); room = 0; reflect(0); refresh();
  let [x0, z0, x1, z1] = A.core; if (top && A.big) for (const r of A.rooms) for (const [x, z] of r.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  camera.near = SHOP ? .5 : .1; if (SHOP && !top) {   // מבט מהרחוב אל הפינה, כמו בהדמיה של היזם
    const k = Math.max(1, 1.45 / camera.aspect) ** .8, t = new THREE.Vector3(-1, 7, 3); camera.fov = 38; camera.position.set(33, 17, 47).multiplyScalar(k * .97).add(t); orbit.target.copy(t); camera.updateProjectionMatrix(); orbit.update(); fly = null; return; }
  camera.fov = 38; const a = camera.aspect, t = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2 - (top ? .3 : .55));
  const half = Math.tan(camera.fov * Math.PI / 360), d = Math.max(((z1 - z0) / 2 + (top ? 1 : A.stairs ? .7 : .2)) / half, ((x1 - x0) / 2 + 1) / (half * a)) * 1.04 + 1.5;
  camera.position.copy(t).add(top ? new THREE.Vector3(0, d, .01) : new THREE.Vector3(mirror ? -.07 : .07, .84, .54).normalize().multiplyScalar(d));
  orbit.target.copy(t); camera.updateProjectionMatrix(); orbit.update(); fly = null;
}
function enter(i) {
  const [[x, z], [tx, tz]] = A.rooms[i].view, way = A.rooms[i].path; camera.near = .1; state.mode = 'walk'; mark(i); refresh();
  camera.fov = camera.aspect < 1 ? 78 : 64; camera.updateProjectionMatrix();
  camera.position.set(x, 1.55, z); yaw = Math.atan2(x - tx, z - tz); pitch = A.rooms[i].wet ? -.4 : SHOP && A.rooms[i].out ? .04 : -.13; fly = null; fresh = true;
  if (way && !still) { // נכנסים ברגל: מהמדרכה, דרך הדלת, אל תוך החנות
    const c = new THREE.CatmullRomCurve3(way.map(([a, b]) => new THREE.Vector3(a, 1.55, b)), false, 'centripetal'); fly = { c, t: 0, T: c.getLength() / 2.1, end: yaw }; camera.position.copy(c.getPointAt(0)); const d = c.getPointAt(.35).sub(camera.position); yaw = Math.atan2(-d.x, -d.z); pitch = .02; }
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
canvas.addEventListener('pointerdown', e => { poke(); if (state.mode !== 'walk') return; if (fly?.c) fly = null; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; canvas.setPointerCapture(e.pointerId); });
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

let last = 0; const v = new THREE.Vector3(), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), path = t => t - Math.sin(t * 2 * Math.PI) / (2 * Math.PI) * .55;   // התחלה וסיום רכים
function tick(now) {
  raf = requestAnimationFrame(tick); const dt = Math.min((now - last) / 1000, .05); last = now;
  if (state.mode === 'walk') {
    const p = camera.position;
    if (fly?.c) { // הליכה לאורך מסלול. המבט פונה קדימה ובסוף אל תוך החנות
      fly.t = Math.min(1, fly.t + dt / fly.T); p.copy(fly.c.getPointAt(Math.min(1, path(fly.t)))); const q = fly.c.getPointAt(Math.min(1, path(fly.t) + .22)), w = Math.atan2(p.x - q.x, p.z - q.z), m = Math.min(1, Math.max(0, (fly.t - .62) / .3)), k = w + turnTo(w, fly.end) * m * m * (3 - 2 * m); yaw += turnTo(yaw, k) * Math.min(1, dt * 4); pitch += (-.08 - pitch) * Math.min(1, dt); if (fly.t === 1 && Math.abs(turnTo(yaw, fly.end)) < .01) fly = null; poke(); }
    else if (fly) { fly.t = Math.min(1, fly.t + dt / Math.max(.5, fly.a.distanceTo(fly.b) / (SHOP ? 5 : 3))); p.lerpVectors(fly.a, fly.b, fly.t * fly.t * (3 - 2 * fly.t)); if (fly.t === 1) fly = null; poke(); }
    const mv = (keys.f || 0) - (keys.b || 0), tn = (keys.l || 0) - (keys.r || 0);
    if (tn) { if (fly?.c) fly = null; yaw += tn * 1.7 * dt; poke(); }
    if (mv) { fly = null; const s = (SHOP ? 2.6 : 1.7) * dt * mv, dx = -Math.sin(yaw) * s, dz = -Math.cos(yaw) * s; const tight = blocked(p.x, p.z), stop = tight ? wall : blocked; if (!stop(p.x + dx, p.z)) p.x += dx; if (!stop(p.x, p.z + dz)) p.z += dz; poke(); }
    camera.rotation.set(pitch, yaw, 0);
    const r = roomAt(p.x, p.z); if (r >= 0 && r !== room) { if (room >= 0) mark(r); room = r; reflect(r); }
    const ex = r < 0 ? .95 : EXP(A.rooms[r]), d = ex - renderer.toneMappingExposure;   // החשיפה מסתגלת לחדר, כמו העין
    if (Math.abs(d) > .004) { renderer.toneMappingExposure += fresh || still ? d : d * Math.min(1, dt * 3); poke(); } fresh = false;
  } else if (orbit.update()) poke();
  if (dirty <= 0) return; dirty--;       // מציירים רק כשמשהו השתנה, כדי לחסוך סוללה
  renderer.render(scene, camera);
  { const e = camera.matrixWorld.elements, a = north * Math.PI / 180, x = Math.sin(a), z = -Math.cos(a), t = Math.atan2(x * e[0] + z * e[2], x * (e[4] - e[8]) + z * (e[6] - e[10])) * 180 / Math.PI; // מצפן
    $('needle').setAttribute('transform', `rotate(${t.toFixed(1)})`); for (const q of $('needle').querySelectorAll('text')) q.setAttribute('transform', `rotate(${(-t).toFixed(1)})`); }
  if (!$('labels').hidden) { const put = []; for (const l of labels) { if (l.off) { l.d.style.visibility = 'hidden'; continue; } // תווית שעולה על תווית קודמת מוסתרת
    v.copy(l.p).project(camera); if (v.z > 1) { l.d.style.visibility = 'hidden'; continue; } const x = (v.x + 1) / 2 * stage.clientWidth, y = (1 - v.y) / 2 * stage.clientHeight; l.w ||= l.d.offsetWidth; l.h ||= l.d.offsetHeight;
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
