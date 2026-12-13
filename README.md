# Between Us: site source

Source for https://betweenusduas.github.io. The `main` branch holds only the built site.

- Push to this branch (`source`): GitHub Actions runs the tests, builds the site, checks every link, sound and video, and only then publishes to `main`. A failing step publishes nothing.
- `content/items.json`: every dua and reminder with its date, source link, grade and translation credit.
- `assets/day.js`: if the Hijri date is a day off, set `HIJRI_OFFSET` to `-1` or `1`.
- Build locally: `node tools/build.js /tmp/site --today=YYYY-MM-DD`, then `node tools/check-site.js /tmp/site`.
- Tests: `node --test` (Node 18+).
- Story videos: `node tools/build.js /tmp/site --preview && node tools/videos.js /tmp/site` (needs Playwright and ffmpeg).

## Pre-publish check

Every pull request runs `.github/workflows/check.yml`: tests, a build, `tools/check-site.js` (every local reference exists) and `tools/audit-site.js` (opens each page in a phone-sized browser; fails on a broken link or sound/video, a JS error, a missing h1, or a WCAG 2 A/AA violation). Run it locally with `npm ci && npx playwright install chromium && node tools/build.js /tmp/site && node tools/audit-site.js /tmp/site`.
