// Pure helpers shared by the pages, the build script and the tests.
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const TOPICS = {
    'forgiveness': 'Forgiveness', 'guidance': 'Guidance', 'family': 'Family', 'knowledge': 'Knowledge',
    'provision': 'Provision', 'ease-and-hardship': 'Ease & hardship', 'protection': 'Protection',
    'gratitude-and-worship': 'Gratitude & worship', 'this-life-and-next': 'This life & the next', 'daily-adhkar': 'Daily adhkar'
  };
  // Items whose date is on or before the viewer's local date, newest first.
  function published(items, date, kind) {
    const t = isoDate(date);
    return items.filter(x => x.date <= t && (!kind || x.kind === kind)).sort((a, b) => b.date.localeCompare(a.date));
  }
  // The item scheduled for this date; after the schedule ends, a rotation over published duas.
  function todayItem(items, date, dayIndex) {
    const t = isoDate(date);
    const hit = items.find(x => x.date === t);
    if (hit) return hit;
    const pool = published(items, date, 'dua').sort((a, b) => a.date.localeCompare(b.date));
    if (!pool.length) return items.slice().sort((a, b) => a.date.localeCompare(b.date))[0];
    return pool[dayIndex(date, pool.length)];
  }
  // Lower-case, and for Arabic drop diacritics/Quranic marks and unify alef, ya and ta marbuta forms.
  function norm(s) {
    return String(s).toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ').trim();
  }
  function search(list, q, topic) {
    const s = norm(q || '');
    return list.filter(x => (!topic || x.topics.includes(topic)) &&
      (!s || norm(x.en + ' ' + x.src + ' ' + x.ar + ' ' + x.topics.join(' ')).includes(s)));
  }
  // Previous and next published items of the same kind, by date.
  function neighbours(items, item, date) {
    const list = published(items, date, item.kind).sort((a, b) => a.date.localeCompare(b.date));
    const i = list.findIndex(x => x.id === item.id);
    if (i < 0) return { prev: list[list.length - 1] || null, next: null };
    return { prev: list[i - 1] || null, next: list[i + 1] || null };
  }
  // Up to n published items sharing a topic, most topics in common first, then newest.
  function related(items, item, date, n) {
    return published(items, date).filter(x => x.id !== item.id)
      .map(x => [x, x.topics.filter(t => item.topics.includes(t)).length])
      .filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1] || b[0].date.localeCompare(a[0].date))
      .slice(0, n).map(([x]) => x);
  }
  const api = { isoDate, published, todayItem, search, norm, neighbours, related, TOPICS };
  if (typeof module !== 'undefined') module.exports = api; else root.BU = api;
})(this);
