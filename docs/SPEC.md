# SubBricks — Spec

SubBricks is #8 (flashcards + YouTube import) grown into one learning loop: watch a YouTube clip or a show on Netflix, Disney+ or HBO Max, tap any word in the subtitles, and the word lands in the review queue with its sentence and timestamp. Review it (flip, cloze, replay the clip sentence, shadow it), and every word that reaches box 3 becomes a brick for a pixel building on the home page. A pixel beaver named Dam (แดม) reacts to what you do and points to the next step.

## Problem

In #8 the pieces work but stand apart: only YouTube feeds the deck, review never brings the clip back, the level test and known words only help the YouTube import, and nothing shows long-term progress. Most English the user watches is on streaming services, which have no API. The UI is plain.

## Users

One Thai learner of English (the owner). Watches on desktop Chrome (YouTube and streaming with their own accounts); reviews on desktop or phone (responsive layout; installing on the phone waits for a deploy decision).

## Principles

- Build on #8 (commit a82c653): keep the tested logic and its module boundaries; no rewrite unless needed.
- Old cards are never lost: SubBricks runs on the same origin as #8 (localhost:5188, strict port) and keeps #8's keys `flashcards.v1` and `flashcards.prefs.v1` as the live data (cards only gain optional fields); a one-time raw backup copy is saved before the first upgrade; #8 backup files still import.
- AI keys live only in `.env` on the server; the browser and the extension never see them.
- From 4You and zTranslate we borrow usage patterns only: no names, logos, images, copy or code.
- Local-first: localStorage, no login, no sync.
- Streaming: read only the subtitle text already shown on screen. Never download video, never touch DRM, personal use only.

## In scope

### Phase 1 — Name, theme, character, US/UK

1. **Rename** to SubBricks: page title, header, README, package name, PWA manifest, CLAUDE.md.
2. **Data v2 + upgrade pass**: #8's keys stay the live data; new keys for settings, daily log, bricks, recent clips, translation cache and extension inbox (contracts in PLAN.md); a versioned upgrade pass (schema marker + one-time raw backup) runs on first open; backup files: export v2, import both #8 (v1) and v2 files, never overwrite existing cards.
3. **8-bit brick theme**: NES-like bright colors on cream, thick dark borders, hard offset shadows, brick buttons with round studs on top, limited palette. Pixel font Silver (CC BY 4.0, Poppy Works) for the logo, English target words, US/UK tags and standalone numbers; all Thai text in IBM Plex Sans Thai, because Silver stacks Thai marks on top of each other (DESIGN.md; chosen by the user 2026-12-14). Text contrast >= 4.5:1, focus visible, `prefers-reduced-motion` turns animation off, works at 375 px and on desktop.
4. **Character Dam** (beaver builder, our own design, not a minifig): pixel sprite with poses idle, happy, sad, sleep, point; speech bubble. Happy on a correct answer or a saved word, sad on a wrong answer, asleep when nothing is due, pointing at the next step (for example "มี 12 คำรอทบทวน"). Present on every page.
5. **US/UK English**:
   - Tags for spelling variants (color/colour) from VarCon (open dataset, permissive license with a copyright notice; download allowed by the user 2026-12-14) filtered to the 10k word list, and usage variants (apartment/flat) from our own curated list; each tag shows the other form.
   - Words the lists do not know get a tag from the AI inside the same meaning request (no extra call).
   - Speak buttons US and UK on every card and word popup (default US), using browser voices; a missing voice disables its button with a note.

### Phase 2 — Connected features

6. **Home** (new default route): today (due count, daily goal progress, streak, Dam pointing at the next step), recent clips (YouTube clips reopen in the stage; streaming titles listed), the building (current blueprint progress and finished buildings).
7. **Bricks**: a card that reaches box 3 for the first time earns 1 brick in an append-only ledger (bricks stay even if the card falls back or is deleted). The user picks a blueprint; earned bricks fill it automatically, bottom-up, with a short placement animation; when it is done the user picks the next one. Each brick remembers its word. Proposal (confirm at approval): cards already in box 3 when SubBricks first opens also earn bricks.
8. **Daily goal + streak**: the goal is met when 10 cards are reviewed, or all due cards if fewer than 10 are due; the number is adjustable. Streak = consecutive days with the goal met.
9. **Review**:
   - Box 1 cards: flip word → meaning (as now).
   - Box 2–3 cards that have a source sentence: cloze (sentence with the word blanked, Thai meaning as a hint), flip to check, self-grade.
   - Both kinds count toward the boxes; cards without a sentence stay flip-only.
   - YouTube source: play the sentence (start to end) in an embedded player.
   - Streaming source: show the sentence, title and time.
   - US/UK tag and the two speak buttons on the card.
10. **YouTube stage upgrades**:
    - Tap any word in the current line or the transcript (meaning on tap, one small AI call per word).
    - Transcript list (tap a line to jump, current line highlighted).
    - Loop the current sentence; speed 0.75x / 1x.
    - Thai line under the English line, on by default with a switch, translated about 30 lines ahead and cached per video.
    - Shadowing: play the sentence, speak, see which words matched (Chrome Web Speech; audio goes to Google's servers; Chrome only).
    - Saved words go straight into the review queue with sentence, start and end time. Level chips and known words work as in #8.
11. **Anki export**: TSV file (word, meaning, sentence, source link, tags).
12. **PWA**: manifest, icons, service worker for the production build (`npm start` = build + preview on localhost:5188 with the same API). Installable from desktop Chrome, review works offline. Phone install waits for a deploy decision at Gate 2.

### Phase 3 — Chrome extension (Manifest V3, desktop Chrome only)

13. **Extension shell**: service worker, popup showing status (server reachable, words waiting to sync), content scripts per site, no API keys (meanings and translation go through our server on localhost:5188).
14. **Subtitle overlay** on the video page:
    - Our own copy of the current subtitle line; every word clickable.
    - Words at the user's levels highlighted; known and deck words dimmed.
    - Thai line under it (switchable). Proposal (confirm at approval): translated one line at a time, because streaming sites show only the current line (no translating ahead); on by default, switch in the popup.
    - Word popup: Thai meaning, part of speech, US/UK tag, speak US/UK, "เก็บ" (save) and "รู้แล้ว" (known). The video pauses while the popup is open.
15. **Channel to the app**: bridge content script on localhost:5188 (chosen by the user 2026-12-14; PLAN.md section 4). Saved words carry word, sentence, title, time and site, and wait in Chrome until SubBricks is opened.
16. **Sites in order**:
    - YouTube (prototype).
    - Netflix (verified with a real session).
    - Disney+ and HBO Max, built against fixtures written from public information and marked "not verified live" until the user captures a real sample.
17. **Save sample** button: saves only the subtitle container's HTML (sanitized, no account data) as a file for test fixtures.
18. The app says the extension works only in desktop Chrome.

## Out of scope (round 1)

Login and sync across devices, native mobile app, TikTok, more than one character, in-app video search, AI chat about clips, dictation, deploy or extension publishing (until an explicit yes at Gate 2), anything touching video streams or DRM.

## Stack and constraints

- Vite 6 + vanilla JS (ES modules), vitest (+ jsdom for DOM/parser tests), localStorage. The server stays a Vite plugin (middleware for both `vite` dev and `vite preview`).
- Fixed origin `http://localhost:5188` (the user's cards live there).
- AI: Claude Haiku 5.5 (`claude-haiku-5-5`, $0.10 / $0.50 per MTok) or Gemini 3.5 Flash-Lite ($0.30 / $2.50 per 1M tokens, aggregator figures), whichever key is in `.env`.
- Extension: Manifest V3, loaded unpacked from `extension/`, no store publishing.
- Fonts self-hosted (offline PWA): Silver subset to Latin + digits (CC BY 4.0, credit Poppy Works), IBM Plex Sans Thai 400/600 (OFL) from the @fontsource package.
- Data: VarCon (permissive, keep its copyright notice) for spelling variants; own list for usage variants.
- Extension to app: bridge content script on localhost:5188 (PLAN.md section 4).

## Definition of Done

1. `npm test` passes: the 89 tests from #8 unchanged, plus new tests for migration, US/UK tagging, bricks (ledger, blueprint fill), streak/goal, cloze selection, and the subtitle parser of each site (YouTube, Netflix, Disney+, HBO Max) against saved sample HTML.
2. `npm run build` succeeds; the extension loads unpacked in Chrome without errors.
3. Screenshots of every page at phone (375 px) and desktop sizes, plus Dam's 5 poses.
4. One real word saved from Netflix (the user's own session) appears in the review queue with its sentence, title and time.
5. Accessibility: text contrast >= 4.5:1 measured for each text/background pair; reduced motion verified; keyboard use of review and the word popup.
