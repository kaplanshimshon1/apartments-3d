import { GROUPS, apartment } from './catalog.js';
import { open } from './viewer.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const HOUSES = new Map(GROUPS.flatMap(g => g.buildings.map(b => [b, g]))), ALL = [...HOUSES.keys()].sort((a, b) => a - b);
const plans = {}, plan = t => plans[t] ??= fetch(`models/${t}/plan.json`).then(r => { if (!r.ok) throw new Error(t); return r.json(); });
const link = h => location.pathname + location.search + '#' + h, pdf = (g, n) => `plans/${g.buildings[0]}-${n}.pdf`;
const list = a => a.slice(0, -1).join(', ') + ' ו-' + a.at(-1);
$('back').href = link('');
let close = null, turn = 0, picked = 0;

// --- שרטוט קטן של הדירה, מתוך אותם נתונים של המודל
function sketch(A, mirror, north) {
  const [x0, z0, x1, z1] = A.core, w = x1 - x0, h = z1 - z0, ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', `${x0 - .3} ${z0 - .3} ${w + .6} ${h + .6}`); s.setAttribute('aria-hidden', 'true'); if (A.kind === 'shop') s.setAttribute('class', 'big');
  const g = document.createElementNS(ns, 'g'); if (mirror) g.setAttribute('transform', `translate(${x0 + x1} 0) scale(-1 1)`); s.append(g);
  for (const r of A.rooms) { if (A.kind === 'shop' && r.out) continue; const p = document.createElementNS(ns, 'polygon'); p.setAttribute('points', r.poly.map(q => q.join()).join(' ')); p.setAttribute('class', r.out ? 'out' : r.wet ? 'wet' : 'in'); g.append(p); }
  const c = document.createElementNS(ns, 'g'), t = document.createElementNS(ns, 'text'), a = document.createElementNS(ns, 'path'); c.setAttribute('class', 'north'); c.setAttribute('transform', `translate(${A.kind === 'shop' ? x0 + 7 : mirror ? x0 + 2 : x1 - 2} ${A.kind === 'shop' ? z0 + 6 : z1 - 1.5})${A.kind === 'shop' ? ' scale(2.4)' : ''}`);
  a.setAttribute('d', 'M0-1.15L.55.75L0 .4L-.55.75z'); a.setAttribute('transform', `rotate(${north})`); t.textContent = 'צ'; const r = north * Math.PI / 180; t.setAttribute('x', Math.sin(r) * 1.75); t.setAttribute('y', -Math.cos(r) * 1.75); c.append(a, t); s.append(c);
  return s;
}

function pick(b) {
  picked = b; const g = HOUSES.get(b), others = g.buildings.filter(x => x !== b);
  for (const c of $('buildings').children) c.setAttribute('aria-pressed', +c.textContent === b);
  $('picked').hidden = false; $('p-title').textContent = `בניין ${b}`;
  $('p-sub').textContent = `דגם ${g.model}` + (others.length ? ` · אותן דירות גם ב${others.length > 1 ? 'בניינים' : 'בניין'} ${others.join(', ')}` : '');
  $('cards').replaceChildren(...Object.keys(g.apts).map(n => {
    const i = apartment(g, b, n);
    const card = el('div', 'card'), a = el('a', 'open'), doc = el('a', 'pdf', 'התוכנית המקורית (PDF)'); a.href = link(`${b}-${n}`); doc.href = pdf(g, n); doc.target = '_blank'; doc.rel = 'noopener'; doc.setAttribute('aria-label', `התוכנית המקורית של ${name(n)}, קובץ PDF`); const pic = el('div', 'pic'), txt = el('div'), size = el('span', 'dims');
    txt.append(el('b', '', i.shop ? 'חלק מסחרי' : `דירה ${n}${i.kind && ` · ${i.kind}`}`), el('span', '', [i.shop ? i.facts : `${i.rooms} חדרים`, i.floors, i.type && `טיפוס ${i.type}`].filter(Boolean).join(' · ')), size, el('span', 'wind', i.wind[0])); a.append(pic, txt);
    plan(i.types[0]).then(A => { pic.append(sketch(A, i.mirror, i.north)); if (i.shop) return size.append('כולל סיור מהרחוב אל תוך החנויות'); const d = k => i.dims[k] || A.rooms.find(r => r.name === k).dims; size.append('סלון ', ltr(d('חדר דיור')), ' · מרפסת ', ltr(d('מרפסת'))); }).catch(() => {});
    if (i.shop) card.append(a, doc); else { const v = el('a', 'pdf', 'מבט מהמרפסת'), w = el('div', 'links'); v.href = `סיור-בשכונה/#${b}-${n}`; v.setAttribute('aria-label', `מבט מהמרפסת של דירה ${n}`); w.append(v, doc); card.append(a, w); } return card; }));
}
const name = n => +n ? `דירה ${n}` : 'החלק המסחרי';
const ltr = x => { const s = el('bdi', '', x); s.dir = 'ltr'; return s; };

function search(go) { // מבין "52", "52 5", "בניין 52 דירה 5" וגם "דירה 5 בניין 52"
  const q = $('q').value, say = t => { $('msg').textContent = t; }; const n = (q.match(/\d+/g) || []).map(Number); say('');
  if (!n.length && /מסחר|חנו/.test(q)) { if (go) location.hash = '62-0'; else pick(62); return; }
  if (!n.length) { if (go) say('כתבו מספר בניין, לדוגמה 52'); return; }
  const named = w => +(q.match(new RegExp(w + '\\D{0,6}(\\d+)')) || [])[1] || 0;
  const a0 = named('דירה'); let b = named('ב[ני]*ן') || (a0 ? n.find((x, i) => i !== n.indexOf(a0)) || 0 : HOUSES.has(n[0]) ? n[0] : n.find(x => HOUSES.has(x)) || n[0]);
  if (!b) { if (go) say('חסר מספר בניין, לדוגמה: בניין 52 דירה 5'); return; }
  const a = a0 || n.find((x, i) => i !== n.indexOf(b)) || 0;
  if (!HOUSES.has(b)) { if (go || String(b).length > 1) { $('picked').hidden = true; picked = 0; say(`בניין ${b} לא נמצא. הבניינים שבאתר: ${ALL.join(', ')}`); } return; }
  if (b !== picked) pick(b);
  if (/מסחר|חנו/.test(q)) { if (!HOUSES.get(b).shop) return say('חלק מסחרי יש באתר רק בבניין 62'); if (go) location.hash = `${b}-0`; return; }
  if (a && !HOUSES.get(b).apts[a]) return say(`בבניין ${b} יש באתר דירות ${list(Object.keys(HOUSES.get(b).apts).filter(Number))}`);
  if (go && a) location.hash = `${b}-${a}`; else if (go) $('picked').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

async function route() {
  const [, b, n] = location.hash.match(/^#(\d+)-(\d+)$/) || [], g = HOUSES.get(+b), apt = g?.apts[n];
  turn++;
  close?.(); close = null; document.body.classList.toggle('home', !apt);
  if (!apt) { document.title = 'תוכניות דירות בתלת מימד 613'; $('q').value = ''; $('msg').textContent = ''; return; }
  const i = apartment(g, +b, n); pick(+b); document.title = `בניין ${b} ${name(n)}`; $('title').textContent = `בניין ${b}, ${name(n)}`; document.body.classList.toggle('shop', !!i.shop);
  for (const [k, a, z] of [['over', 'מבט כללי', 'מבט מבחוץ'], ['walk', 'סיור בדירה', 'סיור מהרחוב']]) $('modes').querySelector(`[data-mode=${k}]`).textContent = i.shop ? z : a;
  $('list').firstChild.data = i.shop ? 'שטחים ' : 'חדרים '; $('list').lastChild.textContent = i.shop ? 'נמדדו מהתוכנית' : 'מידות מהתוכנית, בס"מ';
  $('sub').textContent = [!i.shop && i.kind, i.floors, i.shop ? i.facts : `${i.rooms} חדרים`, i.type && `טיפוס ${i.type}`, i.wind[0]].filter(Boolean).join(' · ');
  $('pdf').href = pdf(g, n); $('air').querySelector('p').textContent = i.wind[1];
  $('compass').setAttribute('aria-label', `חץ צפון. ${i.wind[0]}`);
  $('apts').replaceChildren(...Object.keys(g.apts).map(k => { const a = el('a', '', +k ? k : 'מסחרי'); a.href = link(`${b}-${k}`); a.setAttribute('aria-label', name(k)); if (k === n) a.setAttribute('aria-current', 'page'); return a; }));
  // בדופלקס כל קומה היא מודל נפרד. עוברים ביניהן בכפתורים או במדרגות
  const show = async (k, mode) => {
    const me = ++turn; close?.(); close = null; $('load').hidden = true;
    [...$('levels').children].forEach((x, j) => { x.setAttribute('aria-pressed', j === k); });
    try { const c = await open(i.types[k], i.mirror, i.dims, i.north, { mode, shop: i.shop, stairs: i.duplex && { name: k ? `ירידה לקומה ${i.floor}` : `עלייה לקומה ${i.floor + 1}`, go: walk => show(1 - k, walk ? 'stairs' : 'over') } }); if (me === turn) close = c; else c(); }
    catch (e) { console.error(e); if (me === turn) { $('load').hidden = false; $('load').textContent = /404/.test(e) ? 'ההדמיה של הדירה הזו עדיין בהכנה. בקרוב היא תופיע כאן.' : 'לא הצלחנו לטעון את המודל. כדאי לרענן את הדף או לנסות דפדפן אחר.'; } }
  };
  $('levels').hidden = !i.duplex; $('levels').replaceChildren(...(i.duplex ? [0, 1] : []).map(k => { const x = el('button', '', `קומה ${i.floor + k}`); x.type = 'button'; x.onclick = () => { if (x.getAttribute('aria-pressed') !== 'true') show(k, window.apt?.state.mode || 'over'); }; return x; }));
  show(0, 'over');
}

$('buildings').append(...ALL.map(b => { const c = el('button', '', b); c.type = 'button'; c.setAttribute('aria-pressed', 'false'); c.setAttribute('aria-label', `בניין ${b}`); c.onclick = () => { pick(b); $('picked').scrollIntoView({ block: 'nearest' }); }; return c; }));
$('q').oninput = () => search(false);
$('find').onsubmit = e => { e.preventDefault(); search(true); };
$('back').onclick = e => { e.preventDefault(); location.hash = ''; };
addEventListener('hashchange', route); route();
