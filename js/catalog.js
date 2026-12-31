// איזה מודל מתאים לכל בניין ודירה. [סוג, 1 = תמונת ראי, סימון הטיפוס בגיליון, חדרים, מידות ששונות בגיליון הזה]
// הסוגים עצמם מוגדרים ב-apartments/types.js
// הדירות העליונות: אותו מבנה ועוד הקומה והכינוי. בדופלקס יש שני מודלים, הקומה התחתונה והעליונה
const pent = (n, floor, a, b, mir) => ({ [n]: [a, mir, 'E', 6, {}, floor, 'פנטהאוז'], [n + 1]: [b, 1 - mir, 'E', 6, {}, floor, 'פנטהאוז'] });
const duplex = (mir, ...lower) => Object.fromEntries(lower.map((t, i) => [24 + i, [[t, 'hu'], (i + mir) % 2, 'H', 7, {}, 6, 'דופלקס']]));
const D21 = { 'ממ"ד / חדר שינה': '280×380', 'מרפסת': '881×195' }, C21 = { 'מרפסת': '1501×195' };
// north = לאן מצביע חץ הצפון בגיליון (כפי שמופיע בטבלת "חץ צפון"), לפי בניין
export const GROUPS = [
  { model: 'A4-27', buildings: [17, 48], north: { left: [17, 48] }, floor: 1, apts: { 4: ['j', 0, 'JD', 4], 5: ['f', 1, 'FD', 5], 6: ['d25', 0, 'DD', 3, { 'חדר דיור': '375×415' }], 7: ['k', 1, 'KD', 4], ...duplex(0, 'hb', 'hb', 'ha', 'hb') } },
  { model: 'A4-27M', buildings: [18, 49], north: { left: [18, 49] }, floor: 1, apts: { 4: ['j', 1, 'JD', 4], 5: ['f', 0, 'FD', 5], 6: ['d25', 1, 'DD', 3, { 'חדר דיור': '375×415' }], 7: ['k', 0, 'KD', 4], ...duplex(1, 'hb', 'hb', 'ha', 'hb') } },
  { model: 'A2-25M', buildings: [19, 21, 23, 32, 34, 36, 58, 59], north: { right: [19, 36], up: [21, 23], down: [32, 34], left: [58, 59] }, floor: 1, apts: { 4: ['c25', 1, 'CD', 5], 5: ['b25', 0, 'BD', 4], 6: ['b25', 1, 'BD', 4], 7: ['d25', 0, 'DD', 3], ...pent(24, 6, 'pa', 'pb', 1) } },
  { model: 'A2-25', buildings: [20, 22, 24, 33, 35, 37, 52, 57], north: { right: [20, 37], up: [22, 24, 52], down: [33, 35], left: [57] }, floor: 1, apts: { 4: ['c25', 0, 'CD', 5], 5: ['b25', 1, 'BD', 4], 6: ['b25', 0, 'BD', 4], 7: ['d25', 1, 'DD', 3], ...pent(24, 6, 'pa', 'pb', 0) } },
  { model: 'A2-21M', buildings: [25, 26, 38], north: { left: [38], down: [25, 26] }, floor: 1, apts: { 4: ['c21', 1, 'CD', 5, C21], 5: ['b21', 0, 'BD', 4], 6: ['b21', 1, 'BD', 4], 7: ['d25', 0, 'DD', 3, D21], ...pent(20, 5, 'pc', 'pd', 1) } },
  { model: 'A2-21', buildings: [27, 39, 40, 50, 51], north: { left: [27], up: [39, 40, 50, 51] }, floor: 1, apts: { 4: ['c21', 0, 'CD', 5, C21], 5: ['b21', 1, 'BD', 4], 6: ['b21', 0, 'BD', 4], 7: ['d25', 1, 'DD', 3, D21], ...pent(20, 5, 'pc', 'pd', 0) } },
  { model: 'A3-27M', buildings: [28, 30, 42, 43], north: { up: [28, 30], down: [42, 43] }, floor: 1, apts: { 4: ['c3', 1, 'CD', 5], 5: ['b3', 0, 'BD', 4], 6: ['b3', 1, 'BD', 4], 7: ['d3', 0, 'DD', 3], ...duplex(1, 'hc', 'hd', 'hd', 'he') } },
  { model: 'A3-27', buildings: [29, 31, 41], north: { up: [29, 31], down: [41] }, floor: 1, apts: { 4: ['c3', 0, 'CD', 5], 5: ['b3', 1, 'BD', 4], 6: ['b3', 0, 'BD', 4], 7: ['d3', 1, 'DD', 3], ...duplex(0, 'hc', 'hd', 'hd', 'he') } },
  { model: 'C-23', buildings: [62], north: { left: [62] }, floor: 2, shop: true, apts: { 0: ['shop'], 4: ['s', 0, '', 4], 5: ['s', 1, '', 4], 6: ['t6', 0, '', 4], 7: ['t7', 1, '', 4], 8: ['u', 0, 'B', 4], 9: ['u', 1, 'B', 4], 10: ['u', 0, 'B', 4], 11: ['u', 1, 'B', 4], 20: ['v', 0, '', 3, {}, 6], 21: ['v', 1, '', 3, {}, 6], 22: ['v', 0, '', 3, {}, 6], 23: ['v', 1, '', 3, {}, 6] } },
];

// כיווני האוויר. באתר המרפסת תמיד למעלה והממ"ד בצד ימין (או שמאל, בתמונת ראי).
// בגיליונות של הדירות שברשימה DOWN המרפסת (או החזית) משורטטת למטה, ולכן שם הדף הפוך ביחס לאתר.
const DEG = { up: 0, right: 90, down: 180, left: 270 }, WIND = { 0: 'צפון', 90: 'מזרח', 180: 'דרום', 270: 'מערב' };
const DOWN = (g, n) => g.apts[n][0] === 'v' ? n === 20 || n === 23 : [4, 7, 8, 11, 20, 21].includes(n) || (n >= 24 && (g.apts[n][3] === 6 || n === 24 || n === 27));
export function air(g, b, n) {
  const arrow = Object.keys(g.north).find(k => g.north[k].includes(b)), north = (DEG[arrow] + (DOWN(g, +n) ? 180 : 0)) % 360;
  return { north, balcony: WIND[(360 - north) % 360], back: WIND[(540 - north) % 360], side: WIND[((g.apts[n][1] ? 270 : 90) + 360 - north) % 360] };
}

// כל מה שהאתר צריך לדעת על דירה אחת
export function apartment(g, b, n) {
  if (+n === 0) return { shop: true, types: ['shop'], mirror: false, dims: {}, north: 270, floor: 0, floors: 'קומת הקרקע', facts: '6 חנויות לפי התוכנית', kind: 'חלק מסחרי',
    wind: ['ויטרינות לרחוב במערב ולסטיו בדרום', 'החזית הארוכה, עם סטיו העמודים, פונה לדרום. החזית לרחוב פונה למערב, והפינה המעוגלת פונה לשני הכיוונים.'] };
  const [t, mirror, type, rooms, dims = {}, floor = g.floor + (n > 7 ? 1 : 0), kind = ''] = g.apts[n], w = air(g, b, n), types = [t].flat(), duplex = types.length > 1;
  const wind = kind === 'פנטהאוז' ? [`מרפסת ל${w.balcony} ול${w.side} · ממ"ד ל${w.side}`, `המרפסת הגדולה והסלון פונים ל${w.balcony} ול${w.side}. חלון הממ"ד פונה ל${w.side}, וחדרי השינה פונים ל${w.back}.`]
    : t === 'v' ? [`סלון ומרפסת ל${w.balcony} · ממ"ד ל${w.side}`, `הסלון, המרפסת שלו ומרפסת חדר השינה פונים ל${w.balcony}. חלון הממ"ד פונה ל${w.side}, ומרפסת חדר השינה פתוחה גם לשם.`]
    : duplex ? [`חלון הסלון ל${w.balcony} · מרפסת וממ"ד ל${w.side}`, `בסלון חלון גדול ל${w.balcony} ויציאה למרפסת בצד ${w.side}. חלון הממ"ד פונה ל${w.side}, וחדרי השינה פונים ל${w.balcony} ול${w.side}.`]
    : [`מרפסת ל${w.balcony} · ממ"ד ל${w.side}`, `המרפסת והסלון פונים ל${w.balcony}. צד הדירה, עם חלון הממ"ד, פונה ל${w.side}.`];
  return { types, mirror: !!mirror, type, rooms, dims, floor, kind, duplex, north: w.north, wind, floors: duplex ? `קומות ${floor} ו-${floor + 1}` : `קומה ${floor}` };
}
