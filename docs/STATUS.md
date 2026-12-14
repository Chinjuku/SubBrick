# SubBricks (#16) — STATUS

- Project: SubBricks, a refactor of #8 flashcards (new sheet row; the #8 row stays untouched)
- ID: 16 · Size: L · Folder: ~/Documents/project/project_challenge/16-subbricks
- Repo: local only, cloned from 8-flashcards at a82c653 (89 tests), branch `feat/subbricks`, no remote
- #8 docs (SPEC, PLAN, DESIGN, STATUS) moved to `docs/archive-8/` for reference
- Current step: **5 Build** (Gate 1 approved 2026-12-14)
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

Round 1
- Q: Is "Z Translate" the App Store app "zTranslate – Translate Youtube" (id1601267434)? → A: Yes, that app.
- Q: New sheet row ID 16 "SubBricks — เรียนอังกฤษจากซับ + ตัวต่อ 8-bit (ต่อจาก #8)", size L, skills "Chrome extension (MV3), refactor + migration, pixel art/ธีม, Web Speech", done criteria as given, #8 row and G–I untouched: which status? → A: Create now, status doing (Tasks rows after Gate 1 from the plan).
- Q: Where do the real #8 cards live? → A: Chrome at localhost:5188 (so SubBricks runs on localhost:5188 and migrates `flashcards.v1` in place, keeping the old key as a backup).
- (done) Sheet row written: Challenges!A17:F17 = 16, SubBricks…, L, doing, skills, done criteria. G17:I17 are empty because the counter formulas do not reach row 17 (not touched).
- Q: Extras "practice from clips"? → A: all three: tap any subtitle word, shadowing (Web Speech recognition), cloze review.
- Q: Other extras? → A: all three: streak + daily goal, Anki export, PWA (needs a follow-up: phone install needs https hosting = deploy).
- Q: US/UK data source? → A: in-app lists (spelling variants from an open dataset after a license check + own curated usage-difference list) with AI tagging only for words the lists do not know.
- Q: TTS buttons? → A: US + UK buttons on every card, default US.
- Q: Character? → A: beaver builder (pixel sprite; poses idle, happy, sad, sleep, point).
- Q: Palette? → A: NES-like bright colors on cream (mood board also shows 1 alternative).
- Q: Font? → A: Silver (pixel font with Thai, CC BY 4.0, credit Poppy Works) for headings/buttons/numbers; body text (meanings, sentences) stays IBM Plex Sans Thai. The user allowed downloading Silver.ttf (3.5 MB, poppyworks.itch.io) and subsetting it to Thai + Latin.
- Q: Brick when a card falls back from box 3? → A: earned bricks stay (count cards that ever reached box 3).

Round 2 (after the feature table: 4You vs zTranslate vs ours)
- Q: Extra clip features? → A: sentence-by-sentence transcript (tap to jump), sentence loop + speed, bilingual EN+TH subtitles (AI translation, more tokens). Not dictation.
- Q: Features not recommended for round 1 (in-app video search, AI chat about the clip)? → A: none.
- Q: How bricks build the structure? → A: the user picks a blueprint, then bricks fill it automatically.
- Q: Character name? → A: แดม (Dam).
- Q: PWA scope? → A: installable from desktop Chrome at localhost now (manifest, service worker, icons, offline review); phone install waits for a deploy decision at Gate 2.
- Q: Daily goal + streak? → A: goal met when 10 cards are reviewed, or every due card if fewer than 10 are due (number adjustable); streak = consecutive days with the goal met.
- Q: Cloze with the 1/3/7 boxes? → A: by box: box 1 = flip word → meaning as now; box 2–3 cards that have a clip sentence show the sentence with the word blanked (Thai meaning as a hint), flip to check, self-grade, counts toward boxes. Cards without a sentence stay flip-only.
- Q: Thai subtitle line under English (tokens)? → A: on by default with an off switch; translate only the stretch about to play (~30 lines ahead) and cache translations so rewatching costs nothing.
- Q: Which streaming accounts does the user have for real-session samples? → A: wants all 3 sites to work, but has only Netflix right now. So Netflix is built and verified live; Disney+ and HBO Max parsers are built against fixtures written from public info, clearly marked "not verified live", until a real sample is captured.
- Q: How to capture subtitle sample HTML? → A: a "save sample" button in the extension that saves only the subtitle part (no account data) as a file the user puts in the project folder.
- Correction given to the user (2026-12-14): bilingual subtitles for a whole 20-min clip (~8k input, ~12k output tokens) ≈ 0.2–0.5 baht on Claude Haiku 5.5 ($0.10/$0.50 per MTok, claude-api skill models.md) but ≈ 1–2 baht on Gemini 3.5 Flash-Lite ($0.30/$2.50 per 1M, aggregator figures, official page not checked). The earlier "under 1 baht" holds only for Haiku. Translate-ahead mode pays only for what is watched.

## Design step (done 2026-12-14)

- `design/DESIGN.md`, mood board `design/moodboard.html` (serve `design/` with `python3 -m http.server 5199`), screenshots `design/moodboard-desktop.png`, `design/moodboard-phone.png`.
- Dam: 32x32 pixel grids in `design/dam.js` (idle, happy, sad, sleep, point; each pose = idle + edits). Blueprints in `design/bricks.js`: lodge 46, cottage 72, lighthouse 80, castle 148 bricks.
- Contrast: `node design/contrast.mjs`, every text/background pair >= 4.5:1.
- Silver downloaded (itch.io, 3,744,020 bytes) to `design/assets/Silver.ttf` (gitignored; credits in `design/assets/README.md`). Grid 100 units/pixel, 1900/em: crisp at 19/38/57 px.
- Finding for Gate 1: Silver has no Thai mark positioning (tone mark lands on the upper vowel in ที่ สิ่ง ปั้น ทั้ง นี้) and Thai is 6 px tall at 19 px. Recommended: Silver only for Latin, digits, logo, target words, US/UK tags; all Thai in IBM Plex Sans Thai 400/600. Alternative: patch the font (raise tone marks) and use Thai Silver only at 38 px.
- Baseline: `npm install` + `npm test` in 16-subbricks = 89 passed.
- Preview tool can't serve from Desktop-cwd (macOS privacy); use a background shell server instead.

## Plan step (done 2026-12-14)

- `docs/PLAN.md`: decisions D1-D7, data contracts (keep #8 keys, new `subbricks.*` keys), server API (health, translations, origin check), extension channel options (A bridge content script recommended), tasks T1-T19 in groups G0-G7, risks, cost notes, DoD map.
- SPEC.md revised: keep-keys upgrade pass, font rule, VarCon with fallback, channel.
- VarCon: latest release `varcon-2020.12.07.zip` (216 kB) / `.tar.gz` (22.7 kB) on sourceforge.net/projects/wordlist/files/VarCon/; not downloaded (needs a yes at Gate 1).

## Gate 1 answers (2026-12-14)

- Shown: mood board PNGs (desktop + phone, phone copy scaled to 402x8000 in chat), spec bullets, plan groups, my calls (box-3 cards earn bricks; extension Thai line one cue at a time, on by default, ~1 baht/episode on Haiku; 19 Tasks rows after approval), risks.
- Q: Font rule? → A: Silver for English/digits, all Thai in IBM Plex Sans Thai.
- Q: Extension to app channel? → A: Bridge content script (PLAN section 4, option A).
- Q: Downloads (varcon-2020.12.07.zip 216 kB from SourceForge wordlist; npm jsdom 31.3, subset-font 2.10, @fontsource/ibm-plex-sans-thai 5.3; ~39 packages, ~15 MB)? → A: allow all. Nothing downloaded yet.
- Q: Approve spec, design and plan T1-T19 and start building? → A: "หยุดก่อน รอ approve อีกที" = not approved yet. Do not build, download, or add sheet Tasks rows until the user approves.

- Second round (after the user read the full spec in Thai + SPEC/DESIGN/PLAN files):
  - Q: Cards already in box 3 from #8 earn bricks? → A: yes, count them.
  - Q: Extension Thai line default? → A: on by default (one cue at a time), switch in the popup.
  - Q: Approve spec, design and plan T1-T19? → A: **approved, start building**.

## Build log

(one line per task: id, result, evidence, commit)
- T1 done: rename + port 5188 strict (dev+preview) + npm start; 89 tests pass, preview serves /api (400/405/415, no CORS). Commit 2bdd56d.
- T2 done: src/migrate.js (backup once + meta, #8 keys untouched, retried on full storage), store.js loadJson/saveJson/loadSettings + backup v2 (imports v1 and v2, `extra`), src/sources.js sourceOf; migrate() runs before load() in main.js. 109 tests pass, build ok. Browser check: #8-shaped deck kept after reload, backup == raw bytes, live key untouched.
- T3 done: palette A tokens + #8 aliases in style.css, brick buttons with studs, chips, tags, bubble, meter, 3px dashed focus, steps() motion; Silver subset 2.5 kB (scripts/subset-silver.mjs, Latin only) + @fontsource Plex 400/600 (Google Fonts link removed); test/contrast.test.js reads tokens (17 pairs). 127 tests pass; checked at 375px, no overflow. Installed jsdom 31.3.0 (dev, for T15), subset-font 2.10.0 (dev).
- G1 done (sonnet subagents in worktrees, each read and re-tested by me before merge):
  - T4 Dam: src/dam.js (poses, react, nextStep Thai hints), src/dam-view.js (bubble aria-live, 1.2 s reactions, bob off under reduced motion). Visual check waits for T9.
  - T5 US/UK: VarCon 2020.12.07 zip downloaded to /tmp/claude-501/s/varcon-dl (230 kB, read only), 92 spelling pairs after a skip list for ambiguous words (check, tire, story, prize, meter...), 55 own usage entries (flat/lift tagged as hints, may mislabel other senses), src/speech.js pickVoice/speak.
  - T6: bricks.js, blueprints.js (sizes 46/72/80/148), log.js (goal, streak).
  - T7: /api/health, /api/translations, origin guard (403), meanings region/other; Claude thinking disabled + effort low. Live preview check: health ok, evil origin 403, extension origin 200, transcript ok, translations 503 no_key.
  - T8: cloze, stage, shadow, anki, inbox (boundary checks, idempotent ids).
- T9 done: index.html bottom bar (< 1100 px) / left nav with Silver logo (>= 1100), Dam above every page (nextStep hint, updated after each grade), src/home.js (due, goal meter, streak, recent clips, building), src/building.js (blueprint picker, current build, finished), src/css/home.css; main.js syncs bricks + completePlan on every card change and logs reviews (review.js calls ctx.logReview). Browser check: retro brick for a box-3 card, picked lodge -> 1/46, graded a box-2 card -> 2/46 and log reviewed 1; 375 and 1280 screenshots OK, no overflow. Nav icons not drawn yet (T19).

## Next

Sheet Tasks rows 104-122 = T1-T19 (T1-T3 ticked). T9 done + pixel nav icons (src/icons.js) + brick drop animation (subbricks.seen.v1). G3 DONE (T10-T12 merged, 262 tests, worktrees removed). Browser check on 5188: #/clips/<id> reopens the TED clip and records it in recent clips; no-key note shows; tap a word -> type meaning -> card with sentence/t/end/videoId, box 1 due today; review back shows the clip replay button; settings two columns at 1280. Fixed: phone stage nav cut off -> icon-only while a clip is open. Not checked: real AI meanings/Thai line (no key), shadowing (mic), loop/0.75x by hand. T13 DONE: manifest + Dam icons (scripts/make-icons.mjs, no deps) + public/sw.js (network first, precache list from a vite build hook -> dist/precache.json, never /api/, ignoreVary because the server sends Vary: Origin) + main.js registers in production, unregisters in dev. Checked in Playwright Chromium: 20 files cached, server stopped -> reload opens review (cloze card, Silver font); dev server -> 0 registrations. The Claude app browser pane cannot register service workers (unknown fetch error), so use Chrome for PWA checks. Install button itself not seen (needs your Chrome). Also fixed: Dam's 'review N more' never exceeds the cards left. T14 BUILT, waiting for your Chrome: extension/ (manifest MV3, storage + localhost:5188 only, bridge content script, popup with server/hello/queue and a test word), scripts/build-ext.mjs (esbuild IIFE -> extension/dist, gitignored), npm run build:ext; app side in main.js (hello, items -> applyInbox -> ack only after save, snapshot), settings shows the connection. save/savePrefs now return true/false. test/bridge.test.js 9 tests. Browser check of the app side with simulated bridge messages: card added once, redelivery no duplicate, bad item acked and dropped, known word stored, review shows 'Netflix · title @ 0:12'. Extension service worker deferred to T15 (nothing calls the server through the extension yet). User loaded extension/dist in Chrome (id hklnloeklakhnmcgbaafmdlmjideclkj); popup: server reachable; a fresh localhost:5188 tab said hello, both queued test words arrived as ONE brick card (netflix source), queue emptied. Sheet row 117 ticked. T15 DONE: extension/src/sites/youtube.js (fixtures test/fixtures/youtube, sanitized from a real TED page), overlay.js (closed shadow root, word buttons, level/deck/known marks via marks.js, popup with meaning/US-UK/speak/save/known, pauses and resumes the video, Thai line), sw.js (only caller of our server, caches meanings/translations, serial queue writes), sample.js + popup 'save sample' and Thai-line switch. host_permissions must list each site: Chrome does not grant new hosts on reload, so adding a site means remove + Load unpacked again. Checked in your Chrome on the TED clip: overlay replaces captions, hard words underlined, click pauses, typed meaning + เก็บ -> card in the app with sentence, t, youtu.be link, videoId; close button resumes. Not checked: fullscreen, save-sample button, real meanings/Thai line (no key). Fixed after the check (needs extension reload): 'null' under the word, Escape also triggered YouTube's own shortcut. T16 DONE (done criterion 4 met): extension/src/sites/netflix.js, fixtures test/fixtures/netflix from Stranger Things S1E1 (lines split at <br>; title only exists while controls show, so overlay keeps the last title it saw). Manifest now asks for YouTube, Netflix, Disney+ (www.disneyplus.com) and HBO Max (play.hbomax.com, NOT yet confirmed) in one install. Live in your Chrome (profile Chinju; I switched its audio/subs to English): overlay replaces Netflix captions, troglodytes/chamber highlighted, click pauses, typed meaning + เก็บ, close resumes; app review queue shows 'troglodytes' as the next card with source title, t=121 and a netflix.com/watch/...?t=121 link (docs/evidence/netflix-word-in-review.jpg). Never set currentTime on Netflix: it errors and drops to /browse. Next: T17 Disney+ and T18 HBO Max (parallel; both need the user's accounts for a real sample). Routes now: #/ home, #/review, #/clips (#/clips/<videoId> reserved for reopening a clip; #/import alias), #/cards, #/settings, #/level. ctx has settings, bricks, setBricks, clips, logReview(correct), today(), refresh(), dam.
Mood board: `cd design && python3 -m http.server 5199 --bind 127.0.0.1`, then http://localhost:5199/moodboard.html.
- 2026-12-14: user added T20 (extension zip download), T21 (install guide page), T22 (deploy stage, after Gate 2) to PLAN and sheet rows 123-125. Idea to consider: drop the AI key for translation by using Chrome's built-in on-device Translator API.
- T17/T18 BUILT, NOT VERIFIED LIVE (2026-12-14): user has no Disney+ or HBO Max account. extension/src/sites/{disney,hbo}.js + content entries + manifest content_scripts (www.disneyplus.com, play.hbomax.com; both hosts answer 301 to curl) + hand-written fixtures + test/sites/disney-hbo.test.js; Netflix's line splitter moved to sites/lines.js. 292 tests pass, build:ext ok. Selectors are best guesses: when an account is available, use the popup's save-sample button and replace the fixtures. Sheet rows 120-121 not ticked. "Not verified live" shown in code/fixtures only, not yet in the app UI.
- T19 (2026-12-14): popup Thai-line switch is now a pixel toggle (3px border, red when on, dashed focus); settings says Disney+/HBO Max are not verified live; dropped stale "ส่วนขยายจะมาทีหลัง" on the clips page. Overflow check on all 6 routes at 375 and 1280: none (scrollWidth <= innerWidth). Security scan: innerHTML only with our own static SVG/markup, bridge checks source+origin+ns, server origin guard, no .env tracked. Not done: full qa-test/code-review skills, popup toggle not seen in Chrome (needs extension reload), user's real deck not used (browser pane has its own storage).
- Gate 2 evidence (2026-12-14): docs/evidence/pages/{phone,desktop}-{home,review,clips,cards,settings,level} (phone 375x812 from the app browser pane, desktop 1280x800 from headless Chrome; both on the production build, seed deck of 30 cards, not the user's real deck).
- Local Thai line (2026-12-14): extension/src/localtr.js uses Chrome's on-device Translator (en->th) first, server /api/translations (AI key) only as fallback; Thai line now ends with "(แปลอัตโนมัติ)". Model must be installed ('available'); a word click calls warm() to start the one-time download. Tried in the user's Chrome 158: available, 3-42 ms, ok on plain sentences, wrong on slang/idioms (screwed, break a leg, troglodyte). Tried @huggingface/transformers NLLB-600M q8 in a scratch folder: ~900 MB, 1-2.7 s per line, only slightly better -> rejected (not in the project). NOT verified in the extension on a real site (needs reload), and not verified that content scripts can reach Translator. 296 tests pass.
- Gate 2 APPROVED (2026-12-14). Phase 4 started.
- T20 DONE: `npm run build:ext` now also zips extension/dist to public/subbricks-extension.zip (gitignored, system `zip`); `npm start` runs build:ext first so the production app serves /subbricks-extension.zip (200, ~190 KB). Safari not done (optional).
- T21 DONE: #/install page (src/install.js, linked from settings): download button, 7 steps, update note, site status. Text only, NO screenshots (chrome://extensions can't be captured by my tools). Checked at 375 px in the app browser pane. Download button not clicked in a real Chrome.
- T22 NOT STARTED: needs your explicit yes to deploy, and a configurable server URL (the extension is hard-wired to localhost:5188). With the local Translator, the extension no longer needs the server for the Thai line; meanings still do.
- 2026-12-14 live check on Netflix after reload: overlay showed no Thai line and the word popup hung on 'กำลังหาความหมาย…' (server answers no_key in 3 ms). Likely an orphaned old content script (tab not refreshed after the extension reload): sendMessage throws synchronously there. Hardened: ask() now catches that, local Translator calls time out after 4 s and fall back to the server. 297 tests. Needs reload extension + F5 on the Netflix tab, then re-check.
- Word popup falls back to the on-device Translator (single word, labelled auto) when the server gives no meaning (no key). No POS/region in that case. Thai line under the subtitle confirmed working on Netflix by the user (screenshot, 'Okay, I mean, yes...' + '(แปลอัตโนมัติ)').
- Fonts in the extension (2026-12-14): extension/src/fonts.js loads Silver + IBM Plex Sans Thai (bytes bundled by esbuild, added to the page's FontFace set because shadow DOM can't declare @font-face; no network, so site CSP can't block); popup.css has its own @font-face with files copied to dist/fonts. Overlay popup: word + US/UK tags in Silver, text/buttons in Plex. NOT seen in Chrome yet.
- Force English subtitles (2026-12-14): popup switch 'เปิดซับอังกฤษให้อัตโนมัติ' (storage forceEn, default on). Once per video. Netflix: opens the audio/subtitle menu, clicks the plain English item (labels 'English' or 'อังกฤษ' only), closes the menu if already English; logic run on the live page: Thai -> English worked. YouTube: yt-main.js (manifest world MAIN) calls player.setOption('captions','track',{languageCode:'en'}) + toggleSubtitlesOn; setter verified on a live TED page (en -> en/th translation -> en), not the full 'start on Thai' case. Limits: Netflix menu labels in other UI languages are not matched; YouTube videos with no English track stay as they are; Disney+/HBO Max not covered. Needs reload of the extension; users who installed before need no re-add (no new hosts). 303 tests.
- English audio too (2026-12-14): same switch now 'เลือกเสียงและซับภาษาอังกฤษให้อัตโนมัติ'. Netflix: audio item first (prefers '[ต้นฉบับ]/[Original]', skips audio description), then subtitles, one click per step with 1.5 s wait, gives up after 20 s. YouTube (yt-main.js english()): only for videos with several audio tracks, prefers the original over auto-dubs; live check on a dubbed MrBeast video: th.3 -> en-US.4 worked. Netflix audio path is unit-tested only: the live run in my test tab ended on Netflix error M7020 after my 45 s script froze the tab; unclear whether the audio click or the frozen tab caused it. Needs the user's own check. 307 tests.
- Welcome roadmap (2026-12-14): #/welcome (src/welcome.js) shown once on a first visit instead of the level test (same prefs.asked flag, so existing users are not redirected); linked from home ('วิธีใช้ SubBricks') and settings. 7 steps with ticks computed from existing data (level, clips, extension, review, daily goal, bricks, cards), box intervals from INTERVALS, blueprint table from BLUEPRINTS, goal from settings. Checked at 375 (no overflow) and 1280. 310 tests.
- Welcome images (2026-12-14): public/welcome/*.jpg (8 files, ~410 KB, 600 px wide), cropped from screenshots of our own screens (seed deck); extension shots cropped from the user's Chrome screenshot (popup + word popup only, no bookmarks bar or video frame) and show the OLD look (system font, no English switch): retake after the extension reload. Not precached by the service worker (offline: images missing). Checked 375 + 1280, no broken images, no overflow.
- App clip page Thai lines (2026-12-14): src/importer.js thaiLines() uses the on-device Translator (src/localtr.js, moved from extension/src; the extension imports it from there) and falls back to /api/translations only if any line fails; 'ดึงคำศัพท์' click warms the model. Live in the user's Chrome on the TED clip: 30 lines cached in subbricks.tr.v1 with no AI key (e.g. 'So in college,' -> 'ดังนั้นในวิทยาลัย'). Side effect: that check opened the TED clip in the user's real app, so it is in their recent clips. 310 tests.
- App clip page word meaning (2026-12-14): meaningOf() falls back to the on-device translator for the word alone when /api/meanings fails (no key / AI down); the panel says 'แปลอัตโนมัติจากคำเดี่ยว อาจไม่ตรงบริบท พิมพ์แก้ได้'. Live in the user's Chrome: tapped 'government' -> 'รัฐบาล' with no AI key; nothing saved (did not press เก็บ). Background fill of the hard-word list still needs the AI key. 310 tests.
- Bricks hint + hard words + how-to button (2026-12-14): user asked why no bricks after finishing review. Not a bug: their 33 cards are 32 in box 2 (due 2026-12-17) + 1 in box 1; a brick needs box 3 = a second correct answer after 3 days. Home building panel now says it (nextBricks() in src/bricks.js: box-2 cards not yet earned + soonest due), with or without a plan. Hard-word list: when /api/meanings fails, empty meanings are filled by the on-device translator with a note. Home 'วิธีใช้ SubBricks' is now a yellow brick button. 311 tests. Not live-tested: the hard-word fill (needs a playing clip in the user's Chrome).
- Hard-word fill live check (2026-12-14): TED clip in the user's Chrome, pressed play with no AI key: all 115 hard words got on-device meanings within ~20 s (heavier -> หนักกว่า, spread -> กระจาย), note shown. Nothing saved.
- Clip page desktop UI (2026-12-14): logo + tabs on one centred row, title 24px bold, EN subtitle 28px / TH 22px ink and centred under a centred video, word gaps removed (.tok min-width 0), video sized to leave room so the page no longer scrolls at 2560x1318 in the user's Chrome; thin scrollbars on the page colour. Phone portrait rules untouched (desktop rules scoped to min-width 801px or landscape); phone not re-checked.
- Clip page sizes checked (2026-12-14, app browser pane, no translator there so no Thai line): 1366x768 no page scroll, video 690x388; phone 375x812 unchanged (video 343 wide, no overflow); phone landscape 812x375 had a 6px video from the fit rule -> fit rule now only at min-height 600px, landscape back to 433x235 and scrolls.
- Clip video min width 840px on tall-enough screens (2026-12-14, user chose a bigger video over no scrolling): 1366x768 video 690 -> 840x473, page scrolls ~24px (≈55px with a Thai line). Big screens unchanged.
- 1366x768 with Thai line, measured in the user's Chrome via a same-origin 1366x768 iframe (window resize did not apply): video 840x473, EN line bottom 677, TH line bottom 711 (visible), buttons bottom 787, note 811; page height 827 -> scrolls 59px.
