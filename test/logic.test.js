const test = require('node:test');
const assert = require('node:assert');
const { published, todayItem, search, isoDate, TOPICS } = require('../assets/logic.js');
const { dayIndex } = require('../assets/day.js');
const items = require('../content/items.json');
const day = (y, m, d, h = 12) => new Date(y, m - 1, d, h);

test('published shows only items dated today or earlier, newest first', () => {
  const p = published(items, day(2026, 12, 8));
  assert.deepStrictEqual(p.map(x => x.date), ['2026-12-08', '2026-12-07']);
  assert.ok(published(items, day(2027, 3, 1)).length === items.length);
  assert.strictEqual(published(items, day(2026, 12, 6)).length, 0);
});
test('published can filter by kind', () => {
  const r = published(items, day(2027, 2, 10), 'reminder');
  assert.strictEqual(r.length, 10);
  assert.ok(r.every(x => x.kind === 'reminder'));
});
test('today follows the Instagram schedule while it lasts', () => {
  for (const x of items) {
    const [y, m, d] = x.date.split('-').map(Number);
    assert.strictEqual(todayItem(items, day(y, m, d), dayIndex).id, x.id, x.date);
  }
});
test('after the schedule ends, today rotates over published duas only, and changes daily', () => {
  let prev;
  for (let i = 0; i < 120; i++) {
    const d = day(2027, 2, 5 + i), x = todayItem(items, d, dayIndex);
    assert.strictEqual(x.kind, 'dua');
    assert.ok(x.date <= isoDate(d));
    assert.notStrictEqual(x.id, prev); prev = x.id;
  }
});
test('today before the first item falls back to the first item', () => {
  assert.strictEqual(todayItem(items, day(2026, 1, 1), dayIndex).date, '2026-12-07');
});
test('search matches English, source, Arabic and topic', () => {
  const all = published(items, day(2027, 3, 1));
  assert.ok(search(all, 'parents').length >= 2);
  assert.ok(search(all, 'Tirmidhi').length >= 3);
  assert.ok(search(all, '', 'family').every(x => x.topics.includes('family')));
  assert.strictEqual(search(all, 'zzzz').length, 0);
});
test('every topic used is a known topic, and every dua has at least one', () => {
  for (const x of items) {
    for (const t of x.topics) assert.ok(TOPICS[t], `${x.id}: ${t}`);
    if (x.kind === 'dua') assert.ok(x.topics.length, x.id);
  }
});
const { neighbours, related, norm } = require('../assets/logic.js');
test('Arabic search ignores diacritics and alef forms', () => {
  const all = published(items, day(2027, 3, 1));
  assert.ok(search(all, 'ربنا اغفر لنا').length >= 2);
  assert.ok(search(all, 'اللهم اهدني').length >= 1);
  assert.strictEqual(norm('إِنَّكَ ٱلۡعَلِيمُ'), 'انك العليم');
});
test('neighbours are the previous and next published items of the same kind', () => {
  const x = items.find(i => i.date === '2026-12-08');
  const n = neighbours(items, x, day(2026, 12, 8));
  assert.strictEqual(n.prev.date, '2026-12-07');
  assert.strictEqual(n.next, null);
  const m = neighbours(items, x, day(2026, 12, 20));
  assert.strictEqual(m.next.date, '2026-12-09');
  const r = items.find(i => i.id === 'R02');
  const k = neighbours(items, r, day(2027, 3, 1));
  assert.strictEqual(k.prev.kind, 'reminder'); assert.strictEqual(k.next.kind, 'reminder');
});
test('related shares a topic, is published, excludes itself, at most n', () => {
  const x = items.find(i => i.id === 'A10');
  const r = related(items, x, day(2027, 3, 1), 3);
  assert.ok(r.length > 0 && r.length <= 3);
  for (const y of r) { assert.notStrictEqual(y.id, x.id); assert.ok(y.topics.some(t => x.topics.includes(t))); }
  assert.ok(related(items, x, day(2026, 12, 7), 3).every(y => y.date <= '2026-12-07'));
});
