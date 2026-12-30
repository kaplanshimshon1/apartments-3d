import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import A from '../apartments/m-a2-25-0-6.js';
import { STYLES } from './styles.js';
import { makeMaterials, applyStyle } from './materials.js';
import { buildApartment } from './build.js';

const $ = id => document.getElementById(id), stage = $('stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('title').textContent = A.title; $('sub').textContent = A.sub;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping;
stage.prepend(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(38, 1, .05, 200); camera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight('#ffffff', '#d9c7aa', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 }); scene.add(sun);
const lamp = new THREE.PointLight('#fff1dc', 0, 9, 1.4); scene.add(lamp);

const mats = makeMaterials(renderer.capabilities.getMaxAnisotropy());
const M = buildApartment(A, mats);
const world = new THREE.Group(); world.add(M.full, M.low, M.floors, M.ceiling, M.furniture, M.fixtures); scene.add(world);
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.ShadowMaterial({ opacity: .16 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.26; ground.receiveShadow = true; scene.add(ground);

const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = !still; orbit.maxPolarAngle = 1.4; orbit.minDistance = 3; orbit.maxDistance = 45; orbit.enabled = false;

const state = { mode: 'over', low: false, furniture: true, labels: true, style: 0 };
try { Object.assign(state, JSON.parse(localStorage.getItem('apt3d') || '{}'), { mode: 'over' }); } catch {}
if (!STYLES[state.style]) state.style = 0;
const save = () => { try { localStorage.setItem('apt3d', JSON.stringify(state)); } catch {} };

// --- רשימות בממשק
const rooms = A.rooms.filter(r => !r.hidden);
$('rooms').innerHTML = rooms.map((r, i) => `<button data-i="${i}"><b></b><span dir="ltr"></span></button>`).join('');
[...$('rooms').children].forEach((b, i) => { b.children[0].textContent = rooms[i].name; b.children[1].textContent = rooms[i].dims; });
$('styles').innerHTML = STYLES.map((s, i) => `<button data-i="${i}"><i>${s.dots.map(d => `<u style="background:${d}"></u>`).join('')}</i>${s.name}</button>`).join('');
const labels = rooms.map(r => { const d = document.createElement('div'); d.className = 'label'; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = r.name; s.textContent = r.dims; s.dir = 'ltr'; d.append(b, s); $('labels').append(d); return { d, p: new THREE.Vector3(M.X(r.label[0]), .9, M.Z(r.label[1])) }; });

// --- מצבי תצוגה
let yaw = 0, pitch = 0, fly = null, dirty = 3; const keys = {};
const poke = () => { dirty = 3; };
function refresh() {
  const walk = state.mode === 'walk', low = state.low && !walk;
  M.full.visible = !low; M.low.visible = low; M.ceiling.visible = walk; M.furniture.visible = state.furniture;
  $('labels').hidden = walk || !state.labels; orbit.enabled = !walk;
  sun.position.set(...(walk ? [-5, 7.5, -10] : [-8, 15, 5])); sun.intensity = walk ? 3.4 : 2; hemi.intensity = walk ? .85 : .55; scene.environmentIntensity = walk ? .42 : .38; renderer.toneMappingExposure = 1;
  scene.background = new THREE.Color(walk ? '#cfe0ea' : STYLES[state.style].c.page); ground.visible = !walk;
  renderer.shadowMap.needsUpdate = true;
  applyStyle(mats, STYLES[state.style].c);
  document.body.classList.toggle('walk', walk);
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === state.mode);
  for (const b of $('styles').children) b.setAttribute('aria-pressed', +b.dataset.i === state.style);
  for (const k of ['furniture', 'labels', 'low']) $('t-' + k).checked = state[k];
  $('hint').textContent = walk ? (matchMedia('(pointer: coarse)').matches ? 'גוררים כדי להסתכל מסביב, נוגעים ברצפה כדי ללכת לשם' : 'גוררים כדי להסתכל מסביב, לוחצים על הרצפה או על החצים כדי ללכת') : 'גוררים כדי לסובב, גלגלת או צביטה להגדלה. לחיצה על חדר נכנסת אליו';
  save(); poke();
}
function overview(top) {
  state.mode = top ? 'top' : 'over'; mark(-1); lamp.intensity = 0; refresh();
  camera.fov = 38; const a = camera.aspect, t = new THREE.Vector3(.05, 0, -.1);
  const half = Math.tan(camera.fov * Math.PI / 360), d = Math.max((top ? 7 : 6.2) / half, 7.4 / (half * a)) + 1.5;
  camera.position.copy(t).add(top ? new THREE.Vector3(0, d, .01) : new THREE.Vector3(.07, .84, .54).normalize().multiplyScalar(d));
  orbit.target.copy(t); camera.updateProjectionMatrix(); orbit.update(); fly = null;
}
function enter(i) {
  const [[x, y], [tx, ty]] = rooms[i].view, was = state.mode === 'walk';
  state.mode = 'walk'; mark(i); refresh();
  camera.fov = camera.aspect < 1 ? 80 : 68; camera.updateProjectionMatrix();
  camera.position.set(M.X(x), 1.6, M.Z(y)); yaw = Math.atan2(-(tx - x), -(ty - y)); pitch = rooms[i].wet ? -.42 : -.16; fly = null;
}
function mark(i) { [...$('rooms').children].forEach((b, j) => { b.setAttribute('aria-pressed', i === j); if (i === j) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); }

$('modes').onclick = e => { const m = e.target.closest('button')?.dataset.mode; if (m === 'walk') enter(0); else if (m) overview(m === 'top'); };
$('rooms').onclick = e => { const b = e.target.closest('button'); if (b) enter(+b.dataset.i); };
$('styles').onclick = e => { const b = e.target.closest('button'); if (b) { state.style = +b.dataset.i; refresh(); } };
for (const k of ['furniture', 'labels', 'low']) $('t-' + k).onchange = e => { state[k] = e.target.checked; refresh(); };

// --- תנועה בסיור
const R = .2 * M.U;
const blocked = (x, z) => { const px = x * M.U + A.origin[0], py = z * M.U + A.origin[1]; return M.colliders.some(([a, b, c, d]) => px > a - R && px < c + R && py > b - R && py < d + R) || !(px > 569 && px < 1558 && py > 206 && py < 1132); };
const ray = new THREE.Raycaster(), P = new THREE.Vector2(); let drag = null;
canvas.addEventListener('pointerdown', e => { poke(); if (state.mode !== 'walk') return; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag) return; const f = camera.fov * Math.PI / 180 / stage.clientHeight; yaw += (e.clientX - drag.x) * f; pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - drag.y) * f)); drag.x = e.clientX; drag.y = e.clientY; poke(); });
canvas.addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('pointerup', e => {
  if (!drag) return; const tap = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7; drag = null; if (!tap) return;
  const b = canvas.getBoundingClientRect(); P.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
  ray.setFromCamera(P, camera); const hit = ray.intersectObjects([M.full, M.floors, M.fixtures], true).find(h => h.object.material !== mats.glass && h.object.material !== mats.shade && h.object.material !== mats.blob);
  if (hit?.object.userData.walk && !blocked(hit.point.x, hit.point.z)) { if (still) { camera.position.x = hit.point.x; camera.position.z = hit.point.z; poke(); } else fly = { a: camera.position.clone(), b: new THREE.Vector3(hit.point.x, 1.6, hit.point.z), t: 0 }; }
});
const NAV = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => { if (state.mode === 'walk' && NAV[e.code] && !e.target.closest('input')) { keys[NAV[e.code]] = 1; e.preventDefault(); poke(); } });
addEventListener('keyup', e => { if (NAV[e.code]) keys[NAV[e.code]] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
for (const b of $('pad').children) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = 1; poke(); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { keys[k] = 0; }); }

let last = 0; const v = new THREE.Vector3();
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min((now - last) / 1000, .05); last = now;
  if (state.mode === 'walk') {
    const p = camera.position;
    if (fly) { fly.t = Math.min(1, fly.t + dt / Math.max(.5, fly.a.distanceTo(fly.b) / 3)); p.lerpVectors(fly.a, fly.b, fly.t * fly.t * (3 - 2 * fly.t)); if (fly.t === 1) fly = null; poke(); }
    const mv = (keys.f || 0) - (keys.b || 0), tn = (keys.l || 0) - (keys.r || 0);
    if (tn) { yaw += tn * 1.7 * dt; poke(); }
    if (mv) { fly = null; const s = 1.7 * dt * mv, dx = -Math.sin(yaw) * s, dz = -Math.cos(yaw) * s; if (!blocked(p.x + dx, p.z)) p.x += dx; if (!blocked(p.x, p.z + dz)) p.z += dz; poke(); }
    camera.rotation.set(pitch, yaw, 0); lamp.position.set(p.x, 2.35, p.z); lamp.intensity = 2.2;
  } else if (orbit.update()) poke();
  if (dirty <= 0) return; dirty--;       // מציירים רק כשמשהו השתנה, כדי לחסוך סוללה
  renderer.render(scene, camera);
  if (!$('labels').hidden) for (const l of labels) { v.copy(l.p).project(camera); l.d.style.transform = `translate(${(v.x + 1) / 2 * stage.clientWidth}px,${(1 - v.y) / 2 * stage.clientHeight}px) translate(-50%,-50%)`; }
}
let first = true;
const ro = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (first) { first = false; overview(false); } poke(); });
ro.observe(stage);
canvas.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; poke(); });
$('load').remove(); requestAnimationFrame(tick);
window.apt = { enter, overview, state, refresh, camera, look: (x, y, tx, ty, p = -.16) => { camera.position.set(M.X(x), 1.6, M.Z(y)); yaw = Math.atan2(x - tx, y - ty); pitch = p; poke(); } };
