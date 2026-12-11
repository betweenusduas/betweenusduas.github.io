// Makes a Story video (1080x1920 MP4, H.264 + AAC) for every item that has a recitation:
// the Night card drawn by assets/card.js, with the recitation as the sound track.
// Usage: node tools/build.js /tmp/site --preview && node tools/videos.js /tmp/site [--force]
// Needs playwright (Chromium) and ffmpeg. Writes video/<slug>.mp4; the build copies them to assets/video/.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const site = path.resolve(process.argv[2]), force = process.argv.includes('--force');
const ROOT = path.resolve(__dirname, '..'), OUTDIR = path.join(ROOT, 'video');
fs.mkdirSync(OUTDIR, { recursive: true });
const src = fs.readFileSync(path.join(site, 'assets/items.js'), 'utf8');
const ITEMS = Function(src + '; return ITEMS;')();
(async () => {
  const page = path.join(site, '_video.html');
  fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="assets/site.css"><body><script src="assets/card.js"></script>');
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + page);
  let made = 0;
  // One job per recitation: the default voice (video/<slug>.mp4) and every other reciter (video/<slug>--<id>.mp4).
  const jobs = ITEMS.filter(i => i.audio).flatMap(x => [{ x, file: x.audio, name: x.reciter, out: x.slug + '.mp4' },
    ...(x.voices || []).filter(v => v.file !== x.audio).map(v => ({ x, file: v.file, name: v.name, out: `${x.slug}--${v.id}.mp4` }))]);
  for (const { x, file, name, out: outName } of jobs) {
    const out = path.join(OUTDIR, outName);
    if (fs.existsSync(out) && !force) continue;
    const png = await p.evaluate(async ([x, name]) => {
      const cv = await BUCard.draw(x, 'Recitation: ' + name, x.kind === 'reminder' ? 'Reminder' : 'Dua', { theme: 'night', size: 'story' });
      return cv.toDataURL('image/png');
    }, [x, name]);
    const img = path.join(OUTDIR, '.card.png');
    fs.writeFileSync(img, Buffer.from(png.split(',')[1], 'base64'));
    const audio = path.join(site, file);
    const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', audio]).toString());
    const other = outName.includes('--');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-framerate', '30', '-i', img, '-i', audio,
      '-af', 'apad', '-t', (dur + 1).toFixed(2), '-c:v', 'libx264', '-tune', 'stillimage', '-preset', other ? 'medium' : 'veryslow', '-crf', other ? '27' : '24', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', other ? '80k' : '128k', '-movflags', '+faststart', out]);
    made++;
  }
  fs.rmSync(path.join(OUTDIR, '.card.png'), { force: true }); fs.rmSync(page);
  await b.close();
  console.log(`made ${made} videos -> ${OUTDIR}`);
})();
