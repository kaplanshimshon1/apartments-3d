// כל רהיט נבנה כשהגב שלו ב-z=0 והחזית לכיוון z החיובי. מידות במטרים.
// כל פונקציה מחזירה [רוחב, עומק] של טביעת הרגל, לצורך צל על הרצפה.
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const legs = (k, w, d, h, t, mat) => { for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(t, h, t, i * (w / 2 - t), 0, d / 2 + j * (d / 2 - t), mat); };
const fronts = (k, x0, x1, n, y, h, z, mat, handle = 'metal') => {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + .5) * w;
    k.box(w - .006, h - .006, .02, x, y + .003, z + .01, mat);
    if (handle) k.box(Math.min(.16, w * .5), .012, .02, x, y + h - .06, z + .03, handle);
  }
};
const tap = (k, x, y, z, h = .28) => { k.cyl(.013, h, x, y, z, 'metal'); k.box(.022, .022, .2, x, y + h - .02, z + .09, 'metal', .008); k.box(.02, .05, .02, x, y + h - .04, z + .18, 'metal'); };

export const F = {
  counter(k, o) {
    const { w, d } = o;
    k.box(w, .1, d - .06, 0, 0, (d - .06) / 2, 'dark');
    k.box(w, .78, d - .03, 0, .1, (d - .03) / 2, 'front');
    fronts(k, -w / 2, w / 2, Math.round(w / .55), .1, .77, d - .03, 'front');
    k.box(w, .04, d + .01, 0, .88, (d + .01) / 2, 'counter');
    if (o.splash !== false) k.box(w, .55, .012, 0, .92, .006, 'wettile');
    if (o.sink !== undefined) {
      k.box(.6, .012, .42, o.sink, .917, d / 2 + .02, 'metal', .005);
      k.box(.52, .008, .34, o.sink, .926, d / 2 + .02, 'frame', .003);
      tap(k, o.sink, .92, .09);
    }
    if (o.hob !== undefined) {
      k.box(.6, .012, .52, o.hob, .92, d / 2, 'screen', .004);
      for (const [a, b, r] of [[-.15, .12, .09], [.15, .12, .07], [-.15, -.12, .07], [.15, -.12, .09]]) k.cyl(r, .014, o.hob + a, .93, d / 2 + b, 'dark');
      k.box(.59, .58, .012, o.hob, .22, d - .005, 'screen', .004);
      k.box(.5, .02, .03, o.hob, .72, d + .02, 'metal');
    }
    if (o.dw !== undefined) { k.box(.59, .74, .012, o.dw, .12, d - .005, 'metal', .004); k.box(.5, .02, .03, o.dw, .78, d + .02, 'frame'); }
    if (o.upper) {
      const [a, b] = o.upper, h = .75, y = 1.5;
      k.box(b - a, h, .34, (a + b) / 2, y, .17, 'upper');
      fronts(k, a, b, Math.round((b - a) / .5), y, h, .34, 'upper', null);
      if (o.hob !== undefined) k.box(.6, .04, .42, o.hob, y - .04, .21, 'metal');
    }
    return [w, d];
  },
  fridge(k, { w, d }) {
    k.box(w, 1.85, d - .05, 0, .02, (d - .05) / 2, 'metal', .02);
    k.box(w - .01, .62, .05, 0, .04, d - .03, 'metal', .015); k.box(w - .01, 1.17, .05, 0, .69, d - .03, 'metal', .015);
    k.box(.02, .35, .03, w / 2 - .07, .28, d + .01, 'frame'); k.box(.02, .7, .03, w / 2 - .07, .8, d + .01, 'frame');
    return [w, d];
  },
  basin(k, { w, d }) {
    k.box(w, .14, d, 0, .76, d / 2, 'white', .05); k.cyl(.13, .006, 0, .898, d / 2 + .03, 'metal');
    k.cyl(.05, .55, 0, .22, .09, 'white'); tap(k, 0, .9, .05, .2);
    k.box(.45, .7, .015, 0, 1.2, .012, 'mirror');
    return [w, d];
  },
  vanity(k, { w }) {
    k.box(w, .5, .46, 0, .35, .23, 'wood', .01); fronts(k, -w / 2, w / 2, 2, .35, .5, .46, 'wood');
    k.box(w + .02, .05, .49, 0, .85, .245, 'counter');
    k.cyl(.17, .1, 0, .9, .26, 'white', null, .2); k.cyl(.16, .004, 0, .999, .26, 'mirror');
    tap(k, 0, .9, .05, .24);
    k.box(w, .8, .02, 0, 1.2, .012, 'mirror'); return [w, .46];
  },
  toilet(k) {
    k.box(.4, 1.05, .16, 0, 0, .08, 'white', .01);
    k.box(.2, .13, .012, 0, .85, .165, 'metal', .005);
    k.box(.34, .3, .46, 0, .1, .4, 'white', .12); k.box(.37, .05, .52, 0, .39, .43, 'white', .024);
    return [.4, .66];
  },
  bath(k, { w, d }) {
    k.box(w, .54, .04, 0, 0, d - .02, 'white'); k.box(w, .06, .07, 0, .5, d - .035, 'white', .02); k.box(w, .06, .07, 0, .5, .035, 'white', .02);
    for (const s of [-1, 1]) { k.box(.08, .56, d, s * (w / 2 - .04), 0, d / 2, 'white', .015); }
    k.box(w, .16, d, 0, 0, d / 2, 'white');
    k.box(.02, .06, .16, w / 2 - .1, .66, d / 2, 'metal'); k.cyl(.012, 1.3, w / 2 - .03, .75, d / 2, 'metal'); k.cyl(.1, .02, w / 2 - .16, 2.03, d / 2, 'metal');
    k.box(.8, 1.5, .01, w / 2 - .4, .56, d - .03, 'glass');
    return [w, d];
  },
  shower(k, { w, d }) {
    k.box(w, .02, d, 0, 0, d / 2, 'white'); k.box(.5, .006, .06, 0, .02, .12, 'metal');
    k.box(w * .55, 2, .01, -w * .22, .02, d - .01, 'glass');
    k.cyl(.012, 1.2, w / 2 - .04, .95, d / 2, 'metal'); k.box(.3, .02, .02, w / 2 - .18, 2.14, d / 2, 'metal'); k.cyl(.12, .02, w / 2 - .33, 2.11, d / 2, 'metal');
    return [0, 0];
  },
  washer(k) {
    k.box(.59, .85, .58, 0, 0, .3, 'white', .015); k.cyl(.2, .03, 0, .4, .59, 'metal', [Math.PI / 2, 0, 0]); k.cyl(.15, .04, 0, .4, .595, 'screen', [Math.PI / 2, 0, 0]);
    k.box(.5, .07, .01, 0, .73, .59, 'frame'); return [.59, .6];
  },
  shelf(k, { w, y }) { for (const j of [0, .38]) k.box(w, .03, .3, 0, y + j, .15, 'wood'); for (let i = 0; i < 4; i++) k.box(.2, .22, .22, -w / 2 + .17 + i * .29, y + .03, .15, i % 2 ? 'linen' : 'cushion', .02); return [0, 0]; },
  panel(k) { k.box(.5, .7, .03, 0, 1.4, .015, 'white', .01); return [0, 0]; },
  boiler(k) { k.cyl(.3, 1.3, 0, .15, .3, 'white'); k.sph(.3, 0, 1.45, .3, 'white', .3); return [.6, .6]; },
  ac(k) { k.box(.95, .75, .35, 0, .1, .18, 'white', .02); k.cyl(.28, .02, -.12, .44, .36, 'frame', [Math.PI / 2, 0, 0]); return [.95, .36]; },
  filter(k) { k.box(.4, .55, .22, 0, 1.55, .11, 'white', .02); k.cyl(.07, .12, 0, 2.08, .11, 'frame'); return [0, 0]; },
  rug(k, { w, d }) { k.box(w, .012, d, 0, 0, d / 2, 'rug'); k.box(w - .16, .003, d - .16, 0, .012, d / 2, 'linen'); k.box(w - .2, .004, d - .2, 0, .012, d / 2, 'rug'); return [0, 0]; },
  sofa(k, { w }) {
    k.box(w, .3, .9, 0, .1, .47, 'sofa', .04); k.box(w, .72, .22, 0, .1, .12, 'sofa', .07);
    for (const s of [-1, 1]) k.box(.2, .55, .9, s * (w / 2 - .1), .1, .47, 'sofa', .06);
    const n = 3, cw = (w - .42) / n;
    for (let i = 0; i < n; i++) { const x = -(w - .42) / 2 + (i + .5) * cw; k.box(cw - .01, .16, .66, x, .38, .56, 'sofa', .05); k.box(cw - .03, .4, .17, x, .5, .29, 'sofa', .07); }
    for (const s of [-1, 1]) k.box(.42, .38, .13, s * (w / 2 - .45), .53, .42, 'cushion', .06);
    for (const s of [-1, 1]) for (const z of [.1, .84]) k.box(.05, .1, .05, s * (w / 2 - .1), 0, z, 'wood2');
    return [w, .92];
  },
  coffee(k, { w, d }) { k.box(w, .04, d, 0, .38, d / 2, 'wood', .015); k.box(w - .2, .025, d - .15, 0, .14, d / 2, 'wood'); legs(k, w - .06, d, .38, .045, 'wood'); k.cyl(.09, .07, -.2, .42, d / 2, 'white', null, .13); return [w, d]; },
  bookcase(k, { w }) {
    const n = Math.round(w / .93), cw = w / n, H = 2.35, D = .36;
    k.box(w - .04, H - .004, .02, 0, 0, .012, 'wood'); // שום לוח לא יושב בדיוק במישור של לוח אחר, אחרת האור יוצא שחור
    k.box(w - .04, .55, D - .004, 0, 0, D / 2 - .002, 'wood'); fronts(k, -w / 2, w / 2, n * 2, .03, .5, D, 'wood');
    for (let i = 0; i <= n; i++) k.box(.03, H, D, Math.max(-w / 2 + .015, Math.min(w / 2 - .015, -w / 2 + i * cw)), 0, D / 2 + (i % n ? -.003 : .001), 'wood');
    const sh = (H - .57) / 5;
    for (let s = 0; s <= 5; s++) {
      k.box(w - .04, .028, D, 0, .55 + s * sh, D / 2, 'wood'); if (s === 5) break;
      for (let c = 0; c < n; c++) {
        let x = -w / 2 + c * cw + .03; const end = -w / 2 + (c + 1) * cw - .03;
        while (x < end - .05) { // סדרות ספרים: כמה כרכים זהים ברצף
          const bw = .032 + rnd() * .022, bh = .22 + rnd() * .07, col = 'book' + (1 + (rnd() * 5 | 0));
          for (let v = 3 + rnd() * 7 | 0; v-- && x + bw < end;) { k.box(bw - .003, bh, .2, x + bw / 2, .578 + s * sh, .2, col); k.box(bw - .004, .012, .003, x + bw / 2, .578 + s * sh + bh * .78, .301, 'gold'); x += bw; }
        }
      }
    }
    return [w, D];
  },
  table(k, { w, d }) { k.box(w, .045, d, 0, .71, 0, 'wood', .015); for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(.07, .71, .07, i * (w / 2 - .1), 0, j * (d / 2 - .1), 'wood'); k.box(w - .5, .006, .34, 0, .755, 0, 'linen'); k.cyl(.1, .1, 0, .76, 0, 'white', null, .15); return [w, d, 0]; },
  chair(k) {
    for (const i of [-1, 1]) { k.box(.035, .43, .035, i * .19, 0, .19, 'wood2'); k.box(.035, .88, .035, i * .19, 0, -.2, 'wood2'); }
    k.box(.45, .06, .44, 0, .42, 0, 'cushion', .025); k.box(.4, .3, .03, 0, .56, -.2, 'cushion', .012); return [.45, .45, 0];
  },
  round(k) { k.cyl(.42, .03, 0, .71, 0, 'wood'); k.cyl(.035, .71, 0, 0, 0, 'frame'); k.cyl(.24, .02, 0, 0, 0, 'frame'); return [.8, .8, 0]; },
  plant(k) {
    k.cyl(.14, .36, 0, 0, 0, 'pot', null, .19);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .06 + (i % 4) * .055; k.sph(.12 + rnd() * .06, Math.cos(a) * r, .5 + i * .055, Math.sin(a) * r, i % 3 ? 'plant' : 'plant2', 1.15); }
    return [.4, .4, 0];
  },
  bed(k, { c }) {
    const w = .9, l = 2.0;
    k.box(w, .95, .05, 0, 0, .025, 'wood', .012); k.box(w, .24, l, 0, .08, l / 2 + .03, 'wood', .015);
    for (const s of [-1, 1]) for (const z of [.15, l - .08]) k.box(.06, .09, .06, s * (w / 2 - .06), 0, z, 'wood2');
    k.box(w - .03, .2, l - .05, 0, .31, l / 2 + .03, 'linen', .06);
    k.box(w + .02, .13, l * .66, 0, .42, l * .66 + .03, c, .05); k.box(w + .03, .14, .2, 0, .425, l * .37, 'linen', .05);
    k.box(.6, .13, .38, 0, .48, .28, 'linen', .06); return [w, l + .03];
  },
  night(k, { w }) { k.box(w, .4, .38, 0, .1, .19, 'wood', .01); fronts(k, -w / 2, w / 2, 1, .12, .18, .38, 'wood'); fronts(k, -w / 2, w / 2, 1, .3, .19, .38, 'wood'); legs(k, w, .38, .1, .03, 'wood2'); k.cyl(.05, .02, 0, .5, .19, 'metal'); k.cyl(.012, .2, 0, .5, .19, 'metal'); k.cyl(.12, .17, 0, .68, .19, 'lamp', null, .08); return [w, .38]; },
  wardrobe(k, { w, d = .6 }) {
    const h = 2.35, n = Math.max(2, Math.round(w / .5)), cw = w / n;
    k.box(w, h, d - .02, 0, 0, (d - .02) / 2, 'front2');
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * cw; k.box(cw - .006, h - .1, .02, x, .08, d - .01, 'front2'); k.box(.015, .4, .025, x + (i % 2 ? -1 : 1) * (cw / 2 - .05), 1, d + .01, 'metal'); }
    return [w, d];
  },
  desk(k, { w, d }) { k.box(w, .035, d, 0, .72, d / 2, 'wood', .01); k.box(.36, .55, d - .08, w / 2 - .19, .17, d / 2, 'front2'); for (const s of [-1, 1]) k.box(.04, .72, d - .05, s * (w / 2 - .02), 0, d / 2, 'wood'); for (let i = 0; i < 5; i++) k.box(.035, .22, .16, -w / 2 + .1 + i * .037, .755, .1, 'book' + (i % 5 + 1)); return [w, d]; },
};
