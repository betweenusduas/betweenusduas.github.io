{
  const $ = id => document.getElementById(id);
  const fmt = iso => { const [y, m, d] = iso.split('-').map(Number); return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d, 12)); };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const base = document.body.dataset.base;
  const href = x => `${base}${x.kind === 'reminder' ? 'reminder' : 'dua'}/${x.slug}/${PREVIEW ? 'index.html' : ''}`;
  const kind = ITEM.kind === 'reminder' ? 'Reminder' : 'Dua';
  const now = new Date();
  BUShare.init(() => ({ item: ITEM, dateText: 'Shared on ' + fmt(ITEM.date), label: kind, url: location.href.replace(/index\.html$/, '') }));
  BUShare.tabs();
  BUAudio.init(ITEM, base);
  const nb = BU.neighbours(ITEMS, ITEM, now);
  $('pn').innerHTML = (nb.prev ? `<a class="prev" href="${href(nb.prev)}"><small>← Previous</small>${esc(nb.prev.src)}</a>` : '<span></span>') +
    (nb.next ? `<a class="next" href="${href(nb.next)}"><small>Next →</small>${esc(nb.next.src)}</a>` : '<span></span>');
  const rel = BU.related(ITEMS, ITEM, now, 3);
  $('rel').hidden = !rel.length;
  $('rellist').innerHTML = rel.map(x => `<li class="item"><p class="ar${x.type === 'quran' ? ' q' : ''}" lang="ar" dir="rtl">${esc(x.ar)}</p><p class="en">${esc(x.en)}</p><div class="meta"><span class="s">${esc(x.src)}</span><a class="open" href="${href(x)}">Open →</a></div></li>`).join('');
}
