// Checks a built site: every local link, script, stylesheet, font, image, sound and video it points to exists.
// Usage: node tools/check-site.js <built site dir>
const fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.');
const bad = [];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(root);
const exists = (from, ref) => {
  ref = decodeURIComponent(ref.split('#')[0].split('?')[0]);
  if (!ref) return true;
  let p = ref.startsWith('/') ? path.join(root, ref) : path.resolve(path.dirname(from), ref);
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  return fs.existsSync(p);
};
let n = 0;
for (const f of files.filter(f => f.endsWith('.html'))) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const ref = m[1];
    if (/^(https?:|mailto:|data:|#|javascript:)/.test(ref) || ref.includes('${')) continue;
    n++;
    if (!exists(f, ref)) bad.push(`${path.relative(root, f)} -> ${ref}`);
  }
}
for (const f of files.filter(f => f.endsWith('.css'))) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/url\(([^)'"]+)\)/g)) {
    if (/^(data:|https?:)/.test(m[1])) continue;
    n++;
    if (!exists(f, m[1])) bad.push(`${path.relative(root, f)} -> ${m[1]}`);
  }
}
const items = path.join(root, 'assets/items.js');
if (fs.existsSync(items)) {
  const list = JSON.parse(fs.readFileSync(items, 'utf8').match(/var ITEMS = (.*);\n/)[1]);
  for (const x of list) for (const k of ['audio', 'video']) if (x[k]) { n++; if (!fs.existsSync(path.join(root, x[k]))) bad.push(`items.js ${x.id} ${k} -> ${x[k]}`); }
}
if (!fs.existsSync(path.join(root, 'index.html'))) bad.push('index.html missing');
if (bad.length) { console.error(`${bad.length} broken of ${n} references:\n` + bad.join('\n')); process.exit(1); }
console.log(`ok: ${n} references in ${files.length} files`);
