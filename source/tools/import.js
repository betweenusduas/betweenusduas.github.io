// Builds content/items.json from the verified sources used for Instagram.
// Usage: node tools/import.js <instagramDir> <oldDuasJs>
const fs = require('fs'), path = require('path');
const [ig, oldDuas] = process.argv.slice(2);
const { DUAS } = require(path.resolve(oldDuas));
const { dayIndex } = require('../assets/day.js');
const batch2 = JSON.parse(fs.readFileSync(path.join(ig, 'batch2/batch2.json'), 'utf8'));
const TOPICS = require('../content/topics.json');
const V = JSON.parse(fs.readFileSync(path.join(ig, 'verified.json'), 'utf8')); // source of truth for the first 30 translations
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const slugify = s => s.toLowerCase().replace(/[`'ʿʻ]/g, '').replace(/·|,/g, ' ').replace(/[–—]/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const items = [];
// First 30: dates follow the existing site/Instagram rotation from 2026-12-07.
const first = {};
for (let i = 0; i < 30; i++) { const d = new Date(2026, 11, 7 + i, 12); first[dayIndex(d, 30)] = iso(d); }
DUAS.forEach((d, i) => {
  const id = 'A' + String(i).padStart(2, '0');
  items.push({ id, kind: 'dua', type: d.kind, date: first[i], ar: d.ar, en: V[i] ? V[i].en : d.en, tr: V[i] ? V[i].by : d.tr, src: d.src, grade: d.kind === 'quran' ? 'Quran' : d.grade, link: d.kind === 'quran' ? 'https://quran.com/' + d.ref.replace(/-.*/, '') : d.ref, topics: TOPICS[id] || [] });
});
for (const x of batch2) {
  const src = x.type === 'quran' ? x.source.replace(/^Quran, /, 'Quran · ') : x.source.replace('Jami` at-Tirmidhi', 'Jami at-Tirmidhi');
  items.push({ id: x.id, kind: x.kind, type: x.type, date: x.date, ar: x.ar, en: x.en, tr: x.by, src, grade: x.grade, link: x.link, topics: TOPICS[x.id] || [] });
}
for (const it of items) it.slug = slugify(it.src);
items.sort((a, b) => a.date.localeCompare(b.date));
fs.writeFileSync(path.join(__dirname, '../content/items.json'), JSON.stringify(items, null, 1) + '\n');
console.log(items.length, 'items');
