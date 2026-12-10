{
  const $ = id => document.getElementById(id);
  const fmt = iso => { const [y, m, d] = iso.split('-').map(Number); return new Intl.DateTimeFormat(BUI18N.locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d, 12)); };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const base = document.body.dataset.base;
  const href = x => `${base}${x.kind === 'reminder' ? 'reminder' : 'dua'}/${x.slug}/${PREVIEW ? 'index.html' : ''}`;
  const kind = ITEM.kind === 'reminder' ? 'Reminder' : 'Dua';
  const now = new Date();
  BUI18N.card(ITEM);
  if (ITEM.lib && $('date')) $('date').textContent = BUI18N.s(ITEM.section);
  BUShare.init(() => ({ item: BUI18N.view(ITEM), dateText: ITEM.lib ? BUI18N.s(ITEM.section) : (BUI18N.lang() === 'en' ? 'Shared on ' : '') + fmt(ITEM.date), label: BUI18N.s(kind), url: location.href.replace(/index\.html$/, '') }));
  BUShare.tabs();
  BUAudio.init(ITEM, base);
  if (!ITEM.lib) {
  const nb = BU.neighbours(ITEMS, ITEM, now);
  $('pn').innerHTML = (nb.prev ? `<a class="prev" href="${href(nb.prev)}"><small>${BUI18N.lang() === 'en' ? '← Previous' : '•'}</small>${esc(BUI18N.tr(nb.prev).src)}</a>` : '<span></span>') +
    (nb.next ? `<a class="next" href="${href(nb.next)}"><small>${BUI18N.lang() === 'en' ? 'Next →' : '•'}</small>${esc(BUI18N.tr(nb.next).src)}</a>` : '<span></span>');
  const rel = BU.related(ITEMS, ITEM, now, 3);
  $('rel').hidden = !rel.length;
  $('rellist').innerHTML = rel.map(x => `<li class="item"><p class="ar${x.type === 'quran' ? ' q' : ''}" lang="ar" dir="rtl">${esc(x.ar)}</p>${BUI18N.tr(x).text ? `<p class="en" dir="${BUI18N.tr(x).dir}" lang="${BUI18N.tr(x).lang || 'en'}">${esc(BUI18N.tr(x).text)}</p>` : ''}<div class="meta"><span class="s">${esc(BUI18N.tr(x).src)}</span><a class="open" href="${href(x)}">${BUI18N.lang() === 'en' ? 'Open →' : BUI18N.s('Open & save image →')}</a></div></li>`).join('');
  }
}
