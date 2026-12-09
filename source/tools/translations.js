// Builds content/translations.json: Urdu and Indonesian Quran translations for Quran items.
// Texts come verbatim from the official sources saved in content/official/:
//   ur_maududi.json  Tanzil.net ur.maududi (Abul A'la Maududi)
//   id_kemenag.json  QuranEnc.com indonesian_affairs (Ministry of Religious Affairs of Indonesia)
// Only change made: QuranEnc footnote markers like [50] are removed, because footnotes are not shown.
// Usage: node tools/translations.js <path to quran-json/dist>   (quran-json is used only for the Arabic surah names and verse text check)
// When the Arabic shown is only part of the verse, the whole verse translation is used and marked full: true.
const fs = require('fs'), path = require('path');
const dist = process.argv[2];
const ROOT = path.resolve(__dirname, '..');
const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/items.json'), 'utf8'));
const load = l => JSON.parse(fs.readFileSync(path.join(dist, `quran_${l}.json`), 'utf8'));
const off = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'content/official', f), 'utf8')).verses;
const ur = off('ur_maududi.json'), id = off('id_kemenag.json'), ar = JSON.parse(fs.readFileSync(path.join(dist, 'quran.json'), 'utf8'));
const CREDIT = { ur: "Abul A'la Maududi (Tafheem-ul-Quran)", id: 'Kementerian Agama RI' };
const norm = s => s.replace(/[^ء-يٱ]/g, '');
const out = {};
for (const x of items.filter(i => i.type === 'quran')) {
  const m = x.src.match(/(\d+):(\d+)(?:[–-](\d+))?/);
  const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a;
  const vs = n => ar[s - 1].verses.slice(a - 1, b).map(v => v.text).join(' ');
  const full = norm(vs()) !== norm(x.ar);
  out[x.id] = { surah: ar[s - 1].name, ayah: m[3] ? `${a}-${b}` : String(a), full };
  for (const [l, data] of [['ur', ur], ['id', id]]) {
    const parts = [];
    for (let n = a; n <= b; n++) {
      const t = data[`${s}:${n}`];
      if (t == null) throw new Error(`missing ${l} ${s}:${n}`);
      parts.push(t.replace(/\s*\[\d+\]\s*/g, m => /^\s/.test(m) && /\s$/.test(m) ? ' ' : (/\s$/.test(m) ? ' ' : '')).trim());
    }
    out[x.id][l] = { text: parts.join(' '), credit: CREDIT[l] };
  }
}
fs.writeFileSync(path.join(ROOT, 'content/translations.json'), JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length, 'quran items;', Object.values(out).filter(v => v.full).length, 'shown as part of a verse');
