# #8 Flashcard คำศัพท์แบบทบทวนตามรอบ

- ID: 8
- Size: M
- Current step: DONE. Gate 2: keep local (no push/deploy). Sheet J9 summary written, D9 = done (2026-12-10).
- Done criteria: แสดงเฉพาะการ์ดที่ถึงรอบวันนี้ และ test ของตัวคำนวณรอบผ่าน
- Skill focus: อัลกอริทึมทบทวน, ฝึกอังกฤษ
- Subtasks: 7/7 ticked in sheet 2026-12-10

## Grill answers

Q: Stack/storage → A: Vite + vanilla JS + localStorage
Q: Review algorithm → A: Leitner box 1/3/7 days (right = up a box, wrong = back to box 1)
Q: Starter content → A: ~30 starter words English→Thai, add/edit/delete supported
Q: Look & feel → A: calm, plain, card-focused, mobile-first (no references given; avoid generic purple AI look)
Idea (not in scope): import hard words from YouTube/Netflix subtitles with source clip link. Feasibility + cost in ~/.claude/plans/plug-youtube-vast-wave-of-c26ea8ee-6194-4684-9f10-ae42239cab80.md. Only the optional `source` field is in #8. The import would be a new sheet challenge.

## Done log
- T1-T6 built, 16 vitest pass (TZ=America/New_York so DST test is real), build ok.
- Browser QA: seed 30, flip, know/forget update box+due, answered card leaves queue, add/edit/delete persist after reload, empty state shows next due, 375px no overflow, Space/1/2 keys.
- Code review (standards + spec) fixed: today() moved to clock.js, grade the shown card, card focus on load, no aria-label override, buttons 48px, meaning 20px, [hidden] fix, corrupt data backed up to flashcards.v1.corrupt.
- Not done: unslop + qa-test skills not run formally (manual browser QA instead); spacing nits; .claude hook points to parent template script (by design of template).

## Add-on: YouTube import (started 2026-12-10)
- Gate 1 for add-on: approved. A1-A5 built (commits d21e670, f2923a6, e170fc8), review fixes d1ddd50. 38 tests pass, build OK, bundle has no key/SDK.
- Sheet: tasks 8, 9, 10, 12 ticked. Task 11 (Claude meanings) open: no-key path verified, real call untested until the user adds ANTHROPIC_API_KEY to .env (or runs `ant auth login`).
- Known limits: dev-server only (npm run dev); word filter is heuristic (simple stemming, names = never-lowercase words).
- Current step: GATE 2 for add-on (waiting)
Q: New project name → A: Flashcard คำศัพท์ทบทวนตามรอบ + ดึงคำจาก YouTube
Q: Add-on scope → A: YouTube paste-link only (no extension, no Netflix)
Q: Thai meaning source → A: Claude API (Haiku) with user's key in .env, server side only
Q: Sheet status → A: back to doing
Q: Transcript fetch → A: npm youtube-transcript
Q: Server → A: local only, endpoint inside Vite dev server (npm run dev)
Q: "Hard" word → A: not in top 3,000 most common words
Q: API key → A: user has none yet; I never type or read the key
Q: Word list → A: google-10000-english (no-swears), first 3,000, downloaded once and committed
Q: No key / Claude fails → A: still add card, user types meaning
