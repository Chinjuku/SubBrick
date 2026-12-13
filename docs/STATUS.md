# SubBricks (#16) — STATUS

- Project: SubBricks, a refactor of #8 flashcards (new sheet row; the #8 row stays untouched)
- ID: 16 · Size: L · Folder: ~/Documents/project/project_challenge/16-subbricks
- Repo: local only, cloned from 8-flashcards at a82c653 (89 tests), branch `feat/subbricks`, no remote
- #8 docs (SPEC, PLAN, DESIGN, STATUS) moved to `docs/archive-8/` for reference
- Current step: **1 Grill, round 1**
- Models: Opus high for grill, spec, plan, review; Sonnet medium for build

## Brief (condensed from the user's paste)

1. Study 4You and Z Translate; feature table vs ours; the user picks in grill. Borrow usage patterns only (no names, logos, images, copy, code).
2. US and UK English to Thai: tag spelling variants (color/colour) and usage variants (apartment/flat); TTS in en-US and en-GB (browser voices, free).
3. 8-bit + brick theme: pixel font, thick borders, hard shadows, brick-like buttons with round studs, limited palette. No LEGO name or logo, no minifig look; our own pixel character with poses idle, happy, sad, sleep, point. prefers-reduced-motion, contrast >= 4.5:1, phone + desktop. Mood board + character for approval before building.
4. Streaming (Netflix, Disney+, HBO Max): Chrome extension MV3 reading on-screen subtitles while the user watches on their own account; click a word for meaning; send word + sentence + title + time to the app. No video download, no DRM. Order: YouTube (prototype), Netflix, Disney+, HBO Max, each with tests on saved sample HTML. Extension holds no API key (calls our server). Propose the extension-to-app channel in the plan. Tell users in-app it works only in desktop Chrome.
5. Connected features: clip/streaming words go straight into the review queue with sentence + source time; review can replay the YouTube sentence or show the streaming sentence; level test sets word levels; known words never pop up from any source; card reaching box 3 = 1 brick, bricks build a pixel structure on home; the character reacts on every page and points to the next step; home = today's tasks, recent clips, built structure.
6. Rename to SubBricks: title, README, new folder.

Extras to ask about: tap any subtitle word, shadowing (Web Speech recognition), cloze review, streak + daily goal, PWA, Anki export.

Rules: AI keys only in `.env` (the user fills it; never sent to browser or extension). No push, deploy, extension publish, or remote repo without an explicit yes. Ask when unsure.

Out of scope (round 1): login/sync, native mobile app, TikTok, multiple characters.

Phases: 1 name + theme + character + US/UK · 2 connected features + home + bricks · 3 extension YouTube → Netflix → Disney+ → HBO Max.

Done criteria: all old tests pass + new tests for migration, US/UK, bricks, each site's subtitle parser; phone + desktop screenshots of every page; one real word saved from Netflix and seen in the review queue.

## Research notes

- 4You (App Store id6757380843, 4ENGLISH TECHNOLOGY): video lessons from the app's library or the user's own videos, bilingual subtitles, sentence-by-sentence transcript, one-tap dictionary, shadowing, dictation, cloze, AI conversation about the video, vocabulary notebook + flashcards + spaced repetition, a gamified vocabulary game, AI speaking practice, reading/writing/grammar, community. Subscription.
- Z Translate: link not given yet. Candidate: zTranslate – Translate Youtube (App Store id1601267434): translates YouTube's existing captions into 110+ languages, original + translated subtitles side by side, tap a word for the dictionary, shadowing mode (listen, shadow with transcript, shadow without), full screen, favorites, search videos that have captions.
- Thai pixel fonts: Silver by Poppy Works is a pixel font with Thai glyphs (Thai update Apr 2023), license CC BY 4.0 (attribution), Silver.ttf 3.5 MB from poppyworks.itch.io. ThaiThai (GGBotNet) is OFL with Thai but does not look like a pixel font.

## Findings that shape the design

- localStorage belongs to one origin (host + port). SubBricks must run on the same origin as #8 (localhost:5188 in #8's launch.json) to migrate old cards in place; otherwise the user moves them with #8's backup file.
- Long Thai text in a pixel font is hard to read; keep body text in a readable Thai font.
- PWA install on a phone needs https hosting, which needs a deploy (not authorized).
- Streaming players usually block clicks on their subtitle layer; the extension should show its own clickable copy of the current line.
- Real Netflix/Disney+/HBO Max sessions need the user's own login in their Chrome; sample HTML must come from the user's own viewing.
- Chrome's speech recognition sends audio to Google's servers.

## Grill answers

(none yet)

## Next

Grill round 1, then the feature table and round 2, then SPEC, DESIGN (mood board + character), PLAN, Gate 1.
