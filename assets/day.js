// Change this to -1 or +1 if the Hijri date on the page is a day off from your local moon sighting.
const HIJRI_OFFSET = 0;

// Days since 1970-01-01 for the viewer's local calendar date (ignores time of day and DST).
function localDayNumber(date) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
// A step coprime with n, so stepping through days visits every dua before repeating.
function pickStep(n) {
  for (const s of [7, 11, 13, 17, 19, 23, 29, 31, 37]) if (gcd(s, n) === 1) return s;
  return 1;
}
function dayIndex(date, n) {
  if (!(n >= 1)) return 0;
  const k = localDayNumber(date);
  return (((k * pickStep(n)) % n) + n) % n;
}
function hijriLabel(date, offset, locale) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + (offset || 0), 12);
  try {
    const f = new Intl.DateTimeFormat((locale || 'en') + '-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
    // Some older browsers ignore the calendar and silently return a Gregorian date: show nothing instead.
    if (f.resolvedOptions().calendar !== 'islamic-umalqura') return '';
    if (locale && locale !== 'en') return f.format(d);
    const parts = f.formatToParts(d);
    const get = t => (parts.find(p => p.type === t) || {}).value;
    return `${get('day')} ${get('month')} ${get('year')} AH`;
  } catch (e) {
    return '';
  }
}
if (typeof module !== 'undefined') module.exports = { HIJRI_OFFSET, dayIndex, hijriLabel, pickStep, localDayNumber };
