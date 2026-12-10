const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const items = require('../content/items.json');
const IG = '/mnt/project-files/instagram';
const have = fs.existsSync(IG);

test('every item has text, a credited translation, a source and a link', () => {
  for (const x of items) {
    for (const k of ['id', 'kind', 'type', 'date', 'ar', 'en', 'tr', 'src', 'grade', 'link', 'slug']) assert.ok(x[k], `${x.id} missing ${k}`);
    assert.ok(x.type === 'quran' ? x.tr === 'Saheeh International' : ['sunnah.com', 'HadeethEnc.com'].includes(x.tr), `${x.id}: ${x.tr}`);
    if (x.type === 'hadith') assert.match(x.grade, /sahih|hasan/i, x.id);
  }
});
test('slugs and dates are unique', () => {
  assert.strictEqual(new Set(items.map(x => x.slug)).size, items.length);
  assert.strictEqual(new Set(items.map(x => x.date)).size, items.length);
});
test('first 30 match verified.json word for word', { skip: !have && 'sources not available' }, () => {
  const v = JSON.parse(fs.readFileSync(IG + '/verified.json', 'utf8'));
  for (const x of items.filter(x => x.id.startsWith('A'))) {
    const i = Number(x.id.slice(1));
    if (v[i]) { assert.strictEqual(x.en, v[i].en, x.id); assert.strictEqual(x.tr, v[i].by, x.id); }
  }
});
test('batch 2 matches batch2.json word for word', { skip: !have && 'sources not available' }, () => {
  const b = JSON.parse(fs.readFileSync(IG + '/batch2/batch2.json', 'utf8'));
  for (const s of b) {
    const x = items.find(y => y.id === s.id);
    assert.ok(x, s.id);
    for (const [a, c] of [['ar', 'ar'], ['en', 'en'], ['tr', 'by'], ['date', 'date'], ['grade', 'grade'], ['link', 'link'], ['kind', 'kind']]) assert.strictEqual(x[a], s[c], `${s.id}.${a}`);
  }
});
