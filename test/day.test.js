const test = require('node:test');
const assert = require('node:assert');
const { dayIndex, hijriLabel, HIJRI_OFFSET, pickStep } = require('../day.js');

const day = (y, m, d, h = 12) => new Date(y, m - 1, d, h);

test('works for any number of duas: every n from 1 to 60 covers all indices and stays in range', () => {
  for (let n = 1; n <= 60; n++) {
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const k = dayIndex(day(2026, 1, 1 + i), n);
      assert.ok(Number.isInteger(k) && k >= 0 && k < n, `n=${n} k=${k}`);
      seen.add(k);
    }
    assert.strictEqual(seen.size, n, `n=${n}`);
  }
});
test('same date gives the same index; consecutive days differ', () => {
  assert.strictEqual(dayIndex(day(2026, 12, 7, 1), 30), dayIndex(day(2026, 12, 7, 23), 30));
  assert.notStrictEqual(dayIndex(day(2026, 12, 7), 30), dayIndex(day(2026, 12, 8), 30));
});
test('rolls over at local midnight', () => {
  const a = new Date(2026, 11, 7, 23, 59, 59), b = new Date(2026, 11, 8, 0, 0, 1);
  assert.notStrictEqual(dayIndex(a, 30), dayIndex(b, 30));
});
test('stable across a DST change day', () => {
  assert.strictEqual(dayIndex(new Date(2026, 2, 29, 0, 30), 30), dayIndex(new Date(2026, 2, 29, 23, 30), 30));
  assert.strictEqual(dayIndex(new Date(2026, 9, 25, 0, 30), 30), dayIndex(new Date(2026, 9, 25, 23, 30), 30));
});
test('step is coprime with n', () => {
  const g = (a, b) => (b ? g(b, a % b) : a);
  for (let n = 1; n <= 500; n++) assert.strictEqual(g(pickStep(n), n), 1, `n=${n}`);
});
test('Hijri offset shifts the Hijri day by one either way', () => {
  const d = day(2026, 12, 7);
  assert.strictEqual(typeof HIJRI_OFFSET, 'number');
  assert.ok([-1, 0, 1].includes(HIJRI_OFFSET));
  const base = hijriLabel(d, 0), plus = hijriLabel(d, 1), minus = hijriLabel(d, -1);
  assert.match(base, /AH/);
  assert.strictEqual(plus, hijriLabel(day(2026, 12, 8), 0));
  assert.strictEqual(minus, hijriLabel(day(2026, 12, 6), 0));
});
test('Hijri offset past month end still gives a real date', () => {
  for (let i = 0; i < 60; i++) assert.match(hijriLabel(day(2026, 11, 1 + i), 1), /^\d{1,2} \S.* \d{4} AH$/);
});
test('Hijri label is empty when the browser lacks the Umm al-Qura calendar', () => {
  const Real = Intl.DateTimeFormat;
  Intl.DateTimeFormat = function (loc, opt) {
    const f = new Real('en', opt);
    return { formatToParts: d => f.formatToParts(d), format: d => f.format(d), resolvedOptions: () => ({ ...f.resolvedOptions(), calendar: 'gregory' }) };
  };
  try { assert.strictEqual(hijriLabel(day(2026, 12, 7), 0), ''); }
  finally { Intl.DateTimeFormat = Real; }
});
test('Hijri label uses a real Hijri month name', () => {
  const months = ['Muharram', 'Safar', 'Rabiʻ I', 'Rabiʻ II', 'Jumada I', 'Jumada II', 'Rajab', 'Shaʻban', 'Ramadan', 'Shawwal', 'Dhuʻl-Qiʻdah', 'Dhuʻl-Hijjah'];
  for (let i = 0; i < 400; i += 7) {
    const m = hijriLabel(day(2026, 1, 1 + i), 1).match(/^\d{1,2} (.+) \d{4} AH$/);
    assert.ok(m && months.includes(m[1]), String(m && m[1]));
  }
});
