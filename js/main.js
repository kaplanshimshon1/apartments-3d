import { GROUPS } from './catalog.js';
import { open } from './viewer.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const HOUSES = new Map(GROUPS.flatMap(g => g.buildings.map(b => [b, g]))), ALL = [...HOUSES.keys()].sort((a, b) => a - b);
const plans = {}, plan = t => plans[t] ??= fetch(`models/${t}/plan.json`).then(r => { if (!r.ok) throw new Error(t); return r.json(); });
let close = null, turn = 0, picked = 0;

// --- שרטוט קטן של הדירה, מתוך אותם נתונים של המודל
function sketch(A, mirror) {
  const [x0, z0, x1, z1] = A.core, w = x1 - x0, h = z1 - z0, ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', `${x0 - .3} ${z0 - .3} ${w + .6} ${h + .6}`); s.setAttribute('aria-hidden', 'true');
  const g = document.createElementNS(ns, 'g'); if (mirror) g.setAttribute('transform', `translate(${x0 + x1} 0) scale(-1 1)`); s.append(g);
  for (const r of A.rooms) { const p = document.createElementNS(ns, 'polygon'); p.setAttribute('points', r.poly.map(q => q.join()).join(' ')); p.setAttribute('class', r.out ? 'out' : r.wet ? 'wet' : 'in'); g.append(p); }
  return s;
}

function pick(b) {
  picked = b; const g = HOUSES.get(b), others = g.buildings.filter(x => x !== b);
  for (const c of $('buildings').children) c.setAttribute('aria-pressed', +c.textContent === b);
  $('picked').hidden = false; $('p-title').textContent = `בניין ${b}`;
  $('p-sub').textContent = `קומה ${g.floor} · דגם ${g.model}` + (others.length ? ` · אותן דירות גם ב${others.length > 1 ? 'בניינים' : 'בניין'} ${others.join(', ')}` : '');
  $('cards').replaceChildren(...Object.entries(g.apts).map(([n, [t, m, kind, rooms, dims = {}]]) => {
    const a = el('a', 'card'); a.href = `#${b}-${n}`; const pic = el('div', 'pic'), txt = el('div'), size = el('span', 'dims');
    txt.append(el('b', '', `דירה ${n}`), el('span', '', `${rooms} חדרים${kind ? ` · טיפוס ${kind}` : ''}`), size); a.append(pic, txt);
    plan(t).then(A => { pic.append(sketch(A, m)); const d = k => dims[k] || A.rooms.find(r => r.name === k).dims; size.append('סלון ', ltr(d('חדר דיור')), ' · מרפסת ', ltr(d('מרפסת'))); }).catch(() => {});
    return a; }));
}
const ltr = x => { const s = el('bdi', '', x); s.dir = 'ltr'; return s; };

function search(go) { // מבין "52", "52 5", "בניין 52 דירה 5" וגם "דירה 5 בניין 52"
  const q = $('q').value, say = t => { $('msg').textContent = t; }; const n = (q.match(/\d+/g) || []).map(Number); say('');
  if (!n.length) { if (go) say('כתבו מספר בניין, לדוגמה 52'); return; }
  const named = w => +(q.match(new RegExp(w + '\\D{0,6}(\\d+)')) || [])[1] || 0;
  const a0 = named('דירה'); let b = named('ב[ני]*ן') || (a0 ? n.find((x, i) => i !== n.indexOf(a0)) || 0 : HOUSES.has(n[0]) ? n[0] : n.find(x => HOUSES.has(x)) || n[0]);
  if (!b) { if (go) say('חסר מספר בניין, לדוגמה: בניין 52 דירה 5'); return; }
  const a = a0 || n.find((x, i) => i !== n.indexOf(b)) || 0;
  if (!HOUSES.has(b)) { if (go || String(b).length > 1) { $('picked').hidden = true; picked = 0; say(`בניין ${b} לא נמצא. הבניינים שבאתר: ${ALL.join(', ')}`); } return; }
  if (b !== picked) pick(b);
  if (a && !HOUSES.get(b).apts[a]) return say(`בבניין ${b} יש באתר דירות 4, 5, 6 ו-7`);
  if (go && a) location.hash = `${b}-${a}`; else if (go) $('picked').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

async function route() {
  const [, b, n] = location.hash.match(/^#(\d+)-(\d+)$/) || [], g = HOUSES.get(+b), apt = g?.apts[n], my = ++turn;
  close?.(); close = null; document.body.classList.toggle('home', !apt);
  if (!apt) { document.title = 'דירות בתלת מימד'; $('q').value = ''; $('msg').textContent = ''; return; }
  const [t, m, kind, rooms, dims] = apt; pick(+b); document.title = `בניין ${b} דירה ${n}`; $('title').textContent = `בניין ${b}, דירה ${n}`;
  $('sub').textContent = [`קומה ${g.floor}`, `${rooms} חדרים`, kind && `טיפוס ${kind}`].filter(Boolean).join(' · ');
  $('apts').replaceChildren(...Object.keys(g.apts).map(k => { const a = el('a', '', k); a.href = `#${b}-${k}`; a.setAttribute('aria-label', `דירה ${k}`); if (k === n) a.setAttribute('aria-current', 'page'); return a; }));
  try { const c = await open(t, !!m, dims); if (my === turn) close = c; else c(); }
  catch (e) { console.error(e); if (my === turn) { $('load').hidden = false; $('load').textContent = /404/.test(e) ? 'ההדמיה של הדירה הזו עדיין בהכנה. בקרוב היא תופיע כאן.' : 'לא הצלחנו לטעון את המודל. כדאי לרענן את הדף או לנסות דפדפן אחר.'; } }
}

$('buildings').append(...ALL.map(b => { const c = el('button', '', b); c.type = 'button'; c.setAttribute('aria-pressed', 'false'); c.setAttribute('aria-label', `בניין ${b}`); c.onclick = () => { pick(b); $('picked').scrollIntoView({ block: 'nearest' }); }; return c; }));
$('q').oninput = () => search(false);
$('find').onsubmit = e => { e.preventDefault(); search(true); };
$('back').onclick = e => { e.preventDefault(); location.hash = ''; };
addEventListener('hashchange', route); route();
