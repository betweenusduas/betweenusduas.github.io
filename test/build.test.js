const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const items = require('../content/items.json');

function build(extra) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bu-'));
  execFileSync(process.execPath, [path.join(__dirname, '../tools/build.js'), out, '--today=2026-12-08', ...extra]);
  return out;
}
function pages(dir) {
  const r = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) r.push(...pages(f)); else if (e.name.endsWith('.html')) r.push(f);
  }
  return r;
}
for (const mode of [[], ['--preview']]) {
  test(`every item has a page, and every local link resolves ${mode.join('')}`, () => {
    const out = build(mode);
    for (const x of items) assert.ok(fs.existsSync(path.join(out, x.kind === 'reminder' ? 'reminder' : 'dua', x.slug, 'index.html')), x.slug);
    for (const f of pages(out)) {
      if (f.endsWith('404.html')) continue;
      const html = fs.readFileSync(f, 'utf8');
      for (const [, href] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
        if (/^(https?:|data:|mailto:)/.test(href)) continue;
        let t = path.resolve(path.dirname(f), href);
        if (href.endsWith('/') || href === './') t = path.join(t, 'index.html');
        assert.ok(fs.existsSync(t), `${path.relative(out, f)} -> ${href}`);
      }
    }
  });
}
test('sitemap lists only items published by the build date', () => {
  const out = build([]);
  const xml = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
  assert.match(xml, /dua\/quran-al-muminun-23-29\//);
  assert.match(xml, /dua\/sunan-abi-dawud-1522\//);
  assert.doesNotMatch(xml, /quran-al-anbiya-21-87/);
});
// Personal names are checked by hash, so the names themselves are not written in this public repo.
const PRIVATE = new Set(["8afec982b4ea3c9d2365b458e3ef785c4f35b159d29613bc1efba215f963a66b", "b1164c70247600f7ad850a9a4330d0f39bc098a27af031feaafbaae972c92428", "f0db82cf1e5e923e06c3ba39f4fdc85321f4feb53c19db2e781f924681c50669"]);
test('no personal names in the built site', () => {
  const out = build([]);
  const crypto = require('crypto');
  for (const f of pages(out)) for (const w of fs.readFileSync(f, 'utf8').toLowerCase().split(/[^a-z\u0600-\u06ff]+/)) {
    if (w) assert.ok(!PRIVATE.has(crypto.createHash('sha256').update(w).digest('hex')), f);
  }
});
test('item page shows the exact text, credit and source link', () => {
  const out = build([]);
  const x = items.find(i => i.id === 'A07');
  const html = fs.readFileSync(path.join(out, 'dua', x.slug, 'index.html'), 'utf8');
  for (const s of [x.ar, 'Translation: ' + x.tr, x.src, x.link]) assert.ok(html.includes(s.replace(/&/g, '&amp;')), s);
  assert.ok(html.includes(x.en.replace(/\[/g, '[')));
});
test('v3: card pages carry the share panel, tab bar and the scripts they need', () => {
  const out = build([]);
  const x = items.find(i => i.id === 'A07');
  const need = ['id="phone"', 'id="pv"', 'data-theme="night"', 'data-theme="dawn"', 'data-theme="sand"', 'data-size="story"', 'data-size="post"', 'id="save"', 'id="copy"', 'id="sharelink"', 'class="tabbar"'];
  const home = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const item = fs.readFileSync(path.join(out, 'dua', x.slug, 'index.html'), 'utf8');
  for (const s of [...need, 'id="prev"', 'id="next"', 'id="permalink"', 'assets/share.js', 'assets/today.js']) assert.ok(home.includes(s), 'home ' + s);
  for (const s of [...need, 'id="pn"', 'id="rellist"', 'data-base="../../"', '../../assets/items.js', '../../assets/logic.js', '../../assets/share.js']) assert.ok(item.includes(s), 'item ' + s);
  // the buttons must come after the card, so the first screen stays clean
  assert.ok(home.indexOf('id="save"') > home.indexOf('class="handle"'));
  for (const f of ['share.js', 'stars.svg', 'og.png']) assert.ok(fs.existsSync(path.join(out, 'assets', f)), f);
  assert.match(home, /og:image" content="https:\/\/betweenusduas\.github\.io\/assets\/og\.png"/);
});
test('v3: 404 page uses absolute links', () => {
  const out = build([]);
  const html = fs.readFileSync(path.join(out, '404.html'), 'utf8');
  for (const [, href] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) if (!/^(https?:|data:)/.test(href)) assert.ok(href.startsWith('/'), href);
});
const HADITH_AUDIO = ['A01', 'A03', 'A05', 'A11', 'A13', 'A15', 'A17', 'A19', 'A21', 'A23', 'A25', 'D13', 'D14', 'D17', 'D18', 'D19', 'D20', 'R06', 'R10'];
test('audio: every Quran item has its Alafasy recitation file, hadith items have none', () => {
  const out = build([]);
  const src = fs.readFileSync(path.join(out, 'assets/items.js'), 'utf8');
  const built = JSON.parse(src.match(/var ITEMS = (.*);\n/)[1]);
  for (const x of built) {
    if (x.type === 'quran') {
      assert.ok(x.audio && fs.existsSync(path.join(out, x.audio)), x.id + ' ' + x.audio);
      assert.strictEqual(x.reciter, 'Mishary Alafasy');
    } else if (HADITH_AUDIO.includes(x.id)) {
      assert.strictEqual(x.audio, `assets/audio/hadith/${x.slug}.mp3`, x.id);
      assert.ok(fs.existsSync(path.join(out, x.audio)), x.id);
      assert.strictEqual(x.reciter, 'Hamad Al-Durayhim');
    } else assert.ok(!x.audio, x.id);
  }
  assert.strictEqual(built.find(x => x.id === 'A04').audio, 'assets/audio/020025-028.mp3');
  assert.strictEqual(built.find(x => x.id === 'D01').audio, 'assets/audio/023118.mp3');
  const home = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(home.includes('id="listen"') && home.indexOf('id="listen"') > home.indexOf('class="handle"'));
});
test('building into a repo keeps .git and source/', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bu-'));
  fs.mkdirSync(path.join(out, '.git')); fs.mkdirSync(path.join(out, 'source')); fs.writeFileSync(path.join(out, 'source/keep.txt'), 'x');
  execFileSync(process.execPath, [path.join(__dirname, '../tools/build.js'), out, '--today=2026-12-08']);
  assert.ok(fs.existsSync(path.join(out, '.git')) && fs.existsSync(path.join(out, 'source/keep.txt')));
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
});
test('links page lists every platform, a share button and the QR code', () => {
  const out = build([]);
  const html = fs.readFileSync(path.join(out, 'links/index.html'), 'utf8');
  for (const s of ['https://betweenusduas.github.io/', 'https://www.instagram.com/between.us.duas/', 'https://www.tiktok.com/@between.us.duas', 'https://www.youtube.com/@betweenusduas', 'https://www.facebook.com/1427283953802019', 'mailto:between.us.duas@gmail.com', 'id="sharesite"', 'qr.png', 'qr-card.png']) assert.ok(html.includes(s), s);
  for (const f of ['qr.png', 'qr-card.png']) assert.ok(fs.existsSync(path.join(out, 'assets', f)), f);
  assert.match(fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8'), /\/links\//);
  assert.ok(fs.readFileSync(path.join(out, 'index.html'), 'utf8').includes('facebook.com/1427283953802019'));
});

test('menus: no Reels until a reel is approved, Reminders gated by the first reminder date, no explore cards', () => {
  const out = build([]);
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const first = items.filter(x => x.kind === 'reminder').map(x => x.date).sort()[0];
  assert.ok(!html.includes('class="explore"'));
  assert.ok(!/href="[^"]*reels\/"/.test(html), 'no reels link');
  assert.ok(html.includes(`data-from="${first}"`));
  assert.ok(!fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8').includes('/reels/'));
});

test('Arabic fonts are self-hosted and include the Quran small sukun page font', () => {
  const out = build([]);
  for (const f of ['kfgqpc-uthmanic-script-hafs.otf', 'KFGQPC-LICENSE.txt', 'amiri-arabic-400-normal.woff2', 'OFL.txt']) assert.ok(fs.existsSync(path.join(out, 'assets/fonts', f)), f);
  const css = fs.readFileSync(path.join(out, 'assets/site.css'), 'utf8');
  assert.match(css, /font-family:'Amiri Quran'[^}]*fonts\/amiri-quran-arabic-400-normal\.woff2/);
  assert.ok(!fs.readFileSync(path.join(out, 'index.html'), 'utf8').includes('family=Amiri'));
});

test('translations come verbatim from the saved official texts', () => {
  const tr = require('../content/translations.json');
  const ur = require('../content/official/ur_maududi.json').verses, id = require('../content/official/id_kemenag.json').verses;
  let n = 0;
  for (const x of items.filter(i => i.type === 'quran')) {
    const m = x.src.match(/(\d+):(\d+)(?:[–-](\d+))?/), s = +m[1], a = +m[2], b = m[3] ? +m[3] : a;
    for (const [l, src] of [['ur', ur], ['id', id]]) {
      const want = Array.from({ length: b - a + 1 }, (_, i) => src[`${s}:${a + i}`].replace(/\s*\[\d+\]/g, '').trim()).join(' ');
      assert.strictEqual(tr[x.id][l].text, want, `${x.id} ${l}`); n++;
    }
  }
  assert.strictEqual(n, 68);
});

test('duas for every moment: every section item has a page, a source link, a credited translation and a grade', () => {
  const out = build([]);
  const lib = require('../content/library.json');
  const byId = Object.fromEntries(items.map(x => [x.id, x]));
  let n = 0;
  for (const sec of lib.sections) for (const r of sec.items) {
    const x = typeof r === 'string' ? byId[r] : r;
    assert.ok(x, String(r)); n++;
    assert.ok(x.ar && x.en && x.tr && x.src && x.link, x.slug);
    if (x.type === 'hadith') assert.match(x.grade, /^(Sahih|Hasan)/, x.slug);
    const html = fs.readFileSync(path.join(out, 'dua', x.slug, 'index.html'), 'utf8');
    assert.ok(html.includes(`Translation: ${x.tr}`), x.slug);
  }
  assert.strictEqual(n, 21);
  assert.ok(fs.readFileSync(path.join(out, 'moments/index.html'), 'utf8').includes('Duas for every moment'));
  assert.ok(fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8').includes('/moments/'));
});

test('save video: every item with a recitation has its Story video and the button; the floating play button is there', () => {
  const out = build([]);
  for (const x of items) {
    const html = fs.readFileSync(path.join(out, x.kind === 'reminder' ? 'reminder' : 'dua', x.slug, 'index.html'), 'utf8');
    assert.ok(html.includes('id="savevid"'), x.slug);
    if (html.includes('"audio":"assets/')) {
      assert.ok(fs.existsSync(path.join(out, 'assets/video', x.slug + '.mp4')), 'video ' + x.slug);
      assert.ok(html.includes('id="fab"'), 'fab ' + x.slug);
    }
  }
});
