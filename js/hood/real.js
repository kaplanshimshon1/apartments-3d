// מה שנותן תחושה של צילום: חומרים מצולמים, הצללה רכה של הסביבה, שמיים מצולמים, עצים ומכוניות
import * as THREE from 'three';
const FILES = { stone: [4.8, 2.4, 1], fence: [1.8, .9, 1], coping: [1.6, .4, 1], pave: [2, 2, 1], brick: [2, 2], cycle: [2, 2], deck: [2.4, 2.4], asphalt: [3.2, 3.2], roof: [5, 5], plaster: [2.4, 2.4], grass: [3.4, 3.4], dirt: [3.6, 3.6], leaves: [0, 0], bark: [1, 1] };
export const TX = {};
const base = new URL('../../assets/hood/', import.meta.url).href, L = new THREE.TextureLoader();
export async function loadAll(phone) {
  const get = (n, srgb, size) => L.loadAsync(base + n + '.webp').then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = phone ? 4 : 12; if (size) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size[0], 1 / size[1]); } return t; });
  const jobs = Object.entries(FILES).flatMap(([k, [w, h, n]]) => [get(k, true, w && [w, h]).then(t => { TX[k] = t; }), ...(n ? [get(k + '_n', false, [w, h]).then(t => { TX[k + '_n'] = t; })] : [])]);
  jobs.push(get('sky', true).then(t => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; TX.sky = t; }), fetch(base + 'trees.bin').then(r => { if (!r.ok) throw Error('trees'); return r.arrayBuffer(); }).then(b => { TX.trees = b; })); await Promise.all(jobs);
}

// --- הצללת סביבה: מפת גבהים של כל השכונה מלמעלה, שממנה כל נקודה יודעת כמה שמיים היא רואה
const AREA = [-262, -562, 524, 1088], U = { hT: { value: null }, hA: { value: new THREE.Vector4(...AREA) } };
export function heights(renderer, scene, phone) {
  const w = phone ? 1024 : 2048, rt = new THREE.WebGLRenderTarget(w, w * 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), [x, z, W, H] = AREA, c = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 200); c.position.set(x + W / 2, 100, z + H / 2); c.up.set(0, 0, -1); c.lookAt(x + W / 2, 0, z + H / 2);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(y,y,y,1.);}' });
  const hid = []; scene.traverse(o => { if (o.isMesh && (o.renderOrder < 0 || o.userData.flat) && o.visible) { o.visible = false; hid.push(o); } }); const bg = scene.overrideMaterial, col = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  scene.overrideMaterial = m; renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null); renderer.setClearColor(col, a); scene.overrideMaterial = bg; renderer.shadowMap.autoUpdate = au; hid.forEach(o => { o.visible = true; }); m.dispose(); U.hT.value = rt.texture;
}
{ const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; U.hT.value = t; }
const FN = `varying vec3 vWP; varying vec3 vWN; uniform sampler2D hT; uniform vec4 hA;
float h2(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float hAt(vec2 p,float l){return textureLod(hT,vec2((p.x-hA.x)/hA.z,1.-(p.y-hA.y)/hA.w),l).r;}
float skyAO(){ vec3 p=vWP; vec3 n=normalize(vWN); float k=float(textureSize(hT,0).x)/524.; if(k<1.) return 1.; float b=log2(k); float up=abs(n.y)>.5?.0:1.;
 float h0=hAt(p.xz+n.xz*.75,b*.5)-p.y; float cov=smoothstep(.35,1.6,h0)*(n.y<-.5?1.:.85); if(n.y<-.5) cov=1.;
 float o=0.; o+=.26*clamp((hAt(p.xz+n.xz*1.3,b+1.)-p.y)/1.3,0.,2.); o+=.30*clamp((hAt(p.xz+n.xz*3.4,b+2.3)-p.y)/4.,0.,2.); o+=.34*clamp((hAt(p.xz+n.xz*9.,b+3.8)-p.y)/11.,0.,1.6);
 float g=up*.22*exp(-max(p.y,0.)*1.1); return max(.13,exp(-o*(1.-.45*cov))*(1.-.52*cov)*(1.-g)); }
`;
// o: rows - ערבוב נדבכי האבן כדי שלא יחזרו על עצמם, anti - שבירת חזרות בקרקע, wall - בליה של קיר, ground - כתמים, leaf - עלים, worn - צבע כביש שחוק
export function real(m, o = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', `#include <project_vertex>
vec4 wq=vec4(transformed,1.); vec3 wn=objectNormal;
#ifdef USE_INSTANCING
wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
#endif
vWP=(modelMatrix*wq).xyz; vWN=mat3(modelMatrix)*wn;`);
    const smp = o.rows ? `vec4 TX(sampler2D t,vec2 u){float r=${o.rows > 1 ? `floor(fract(u.y)*${o.rows}.)` : '0.'},b=floor(u.y);return textureGrad(t,u+vec2(h2(vec2(r*3.7+1.5,b+11.))*.999,0.),dFdx(u),dFdy(u));}` : o.anti ? 'vec4 TX(sampler2D t,vec2 u){return mix(texture2D(t,u),texture2D(t,mat2(.8,.6,-.6,.8)*u*.71+.37),smoothstep(.3,.7,n2(vWP.xz*.21)));}' : 'vec4 TX(sampler2D t,vec2 u){return texture2D(t,u);}';
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FN + smp).replace('#include <map_fragment>', `#ifdef USE_MAP
diffuseColor*=TX(map,vMapUv); ${o.sat ? `diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,${o.sat});` : ''}
#endif
{ vec3 p=vWP; ${o.wall ? 'vec2 t=abs(vWN.x)>abs(vWN.z)?p.zy:p.xy; float q=n2(t*vec2(.16,.13)+3.)*.55+n2(t*vec2(1.9,.10))*.3+n2(t*.9)*.15; diffuseColor.rgb*=(.84+.27*q)*mix(vec3(1.),vec3(1.03,1.,.95),n2(t*.35+9.)); if(abs(vWN.y)<.5) diffuseColor.rgb*=1.-.20*exp(-max(p.y,0.)*2.2)*(.4+n2(t*1.7));' : ''}
${o.ground ? `float q=n2(p.xz*.045)*.45+n2(p.xz*.19+7.)*.33+n2(p.xz*.83+2.)*.22; diffuseColor.rgb*=${(1 - o.ground).toFixed(2)}+${(2 * o.ground).toFixed(2)}*q;` : ''}
${o.lush ? 'float w=n2(p.xz*.11+31.)*.6+n2(p.xz*.5)*.4; diffuseColor.rgb*=mix(vec3(1.45,1.12,.95),vec3(.98,.93,1.05),smoothstep(.22,.62,w));' : ''}
${o.worn ? 'diffuseColor.rgb*=mix(.62,1.,smoothstep(.2,.5,n2(p.xz*2.3)*.6+n2(p.xz*11.)*.4));' : ''} }`);
    f = f.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', 'TX(normalMap,vNormalMapUv)'));
    f = f.replace('#include <aomap_fragment>', `float sao=skyAO(); reflectedLight.indirectDiffuse*=sao; reflectedLight.indirectSpecular*=mix(sao,1.,${o.glass ? '.55' : '.0'}); ${o.leaf ? 'reflectedLight.directDiffuse*=1.15; reflectedLight.directSpecular*=.12; reflectedLight.indirectSpecular*=.15;' : ''}`);
    if (o.leaf) f = f.replace('#include <alphatest_fragment>', 'vec2 du=dFdx(vMapUv)*1024.,dv=dFdy(vMapUv)*1024.; diffuseColor.a*=1.+max(0.,.5*log2(max(dot(du,du),dot(dv,dv))))*.32;\n#include <alphatest_fragment>').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    s.fragmentShader = f;
  };
  const k = JSON.stringify(o); m.customProgramCacheKey = () => k; return m;
}

// --- שמיים מצולמים, השמש שבתמונה מיושרת עם השמש שמטילה צל
export function skyMesh(SUN) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: TX.sky }, a: { value: Math.atan2(SUN.z, SUN.x) }, g: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);}',
    fragmentShader: `varying vec3 p; uniform sampler2D t; uniform float a; uniform vec3 g; void main(){ vec3 d=normalize(p); float e=asin(clamp(d.y,0.,1.))/1.5707963, u=.5994+(atan(d.z,d.x)-a)/6.2831853; gl_FragColor=vec4(textureLod(t,vec2(u,clamp(e,.002,.998)),0.).rgb*g,1.);\n#include <colorspace_fragment>\n}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); s.renderOrder = -1000; s.frustumCulled = false; s.userData.flat = 1; return s;
}
// הצבע שאחרי עיבוד התמונה (ACES) ייתן בדיוק את צבע האופק
export function unACES(target, exposure) { const f = c => { const v = c.map(q => q * exposure / .6), M = (m, a) => m.map(r => r[0] * a[0] + r[1] * a[1] + r[2] * a[2]), i = M([[.59719, .35458, .04823], [.076, .90834, .01566], [.0284, .13383, .83777]], v).map(q => (q * (q + .0245786) - .000090537) / (q * (.983729 * q + .432951) + .238081)); return M([[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]], i); }; let c = [...target]; for (let k = 0; k < 200; k++) { const r = f(c); c = c.map((q, i) => Math.max(.001, q * (1 + .6 * (target[i] / Math.max(.001, r[i]) - 1)))); } return new THREE.Color().setRGB(...c); }

// --- עצים מהקובץ: ענפים, ועלים כתמונות
export function trees() {
  const b = TX.trees, n = new DataView(b).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, out = {}, A = (T, [p, l]) => new T(b.slice(o + p, o + p + l * T.BYTES_PER_ELEMENT));
  for (const m of meta) {
    const P = Float32Array.from(A(Int16Array, m.lp), v => v / 2000), U0 = A(Uint8Array, m.lu), nv = P.length / 3, N = new Float32Array(P.length), C = new Float32Array(P.length), uv = new Float32Array(nv * 2), I = []; let R = 0; for (let i = 0; i < nv; i++) R = Math.max(R, Math.hypot(P[i * 3] - m.c[0], P[i * 3 + 1] - m.c[1], P[i * 3 + 2] - m.c[2]));
    const cu = m.cell % 2 * .5, cv = m.cell < 2 ? .5 : 0; for (let q = 0; q < nv / 4; q++) { const j = (q * 7919 % 97) / 97, mir = q % 2; for (let k = 0; k < 4; k++) { const i = q * 4 + k, d = [0, 1, 2].map(a => P[i * 3 + a] - m.c[a]), l = Math.hypot(...d) || 1, r = l / R, v = (.52 + .5 * Math.min(1, r * 1.35)) * (.84 + .3 * j) * (.82 + .2 * Math.max(0, d[1] / R + .4)), nn = [d[0] / l, d[1] / l + .55, d[2] / l], nl = Math.hypot(...nn); for (let a = 0; a < 3; a++) N[i * 3 + a] = nn[a] / nl; C[i * 3] = v * (.95 + .18 * j); C[i * 3 + 1] = v; C[i * 3 + 2] = v * .9; uv[i * 2] = cu + .5 * (mir ? 1 - U0[i * 2] : U0[i * 2]); uv[i * 2 + 1] = cv + .003 + .494 * U0[i * 2 + 1]; } I.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); }
    const G = (p, nn, u, c, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(i); return g; };
    const bp = Float32Array.from(A(Int16Array, m.bp), v => v / 2000), bu = A(Float32Array, m.bu); (out[m.name] ??= [])[m.lod] = { leaf: G(P, N, uv, C, I), bark: G(bp, Float32Array.from(A(Int8Array, m.bn), v => v / 127), bu, new Float32Array(bp.length).fill(.9), [...A(Uint16Array, m.bi)]) };
  } return out;
}

// --- מכונית: גוף מעוגל מחתכים, חלונות, פנסים וגלגלים. אורך לאורך z, החזית ב-z+
export function carGeo(kind = 0, far = 0) {
  const g = { paint: { p: [], i: [], c: [], n: [] }, gls: { p: [], i: [], c: [], n: [] } }, S = kind ? { L: 2.2, w: .9, roof: 1.66, cab: [-2.05, -1.75, .55, 1.3], hood: 1.02, tail: 1.06 } : { L: 2.15, w: .87, roof: 1.44, cab: [-1.75, -.95, .3, 1.25], hood: .88, tail: .98 };
  const lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, N = far ? 14 : 44, belt = z => z > S.cab[3] ? lerp(S.hood, S.hood - .2, sm((z - S.cab[3]) / (S.L - S.cab[3])) ** 1.6) : z < S.cab[0] ? lerp(S.tail, S.tail - .06, (S.cab[0] - z) / (S.L + S.cab[0] + .001)) : lerp(S.tail, S.hood, (z - S.cab[0]) / (S.cab[3] - S.cab[0])), roof = z => z <= S.cab[0] || z >= S.cab[3] ? 0 : Math.min(sm((z - S.cab[0]) / (S.cab[1] - S.cab[0])) ** .8, sm((S.cab[3] - z) / (S.cab[3] - S.cab[2])) ** .8), wid = z => S.w * (1 - .16 * Math.pow(Math.abs(z) / S.L, 6) - .05 * (z / S.L) ** 2);
  const ring = z => { const w = wid(z), b = belt(z), h = roof(z), end = Math.pow(Math.abs(z) / S.L, 10), lo = .24 + .1 * end, y1 = lerp(b, S.roof - .07, h), y2 = lerp(b + .025, S.roof, h), tx = lerp(.95, .74, h); return [[w * .9, lo], [w * .985, lo + .08], [w, .55], [w * .985, b - .1], [w * .95, b - .02], [w * lerp(.9, .925, h), lerp(b, b + .03, h)], [w * lerp(.8, tx, h), y1], [w * lerp(.68, .6, h), y2], [0, y2 + .025]]; };
  const zs = Array.from({ length: N + 1 }, (_, i) => -S.L + 2 * S.L * i / N), Rn = zs.map(ring), M = 9;
  const quad = (o, P, col) => { const k = o.p.length / 3; for (const q of P) { o.p.push(...q); o.c.push(...col); } o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  // גוף חלק: רשת אחת עם נורמלים מחושבים
  for (const s of [1, -1]) { const o = g.paint, k0 = o.p.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { const [x, y] = Rn[i][j]; o.p.push(x * s, y, zs[i]); const d = y < .36 ? [.12, .12, .12] : [1, 1, 1]; o.c.push(...d); } for (let i = 0; i < N; i++) for (let j = 0; j + 1 < M; j++) { const a = k0 + i * M + j, b = a + 1, c = a + M, d = c + 1; s > 0 ? o.i.push(a, b, c, b, d, c) : o.i.push(a, c, b, b, c, d); } }
  for (const e of [0, N]) { const o = g.paint, z = zs[e], P = Rn[e], k = o.p.length / 3; for (const s of [1, -1]) for (const [x, y] of P) { o.p.push(x * s, y, z); o.c.push(...(y < .42 ? [.12, .12, .12] : [1, 1, 1])); } for (let j = 0; j + 1 < M; j++) { const a = k + j, b = a + 1, c = a + M, d = c + 1; e ? o.i.push(a, b, c, b, d, c) : o.i.push(a, c, b, b, c, d); } }
  // חלונות: מוצמדים לגוף, מעט החוצה
  const at = (z, t) => { const r = ring(z), a = r[5], b = r[6]; return [lerp(a[0], b[0], t) + .006, lerp(a[1], b[1], t) + .004, z]; }, gl = [.03, .035, .04]; const zz = (a, b, n) => { for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); for (const s of [1, -1]) { const P = [at(q, .1), at(p, .1), at(p, .86), at(q, .86)].map(v => [v[0] * s, v[1], v[2]]); quad(g.gls, s > 0 ? P : P.reverse(), gl); } } };
  const mid = (S.cab[1] + S.cab[2]) / 2; zz(S.cab[0] + .32, mid - .28, far ? 2 : 7); zz(mid - .2, S.cab[3] - .36, far ? 2 : 8); const NI = far ? 2 : 6, NJ = far ? 1 : 5;
  const top = (z, u) => { const r = ring(z); const P = [r[8], r[7], r[6]], t = Math.abs(u) * 2, i = Math.min(1, Math.floor(t)), f = t - i; return [lerp(P[i][0], P[i + 1][0], f) * Math.sign(u || 1), lerp(P[i][1], P[i + 1][1], f) + .008, z]; }, wind = (a, b, dir) => { for (let i = 0; i < NI; i++) for (let j = -NJ; j < NJ; j++) { const p = lerp(a, b, i / NI), q = lerp(a, b, (i + 1) / NI), U = v => v / NJ * .93; const P = [top(q, U(j)), top(q, U(j + 1)), top(p, U(j + 1)), top(p, U(j))]; quad(g.gls, dir > 0 ? P : P, gl); } }; wind(S.cab[2] + .1, S.cab[3] - .1, 1); wind(S.cab[0] + .1, S.cab[1] - .05, 1);
  // פנסים, לוחית, מראות
  for (const s of [1, -1]) { const F = (z, x0, x1, y0, y1, c) => { const P = [[x0 * s, y0, z], [x1 * s, y0, z], [x1 * s, y1, z], [x0 * s, y1, z]]; quad(g.gls, (z > 0) === (s > 0) ? P : P.reverse(), c); }; F(S.L + .008, .42, S.w * .78, .56, .68, [.8, .82, .85]); F(-S.L - .008, .4, S.w * .78, .68, .84, [.45, .015, .015]); if (s > 0) { F(S.L + .009, -.36, .36, .42, .52, [.03, .03, .03]); F(-S.L - .009, -.26, .26, .5, .61, [.75, .62, .1]); } }
  const box = (x0, y0, z0, x1, y1, z1, c, o = g.paint) => { const v = (a, b, d) => [a ? x1 : x0, b ? y1 : y0, d ? z1 : z0]; for (const q of [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]]) quad(o, q.map(a => v(...a)), c); };
  if (!far) for (const s of [1, -1]) { const x = S.w * .93; box(Math.min(s * x, s * (x + .15)), S.hood + .04, S.cab[3] - .5, Math.max(s * x, s * (x + .15)), S.hood + .16, S.cab[3] - .38, [1, 1, 1]); }
  // גלגלים בתוך קשת כהה
  for (const s of [1, -1]) for (const z of [-S.L * .62, S.L * .64]) { const x = S.w * s, R = .33, n = far ? 8 : 18, disc = (r, X, c, r0 = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = [[X, R + Math.sin(a) * r0, z + Math.cos(a) * r0], [X, R + Math.sin(a) * r, z + Math.cos(a) * r], [X, R + Math.sin(b) * r, z + Math.cos(b) * r], [X, R + Math.sin(b) * r0, z + Math.cos(b) * r0]]; quad(g.gls, s < 0 ? P : P.reverse(), typeof c === 'function' ? c(i) : c); } }; if (!far) disc(.4, x + .004 * s, [.008, .008, .008]); disc(R, x + .012 * s, [.02, .02, .021]); disc(.225, x + .018 * s, i => i % 3 === 2 ? [.05, .05, .05] : [.42, .43, .45], .05); }
  const out = {}; for (const [k, m] of [['car', 'paint'], ['carg', 'gls']]) { const o = g[m], G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); G.setIndex(o.i); G.computeVertexNormals(); out[k] = G; } return out;
}
