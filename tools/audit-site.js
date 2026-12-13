// Pre-publish audit of a built site. Serves the folder, opens every internal page the way a phone would
// (iPhone 13), follows internal links, and fails on any of:
//   - a page, script, style, font, image, sound or video that answers 4xx/5xx
//   - a JavaScript error or console error
//   - a page without exactly one <h1>
//   - a WCAG 2.x A/AA violation reported by axe-core
// It only reads the site; it never changes what visitors see.
// Usage: node tools/audit-site.js <built site dir> [--max=400]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const root = path.resolve(process.argv[2] || '.');
const max = +((process.argv.find(a => a.startsWith('--max=')) || '--max=400').slice(6));
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf', '.txt': 'text/plain', '.xml': 'application/xml' };
const server = http.createServer((req, res) => {
  let p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end('not found'); }
  const size = fs.statSync(p).size, type = TYPES[path.extname(p)] || 'application/octet-stream';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) { // audio and video need range requests
    const a = range[1] ? +range[1] : 0, b = range[2] ? Math.min(+range[2], size - 1) : size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes' });
    return fs.createReadStream(p, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' });
  fs.createReadStream(p).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : {});
  const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const problems = [], seen = new Set(), queue = ['/'];
  const media = new Set();
  const norm = u => { const x = new URL(u, origin); return x.origin === origin ? x.pathname.replace(/\/index\.html$/, '/') : null; };
  while (queue.length && seen.size < max) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    const page = await ctx.newPage();
    const here = m => problems.push(`${url}: ${m}`);
    page.on('pageerror', e => here('JS error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) here('console error: ' + m.text()); });
    page.on('response', r => { const u = new URL(r.url()); if (u.origin === origin && r.status() >= 400) here(`HTTP ${r.status()} ${u.pathname}`); });
    const r = await page.goto(origin + url, { waitUntil: 'networkidle' }).catch(e => (here('did not load: ' + e.message), null));
    if (r && r.status() < 400) {
      const h1 = await page.locator('h1').count();
      if (h1 !== 1) here(`${h1} <h1> elements (need exactly 1)`);
      await page.evaluate(axeSrc);
      const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } }));
      for (const v of res.violations) here(`axe ${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
      const { links, srcs } = await page.evaluate(() => ({
        links: [...document.querySelectorAll('a[href]')].map(a => a.href),
        srcs: [...document.querySelectorAll('audio[src],video[src],source[src]')].map(e => e.src),
      }));
      for (const l of links) { const n = norm(l); if (n && !/\.(mp3|mp4|png|jpg|svg|json|txt|xml|woff2|otf)$/.test(n) && !seen.has(n)) queue.push(n); }
      for (const s of srcs) media.add(s);
    }
    await page.close();
  }
  // Sounds and videos are loaded on demand, so check the ones the pages and items.js point to directly.
  const items = path.join(root, 'assets/items.js');
  if (fs.existsSync(items)) for (const x of JSON.parse(fs.readFileSync(items, 'utf8').match(/var ITEMS = (.*);\n/)[1])) for (const k of ['audio', 'video']) if (x[k]) media.add(new URL(x[k], origin + '/').href);
  for (const m of media) { const r = await ctx.request.head(m); if (r.status() >= 400) problems.push(`media ${new URL(m).pathname}: HTTP ${r.status()}`); }
  await browser.close(); server.close();
  if (problems.length) { console.error(`${problems.length} problems across ${seen.size} pages:\n` + problems.join('\n')); process.exit(1); }
  console.log(`ok: ${seen.size} pages, ${media.size} media files; no broken links, JS errors, missing h1 or WCAG A/AA violations`);
})().catch(e => { console.error(e); process.exit(1); });
