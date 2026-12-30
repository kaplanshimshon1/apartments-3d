# תוכניות דירות בתלת מימד

אתר פשוט (HTML, CSS ו-JavaScript, בלי שרת) לצפייה בדירות בתלת מימד: מבט כללי, מבט מלמעלה וסיור בתוך הדירה.
האור והצללים מחושבים מראש במנוע הדמיה (Blender Cycles) ונשמרים כתמונות, ולכן האתר נראה כמו הדמיה וגם רץ בטלפון.

## מה האתר טוען
- `index.html`, `style.css`, `js/main.js`: העמוד והתצוגה.
- `models/<דירה>/`: המודל המוכן (`model.glb`), מפות האור (`light*.webp`, ובסיומת `-s` לטלפון) ו-`plan.json` עם החדרים והמידות.
- `vendor/three`: ספריית three.js (גרסה 0.188.0, רישיון MIT).

## איך נוצר מודל של דירה
`apartments/<דירה>.js` מכיל את הקירות, הפתחים, החדרים והריהוט, בקואורדינטות של תוכנית המכר. ממנו:

1. `node tools/export.mjs apartments/X.js data.json models/X/plan.json`
2. `python tools/textures.py <דגמים> tex` (חומרים)
3. `python tools/bake.py data.json tex <דגמים> out 4096 24` (חישוב האור)
4. `python tools/pack.py out models/X` ואז `node tools/pack.mjs out/raw.glb models/X/model.glb`

צריך Python עם `bpy`, `numpy` ו-`pillow`, ו-Node עם `three`, `@gltf-transform/*`, `meshoptimizer` ו-`sharp`.
הדגמים מגיעים מחבילת npm בשם `fitout-assets`, ומפוענחים עם `node tools/decode.mjs`.

## קרדיטים
עציצים, מנורה, אגרטלים, שולחן מרפסת וחומרים (אלון, פשתן, שטיח, טיח): [Poly Haven](https://polyhaven.com), רישיון CC0.

## הנחות שלא מופיעות בתוכנית
גובה תקרה 2.70 מ', דלתות 2.10 מ', אדן חלון 1.00 מ' (1.50 מ' ברחצת הורים), מעקה מרפסת 1.05 מ'.

## הפעלה במחשב
האתר צריך לרוץ מכתובת אינטרנט ולא מקובץ. במחשב: `npx http-server .`
