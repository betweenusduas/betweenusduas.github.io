// The share panel: picks background and size, shows a live preview, saves the image, copies text, shares the link.
(function (root) {
  const $ = id => document.getElementById(id);
  const HANDLE = '@between.us.duas';
  let opts = { theme: 'night', size: 'story' };
  try { const s = JSON.parse(localStorage.getItem('bu-img') || 'null'); if (s && BUCard.THEMES[s.theme] && BUCard.SIZES[s.size]) opts = s; } catch (e) {}
  let get = null, token = 0;
  function mark() {
    for (const b of document.querySelectorAll('[data-theme]')) b.setAttribute('aria-checked', String(b.dataset.theme === opts.theme));
    for (const b of document.querySelectorAll('[data-size]')) b.setAttribute('aria-checked', String(b.dataset.size === opts.size));
    $('phone').classList.toggle('post', opts.size === 'post');
  }
  async function preview() {
    if (!get) return;
    const t = ++token, { item, dateText, label } = get();
    if ($('savevid')) $('savevid').hidden = !item.video;
    try {
      const cv = await BUCard.draw(item, dateText, label, opts);
      if (t !== token) return;
      $('pv').src = cv.toDataURL('image/jpeg', 0.82);
      $('pv').alt = `Preview of the ${opts.size === 'post' ? 'post' : 'Story'} image: ${item.src}`;
    } catch (e) {}
  }
  // The Story video (Night card + recitation) is made ahead of time by tools/videos.js.
  async function saveVideo(item, btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = BUI18N.s('Preparing video…');
    try {
      let pref = null; try { pref = localStorage.getItem('bu-voice'); } catch (e) {}
      const v = (item.voices || []).find(v => v.id === pref && v.video), vf = v ? v.video : item.video;
      const r = await fetch((document.body.dataset.base || '') + vf);
      if (!r.ok) throw new Error(r.status);
      const blob = await r.blob(), name = `between-us-${item.slug}${v ? '-' + v.id : ''}.mp4`;
      const file = new File([blob], name, { type: 'video/mp4' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        try { await navigator.share({ files: [file], title: 'Dua from Between Us' }); } catch (e) { if (e && e.name !== 'AbortError') throw e; }
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      btn.textContent = BUI18N.s('Video ready ✓');
    } catch (e) { btn.textContent = BUI18N.s('Could not get the video'); }
    setTimeout(() => { btn.textContent = old; btn.disabled = false; }, 2200);
  }
  function init(getter) {
    get = getter; mark();
    for (const b of document.querySelectorAll('[data-theme]')) b.addEventListener('click', () => { opts.theme = b.dataset.theme; save(); });
    for (const b of document.querySelectorAll('[data-size]')) b.addEventListener('click', () => { opts.size = b.dataset.size; save(); });
    function save() { try { localStorage.setItem('bu-img', JSON.stringify(opts)); } catch (e) {} mark(); preview(); }
    $('save').addEventListener('click', () => { const g = get(); BUCard.save(g.item, g.dateText, g.label, $('save'), opts); });
    if ($('savevid')) $('savevid').addEventListener('click', () => saveVideo(get().item, $('savevid')));
    $('copy').addEventListener('click', async () => {
      const x = get().item, b = $('copy');
      try { await navigator.clipboard.writeText([x.ar, x.en, x.trLine != null ? `${x.src} (${x.trLine})` : `${x.src} (Translation: ${x.tr})`, HANDLE].filter(Boolean).join('\n')); b.textContent = BUI18N.s('Copied ✓'); }
      catch (e) { b.textContent = 'Could not copy'; }
      setTimeout(() => { b.textContent = BUI18N.s('Copy text'); }, 1800);
    });
    $('sharelink').addEventListener('click', async () => {
      const g = get(), b = $('sharelink'), url = g.url;
      try {
        if (navigator.share && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) await navigator.share({ title: `${g.item.src} · Between Us`, url });
        else { await navigator.clipboard.writeText(url); b.textContent = BUI18N.s('Link copied ✓'); }
      } catch (e) { if (e && e.name !== 'AbortError') b.textContent = 'Could not share'; }
      setTimeout(() => { b.textContent = BUI18N.s('Share link'); }, 1800);
    });
    preview();
  }
  // Bottom tab bar: hidden over the first screen of card pages, so screenshots stay clean.
  function tabs() {
    const bar = document.querySelector('.tabbar'); if (!bar) return;
    document.body.classList.add('has-tabs');
    if (!document.querySelector('.card')) return;
    const upd = () => bar.classList.toggle('away', scrollY < innerHeight * 0.6);
    addEventListener('scroll', upd, { passive: true }); upd();
  }
  root.BUShare = { init, preview, tabs };
})(this);
