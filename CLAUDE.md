# Flashcards (#8)
Stack: Vite + vanilla JS, vitest. Data in localStorage only.
Run: npm run dev · Test: npm test · Build: npm run build
Rules: scheduler.js stays pure (no DOM, no Date.now inside; pass `today`). Dates are local YYYY-MM-DD strings.
No deploy, no push without asking. State lives in docs/STATUS.md.
