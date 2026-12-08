{
  const $ = id => document.getElementById(id);
  const strip = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF]/g, '');
  const firstDate = ITEMS.map(x => x.date).sort()[0];
  let off = 0;
  const dateAt = o => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate() + o, 12); };
  const current = () => BU.todayItem(ITEMS, dateAt(off), dayIndex);
  const fmt = (opt, d) => { try { return new Intl.DateTimeFormat('en-GB', opt).format(d); } catch (e) { return ''; } };
  const itemHref = x => `${x.kind === 'reminder' ? 'reminder' : 'dua'}/${x.slug}/${PREVIEW ? 'index.html' : ''}`;
  function dateText(d, narrow) {
    const hj = hijriLabel(d, HIJRI_OFFSET);
    return [fmt({ weekday: narrow ? 'short' : 'long' }, d), hj, fmt({ day: 'numeric', month: narrow ? 'short' : 'long', year: 'numeric' }, d)].filter(Boolean).join(' · ');
  }
  function label(x) {
    const k = x.kind === 'reminder' ? 'Reminder' : 'Dua';
    return off === 0 ? `${k} of the Day` : off === -1 ? `Yesterday's ${k}` : k;
  }
  function render(anim) {
    const d = dateAt(off), x = current();
    const n = strip(x.ar).length, card = $('card');
    card.classList.remove('len-s', 'len-m', 'len-l');
    card.classList.add(n <= 40 ? 'len-s' : n <= 75 ? 'len-m' : 'len-l');
    $('ar').textContent = x.ar;
    $('ar').classList.toggle('q', x.type === 'quran');
    $('en').textContent = x.en;
    $('src').textContent = x.src;
    $('src').href = x.link;
    $('tr').textContent = 'Translation: ' + x.tr;
    $('date').textContent = dateText(d, innerWidth < 380);
    $('label').textContent = label(x);
    $('permalink').href = itemHref(x);
    $('next').hidden = off >= 0;
    $('prev').hidden = BU.isoDate(dateAt(off - 1)) < firstDate;
    if (anim) for (const el of [$('ar'), $('en')]) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    BUShare.preview();
    BUAudio.set(x);
  }
  const move = k => { off = Math.min(0, off + k); render(true); };
  $('prev').addEventListener('click', () => move(-1));
  $('next').addEventListener('click', () => move(1));
  document.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1); });
  BUShare.init(() => {
    const d = dateAt(off), x = current();
    return { item: x, dateText: dateText(d, false), label: label(x), url: new URL(itemHref(x), location.href).href.replace(/index\.html$/, '') };
  });
  BUShare.tabs();
  BUAudio.init(current(), '');
  let last = localDayNumber(new Date());
  setInterval(() => { const k = localDayNumber(new Date()); if (k !== last) { last = k; off = 0; render(true); } }, 60000);
  render(false);
}
