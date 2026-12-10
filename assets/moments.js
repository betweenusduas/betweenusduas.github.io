// Renders "Duas for every moment" from LIBRARY (assets/library.js), grouped by situation.
{
  const $ = id => document.getElementById(id);
  const root = $('moments'), base = root.dataset.base;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const href = x => `${base}${x.kind === 'reminder' ? 'reminder' : 'dua'}/${esc(x.slug)}/${PREVIEW ? 'index.html' : ''}`;
  const card = x => `<li class="item">
      ${x.type === 'hadith' && x.grade ? `<div class="top"><span class="tag">${esc(x.grade)}</span></div>` : ''}
      <p class="ar${x.type === 'quran' ? ' q' : ''}" lang="ar" dir="rtl">${esc(x.ar)}</p>
      ${(v => (v.text ? `<p class="en" dir="${v.dir}" lang="${v.lang || 'en'}">${esc(v.text)}</p>` : '') + `<div class="meta"><span><span class="s">${esc(v.src)}</span>${v.credit ? ' · ' + esc(v.credit) : ''}</span></div>`)(BUI18N.tr(x))}
      <a class="open" href="${href(x)}">${esc(BUI18N.s('Open & save image →'))}</a>
    </li>`;
  $('jump').innerHTML = LIBRARY.map(s => `<a class="chip" href="#${s.key}">${esc(BUI18N.s(s.title))}</a>`).join('');
  root.innerHTML = LIBRARY.map(s => `<section class="moment" id="${s.key}" aria-labelledby="h-${s.key}">
    <h2 id="h-${s.key}">${esc(BUI18N.s(s.title))}</h2>
    <ul class="list book">${s.items.map(card).join('')}</ul>
  </section>`).join('');
}
