# Plan (sequential, one dev, no parallel agents: tasks share files)

Contract (src/scheduler.js, pure, no DOM):
- Card = { id, word, meaning, example, source?: {title,url,t}, box: 1|2|3, due: 'YYYY-MM-DD' }
- INTERVALS = {1:1, 2:3, 3:7}
- newCard(fields, today) -> box 1, due today
- answer(card, correct, today) -> new card (right: box=min(box+1,3), wrong: box=1; due = today + INTERVALS[box] days)
- isDue(card, today) -> due <= today
- dueCards(cards, today)
- Dates are local-date strings; addDays uses local Date parts (no UTC drift).

| # | Task (sheet #) | Files | Depends | Verify |
|---|---|---|---|---|
| T1 | Scaffold Vite + vitest, tokens css | package.json, index.html, src/style.css | - | npm run build |
| T2 | Data model + scheduler, tests-first (1,5,7) | src/scheduler.js, src/scheduler.test.js | T1 | vitest: right/wrong/cap box3/new due today/isDue/month-end/DST |
| T3 | Store + seed 30 words (1) | src/store.js, src/seed.js | T2 | test: seeds once, persists, survives bad JSON |
| T4 | Manage page: add/edit/delete (2) | src/manage.js | T3 | browser: add, edit, delete, reload keeps |
| T5 | Review page: flip, know/don't (3,4) | src/review.js, src/main.js | T3 | browser: flip, answer updates due |
| T6 | Only due today (6) | review.js uses dueCards, empty state | T5 | test + browser: answered card disappears |
| T7 | Polish 375px, a11y, reduced motion | style.css | T4-T6 | screenshot 375px, no overflow |

Sheet ticks: after each verified task. Mapping: T3->1, T4->2, T5->3,4, T2->5 (algorithm), T6->6, T2 tests->7.
Skill: tdd for T2/T3; ponytail for all code; unslop in polish; qa-test + code-review at the end.
No deploy task (not in sheet; not planned).

## Add-on plan (sequential)
| # | Task (sheet #) | Files | Verify |
|---|---|---|---|
| A1 | Word list: download google-10000-english no-swears, keep first 3,000 | src/data/common3000.txt | wc -l = 3000 |
| A2 | Pure logic, tests-first: parseVideoId(url), extractHardWords(lines, common, deck), timeLink(id,t), formatTime (9) | src/youtube.js, test/youtube.test.js | vitest |
| A3 | Dev endpoints /api/transcript and /api/meanings (Vite plugin, .env key, errors as JSON) (8,11) | vite.config.js, server/api.js, .env.example | curl real video; meanings without key -> 503 JSON |
| A4 | Import page: paste URL, list hard words with sentence + time, tick, fill meanings, add (10) | src/importer.js, main.js, index.html | browser with real video |
| A5 | Card back source link (12) | src/review.js | click opens youtu.be at the right second |
Claude call: Haiku, one request for all ticked words, JSON out. Key only read on server; .env gitignored.
