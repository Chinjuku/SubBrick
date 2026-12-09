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
