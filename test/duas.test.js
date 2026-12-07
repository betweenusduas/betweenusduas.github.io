const test = require('node:test');
const assert = require('node:assert');
const { DUAS } = require('../duas.js');
const strip = s => s.replace(/[ً-ٰٟۖ-ࣰۭ-ࣿ]/g, '');

test('every dua has the required fields', () => {
  for (const d of DUAS) {
    for (const k of ['ar', 'kind', 'src', 'ref']) assert.ok(d[k], `${d.src} missing ${k}`);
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
    assert.ok((d.en || '').length <= 190, d.src);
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
test('English is a credited published translation; held entries show none', () => {
  const allowed = { quran: ['Saheeh International'], hadith: ['sunnah.com', 'HadeethEnc.com'] };
  for (const d of DUAS) {
    if (d.hold) { assert.ok(!d.en && !d.tr, `${d.src} is on hold but has English`); continue; }
    assert.ok(allowed[d.kind].includes(d.tr), `${d.src}: translator "${d.tr}"`);
    assert.ok(d.en, `${d.src} has no English`);
  }
});
const VERIFIED = '/mnt/project-files/instagram/verified.json';
test('English matches the verified file word for word', { skip: !require('fs').existsSync(VERIFIED) && 'verified.json not available here' }, () => {
  const v = { ...require(VERIFIED),
    // Verified 2026-12-07 on sunnah.com + 2 datasets: dev-manager/tirmidhi-3513-check.md
    7: { en: 'O Allah, indeed You are Pardoning, [Generous,] You love pardon, so pardon me', by: 'sunnah.com' } };
  DUAS.forEach((d, i) => {
    if (d.hold) return assert.ok(!v[i], `${d.src} held but verified`);
    assert.strictEqual(d.en, v[i].en, d.src);
    assert.strictEqual(d.tr, v[i].by, d.src);
  });
});
test('Tirmidhi 3513 matches sunnah.com, including كَرِيمٌ', () => {
  const d = DUAS.find(x => x.src === 'Jami at-Tirmidhi 3513');
  assert.strictEqual(d.ar, 'اللَّهُمَّ إِنَّكَ عَفُوٌّ كَرِيمٌ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي');
  assert.ok(!d.hold);
});
