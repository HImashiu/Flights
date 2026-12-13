// Checks src/explore.json and data/explore.json: every place keeps the fields explore.py writes, and the fields
// tools/discover.py adds (all optional) have valid types. Usage: node tests/explore_data.test.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let fails = 0;
const bad = (where, msg) => { if (fails++ < 40) console.error('FAIL', where, msg); };

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isStr = v => typeof v === 'string';
const isUrl = v => isStr(v) && /^https:\/\//.test(v);
const nullOr = f => v => v === null || f(v);
const OLD = { t: isStr, k: isStr, d: isStr, lat: isNum, lon: isNum, img: isUrl, w: isNum, h: isNum, v: isNum, url: isUrl, r: isStr, g: nullOr(Array.isArray) };
const LENS = new Set(['arch', 'view', 'night', 'market', 'odd', 'temple', 'nature', 'city', 'museum', 'food', 'shop', 'modern']);
const NEW = {
  cov: nullOr(isUrl), cw: nullOr(isNum), ch: nullOr(isNum),
  loc: nullOr(v => isNum(v) && v >= 0), vz: nullOr(v => Number.isInteger(v) && v >= 0), vj: nullOr(v => Number.isInteger(v) && v >= 0),
  lens: v => Array.isArray(v) && v.every(x => LENS.has(x)) && new Set(v).size === v.length,
  arch_by: v => isStr(v) && v.length > 0,
  tr: nullOr(v => isNum(v) && v >= 0),
  p: nullOr(v => isNum(v) && v >= 0), pcur: nullOr(v => /^[A-Z]{3}$/.test(v)), ptier: nullOr(v => [0, 1, 2, 3].includes(v)),
  yt: v => Array.isArray(v) && v.length <= 3 && v.every(x => /^[\w-]{11}$/.test(x)),
  x: v => v === 1,
};

function check(file) {
  const d = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
  if (!d.countries || !Object.keys(d.countries).length) return bad(file, 'no countries');
  let n = 0;
  for (const [c, rows] of Object.entries(d.countries)) {
    for (const r of rows) {
      n++; const w = `${file} ${c} "${r.t}"`;
      for (const [k, ok] of Object.entries(OLD)) if (!(k in r) || !ok(r[k])) bad(w, `old field ${k} missing or wrong: ${JSON.stringify(r[k])}`);
      for (const [k, ok] of Object.entries(NEW)) if (k in r && !ok(r[k])) bad(w, `field ${k} invalid: ${JSON.stringify(r[k])}`);
      for (const g of r.g || []) {
        if (!isUrl(g.u) || !isNum(g.w) || !isNum(g.h) || !isStr(g.by)) bad(w, 'gallery entry missing u/w/h/by');
        if ('jul' in g && g.jul !== true) bad(w, 'gallery jul must be true when present');
      }
      if (r.p != null && r.pcur == null) bad(w, 'price without currency');
      if (r.p === 0 && r.ptier !== 0) bad(w, 'free place must have ptier 0');
      if (r.lens && r.k && r.lens[0] !== r.k) bad(w, 'lens must start with the kind');
    }
  }
  console.log(file, n, 'places checked');
}
check('src/explore.json');
if (fs.existsSync(path.join(root, 'data/explore.json'))) {
  check('data/explore.json');
  if (fs.readFileSync(path.join(root, 'data/explore.json'), 'utf8') !== fs.readFileSync(path.join(root, 'src/explore.json'), 'utf8')) bad('data/explore.json', 'differs from src/explore.json: run python3 build.py');
}
if (fails) { console.error(fails, 'problem(s)'); process.exit(1); }
console.log('ok');
