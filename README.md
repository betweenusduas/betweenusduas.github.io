# Between Us

The website for [@between.us.duas](https://www.instagram.com/between.us.duas/): a dua every day, in Arabic with a credited English translation, plus the full archive of duas and reminders.

Live at https://betweenusduas.github.io

- The site files at the root are generated. Edit `source/` and rebuild.
- `source/content/items.json`: every dua and reminder with its date, source link, grade and translation credit.
- `source/assets/day.js`: if the Hijri date is a day off, set `HIJRI_OFFSET` to `-1` or `1`.
- Build: `cd source && node tools/build.js .. --today=YYYY-MM-DD` (the date sets which items go in the sitemap).
- Tests: `cd source && node --test` (Node 18+).
