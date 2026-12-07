# Bible Study Review: project notes for Claude Code

A static, offline web app for reviewing Bible books already read. The user (Michael) announces a finished book and sends a summary and takeaways; the job is to turn that into `specs/<book>.json` and rebuild.

## Run and build
- Open `index.html` in a browser (works from `file://`). No dev server needed.
- `node tools/build.mjs` validates `specs/*.json` against the KJV text and writes `data/books.js`. `--check` validates only.
- To test in a headless browser, load `index.html#<slug>-<tab>` (the old `#/<slug>/<tab>` still works) (tabs: start, events, passages, takeaways, keylines, recall). Check the console is clean.

## Rules
- **Scripture comes from the KJV files in `tools/kjv/`, never from memory.** The build downloads `aruljohn/Bible-kjv` JSON (`{Name}.json`, no spaces, e.g. `SongofSolomon`; set `kjv_file` in the spec if it differs).
- Never hand-edit `data/books.js`; rebuild it.
- Fix every `WARNING` from the build (key-line quotes must match the KJV, highlight phrases must appear in the focus verses).
- Verse references in `events[].rows[].text` must look like `(12:1–3)` or `(5:2, 5:6–9)`: Part 2 is built from them. Cross-book references (`Gen. 50:25`) are skipped.
- Keep the user's terms: Part 1–5, "who's who", "pattern to spot". Do not add a takeaways-summary page or blank notes pages.
- Do not shrink verse text below 17 px on screen to save space. Text is left-aligned, one verse per line.
- Interactions are saved in `localStorage` (key `bible-study:v1`). If you change the saved shape, keep old data working.

## Design rules (keep these when changing the look)
- Two moods, defined once in `app/style.css` with `light-dark()` tokens: **misty morning** (light) and **moorland dusk** (dark). Theme button cycles auto, light, dark. Never hard-code a colour: add a token with both values.
- Reading text always sits on a solid sheet (`--panel` or `--paper`), never directly on the landscape. Only the hero title, tagline and banner headings sit on the art, and they were measured against it: keep at least 4.5:1 for small text and 3:1 for large text, in both themes and on all four scenes.
- Verse text: 18 px serif, line-height 1.62, left-aligned, about 64 characters per line, one verse per line. The A−/A+ control scales the sheet through `--ts`.
- Landscapes are original SVG from `app/scene.js` (no photos, no downloads). Add a scene by extending `layers()` and the `[data-scene]` token blocks.
- Inspired by author-site layouts: a full-width atmospheric hero with a spaced-out serif title, a floating reading sheet, a dark pull-quote band, pill buttons. We did not copy thin light-weight body fonts or text over photos, because both hurt legibility.

## Files
- `app/core.js`: reference parsing, Part 2 grouping (`eventGroups`), Part 3 auto-focus, Part 5 helpers. Shared by browser and build. Keep it dependency-free.
- `app/app.js`: all rendering (one function per tab) and event handling (delegated clicks via `data-*` attributes).
- `app/style.css`: tokens at the top (light and dark); part colours come from `--a` set inline per element.
- `app/scene.js`: hero and banner landscapes.
- `docs/spec-format.md`: every spec field and length guidance.

## Adding a book
Follow `.claude/skills/add-book/SKILL.md`.
