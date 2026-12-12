// Builds the static site from content/*.json into an output folder.
// Usage: node tools/build.js <outDir> [--preview] [--today=YYYY-MM-DD]
// --preview writes links as ".../index.html" so the pages also work where folders are not served as index pages.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const OUT = path.resolve(args.find(a => !a.startsWith('--')) || 'dist');
const PREVIEW = args.includes('--preview');
const TODAY = (args.find(a => a.startsWith('--today=')) || '').slice(8) || (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const SITE = 'https://betweenusduas.github.io';
const HANDLE = '@between.us.duas', IG = 'https://www.instagram.com/between.us.duas/';
const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/items.json'), 'utf8'));
const reels = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/reels.json'), 'utf8'));
const { TOPICS } = require(path.join(ROOT, 'assets/logic.js'));
// Published Urdu and Indonesian translations (Quran items), and source names in Arabic for the Arabic interface.
const TRANS = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/translations.json'), 'utf8'));
const BOOK_AR = { 'Sahih al-Bukhari': 'صحيح البخاري', 'Sahih Muslim': 'صحيح مسلم', 'Sunan Abi Dawud': 'سنن أبي داود', 'Jami at-Tirmidhi': 'جامع الترمذي', 'Sunan Ibn Majah': 'سنن ابن ماجه' };
for (const x of items) {
  const t = TRANS[x.id];
  if (t) { x.t = { full: t.full, ur: t.ur, id: t.id }; x.src_ar = `سورة ${t.surah} ${t.ayah}`; }
  else { const m = x.src.match(/^(.*?) (\d+\w*)$/); if (m && BOOK_AR[m[1]]) x.src_ar = `${BOOK_AR[m[1]]} ${m[2]}`; }
}
// Quran items get the full-ayah recitation by Mishary Alafasy from audio/ (SSSAAA.mp3, or SSSAAA-BBB.mp3 for a range).
const AUDIO = path.join(ROOT, 'audio');
for (const x of items) {
  const m = x.type === 'quran' && x.src.match(/(\d+):(\d+)(?:[\u2013-](\d+))?/);
  if (!m) continue;
  const p3 = n => String(n).padStart(3, '0');
  const f = p3(m[1]) + p3(m[2]) + (m[3] ? '-' + p3(m[3]) : '') + '.mp3';
  if (!fs.existsSync(path.join(AUDIO, f))) throw new Error('missing recitation ' + f + ' for ' + x.id);
  x.audio = 'assets/audio/' + f; x.reciter = 'Mishary Alafasy'; x.audioNote = 'full ayah';
}
// Hadith duas with a checked recording (Hamad Al-Durayhim: Hisn al-Muslim or Riyad as-Salihin) in audio/hadith/<slug>.mp3.
for (const x of items) if (x.type === 'hadith' && fs.existsSync(path.join(AUDIO, 'hadith', x.slug + '.mp3'))) { x.audio = `assets/audio/hadith/${x.slug}.mp3`; x.reciter = 'Hamad Al-Durayhim'; }

// Other reciters (content/reciters.json): audio/reciters/<id>/<slug>.mp3 for Quran items, listed as x.voices (Alafasy first, the default).
const RECITERS = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/reciters.json'), 'utf8'));
const voiceFile = (r, x) => r.id === 'alafasy' ? x.audio : (fs.existsSync(path.join(AUDIO, 'reciters', r.id, x.slug + '.mp3')) ? `assets/audio/reciters/${r.id}/${x.slug}.mp3` : null);
// Hadith duas: Hamad Al-Durayhim is the default; Walid Abu Ziyad (Hisn al-Muslim, IslamHouse) where his reading has the same words (audio/hadith/abuziyad/<slug>.mp3).
for (const x of items) if (x.type === 'hadith' && x.audio) {
  x.voices = [{ id: 'durayhim', name: 'Hamad Al-Durayhim', file: x.audio }];
  if (fs.existsSync(path.join(AUDIO, 'hadith', 'abuziyad', x.slug + '.mp3'))) x.voices.push({ id: 'abuziyad', name: 'Walid Abu Ziyad', file: `assets/audio/hadith/abuziyad/${x.slug}.mp3` });
}
for (const x of items) if (x.type === 'quran' && x.audio) x.voices = RECITERS.map(r => ({ id: r.id, name: r.en, file: voiceFile(r, x) })).filter(v => v.file);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const strip = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g, '');
const lenClass = ar => { const n = strip(ar).length; return n <= 40 ? 'len-s' : n <= 75 ? 'len-m' : 'len-l'; };
const itemPath = x => `${x.kind === 'reminder' ? 'reminder' : 'dua'}/${x.slug}/`;
// Relative link from a page at `from` (folder path, '' for home) to folder `to`.
function rel(from, to) {
  const up = from ? from.split('/').filter(Boolean).length : 0;
  const r = '../'.repeat(up) + to;
  return PREVIEW ? (r.endsWith('/') || r === '' ? r + 'index.html' : r) : (r || './');
}
const asset = (from, f) => '../'.repeat(from ? from.split('/').filter(Boolean).length : 0) + 'assets/' + f;
const longDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d, 12)); };
const moon = '<svg class="moon" viewBox="0 0 40 40" aria-hidden="true"><path d="M25 7.5A13 13 0 1 0 25 32.5A10.5 10.5 0 1 1 25 7.5Z" fill="none" stroke="#e3b5a4" stroke-width="1.3" stroke-linejoin="round"/></svg>';

function head(from, { title, desc, canonical, bodyAttr = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0f2e33">
<link rel="canonical" href="${SITE}/${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Between Us">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/${canonical}">
<meta property="og:image" content="${SITE}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#0f2e33"/><path d="M25 7.5A13 13 0 1 0 25 32.5A10.5 10.5 0 1 1 25 7.5Z" fill="none" stroke="#e3b5a4" stroke-width="2.4"/></svg>')}">
<link rel="preload" href="${asset(from, 'fonts/inter-latin-400-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${asset(from, 'fonts/lora-latin-400-italic.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${asset(from, 'fonts/kfgqpc-uthmanic-script-hafs.otf')}" as="font" type="font/otf" crossorigin>
<link rel="stylesheet" href="${asset(from, 'site.css')}">
</head>
<body${bodyAttr}>
`;
}
// Reminders and Reels show in the menus only from the day the first one is published (data-from, checked in the browser).
const firstDate = list => list.map(x => x.date).filter(Boolean).sort()[0] || null;
const FROM = { 'reminders/': firstDate(items.filter(x => x.kind === 'reminder')), 'reels/': firstDate(reels.filter(r => r.approved)) };
const gate = p => (p in FROM ? (FROM[p] ? ` data-from="${FROM[p]}"` : null) : '');
const NAV = [['', 'Today'], ['duas/', 'All duas'], ['moments/', 'Every moment'], ['reciters/', 'Reciters'], ['reminders/', 'Reminders'], ['reels/', 'Reels'], ['about/', 'About']].filter(([p]) => gate(p) !== null);
const nav = (from, current) => `<nav class="nav" aria-label="Site">${NAV.map(([p, t]) => `<a href="${rel(from, p)}"${gate(p)}${p === current ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const logo = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 7.5A13 13 0 1 0 25 32.5A10.5 10.5 0 1 1 25 7.5Z" fill="none" stroke="#e3b5a4" stroke-width="2" stroke-linejoin="round"/></svg>';
const langSel = `<label class="langsel"><span class="sr">Language</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/></svg><select class="lang no-i18n" aria-label="Language"><option value="en">English</option><option value="ar">العربية</option><option value="ur">اردو</option><option value="id">Indonesia</option></select></label>`;
const header = (from, current) => `<header class="site"><a class="brand" href="${rel(from, '')}">${logo}Between <span>Us</span></a>${nav(from, current)}${langSel}<a class="cta" href="${rel(from, from === 'duas/' ? '' : 'duas/')}">${from === 'duas/' ? "Today's dua" : 'All duas'} →</a></header>`;
const ICON = {
  '': '<path d="M15 4.5A8 8 0 1 0 15 19.5A6.4 6.4 0 1 1 15 4.5Z"/>',
  'duas/': '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>',
  'reminders/': '<path d="M12 3.5l2.2 4.9 5.3.5-4 3.6 1.2 5.2L12 15l-4.7 2.7 1.2-5.2-4-3.6 5.3-.5z"/>',
  'reels/': '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>',
  'reciters/': '<path d="M12 4.5a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0v-4a3 3 0 0 1 3-3z"/><path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20"/>',
  'moments/': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  'about/': '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>'
};
const TABS = [['', 'Today'], ['duas/', 'Duas'], ['moments/', 'Moments'], ['reciters/', 'Reciters'], ['reminders/', 'Reminders'], ['reels/', 'Reels'], ['about/', 'About']].filter(([p]) => gate(p) !== null);
const tabbar = (from, current) => `<nav class="tabbar" aria-label="Sections">${TABS.map(([p, t]) => `<a href="${rel(from, p)}"${gate(p)}${p === current ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">${ICON[p]}</svg>${t}</a>`).join('')}</nav>`;
const listen = x => `<div class="listen" id="listenbox"${x && x.audio ? '' : ' hidden'}><button id="listen" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg><span>Listen to the recitation</span></button><audio id="aud" preload="none"></audio><button id="fab" class="fab" type="button" aria-pressed="false" aria-label="Listen to the recitation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg></button><label class="voice" id="voicebox" hidden><span>Reciter</span><select id="voice" class="no-i18n" aria-label="Choose a reciter"></select></label><small id="reciter">${x && x.audio ? 'Recitation: ' + x.reciter + (x.audioNote ? ' · ' + x.audioNote : '') : ''}</small></div>`;
const recPromo = from => `<a class="recpromo" href="${rel(from, 'reciters/')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 4.5a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0v-4a3 3 0 0 1 3-3z"/><path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20"/></svg><span><b>Hear it in a gentle voice</b><small>Choose a reciter: Al-Qatami, Ad-Dosari, Ayyub and more</small></span><i aria-hidden="true">›</i></a>`;
const sharePanel = () => `<section class="share" aria-labelledby="share-h">
    <div class="phone" id="phone"><img id="pv" alt="Preview of the image" width="1080" height="1920"></div>
    <div class="opts">
      <h2 id="share-h">Save it for your Story</h2>
      <div class="seg" role="radiogroup" aria-label="Background">
        <button type="button" role="radio" data-theme="night" aria-checked="true"><span class="sw" style="background:#0f2e33"></span>Night</button>
        <button type="button" role="radio" data-theme="dawn" aria-checked="false"><span class="sw" style="background:#efc9bb"></span>Dawn</button>
        <button type="button" role="radio" data-theme="sand" aria-checked="false"><span class="sw" style="background:#f2e9da"></span>Sand</button>
      </div>
      <div class="seg" role="radiogroup" aria-label="Size">
        <button type="button" role="radio" data-size="story" aria-checked="true">Story 9:16</button>
        <button type="button" role="radio" data-size="post" aria-checked="false">Post 4:5</button>
      </div>
      <div class="btns">
        <button id="save" type="button" class="main">Save image</button>
        <button id="savevid" type="button" hidden>Save video with sound</button>
        <button id="copy" type="button">Copy text</button>
        <button id="sharelink" type="button">Share link</button>
      </div>
    </div>
  </section>`;
const FB = 'https://www.facebook.com/1427283953802019';
const PLATFORMS = [['Instagram', IG], ['TikTok', 'https://www.tiktok.com/@between.us.duas'], ['YouTube', 'https://www.youtube.com/@betweenusduas'], ['Facebook', FB], ['Email', 'mailto:between.us.duas@gmail.com']];
const footer = from => `<footer class="site">${nav(from, 'x')}<p class="follow">Follow Between Us: ${PLATFORMS.map(([t, u]) => `<a href="${u}">${t}</a>`).join(' · ')} · <a href="${rel(from, 'links/')}">All links &amp; QR code</a></p><p>${HANDLE} · Translations are quoted word for word and credited on every card. <a href="${rel(from, 'about/')}">Sources</a></p></footer>`;
const scripts = (from, list) => ['i18n.js', ...list.filter(f => f !== 'i18n.js')].map(f => `<script src="${asset(from, f)}"></script>`).join('\n');

function cardHTML(x, labelText, dateText, idAttr, srText) {
  const id = k => (idAttr ? ` id="${k}"` : '');
  return `<section class="card ${lenClass(x.ar)}"${id('card')} aria-live="polite">
    <div class="top"><h1 class="label"><span${id('label')}>${esc(labelText)}</span>${srText ? `<span class="sr"> · ${esc(srText)}</span>` : ''}</h1><p class="date"${id('date')}>${esc(dateText)}</p></div>
    <div class="body"${id('body')}>
      ${moon}
      <p class="ar${x.type === 'quran' ? ' q' : ''}"${id('ar')} lang="ar" dir="rtl">${esc(x.ar)}</p>
      <hr class="rule">
      <p class="en"${id('en')}>${esc(x.en)}</p>
      <p class="src"><a${id('src')} href="${esc(x.link)}">${esc(x.src)}</a><small${id('tr')}>Translation: ${esc(x.tr)}</small></p>
    </div>
    <p class="handle">${HANDLE}</p>
  </section>`;
}
function write(rp, html) {
  const f = path.join(OUT, rp, rp.endsWith('.xml') || rp.endsWith('.txt') || rp.endsWith('.html') ? '' : 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

// Remove only what this script generates, so building into the repo root keeps .git and source/.
for (const f of ['index.html', '404.html', 'sitemap.xml', 'robots.txt', '.nojekyll', 'assets', 'dua', 'reminder', 'duas', 'reminders', 'reels', 'about', 'moments', 'reciters']) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
for (const f of ['site.css', 'day.js', 'logic.js', 'card.js', 'share.js', 'audio.js', 'i18n.js', 'today.js', 'list.js', 'item.js', 'moments.js', 'reciters.js', 'stars.svg', 'og.png', 'qr.png', 'qr-card.png'].filter(f => fs.existsSync(path.join(ROOT, 'assets', f)))) fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(OUT, 'assets', f));
fs.cpSync(path.join(ROOT, 'assets', 'fonts'), path.join(OUT, 'assets', 'fonts'), { recursive: true });
// Story videos made by tools/videos.js (video/<slug>.mp4) for items with a recitation.
fs.mkdirSync(path.join(OUT, 'assets/video'), { recursive: true });
for (const x of items) if (x.audio && fs.existsSync(path.join(ROOT, 'video', x.slug + '.mp4'))) { x.video = `assets/video/${x.slug}.mp4`; fs.copyFileSync(path.join(ROOT, 'video', x.slug + '.mp4'), path.join(OUT, x.video)); }
for (const x of items) for (const v of x.voices || []) { const f = path.join(ROOT, 'video', `${x.slug}--${v.id}.mp4`); if (v.id !== 'alafasy' && fs.existsSync(f)) { v.video = `assets/video/${x.slug}--${v.id}.mp4`; fs.copyFileSync(f, path.join(OUT, v.video)); } }
fs.writeFileSync(path.join(OUT, 'assets/items.js'), '// Generated by tools/build.js from content/items.json\nvar ITEMS = ' + JSON.stringify(items) + ';\nvar PREVIEW = ' + PREVIEW + ';\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
fs.mkdirSync(path.join(OUT, 'assets/audio/hadith/abuziyad'), { recursive: true });
for (const a of new Set(items.flatMap(x => x.audio ? [x.audio, ...(x.voices || []).map(v => v.file)] : []))) { fs.mkdirSync(path.dirname(path.join(OUT, a)), { recursive: true }); fs.copyFileSync(path.join(AUDIO, a.slice('assets/audio/'.length)), path.join(OUT, a)); }

// Today (home)
const first = items.slice().sort((a, b) => a.date.localeCompare(b.date))[0];
write('', head('', { title: 'Dua of the Day · Between Us', desc: 'A new dua every day, in Arabic with a credited English translation. From @between.us.duas.', canonical: '' }) +
`${header('', '')}
<main>
  ${cardHTML(first, 'Dua of the Day', '', true)}
  <section class="more" aria-label="More">
    ${listen(first)}
    ${recPromo('')}
    <div class="btns">
      <button id="prev" type="button">← Previous day</button>
      <button id="next" type="button" hidden>Next day →</button>
    </div>
    <a class="hint" id="permalink" href="${rel('', itemPath(first))}">Open this dua on its own page</a>
  </section>
  ${sharePanel()}
  <p class="hint center">A new dua appears every day at midnight.</p>
</main>
${footer('')}
${tabbar('', '')}
${scripts('', ['day.js', 'logic.js', 'items.js', 'card.js', 'share.js', 'audio.js', 'today.js'])}
</body>
</html>
`);

// Duas for every moment: sections of existing items (by id) and library-only items (no date, own page).
const byId = Object.fromEntries(items.map(x => [x.id, x]));
const LIB = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/library.json'), 'utf8')).sections.map(sec => ({
  key: sec.key, title: sec.title,
  items: sec.items.map(r => { const x = typeof r === 'string' ? byId[r] : Object.assign({}, r, { section: sec.title }); if (!x) throw new Error('library: unknown item ' + r); return x; })
}));
const libItems = LIB.flatMap(sec => sec.items.filter(x => x.lib));
for (const x of libItems) { const m = x.src.match(/^(.*?) (\d+\w*)$/); if (m && BOOK_AR[m[1]]) x.src_ar = `${BOOK_AR[m[1]]} ${m[2]}`; }
fs.writeFileSync(path.join(OUT, 'assets/library.js'), '// Generated by tools/build.js from content/library.json\nvar LIBRARY = ' + JSON.stringify(LIB) + ';\n');

// Item pages
for (const x of [...items, ...libItems]) {
  const from = itemPath(x), kindName = x.kind === 'reminder' ? 'Reminder' : 'Dua';
  const back = x.lib ? ['moments/', 'Duas for every moment'] : x.kind === 'reminder' ? ['reminders/', 'All reminders'] : ['duas/', 'All duas'];
  write(from, head(from, { title: `${kindName}: ${x.src} · Between Us`, desc: `${x.en} (${x.src}, translation: ${x.tr})`, canonical: itemPath(x), bodyAttr: ` data-base="${'../'.repeat(from.split('/').filter(Boolean).length)}"` }) +
`${header(from, back[0])}
<main>
  ${cardHTML(x, kindName, x.lib ? x.section : 'Shared on ' + longDate(x.date), true, x.src)}
  ${sharePanel()}
  <section class="more" aria-label="Source">
    ${listen(x)}
    ${x.voices ? recPromo(from) : ''}
    <p class="hint">${x.type === 'hadith' ? `Grade: ${esc(x.grade)} · ` : ''}<a href="${esc(x.link)}">Read the source</a></p>
  </section>
  <nav class="pn" id="pn" aria-label="Previous and next"></nav>
  <section class="rel" id="rel" hidden><h2>Related</h2><ul class="list book" id="rellist"></ul></section>
  <section class="more" aria-label="More">
    <div class="btns"><a class="btn" href="${rel(from, back[0])}">${back[1]}</a><a class="btn" href="${rel(from, '')}">Today's dua</a></div>
  </section>
</main>
${footer(from)}
${tabbar(from, back[0])}
<script>var ITEM = ${JSON.stringify(x).replace(/</g, '\\u003c')};</script>
${scripts(from, ['day.js', 'logic.js', 'items.js', 'card.js', 'share.js', 'audio.js', 'item.js'])}
</body>
</html>
`);
}

// List pages
function listPage(from, kind, title, lede, withTopics) {
  const chips = withTopics ? `<div class="chips" role="group" aria-label="Topics"><button class="chip" type="button" aria-pressed="true" data-topic="">All</button>${Object.entries(TOPICS).map(([k, v]) => `<button class="chip" type="button" aria-pressed="false" data-topic="${k}">${esc(v)}</button>`).join('')}</div>` : '';
  write(from, head(from, { title: `${title} · Between Us`, desc: lede, canonical: from }) +
`${header(from, from)}
<main class="page">
  <h1>${esc(title)}</h1>
  <p class="lede">${esc(lede)}</p>
  <div class="tools">
    <label class="hint" for="q" style="text-align:left">Search</label>
    <input id="q" type="search" placeholder="Search by word, topic or source" autocomplete="off">
    ${chips}
  </div>
  <p class="count" id="count"></p>
  <ul class="list book" id="list" data-kind="${kind}" data-base="${'../'.repeat(from.split('/').filter(Boolean).length)}"></ul>
  <noscript><p class="empty">Turn on JavaScript to see the list.</p></noscript>
</main>
${footer(from)}
${tabbar(from, from)}
${scripts(from, ['day.js', 'logic.js', 'items.js', 'share.js', 'list.js'])}
<script>BUShare.tabs()</script>
</body>
</html>
`);
}
listPage('duas/', 'dua', 'All duas', 'Every dua shared so far, newest first. Arabic with a credited English translation and the source. A new one is added every day.', true);
listPage('reminders/', 'reminder', 'Reminders', 'Short reminders from the Quran and the Sunnah about dua and remembrance, added as they are shared.', false);

// Reels
const liveReels = reels.filter(r => r.approved && r.date <= TODAY);
write('reels/', head('reels/', { title: 'Reels · Between Us', desc: 'Short dua reels from @between.us.duas.', canonical: 'reels/' }) +
`${header('reels/', 'reels/')}
<main class="page">
  <h1>Reels</h1>
  ${liveReels.length ? `<ul class="list">${liveReels.map(r => `<li class="item"><video controls playsinline preload="metadata" src="${esc(r.video)}" style="width:100%;max-width:360px;margin:0 auto;border-radius:12px;display:block"></video><p class="en">${esc(r.title)}</p><div class="meta"><span class="s">${esc(r.src)}</span><span>Translation: ${esc(r.tr)}${r.reciter ? ' · Recitation: ' + esc(r.reciter) : ''}</span></div></li>`).join('')}</ul>`
  : `<p class="lede">Reels are coming soon. Until then, watch them on <a href="${IG}">${HANDLE}</a>.</p>`}
</main>
${footer('reels/')}
${tabbar('reels/', 'reels/')}
${scripts('reels/', ['card.js', 'share.js'])}
<script>BUShare.tabs()</script>
</body>
</html>
`);

// Duas for every moment
write('moments/', head('moments/', { title: 'Duas for every moment · Between Us', desc: 'Duas for mornings and evenings, sleep, worry, travel, food, rain, illness, anger and prayer, from the Quran and authentic Sunnah, with credited translations.', canonical: 'moments/' }) +
`${header('moments/', 'moments/')}
<main class="page">
  <h1>Duas for every moment</h1>
  <p class="lede">Duas for the moments of your day, from the Quran and authentic hadith. Each one shows its grade, its source and the published translation it quotes.</p>
  <nav class="chips" id="jump" aria-label="Moments"></nav>
  <div id="moments" data-base="../"></div>
  <noscript><p class="empty">Turn on JavaScript to see the duas.</p></noscript>
</main>
${footer('moments/')}
${tabbar('moments/', 'moments/')}
${scripts('moments/', ['day.js', 'logic.js', 'items.js', 'library.js', 'share.js', 'moments.js'])}
<script>BUShare.tabs()</script>
</body>
</html>
`);

// Reciters: a page listing the voices, and one page per reciter with every Quran dua they recite.
const quranItems = items.filter(x => x.type === 'quran' && x.voices).sort((a, b) => { const k = x => x.src.match(/(\d+):(\d+)/).slice(1).map(Number); const [p, q] = [k(a), k(b)]; return p[0] - q[0] || p[1] - q[1]; });
const recOf = r => quranItems.filter(x => x.voices.some(v => v.id === r.id));
const moonSm = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M25 7.5A13 13 0 1 0 25 32.5A10.5 10.5 0 1 1 25 7.5Z" fill="none" stroke="#e3b5a4" stroke-width="2" stroke-linejoin="round"/></svg>';
const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
write('reciters/', head('reciters/', { title: 'Reciters · Between Us', desc: 'Hear every Quran dua on Between Us in a choice of calm, gentle voices. Recitation is in Arabic, with the verified English translation on each page.', canonical: 'reciters/' }) +
`${header('reciters/', 'reciters/')}
<main class="page">
  <h1>Reciters</h1>
  <p class="lede">Choose a voice. Every Quran dua on this site can be heard in it. The recitation is in Arabic; each dua shows the Arabic text and its English translation (Saheeh International).</p>
  <ul class="recs">
    ${RECITERS.map(r => `<li><a class="rec" href="${rel('reciters/', 'reciters/' + r.id + '/')}"><span class="mo">${moonSm}</span><span class="nm"><b lang="ar" dir="rtl">${esc(r.ar)}</b><span>${esc(r.en)} · ${esc(r.country)}</span><i>${esc(r.tag)}</i></span><small>${recOf(r).length} duas</small></a></li>`).join('\n    ')}
  </ul>
  <p class="hint">Hadith duas with a recording are read by Hamad Al-Durayhim, and some also by Walid Abu Ziyad: choose the reciter on the dua's page. Quran recordings: EveryAyah. Hadith recordings: IslamHouse.</p>
</main>
${footer('reciters/')}
${tabbar('reciters/', 'x')}
${scripts('reciters/', ['share.js'])}
<script>BUShare.tabs()</script>
</body>
</html>
`);
for (const r of RECITERS) {
  const from = `reciters/${r.id}/`, list = recOf(r);
  write(from, head(from, { title: `${r.en} · Reciters · Between Us`, desc: `${list.length} Quran duas recited by ${r.en}, with the Arabic text and the Saheeh International translation.`, canonical: from }) +
`${header(from, 'reciters/')}
<main class="page">
  <p class="hint"><a href="${rel(from, 'reciters/')}">← All reciters</a></p>
  <div class="who"><span class="mo">${moonSm}</span><div><h1 lang="ar" dir="rtl">${esc(r.ar)}</h1><p>${esc(r.en)} · ${esc(r.country)}</p></div></div>
  <p class="lede">${esc(r.desc)}</p>
  <h2 class="sec">${list.length} Quran duas</h2>
  <ul class="rlist" id="rlist">
    ${list.map(x => `<li class="rrow"><button type="button" class="rplay" data-src="${'../../' + x.voices.find(v => v.id === r.id).file}" aria-pressed="false" aria-label="Play ${esc(x.src)}">${playIcon}</button><div class="rt"><a href="${rel(from, itemPath(x))}">${esc(x.src)}</a><details><summary>Show the verse</summary><p class="ar q" lang="ar" dir="rtl">${esc(x.ar)}</p><p class="en">${esc(x.en)}</p><p class="hint"><strong>Quran</strong> · Translation: ${esc(x.tr)} · <a href="${esc(x.link)}">quran.com</a></p></details></div></li>`).join('\n    ')}
  </ul>
  <audio id="raud" preload="none"></audio>
</main>
${footer(from)}
${tabbar(from, 'x')}
${scripts(from, ['share.js', 'reciters.js'])}
<script>BUShare.tabs()</script>
</body>
</html>
`);
}

// About
write('about/', head('about/', { title: 'About · Between Us', desc: 'About Between Us: daily duas in Arabic with credited English translations.', canonical: 'about/' }) +
`${header('about/', 'about/')}
<main class="page prose">
  <h1>About Between Us</h1>
  <p class="lede">Between Us shares one dua every day: a quiet moment between you and your Lord. Each one comes in Arabic, with an English translation and its source.</p>
  <h2>How it works</h2>
  <ul>
    <li>A new dua appears on the home page every day at midnight, your local time.</li>
    <li>Every dua shared so far stays in <a href="${rel('about/', 'duas/')}">All duas</a>, with its own page and link.</li>
    <li>Short reminders from the Quran and the Sunnah are collected in <a href="${rel('about/', 'reminders/')}">Reminders</a>.</li>
  </ul>
  <h2>Where the words come from</h2>
  <ul>
    <li>Quran: Arabic from the Uthmani mushaf text. English is the Saheeh International translation, quoted word for word.</li>
    <li>Hadith: only hadith graded sahih or hasan, with the grade shown. English is quoted word for word from sunnah.com, or from HadeethEnc.com where sunnah.com has no translation.</li>
    <li>Every card names its translation and links to its source, so you can check it.</li>
    <li>Recitation: Quran duas have a Listen button that plays the full ayah recited by Mishary Alafasy. Some hadith duas have a recording by Hamad Al-Durayhim, from his readings of Hisn al-Muslim and Riyad as-Salihin published by IslamHouse.com, matched word for word to the text shown. Other calm voices for the Quran duas (Nasser Al-Qatami, Yasser Ad-Dosari, Muhammad Ayyub, Muhammad Jibreel, Maher Al-Muaiqly and Mahmoud Khalil Al-Husary) are on the <a href="${rel('about/', 'reciters/')}">Reciters</a> page, from the EveryAyah collection. Each clip was checked against the verified Arabic text. Eight hadith duas can also be heard in the voice of Walid Abu Ziyad (Hisn al-Muslim, IslamHouse.com).</li>
  </ul>
  <h2>Share a dua</h2>
  <p>On any dua, choose a background (Night, Dawn or Sand) and a size (Story or Post), then tap <strong>Save image</strong>. You can also copy the text, share the link, or screenshot the first screen.</p>
  <h2>Follow</h2>
  <p><a href="${IG}">${HANDLE}</a> on Instagram.</p>
</main>
${footer('about/')}
${tabbar('about/', 'about/')}
${scripts('about/', ['share.js'])}
<script>BUShare.tabs()</script>
</body>
</html>
`);

// Links: one page with every platform, to share or to open from the QR code
const IC = {
  site: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>',
  ig: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.8"/><circle cx="16.9" cy="7.1" r=".6" fill="currentColor"/>',
  tt: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2.2 4.3 5 4.5"/>',
  yt: '<rect x="3.5" y="6" width="17" height="12" rx="3.5"/><path d="M10.5 9.5v5l4.2-2.5z" fill="currentColor"/>',
  fb: '<path d="M14.5 20v-7h2.6l.4-3h-3V8.3c0-.9.3-1.5 1.6-1.5h1.5V4.2c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V10H9v3h2.7v7"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/>'
};
const LINKS = [['site', 'Website', 'Daily dua, all duas and reminders', SITE + '/'], ['ig', 'Instagram', HANDLE, IG], ['tt', 'TikTok', HANDLE, 'https://www.tiktok.com/@between.us.duas'], ['yt', 'YouTube', '@betweenusduas', 'https://www.youtube.com/@betweenusduas'], ['fb', 'Facebook', 'Between Us', FB], ['mail', 'Email', 'between.us.duas@gmail.com', 'mailto:between.us.duas@gmail.com']];
write('links/', head('links/', { title: 'All links · Between Us', desc: 'Every Between Us page in one place: website, Instagram, TikTok, YouTube, Facebook and email.', canonical: 'links/' }) +
`${header('links/', 'x')}
<main class="page links">
  <svg class="moon" viewBox="0 0 40 40" aria-hidden="true"><path d="M25 7.5A13 13 0 1 0 25 32.5A10.5 10.5 0 1 1 25 7.5Z" fill="none" stroke="#e3b5a4" stroke-width="1.3" stroke-linejoin="round"/></svg>
  <h1>Between <span>Us</span></h1>
  <p class="lede">A dua for every day. Choose where you want to follow us.</p>
  <ul class="lk">
    ${LINKS.map(([k, t, sub, u]) => `<li><a href="${u}"${u.startsWith('http') && !u.startsWith(SITE) ? ' rel="noopener"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg><span><strong>${t}</strong><small>${esc(sub)}</small></span></a></li>`).join('\n    ')}
  </ul>
  <div class="btns"><button id="sharesite" type="button" class="main">Share this page</button></div>
  <section class="qr" aria-labelledby="qr-h">
    <h2 id="qr-h">QR code</h2>
    <img src="${asset('links/', 'qr.png')}" width="280" height="280" alt="QR code that opens betweenusduas.github.io/links">
    <p class="hint">Scan it with a phone camera to open this page.</p>
    <a class="btn" href="${asset('links/', 'qr-card.png')}" download="between-us-qr.png">Download QR code</a>
  </section>
</main>
${footer('links/')}
${tabbar('links/', 'x')}
${scripts('links/', ['share.js'])}
<script>
BUShare.tabs();
document.getElementById('sharesite').addEventListener('click', async e => {
  const b = e.currentTarget, url = '${SITE}/links/';
  try {
    if (navigator.share && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) await navigator.share({ title: 'Between Us', text: 'A dua for every day', url });
    else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied ✓'; }
  } catch (err) { if (err && err.name !== 'AbortError') b.textContent = 'Could not share'; }
  setTimeout(() => { b.textContent = 'Share this page'; }, 1800);
});
</script>
</body>
</html>
`);

// 404 (served from any path, so it uses absolute links)
const abs = h => h.replace(/(href|src)="(?:\.\.\/)*(assets\/|duas\/|moments\/|reciters\/|reminders\/|reels\/|about\/)/g, '$1="/$2').replace(/href="(?:\.\/|index\.html)"/g, 'href="/"');
write('404.html', abs(head('', { title: 'Not found · Between Us', desc: 'Page not found.', canonical: '' }) +
`${header('', 'x')}
<main class="page nf">
  <svg class="moon" viewBox="0 0 40 40" aria-hidden="true"><path d="M25 7.5A13 13 0 1 0 25 32.5A10.5 10.5 0 1 1 25 7.5Z" fill="none" stroke="#e3b5a4" stroke-width="1.3" stroke-linejoin="round"/></svg>
  <h1>This page is not here</h1>
  <p class="lede">It may have moved. Today's dua is waiting for you.</p>
  <div class="btns"><a class="btn main" href="./">Today's dua</a><a class="btn" href="duas/">All duas</a></div>
</main>
${tabbar('', 'x')}
${scripts('', ['share.js'])}
<script>BUShare.tabs()</script>
</body>
</html>
`));
const pub = items.filter(x => x.date <= TODAY);
const urls = ['', 'duas/', ...['reminders/', 'reels/'].filter(p => FROM[p] && FROM[p] <= TODAY), 'moments/', 'reciters/', ...RECITERS.map(r => `reciters/${r.id}/`), 'about/', 'links/', ...pub.map(itemPath), ...libItems.map(itemPath)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`built ${items.length} item pages, sitemap ${urls.length} urls (today ${TODAY})${PREVIEW ? ' [preview]' : ''} -> ${OUT}`);
