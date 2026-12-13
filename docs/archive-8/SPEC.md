# Spec: Flashcards with spaced review

## Problem
Learn English vocabulary by reviewing only the cards that are due today.

## User
Me, on a phone, a few minutes a day.

## In scope
- Card = word (EN), meaning (TH), example sentence, optional source {title,url,t} (empty for now; lets a later YouTube import say which clip the word came from).
- ~30 starter cards seeded on first open.
- Add / edit / delete cards.
- Review page: flip card, buttons "จำได้" / "จำไม่ได้".
- Leitner boxes 1/3/7 days: right -> next box (max 7d), wrong -> box 1 (due in 1 day). New card is due today.
- Review page shows only cards due today (due <= today, local date). Empty state when none.
- All data in localStorage.

## Out of scope
Accounts, sync, audio, images, import/export, stats charts, deploy (no deploy task in sheet).

## Stack
Vite + vanilla JS, vitest for the scheduler. Mobile-first (375px).

## Definition of Done
1. Review page lists only cards due today (tested + seen in browser).
2. Scheduler tests pass (right/wrong/box cap/new card/due check).
3. Add, edit, delete card work and persist after reload.
4. Usable at 375px, no horizontal overflow.

## Add-on: import hard words from a YouTube clip
- Paste a YouTube URL on a new "นำเข้าจาก YouTube" page.
- Local only: a Vite dev-server endpoint fetches the transcript (npm youtube-transcript) and the title (YouTube oEmbed). Works with `npm run dev`, not in a static build.
- Hard words = lowercase tokens not in the top 3,000 of google-10000-english (no-swears), not already in the deck, letters only, length >= 3. Shown with the first sentence they appear in and its time.
- User ticks words, then "เติมความหมาย": server calls Claude Haiku (key in `.env` as ANTHROPIC_API_KEY, never sent to the browser) for a Thai meaning per word. If no key or the call fails, meaning fields stay empty for the user to type.
- Add creates normal cards (box 1, due today) with example = the clip sentence and source = {title, url, t}; card back shows "จาก: <title> @ mm:ss" as a link to `https://youtu.be/<id>?t=<sec>`.
- Out of scope: browser extension, Netflix, deploy, auto-import without review.
- DoD add-on: (5) pasting a real YouTube link lists hard words with their clip sentence; (6) added cards show a working link back to the right second; (7) filter/parse/link logic has passing tests; (8) works without a key (manual meaning).
