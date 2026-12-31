// המדרגות הפנימיות בדופלקס. אותו מהלך מדרגות נבנה בשתי הקומות: בתחתונה עולים בו דרך פתח בתקרה, ובעליונה יורדים בו דרך פתח ברצפה.
export function stairs(A, k, rectBox, X, Z) {
  const S = A.stairs; if (!S) return;
  const up = S.dir === 'up', d = up ? 0 : -S.rise, H = A.height, low = 2.44, [cx0, cy0, cx1, cy1] = S.click, mid = 628.5;
  const box = (r, a, b, mat) => { if (b > a) rectBox(k, r, a, b, mat); };
  for (const [x0, y0, x1, y1, h] of S.steps) {
    const flight1 = y0 === mid, over = !flight1 && x0 > 606;         // סוף הגרם השני עובר מעל הכניסה לחדר השינה
    box([x0, y0, x1, y1], d + (over ? low : 0), d + h - .03, 'wall');
    box([x0 - (flight1 || x1 - x0 > 60 ? 0 : 1.2), y0, x1 + (flight1 ? 1.2 : 0), y1], d + h - .03, d + h, 'counter');
  }
  // מעקה בין שני הגרמים
  const F = S.steps.filter(s => s[1] === cy0 && s[2] - s[0] < 60), n = F.length, xa = F[0][0], ya = F[0][4], xb = F[n - 1][2], yb = F[n - 1][4], py = mid - 3, run = X(xb) - X(xa), rise = yb - ya, L = Math.hypot(run, rise);
  for (const [x0, , x1, , h] of F) for (const x of [x0 + 5, x1 - 5]) k.cyl(.009, .9 + (x - xa) / (xb - xa) * rise + ya - h, X(x), d + h, Z(py), 'frame', null, .009, 10);
  k.cyl(.024, L, (X(xa) + X(xb)) / 2, d + (ya + yb) / 2 + .92 - L / 2, Z(py), 'wood', [0, 0, -Math.atan2(run, rise)], .024, 16);
  if (up) return;
  // הפיר שמתחת לרצפה (בולט בסנטימטר, כדי לכסות את שפת הבטון), עם הצצה קצרה אל הקומה התחתונה
  const e = 900, lo = -S.rise;
  box([cx0 - 23.5, cy0 - 8, cx0 + 1, cy1 + 20], lo, .003, 'wall'); box([cx0, cy0 - 8, 649, cy0 + 1], lo, .003, 'wall'); box([cx0, cy1 - 1, 684.5, cy1 + 20], lo, .003, 'wall'); box([684.5, cy1, e, cy1 + 20], lo, -.26, 'wall');
  box([608, mid - 8, e, mid], lo, -.26, 'wall'); box([648, cy0, 652, 634], lo, -.003, 'wall'); box([648, 633, 685, 645], -.3, .003, 'wall'); box([683.5, 644, 692, cy1], -.3, .003, 'wall'); box([e, mid - 8, e + 8, cy1 + 20], lo, -.26, 'wall'); box([cx1, mid, e, cy1], lo - .05, lo, 'floor'); box([684.5, mid, e, cy1], -.3, -.26, 'wall'); box([649, mid, 684.5, 634], -.3, -.26, 'wall');
}
// בקומה התחתונה: השלמת התקרה סביב הפתח, והפיר שממשיך למעלה. הכול בחומר התקרה, כדי שייעלם במבט הכללי
export function shaft(A, k, rectBox) {
  const S = A.stairs; if (!S) return;
  if (S.dir === 'down') { const [a, b, , d] = S.click; for (const r of [[a, b, 649, 634], [a, 634, 684.5, d]]) rectBox(k, r, A.height, A.height + .2, 'ceil'); return; }
  const H = A.height, top = S.rise + H, [x0, y0, x1, y1] = S.click, box = (r, a, b) => rectBox(k, r, a, b, 'ceil');
  box([684.5, 628.5, x1, y1], H, H + .2); box([649, 628.5, 684.5, 634], H, H + .2); if (A.walls.some(w => w[2] === 616 && w[3] === 560)) box([616, 552, 649, y0], 2.44, H);
  box([x0 - 6, y0, x0, y1], H, top); box([x0, y0 - 6, 649, y0], H, top); box([x0, y1, 684.5, y1 + 6], H, top); box([684.5, 634, 690.5, y1], H + .2, top); box([649, 634, 684.5, 640], H + .2, top); box([649, y0, 655, 634], S.rise - .005, top); box([x0, y0, 684.5, y1], top, top + .1);
  box([649, y0, 655, 634], H + .2, S.rise - .005);
}
