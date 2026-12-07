# Dua of the Day · Between Us

The bio-link page for [@between.us.duas](https://www.instagram.com/between.us.duas/): one dua a day, in Arabic with an English translation of meaning, sized to be screenshotted for an Instagram Story.

Live at https://betweenusduas.github.io

- `duas.js`: the list of duas. Quran text is the Uthmani mushaf text (quranenc.com). Hadith are sahih or hasan, each with its sunnah.com link and grade.
- `day.js`: picks the dua for the viewer's local date. If the Hijri date is a day off, set `HIJRI_OFFSET` at the top to `-1` or `1`.
- `index.html`: the page.
- Tests: `npm test` (Node 18+).
