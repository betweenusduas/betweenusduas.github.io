// Draws a 1080x1920 Story image of an item on a canvas, in the Instagram card style,
// then shares it (phones) or downloads it (desktop).
(function (root) {
  const SIZES = { story: [1080, 1920], post: [1080, 1350] };
  const THEMES = {
    night: { bg: ['#0b2328', '#0f2e33', '#173f45'], ink: '#f6f1e7', soft: '#b9c7c4', acc: '#e3b5a4', line: 'rgba(246,241,231,.16)', stars: true },
    dawn: { bg: ['#f6dfd5', '#efc9bb', '#e4b3a3'], ink: '#2b2120', soft: '#6e5652', acc: '#8c4636', line: 'rgba(43,33,32,.16)' },
    sand: { bg: ['#f7f1e6', '#f2e9da', '#eadfcb'], ink: '#1d2a2c', soft: '#5f6b6a', acc: '#0f5a5f', line: 'rgba(29,42,44,.15)' }
  };
  const strip = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g, '');

  function wrap(ctx, text, maxW) {
    const words = text.split(/\s+/), lines = [];
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }
  function layout(ctx, item, s, W) {
    const arFont = `${s.ar}px ${item.type === 'quran' ? '"KFGQPC Hafs", "Amiri Quran", Amiri' : 'Amiri'}, serif`;
    const enFont = item.enLang === 'ur' ? `${s.en}px Amiri, serif` : `italic ${s.en}px Lora, Georgia, serif`;
    ctx.font = arFont; const ar = wrap(ctx, item.ar, W - 200);
    ctx.font = enFont; const en = wrap(ctx, item.en, W - 220);
    const arLH = s.ar * (item.type === 'quran' ? 2.0 : 1.85), enLH = s.en * 1.45;
    const h = 46 + 12 + 40 /* label + date */ + s.gap + 84 /* moon */ + s.gap + ar.length * arLH + s.gap + 3 + s.gap + en.length * enLH + s.gap + 44 + 12 + 38 /* source + credit */ + s.gap + 3 + 40 + 46 /* rule + handle */;
    return { arFont, enFont, ar, en, arLH, enLH, h };
  }
  async function ready(item) {
    if (!document.fonts) return;
    const loads = ['600 40px Inter', '400 36px Inter', '500 40px Inter', 'italic 400 50px Lora', '400 80px Amiri'];
    if (item.type === 'quran') loads.push('400 80px "KFGQPC Hafs"');
    const go = () => Promise.all(loads.map(f => document.fonts.load(f, f.includes('Amiri') ? item.ar : 'Aa').catch(() => {})));
    await go();
    // Never draw Arabic before its font is ready: a fallback font can drop Quran marks such as the small sukun.
    for (let i = 0; i < 20 && !arReady(item); i++) { await new Promise(r => setTimeout(r, 150)); await go(); }
  }
  const arFamily = item => item.type === 'quran' ? '"KFGQPC Hafs"' : 'Amiri';
  const arReady = item => !document.fonts || document.fonts.check(`80px ${arFamily(item)}`, item.ar);
  function background(ctx, C, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.bg[0]); g.addColorStop(0.55, C.bg[1]); g.addColorStop(1, C.bg[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (!C.stars) return;
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      const x = rnd() * W, y = rnd() * H * 0.9, r = 0.8 + rnd() * 2.2;
      ctx.globalAlpha = 0.15 + rnd() * 0.45; ctx.fillStyle = '#f6f1e7';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  async function draw(item, dateText, label, opts) {
    opts = opts || {};
    const [W, H] = SIZES[opts.size] || SIZES.story, C = THEMES[opts.theme] || THEMES.night;
    await ready(item);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    background(ctx, C, W, H);
    const n = strip(item.ar).length, k = H < 1600 ? 0.82 : 1;
    let s = n <= 40 ? { ar: 118 * k, en: 58 * k, gap: 64 * k } : n <= 75 ? { ar: 92 * k, en: 50 * k, gap: 56 * k } : { ar: 78 * k, en: 44 * k, gap: 48 * k };
    let L = layout(ctx, item, s, W);
    const room = H - (H < 1600 ? 140 : 300);
    for (let i = 0; i < 40 && L.h > room; i++) { s = { ar: s.ar * 0.96, en: s.en * 0.975, gap: s.gap * 0.92 }; L = layout(ctx, item, s, W); }
    let y = (H - L.h) / 2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = C.acc; ctx.font = '600 44px Inter, sans-serif'; ctx.direction = 'ltr';
    ctx.fillText(label, W / 2, y); y += 46 + 12;
    ctx.fillStyle = C.soft; ctx.font = '400 36px Inter, sans-serif'; ctx.fillText(dateText, W / 2, y); y += 40 + s.gap;
    // crescent, outline only
    ctx.save(); ctx.translate(W / 2 - 42, y); ctx.scale(2.1, 2.1);
    ctx.strokeStyle = C.acc; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
    if (C.stars) { ctx.shadowColor = 'rgba(227,181,164,.75)'; ctx.shadowBlur = 18; }
    ctx.stroke(new Path2D('M25 7.5A13 13 0 1 0 25 32.5A10.5 10.5 0 1 1 25 7.5Z')); ctx.restore();
    y += 84 + s.gap;
    ctx.fillStyle = C.ink; ctx.font = L.arFont; ctx.direction = 'rtl';
    for (const l of L.ar) { ctx.fillText(l, W / 2, y + (L.arLH - s.ar) / 2); y += L.arLH; }
    ctx.direction = 'ltr'; y += s.gap;
    ctx.fillStyle = C.acc; ctx.globalAlpha = 0.6; ctx.fillRect(W / 2 - 84, y, 168, 3); ctx.globalAlpha = 1; y += 3 + s.gap;
    ctx.fillStyle = C.ink; ctx.font = L.enFont; ctx.direction = item.enDir === 'rtl' ? 'rtl' : 'ltr';
    for (const l of L.en) { ctx.fillText(l, W / 2, y + (L.enLH - s.en) / 2); y += L.enLH; }
    y += s.gap;
    ctx.fillStyle = C.acc; ctx.font = '500 40px Inter, sans-serif'; ctx.fillText(item.src, W / 2, y); y += 44 + 12;
    ctx.fillStyle = C.soft; ctx.font = '400 34px Inter, sans-serif'; ctx.fillText(item.trLine != null ? item.trLine : 'Translation: ' + item.tr, W / 2, y); y += 38 + s.gap;
    ctx.fillStyle = C.line; ctx.fillRect(W / 2 - 360, y, 720, 3); y += 3 + 40;
    ctx.fillStyle = C.ink; ctx.font = '600 46px Inter, sans-serif'; ctx.fillText('@between.us.duas', W / 2, y);
    return cv;
  }
  async function save(item, dateText, label, btn, opts) {
    const old = btn && btn.textContent;
    if (btn) { btn.disabled = true; btn.textContent = 'Preparing image…'; }
    try {
      const cv = await draw(item, dateText, label, opts);
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      const name = `between-us-${item.slug}${opts && opts.size === 'post' ? '-post' : ''}.png`;
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        try { await navigator.share({ files: [file], title: 'Dua from Between Us' }); }
        catch (e) { if (e && e.name !== 'AbortError') throw e; }
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      if (btn) btn.textContent = 'Image ready ✓';
    } catch (e) {
      if (btn) btn.textContent = 'Could not make the image';
    }
    if (btn) setTimeout(() => { btn.textContent = old; btn.disabled = false; }, 2200);
  }
  root.BUCard = { draw, save, SIZES, THEMES };
})(this);
