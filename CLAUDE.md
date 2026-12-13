# SubBricks (#16, grown from #8 flashcards)
Stack: Vite 6 + vanilla JS, vitest. Data in localStorage only, origin http://localhost:5188 (strict port: the user's cards live there).
Run: npm run dev · Production + PWA: npm start · Test: npm test · Build: npm run build
Rules:
- scheduler.js stays pure (no DOM, no Date.now inside; pass `today`). Dates are local YYYY-MM-DD strings.
- #8's keys `flashcards.v1` / `flashcards.prefs.v1` stay the live data; new data goes in `subbricks.*` keys (contracts in docs/PLAN.md).
- AI keys only in .env, read by the server; never in the browser bundle or the extension. The API never sends CORS headers.
- No deploy, no push, no extension publishing without asking. State lives in docs/STATUS.md.
