{
  const $ = id => document.getElementById(id);
  const list = $('list'), kind = list.dataset.kind, base = list.dataset.base;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const fmt = iso => { const [y, m, d] = iso.split('-').map(Number); return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d, 12)); };
  const all = BU.published(ITEMS, new Date(), kind);
  let topic = '';
  function render() {
    const rows = BU.search(all, $('q').value, topic);
    const noun = kind === 'reminder' ? 'reminder' : 'dua';
    $('count').textContent = `${rows.length} ${noun}${rows.length === 1 ? '' : 's'}${rows.length !== all.length ? ` of ${all.length}` : ' so far'}`;
    const today = BU.isoDate(new Date());
    list.innerHTML = rows.length ? rows.map(x => `<li class="item${x.date === today ? ' hl' : ''}">
      <div class="top"><span class="ribbon">${x.date === today ? 'Today' : fmt(x.date)}</span>${x.type === 'hadith' && x.grade ? `<span class="tag">${esc(x.grade)}</span>` : ''}</div>
      <p class="ar${x.type === 'quran' ? ' q' : ''}" lang="ar" dir="rtl">${esc(x.ar)}</p>
      <p class="en">${esc(x.en)}</p>
      <div class="meta"><span><span class="s">${esc(x.src)}</span> · Translation: ${esc(x.tr)}</span></div>
      ${x.topics.length ? `<div class="tags">${x.topics.map(t => `<span class="tag">${esc(BU.TOPICS[t] || t)}</span>`).join('')}</div>` : ''}
      <a class="open" href="${base}${x.kind === 'reminder' ? 'reminder' : 'dua'}/${esc(x.slug)}/${PREVIEW ? 'index.html' : ''}">Open &amp; save image →</a>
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
