// Language of the page: English (default), Arabic, Urdu or Indonesian.
// Dua translations come only from published sources (see content/translations.json); where a language has none,
// the English translation is shown with a note. Interface words are swapped from the table below.
(function (root) {
  const LANGS = { en: 'English', ar: 'العربية', ur: 'اردو', id: 'Indonesia' };
  const RTL = { ar: 1, ur: 1 };
  const LOCALE = { en: 'en-GB', ar: 'ar', ur: 'ur', id: 'id-ID' };
  let lang = 'en';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    const s = q || localStorage.getItem('bu-lang');
    if (s && LANGS[s]) lang = s;
    if (q && LANGS[q]) localStorage.setItem('bu-lang', q);
  } catch (e) {}
  // English text -> [Arabic, Urdu, Indonesian]
  const T = {
    'Today': ['اليوم', 'آج', 'Hari ini'],
    'All duas': ['كل الأدعية', 'تمام دعائیں', 'Semua doa'],
    'All duas →': ['كل الأدعية ←', 'تمام دعائیں ←', 'Semua doa →'],
    "Today's dua →": ['دعاء اليوم ←', 'آج کی دعا ←', 'Doa hari ini →'],
    'Duas': ['الأدعية', 'دعائیں', 'Doa'],
    'Reminders': ['تذكير', 'یاد دہانیاں', 'Pengingat'],
    'Reels': ['ريلز', 'ریلز', 'Reels'],
    'About': ['عن الصفحة', 'تعارف', 'Tentang'],
    'Save video with sound': ['حفظ فيديو بالصوت', 'آواز کے ساتھ ویڈیو محفوظ کریں', 'Simpan video dengan suara'],
    'Preparing video…': ['جاري تجهيز الفيديو…', 'ویڈیو تیار ہو رہی ہے…', 'Menyiapkan video…'],
    'Video ready ✓': ['الفيديو جاهز ✓', 'ویڈیو تیار ✓', 'Video siap ✓'],
    'Could not get the video': ['تعذر تحميل الفيديو', 'ویڈیو نہیں مل سکی', 'Video tidak dapat diambil'],
    'Every moment': ['لكل موقف', 'ہر موقع', 'Setiap saat'],
    'Moments': ['المواقف', 'مواقع', 'Momen'],
    'Duas for every moment': ['أدعية لكل موقف', 'ہر موقع کی دعائیں', 'Doa untuk setiap saat'],
    'Morning & evening': ['الصباح والمساء', 'صبح و شام', 'Pagi & petang'],
    'Sleep & waking': ['النوم والاستيقاظ', 'سونا اور جاگنا', 'Tidur & bangun'],
    'Worry & distress': ['الهم والكرب', 'فکر اور پریشانی', 'Cemas & susah'],
    'Leaving home & travel': ['الخروج من البيت والسفر', 'گھر سے نکلنا اور سفر', 'Keluar rumah & bepergian'],
    'After eating': ['بعد الأكل', 'کھانے کے بعد', 'Setelah makan'],
    'When it rains': ['عند المطر', 'بارش کے وقت', 'Saat hujan'],
    'For the sick': ['للمريض', 'بیمار کے لیے', 'Untuk orang sakit'],
    'When angry': ['عند الغضب', 'غصے کے وقت', 'Saat marah'],
    'Prayer & the mosque': ['الصلاة والمسجد', 'نماز اور مسجد', 'Salat & masjid'],
    'Dua of the Day': ['دعاء اليوم', 'آج کی دعا', 'Doa hari ini'],
    'Reminder of the Day': ['تذكير اليوم', 'آج کی یاد دہانی', 'Pengingat hari ini'],
    "Yesterday's Dua": ['دعاء الأمس', 'کل کی دعا', 'Doa kemarin'],
    "Yesterday's Reminder": ['تذكير الأمس', 'کل کی یاد دہانی', 'Pengingat kemarin'],
    'Dua': ['دعاء', 'دعا', 'Doa'],
    'Reminder': ['تذكير', 'یاد دہانی', 'Pengingat'],
    'Listen to the recitation': ['استمع للتلاوة', 'تلاوت سنیں', 'Dengarkan bacaan'],
    'Pause': ['إيقاف', 'روکیں', 'Jeda'],
    '← Previous day': ['→ اليوم السابق', '→ پچھلا دن', '← Hari sebelumnya'],
    'Next day →': ['اليوم التالي ←', 'اگلا دن ←', 'Hari berikutnya →'],
    'Open this dua on its own page': ['افتح الدعاء في صفحة مستقلة', 'یہ دعا الگ صفحے پر کھولیں', 'Buka doa ini di halamannya sendiri'],
    'Every dua shared so far': ['كل الأدعية المنشورة', 'اب تک کی تمام دعائیں', 'Semua doa yang telah dibagikan'],
    'From the Quran and Sunnah': ['من القرآن والسنة', 'قرآن و سنت سے', 'Dari Al-Quran dan Sunnah'],
    'Coming soon': ['قريبًا', 'جلد آ رہا ہے', 'Segera hadir'],
    'Short dua videos': ['مقاطع قصيرة للأدعية', 'دعاؤں کی مختصر ویڈیوز', 'Video doa singkat'],
    'Save it for your Story': ['احفظه لقصتك', 'اپنی اسٹوری کے لیے محفوظ کریں', 'Simpan untuk Story kamu'],
    'Night': ['ليلي', 'رات', 'Malam'],
    'Dawn': ['فجر', 'فجر', 'Fajar'],
    'Sand': ['رملي', 'ریت', 'Pasir'],
    'Story 9:16': ['ستوري 9:16', 'اسٹوری 9:16', 'Story 9:16'],
    'Post 4:5': ['بوست 4:5', 'پوسٹ 4:5', 'Post 4:5'],
    'Save image': ['حفظ الصورة', 'تصویر محفوظ کریں', 'Simpan gambar'],
    'Copy text': ['نسخ النص', 'متن کاپی کریں', 'Salin teks'],
    'Share link': ['مشاركة الرابط', 'لنک شیئر کریں', 'Bagikan tautan'],
    'Copied ✓': ['تم النسخ ✓', 'کاپی ہو گیا ✓', 'Tersalin ✓'],
    'Link copied ✓': ['تم نسخ الرابط ✓', 'لنک کاپی ہو گیا ✓', 'Tautan tersalin ✓'],
    'A new dua appears every day at midnight.': ['يظهر دعاء جديد كل يوم عند منتصف الليل.', 'ہر روز آدھی رات کو نئی دعا آتی ہے۔', 'Doa baru muncul setiap hari tengah malam.'],
    'Search': ['بحث', 'تلاش', 'Cari'],
    'All': ['الكل', 'سب', 'Semua'],
    'Open & save image →': ['افتح واحفظ الصورة ←', 'کھولیں اور تصویر محفوظ کریں ←', 'Buka & simpan gambar →'],
    'Related': ['أدعية مشابهة', 'متعلقہ', 'Terkait'],
    'Read the source': ['اقرأ المصدر', 'ماخذ پڑھیں', 'Baca sumbernya'],
    'All reminders': ['كل التذكيرات', 'تمام یاد دہانیاں', 'Semua pengingat'],
    "Today's dua": ['دعاء اليوم', 'آج کی دعا', 'Doa hari ini'],
    'The first one will appear here on': ['سيظهر أول واحد هنا في', 'پہلا یہاں ظاہر ہوگا:', 'Yang pertama akan muncul di sini pada'],
    'Share this page': ['شارك الصفحة', 'یہ صفحہ شیئر کریں', 'Bagikan halaman ini'],
    'Download QR code': ['تحميل رمز QR', 'QR کوڈ ڈاؤن لوڈ کریں', 'Unduh kode QR'],
    'Language': ['اللغة', 'زبان', 'Bahasa']
  };
  const I = { ar: 0, ur: 1, id: 2 };
  const s = en => (lang === 'en' || !T[en]) ? en : T[en][I[lang]];
  const TR_WORD = { en: 'Translation', ar: 'الترجمة', ur: 'ترجمہ', id: 'Terjemahan' };
  const FULL = { ur: 'پوری آیت کا ترجمہ', id: 'terjemahan ayat lengkap' };
  const NONE = { ur: 'اردو ترجمہ ابھی دستیاب نہیں، انگریزی ترجمہ:', id: 'Terjemahan bahasa Indonesia belum tersedia, terjemahan Inggris:' };
  // The translation to show for an item in the current language.
  function tr(x) {
    if (lang === 'ar') return { text: '', credit: '', dir: 'rtl', src: x.src_ar || x.src, note: '' };
    const t = x.t && x.t[lang];
    if (lang !== 'en' && t) return { text: t.text, credit: `${TR_WORD[lang]}: ${t.credit}${x.t.full ? ' (' + FULL[lang] + ')' : ''}`, dir: RTL[lang] ? 'rtl' : 'ltr', src: x.src, note: '', lang };
    return { text: x.en, credit: `Translation: ${x.tr}`, dir: 'ltr', src: x.src, note: lang === 'en' ? '' : NONE[lang], lang: 'en' };
  }
  // A copy of the item with the fields the image and copy text use, in the current language.
  function view(x) { const v = tr(x); return Object.assign({}, x, { en: v.text, trLine: v.credit, src: v.src, enDir: v.dir, enLang: v.lang || lang }); }
  function apply() {
    const html = document.documentElement;
    const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    document.querySelectorAll('[data-from]').forEach(el => { el.hidden = today < el.dataset.from; });
    html.lang = lang; html.dir = RTL[lang] ? 'rtl' : 'ltr';
    if (lang !== 'en') {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const hit = [];
      while (w.nextNode()) { const n = w.currentNode, k = n.nodeValue.trim(); if (k && T[k] && !n.parentElement.closest('.card,.no-i18n,script')) hit.push(n); }
      for (const n of hit) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), s(n.nodeValue.trim()));
      for (const el of document.querySelectorAll('input[placeholder]')) el.placeholder = { ar: 'ابحث بكلمة أو موضوع أو مصدر', ur: 'لفظ، موضوع یا ماخذ سے تلاش کریں', id: 'Cari kata, topik atau sumber' }[lang];
    }
    for (const sel of document.querySelectorAll('select.lang')) {
      sel.value = lang;
      sel.addEventListener('change', () => { try { localStorage.setItem('bu-lang', sel.value); } catch (e) {} const u = new URL(location.href); u.searchParams.set('lang', sel.value); location.href = u.href; });
    }
  }
  // Credit line: the note (if English is shown instead) on its own line, then the credit in its own direction.
  function credit(el, v) {
    el.textContent = '';
    if (v.note) { const n = document.createElement('span'); n.className = 'note'; n.textContent = v.note; el.appendChild(n); }
    const c = document.createElement('span'); c.textContent = v.credit; c.dir = v.lang === 'en' ? 'ltr' : 'auto'; el.appendChild(c);
  }
  // Fill a static card (item pages) in the current language.
  function card(x) {
    if (lang === 'en') return;
    const v = tr(x), $ = id => document.getElementById(id);
    if ($('en')) { $('en').textContent = v.text; $('en').dir = v.dir; $('en').lang = v.lang || lang; $('en').hidden = !v.text; }
    if ($('src')) $('src').textContent = v.src;
    if ($('tr')) credit($('tr'), v);
    if ($('label')) $('label').textContent = s($('label').textContent);
  }
  root.BUI18N = { credit, lang: () => lang, locale: () => LOCALE[lang], s, tr, view, apply, card, LANGS };
  if (document.readyState !== 'loading') apply(); else document.addEventListener('DOMContentLoaded', apply);
})(this);
