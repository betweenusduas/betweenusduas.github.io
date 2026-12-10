{
  const $ = id => document.getElementById(id);
  const list = $('list'), kind = list.dataset.kind, base = list.dataset.base;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const fmt = iso => { const [y, m, d] = iso.split('-').map(Number); return new Intl.DateTimeFormat(BUI18N.locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d, 12)); };
  const all = BU.published(ITEMS, new Date(), kind);
  let topic = '';
  function render() {
    const rows = BU.search(all, $('q').value, topic);
    const noun = kind === 'reminder' ? 'reminder' : 'dua';
    if (!all.length) {
      const next = ITEMS.filter(x => x.kind === kind).map(x => x.date).sort()[0];
      $('q').closest('.tools').hidden = true; $('count').textContent = '';
      list.innerHTML = `<li class="empty">${next ? BUI18N.s('The first one will appear here on') + ' ' + fmt(next) + '.' : ''} <a href="${base}">${BUI18N.s("Today's dua")}</a></li>`;
      return;
    }
    $('count').textContent = `${rows.length} ${noun}${rows.length === 1 ? '' : 's'}${rows.length !== all.length ? ` of ${all.length}` : ' so far'}`;
    const today = BU.isoDate(new Date());
    list.innerHTML = rows.length ? rows.map(x => `<li class="item${x.date === today ? ' hl' : ''}">
      <div class="top"><span class="ribbon">${x.date === today ? BUI18N.s('Today') : fmt(x.date)}</span>${x.type === 'hadith' && x.grade ? `<span class="tag">${esc(x.grade)}</span>` : ''}</div>
      <p class="ar${x.type === 'quran' ? ' q' : ''}" lang="ar" dir="rtl">${esc(x.ar)}</p>
      ${(v => (v.text ? `<p class="en" dir="${v.dir}" lang="${v.lang || 'en'}">${esc(v.text)}</p>` : '') + `<div class="meta"><span><span class="s">${esc(v.src)}</span>${v.credit ? ' · ' + esc(v.credit) : ''}</span></div>`)(BUI18N.tr(x))}
      ${x.topics.length ? `<div class="tags">${x.topics.map(t => `<span class="tag">${esc(BU.TOPICS[t] || t)}</span>`).join('')}</div>` : ''}
      <a class="open" href="${base}${x.kind === 'reminder' ? 'reminder' : 'dua'}/${esc(x.slug)}/${PREVIEW ? 'index.html' : ''}">${esc(BUI18N.s('Open & save image →'))}</a>
    </li>`).join('') : `<li class="empty">Nothing matches yet. Try another word.</li>`;
  }
  $('q').addEventListener('input', render);
  for (const c of document.querySelectorAll('.chip')) c.addEventListener('click', () => {
    topic = c.dataset.topic;
    for (const o of document.querySelectorAll('.chip')) o.setAttribute('aria-pressed', String(o === c));
    render();
  });
  render();
}
