const test = require('node:test');
const assert = require('node:assert');
const { DUAS } = require('../duas.js');
const strip = s => s.replace(/[ً-ٰٟۖ-ࣰۭ-ࣿ]/g, '');

test('every dua has the required fields', () => {
  for (const d of DUAS) {
    for (const k of ['ar', 'en', 'kind', 'src', 'ref']) assert.ok(d[k], `${d.src} missing ${k}`);
    assert.ok(['quran', 'hadith'].includes(d.kind));
  }
});
test('hadith are graded and linked to sunnah.com', () => {
  for (const d of DUAS.filter(d => d.kind === 'hadith')) {
    assert.match(d.grade, /sahih|hasan/i, d.src);
    assert.match(d.ref, /^https:\/\/sunnah\.com\//, d.src);
  }
});
test('longest entry fits one screen: Arabic ≤ 110 letters, English ≤ 190 chars', () => {
  for (const d of DUAS) {
    assert.ok(strip(d.ar).length <= 110, d.src);
    assert.ok(d.en.length <= 190, d.src);
  }
});
test('no Quran excerpt starts with a shadda borrowed from a dropped word', () => {
  const SHADDA = String.fromCharCode(0x0651);
  for (const d of DUAS.filter(d => d.kind === 'quran')) {
    const first = [...d.ar.split(' ')[0]];
    assert.ok(!first.slice(1, 3).includes(SHADDA), `${d.src}: ${d.ar.split(' ')[0]}`);
  }
});
test('static fallback text in index.html is an exact entry from the list', () => {
  const html = require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8');
  const ar = html.match(/<p class="ar[^"]*" id="ar"[^>]*>([^<]*)<\/p>/)[1];
  const en = html.match(/<p class="en" id="en">([^<]*)<\/p>/)[1];
  const hit = DUAS.find(d => d.ar === ar);
  assert.ok(hit, 'fallback Arabic is not in DUAS');
  assert.strictEqual(en, hit.en);
});
