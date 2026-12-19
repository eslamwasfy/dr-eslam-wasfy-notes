// Guard: fails if any text on the site would show a raw HTML entity such as &#39; or &quot;.
// It runs the page's own text helpers (esc, iso, md, pts) from index.html over every string
// in content/*.json, in Arabic and English, then reads the result the way a browser does
// (tags removed, entities decoded once) and looks for entity text left over.
// Usage: node tools/check-entities.mjs [siteDir]
import fs from 'fs'; import path from 'path';
const dir = process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const a = Math.min(...['const DEC', 'const esc'].map(k => html.indexOf(k)).filter(i => i >= 0));
const b = html.indexOf('const CATS');
if (a < 0 || b < a) { console.error('FAIL: text helpers not found in index.html'); process.exit(1); }
const H = new Function(`let LANG='ar';${html.slice(a, b)};return{md,pts,esc,set:l=>LANG=l}`)();
const ENT = /&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]{1,9});|(?:^|[^&\w])#(?:39|039|34|x27);/i;
// Like a browser: each text node between tags is decoded on its own, so an entity cut by a tag stays as text.
const decodeOnce = s => s.split(/<[^>]*>/).map(t => t.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi,
  (m, d, x, n) => d ? String.fromCodePoint(+d) : x ? String.fromCodePoint(parseInt(x, 16)) :
  ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }[n.toLowerCase()] ?? m))).join('');
const SKIP = new Set(['svg', 'url', 'src', 'id', 'icon', 'c', 'tp', 'grp', 'k', 't', 'sec']);
let bad = [], n = 0;
const walk = (v, where, key) => {
  if (typeof v === 'string') {
    if (key === 'svg') { if (/&amp;(?:#\d+|[a-z]+);/i.test(v)) bad.push([where, 'svg double-escaped', v.slice(0, 80)]); return; }
    if (SKIP.has(key)) return;
    n++;
    if (!where.startsWith('selftest') && ENT.test(v)) bad.push([where, 'stored entity in content', v.slice(0, 100)]);
    for (const lang of /_en$/.test(key) ? ['en'] : ['ar', 'en']) {   // *_en fields show only in English
      H.set(lang);
      for (const [fn, out] of [['md', H.md(v)], ['pts', H.pts(v)], ['esc', H.esc(v)]]) {
        const shown = decodeOnce(out);
        if (ENT.test(shown)) bad.push([where, `${lang}/${fn} shows`, shown.slice(0, 100)]);
      }
    }
  } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`, key));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`, k);
};
for (const f of fs.readdirSync(path.join(dir, 'content')).filter(f => f.endsWith('.json')))
  walk(JSON.parse(fs.readFileSync(path.join(dir, 'content', f), 'utf8')), f, '');
// The UI strings inside index.html itself
for (const s of ["Conn's", 'الغدة النخامية هي \'الوزير\' اللي', 'A "quoted" & <tag> word', 'x &#39;y&#39; z']) walk(s, 'selftest', '');
if (bad.length) { console.error(`FAIL: ${new Set(bad.map(x => x[0])).size} text(s) would show entity text`); for (const x of bad.slice(0, 40)) console.error(' -', x.join(' | ')); process.exit(1); }
console.log(`OK: ${n} strings checked in Arabic and English, no entity text shown.`);
