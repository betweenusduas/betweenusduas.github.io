{
  const $ = id => document.getElementById(id);
  const strip = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g, '');
  const firstDate = ITEMS.map(x => x.date).sort()[0];
  let off = 0;
  const dateAt = o => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate() + o, 12); };
  const current = () => BU.todayItem(ITEMS, dateAt(off), dayIndex);
  const fmt = (opt, d) => { try { return new Intl.DateTimeFormat(BUI18N.locale(), opt).format(d); } catch (e) { return ''; } };
  const itemHref = x => `${x.kind === 'reminder' ? 'reminder' : 'dua'}/${x.slug}/${PREVIEW ? 'index.html' : ''}`;
  function dateText(d, narrow) {
    const hj = hijriLabel(d, HIJRI_OFFSET, BUI18N.lang() === 'en' ? '' : BUI18N.locale());
    return [fmt({ weekday: narrow ? 'short' : 'long' }, d), hj, fmt({ day: 'numeric', month: narrow ? 'short' : 'long', year: 'numeric' }, d)].filter(Boolean).join(' · ');
  }
  function label(x) {
    const k = x.kind === 'reminder' ? 'Reminder' : 'Dua';
    return BUI18N.s(off === 0 ? `${k} of the Day` : off === -1 ? `Yesterday's ${k}` : k);
  }
  function render(anim) {
    const d = dateAt(off), x = current();
    const n = strip(x.ar).length, card = $('card');
    card.classList.remove('len-s', 'len-m', 'len-l');
    card.classList.add(n <= 40 ? 'len-s' : n <= 75 ? 'len-m' : 'len-l');
    $('ar').textContent = x.ar;
    $('ar').classList.toggle('q', x.type === 'quran');
    const v = BUI18N.tr(x);
    $('en').textContent = v.text; $('en').dir = v.dir; $('en').lang = v.lang || 'en'; $('en').hidden = !v.text;
    $('src').textContent = v.src;
    $('src').href = x.link;
    BUI18N.credit($('tr'), v);
    $('date').textContent = dateText(d, innerWidth < 380);
    $('label').textContent = label(x);
    $('permalink').href = itemHref(x);
    $('next').hidden = off >= 0;
    $('prev').hidden = BU.isoDate(dateAt(off - 1)) < firstDate;
    if (anim) for (const el of [$('ar'), $('en')]) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    fit();
    BUShare.preview();
    BUAudio.set(x);
  }
  // Long translations (whole verses in Urdu or Indonesian) shrink until the card fits the first screen.
  function fit() {
    const card = $('card'), en = $('en');
    card.style.removeProperty('--ensz'); card.style.removeProperty('--arsz'); card.classList.remove('tight');
    const over = () => document.querySelector('.handle').getBoundingClientRect().bottom + scrollY > innerHeight;
    let e = parseFloat(getComputedStyle(en).fontSize), a = parseFloat(getComputedStyle($('ar')).fontSize);
    for (let i = 0; i < 40 && over(); i++) {
      if (e > 12) { e -= 1; card.style.setProperty('--ensz', e + 'px'); }
      else if (a > 20) { a -= 1; card.style.setProperty('--arsz', a + 'px'); }
      else break;
      if (i === 6) card.classList.add('tight');
    }
  }
  const move = k => { off = Math.min(0, off + k); render(true); };
  $('prev').addEventListener('click', () => move(-1));
  $('next').addEventListener('click', () => move(1));
  document.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1); });
  BUShare.init(() => {
    const d = dateAt(off), x = current();
    return { item: BUI18N.view(x), dateText: dateText(d, false), label: label(x), url: new URL(itemHref(x), location.href).href.replace(/index\.html$/, '') };
  });
  BUShare.tabs();
  BUAudio.init(current(), '');
  let last = localDayNumber(new Date());
  setInterval(() => { const k = localDayNumber(new Date()); if (k !== last) { last = k; off = 0; render(true); } }, 60000);
  render(false);
  if (document.fonts) document.fonts.ready.then(fit);
  addEventListener('resize', fit);
}
