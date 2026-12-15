# SubBricks — Plan

Base: #8 at a82c653 (89 tests), branch `feat/subbricks`, no remote. Spec: `docs/SPEC.md`. Design: `design/DESIGN.md`.

## 1. Decisions

Gate 1 approved 2026-12-14: D1 bridge content script, D4 font rule, D5 downloads allowed (VarCon zip + npm jsdom, subset-font, @fontsource/ibm-plex-sans-thai), D3 box-3 cards earn bricks, extension Thai line on by default; plan T1-T19 approved.

| # | Decision | Proposal | Why |
|---|---|---|---|
| D1 | How the extension hands words to the app | Bridge content script (section 4, option A) | No server state, no extension id to manage; the app's localStorage stays the only copy of the deck |
| D2 | Storage | Keep #8's keys `flashcards.v1` and `flashcards.prefs.v1` as the live data; new data goes in new keys | One copy of the cards; #8 backup files and #8 itself keep working; no risky rewrite |
| D3 | Cards already in box 3 before SubBricks | They earn bricks too (my call) | The user earned them; the brick scan below handles it with no extra code |
| D4 | Fonts | Silver for Latin, digits, logo, target words, US/UK tags; all Thai in IBM Plex Sans Thai | Silver stacks Thai marks on top of each other (DESIGN.md) |
| D5 | US/UK spelling data | VarCon (download `varcon-2020.12.07.zip`, 216 kB, SourceForge "wordlist" project; permissive license, keep the copyright notice) filtered to the 10k word list. Fallback without the download: a hand-made list of ~250 common pairs | Grill answer: an open dataset after a license check |
| D6 | Extension build | Vite's `build()` API, one IIFE bundle per content script | Content scripts can't be ES modules; parsers stay plain modules that the tests import |
| D7 | AI settings | `claude-haiku-5-5`, effort low, thinking disabled for meanings and translations (confirm the parameter with the claude-api skill when building T7); Gemini path unchanged | Cost |

## 2. Data contracts (localStorage at http://localhost:5188)

| Key | Module | Shape | Rules |
|---|---|---|---|
| `flashcards.v1` | store.js | `Card[]` | #8 key, unchanged; cards only gain optional fields |
| `flashcards.prefs.v1` | store.js | `{known: string[], level: {vocab, levels} \| null, asked: boolean}` | #8 key, unchanged (an old test pins the exact shape) |
| `subbricks.meta.v1` | migrate.js | `{schema: 2, migratedAt: day}` | absent = not upgraded yet |
| `subbricks.backup.v1` | migrate.js | `{at: day, cards: string \| null, prefs: string \| null}` | raw copy of both #8 keys, written once before the first upgrade, never overwritten |
| `subbricks.settings.v1` | settings | `{goal: 10, voice: 'us' \| 'uk', thaiLine: true, studyDays: number[] (0=Sun..6), studyTime: 'HH:MM' \| ''}` | missing or bad fields fall back to these defaults |
| `subbricks.log.v1` | log.js | `{[day]: {reviewed: number, due: number, correct?, clips?, words?, quizzes?, quizRight?, quizTotal?, quizPerfect?, tests?}}` | `due` = due cards at the first open that day; keep the last 400 days; optional counters (stats page) via `bump()` |
| `subbricks.tests.v1` | store.js | `[{d, vocab, levels, mode: 'typed' \| 'quick' \| 'import'}]` | level test history, oldest first, max 100, unique by d + vocab; in the backup as `tests` |
| `subbricks.badges.v1` | statspage.js | `string[]` | badge ids already shown (a new one makes Dam happy once) |
| `subbricks.bricks.v1` | bricks.js | `{earned: [{w, d}], plan: id \| null, built: [{id, d}]}` | `earned` is append-only and unique by normalized word |
| `subbricks.clips.v1` | clips.js | `[{site, key, title, url?, d, saved}]` | newest first, max 20, unique by site + key |
| `subbricks.tr.v1` | stage | `{[videoId]: {d, th: {[lineIndex]: string}}}` | YouTube Thai lines, max 10 videos (oldest dropped) |
| `subbricks.inbox.v1` | inbox.js | `{seen: string[]}` | ids already applied from the extension, last 500 |

`day` is a local `YYYY-MM-DD` string, as in #8. All JSON keys are read through one helper that returns the default on missing or broken JSON, so a bad value never crashes the page.

Card v2 (every new field optional, so every #8 card is already a valid v2 card):

```js
{
  id, word, meaning, example, pos?, box: 1 | 2 | 3, due: day,  // #8; example = the clip sentence
  source?: {
    title, t, url?,                                    // #8
    site?: 'youtube' | 'netflix' | 'disney' | 'hbo',   // v2
    end?: number,                                      // v2: sentence end, seconds
    videoId?: string,                                  // v2: YouTube only
  },
  added?: day,                                         // v2
}
```

Old sources are never rewritten. One reader, `sourceOf(card)`, fills `site` and `videoId` from a YouTube `url` when they are missing, so #8 cards, #8 backup files and new cards look the same to the pages.

**Upgrade pass** `migrate(storage, day)`, the first call in `main.js`:
1. If `subbricks.meta.v1` says schema 2 or more, stop.
2. If `subbricks.backup.v1` is absent, copy the raw strings of `flashcards.v1` and `flashcards.prefs.v1` into it.
3. Write `{schema: 2, migratedAt: day}`.

Tests: fresh install (seeds the starter deck exactly as #8), #8 data present (every card still loads, backup written), second run (no-op, backup untouched), corrupt `flashcards.v1` (#8's `.corrupt` copy still happens), #8 backup file import into v2.

**Pure functions** (all tests-first):

```js
// bricks.js
syncBricks(cards, bricks, day) -> bricks       // one brick per box-3 card whose normalized word is not earned yet
layout(bricks, blueprints) -> {current: {id, placed, size} | null, built: [{id, d}], spare: number}
completePlan(bricks, blueprints, day) -> bricks // current blueprint full -> moves to built, plan = null
pickPlan(bricks, id) -> bricks                  // only when plan is null

// log.js
openDay(log, day, dueCount) -> log
addReviewed(log, day) -> log
goalMet(entry, goal) -> boolean                 // entry exists && reviewed >= min(goal, due)
streak(log, today, goal) -> number              // met days in a row ending today (or yesterday if today is not met yet)

// dam.js
nextStep({page, due, goalLeft, plan, extension}) -> {pose, text, href?}
react(event) -> pose                            // correct/saved/brick -> happy, wrong -> sad

// variants.js, speech.js
variantOf(word) -> {kind: 'spelling' | 'usage', region: 'us' | 'uk', other: string, th?: string} | null
pickVoice(voices, 'us' | 'uk') -> voice | null  // exact en-US / en-GB, local voices first

// cloze.js
clozeOf(card) -> {before, blank, after} | null  // word or simple inflection in card.example, whole word, any case
modeOf(card) -> 'flip' | 'cloze'                // box 1, or no cloze found -> flip

// stage.js, shadow.js
tokens(line) -> [{text, word: string | null}]
lineAt(lines, seconds) -> index
translateWindow(lines, index, cache, ahead = 30) -> index[]   // missing lines in the next 30, max 40 per call
scoreShadow(expected, heard) -> {words: [{text, ok}], score}

// anki.js
toAnkiTsv(cards) -> string                      // word, meaning, sentence, source link, tags

// inbox.js
validItem(x) -> boolean
applyInbox({cards, known}, items, seen, day) -> {cards, known, seen, acked: id[], added: number}
```

Brick fill rule: bricks are used in the order they were earned. Finished blueprints use theirs first; the current blueprint gets the rest up to its size; bricks beyond that wait as spare and go into the next blueprint the user picks. A brick keeps its word, so the building can show which word made it.

## 3. Server API (`server/api.js`, same middleware in `vite` dev and `vite preview`, both on port 5188)

Every error has one shape: `{error: code, message: Thai text}`. Status codes as #8: 400 bad input, 403 origin, 405 method, 415 not JSON, 429 rate limited, 502 AI or upstream error, 503 no key.

Guards for every route:
- POST bodies must be `application/json` (#8's rule). That forces a CORS preflight, and the server never sends CORS headers, so other websites can't spend the key.
- New: a request with an `Origin` header that is neither `http://localhost:5188` nor `chrome-extension://…` gets 403. This also blocks DNS-rebinding tricks.

| Endpoint | Request | 200 response | Change |
|---|---|---|---|
| `GET /api/health` | none | `{ok: true}` | new (extension popup: "server reachable") |
| `GET /api/transcript?url=` | YouTube URL or id | `{id, title, lines: [{text, t, d}]}` | unchanged |
| `POST /api/meanings` | `{words: [{word, sentence}]}`, 1–50 | `{meanings: {[word]: {meaning, pos, region?, other?}}}` | additive: `region` (`us` or `uk`) and `other` (the other form) when the AI marks a word as regional; the app trusts its own lists first |
| `POST /api/translations` | `{lines: string[]}`, 1–40 lines, each ≤ 300 chars | `{th: string[]}`, same length and order | new; reply with a different length -> 502 `bad_reply` |

`providers.js` gets `translateLines(lines)` next to `fillMeanings`, same provider choice and the same error mapping.

## 4. Extension to app channel (D1)

| | A. Bridge content script (recommended) | B. Server inbox | C. `externally_connectable` |
|---|---|---|---|
| How | Extension keeps saved words in `chrome.storage.local`; a small content script on `localhost:5188` passes them to the open app with `postMessage`; the app saves the cards and sends back an ack | Extension POSTs words to `/api/inbox` (a file on disk); the app polls and deletes them | The app page calls `chrome.runtime.sendMessage(extensionId, …)` to pull words |
| Works when the app tab is closed | Yes, words wait in the queue until SubBricks is opened | Yes, if the server is running | Yes, words wait in the extension |
| Extra parts | 1 content script | inbox file, 2 endpoints, polling, file locking | fixed extension id (a `key` in the manifest) |
| Where the data lives | Browser only | Also a file on disk | Browser only |
| Known/level data back to the overlay | Same channel (snapshot) | Another endpoint | Same channel |

Contract for A:

```js
// chrome.storage.local
queue: Item[]
snapshot: {deck: string[], known: string[], levels: string[], at: ISO}
Item = {id: uuid, kind: 'save', word, sentence, meaning?, pos?, site, title, t, end?, url?, videoId?, at: ISO}
     | {id: uuid, kind: 'known', word, at: ISO}

// window.postMessage between the app page and the bridge, both sides check
// e.source === window, e.origin === 'http://localhost:5188', data.ns === 'subbricks'
app -> ext  {ns, type: 'hello', v: 1}
ext -> app  {ns, type: 'items', items: Item[]}     // reply to hello, and again whenever the queue grows
app -> ext  {ns, type: 'ack', ids: string[]}       // sent only after the cards were saved
app -> ext  {ns, type: 'snapshot', deck, known, levels}   // after hello and after any change
```

- At-least-once delivery, applied once: the id is made when the word is saved in the extension and never changes; the app skips ids it has seen; a word already in the deck is acked without a second card; a `known` item adds the word to `prefs.known`.
- The app checks every item at the boundary: word ≤ 40 chars, sentence ≤ 300, title ≤ 200, `t` a finite number ≥ 0, site one of the four. A bad item is acked and dropped so it can't loop forever.

Extension parts:
- `extension/manifest.json`, Manifest V3:
  - permissions: `storage`
  - host_permissions: `http://localhost:5188/*`
  - content scripts: the bridge on localhost:5188, one site bundle per streaming site
  - popup
  - background service worker
- The service worker is the only code that calls our server (meanings, translations, health). Content scripts on streaming sites can't fetch localhost themselves (CORS and private-network rules). It caches meanings and translations in `chrome.storage.local`, keyed by word + sentence and by line text.
- Site parser contract, one file per site in `extension/src/sites/`:

```js
export default {
  id: 'netflix',
  isWatchPage(url) -> boolean,
  cueRoot(doc) -> Element | null,   // holds the subtitle text now on screen
  readCue(root) -> string[],        // visible lines in order, plain text
  title(doc) -> string,             // show / episode title for the card
  video(doc) -> HTMLVideoElement | null,  // read currentTime, pause and play only
};
```

- Overlay (shared by all sites):
  - Watches `cueRoot` and draws our own copy of the current lines in a closed shadow root.
  - The overlay host is mounted inside the element that goes fullscreen.
  - Each word is a button. Words at the user's levels are highlighted; known and deck words are dimmed.
  - Clicking a word pauses the video and opens the popup: meaning, US/UK tag, speak US/UK, เก็บ, รู้แล้ว. Closing the popup plays the video again.
  - The Thai line comes one cue at a time; translating ahead is not possible on streaming sites.
  - All text is set with `textContent`, never `innerHTML`, because subtitle text and AI replies are untrusted.
- Save sample:
  - The popup button asks the tab for the subtitle subtree only.
  - Only the tag names and the `class`, `style` and `data-*` attributes are kept.
  - It saves `{site, path without query string, title, capturedAt}` plus the HTML as `subbricks-sample-<site>-<time>.html` in Downloads.
- The app shows, on the clips page and in settings, that the extension works only in desktop Chrome, and whether the bridge said hello.

## 5. Tasks

TDD = tests first. Size: S ≈ half a day, M ≈ a day, L ≈ 2 days or more.

### G0 — foundation (sequential)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T1 | Rename + setup | `package.json` (name `subbricks`, scripts `start` = build + preview, `build:ext`), `vite.config.js` (port 5188 strict for dev and preview; api plugin also in `configurePreviewServer`), `index.html`, `README.md` (new), `CLAUDE.md`, `.claude/launch.json` | none | 89 old tests pass; `npm run build`; `npm start` serves the app and `/api/transcript` on 5188 | | S |
| T2 | Data v2 + upgrade pass | `src/migrate.js`, `src/store.js` (JSON key helper, backup export v2 `{app: 'subbricks', version: 2}`, import of v1 and v2 files), `src/sources.js`, `test/migrate.test.js`, `test/store-v2.test.js` | T1 | new tests + 89 old tests unchanged | yes | M |
| T3 | Theme tokens, fonts, base components | `src/style.css` (tokens + brick button, chip, tag, card, bubble, meter; #8 layout classes kept), `scripts/subset-silver.mjs` -> `public/fonts/silver-latin.woff2`, `@fontsource/ibm-plex-sans-thai` (Google Fonts link removed), `test/contrast.test.js` (reads the tokens from style.css) | T1 | contrast test; screenshots of the existing pages at 375 and 1280 in the new theme | yes (contrast) | M |

### G1 — logic and server (parallel, separate files)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T4 | Dam | `src/dam.js` (grids from `design/dam.js`, `toSvg`, `nextStep`, `react`), `src/dam-view.js` (sprite + bubble, `aria-live`), `test/dam.test.js` | T3 | tests; 5 poses render | yes | S |
| T5 | US/UK + speech | `src/variants.js`, `scripts/make-variants.mjs` -> `src/data/us-uk-spelling.json` (from VarCon, or the hand-made fallback), `src/data/us-uk-usage.json` (own list), `src/speech.js`, `test/variants.test.js`, `test/speech.test.js` | T2 | tests (color/colour, center/centre, apartment/flat, a word with no variant, missing voice) | yes | M |
| T6 | Bricks + goal/streak | `src/bricks.js`, `src/blueprints.js` (from `design/bricks.js`), `src/log.js`, `test/bricks.test.js`, `test/log.test.js` | T2 | tests (retro bricks, no double brick, fill and spare, streak across a missed day, nothing-due day) | yes | M |
| T7 | Server additions | `server/api.js` (health, translations, origin check), `server/providers.js` (`translateLines`; meanings schema `region`/`other`; thinking off), `test/api.test.js`, `test/providers.test.js` (only additions) | T1 | tests with a fake provider: shapes, limits, 403/415/400; one real call each for meanings and translations once `.env` has a key | yes | M |
| T8 | Page helpers | `src/cloze.js`, `src/stage.js`, `src/shadow.js`, `src/anki.js`, `src/inbox.js` + one test file each | T2 | tests | yes | M |

### G2 — app shell (sequential)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T9 | Navigation + Home + building | `index.html` (nav: หน้าแรก ทบทวน คลิป การ์ด ตั้งค่า), `src/main.js` (upgrade pass on start; ctx gets settings, log, bricks, clips; `syncBricks` + `completePlan` after each card change; Dam on every page), `src/home.js`, `src/building.js`, `src/css/home.css` | G1 | grade a card to box 3 -> brick on the home building; pick a blueprint; screenshots 375 + 1280 | | M |

### G3 — pages (parallel; each task owns its page files and one CSS file)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T10 | Review | `src/review.js`, `src/css/review.css` | T9 | box 1 flips, box 2–3 with a sentence shows cloze; YouTube card replays its sentence (start to end); streaming card shows sentence, title, time; US/UK tag; speak US/UK; Dam reacts; the daily log counts; keyboard flip and grade | | M |
| T11 | Clips / YouTube stage | `src/importer.js`, `src/watch.js`, `src/css/stage.css` | T9 | tap any word -> meaning; transcript jump and highlight; sentence loop; 0.75x; Thai line about 30 lines ahead with cache; shadowing result; saved card has sentence, start and end; clip appears in recent clips | | L |
| T12 | Cards + settings | `src/manage.js`, `src/settings.js`, `src/css/settings.css` | T9 | goal number, default voice, Thai line switch; Anki TSV file opens in a text editor with 5 columns; backup v2 export and import; extension section says desktop Chrome only; font credits | | S |

### G4 — PWA (sequential)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T13 | Installable app + offline review | `public/manifest.webmanifest`, `public/sw.js` (network first, cache as fallback, never caches `/api/`), `scripts/make-icons.mjs` -> `public/icons/` (Dam, 192/512 + maskable), `src/main.js` (register in production, unregister in dev so the dev server never gets stale files) | G3 | `npm start`: Chrome shows Install; stop the server -> review still opens | | S |

### G5 — extension (sequential: shell, then YouTube to prove the channel, then Netflix)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T14 | Shell + bridge + app inbox | `extension/manifest.json`, `extension/src/sw.js`, `extension/src/bridge.js`, `extension/src/popup.html`, `extension/src/popup.js`, `scripts/build-ext.mjs`, `src/main.js` (bridge messages -> `applyInbox`), `test/bridge.test.js` | T13 | tests; `npm run build:ext`; you load it unpacked in your Chrome once; popup shows "server reachable"; a test item reaches the app and is acked | yes (bridge handlers) | M |
| T15 | Overlay + YouTube | `extension/src/overlay.js`, `extension/src/sample.js`, `extension/src/sites/youtube.js`, `test/fixtures/youtube/*.html` (captured from a public video), `test/sites/youtube.test.js` | T14 | parser tests; live: click a word on YouTube -> popup -> เก็บ -> card in the review queue with sentence and time | yes (parser) | L |
| T16 | Netflix | `extension/src/sites/netflix.js`, `test/fixtures/netflix/*.html` (from your save-sample file), `test/sites/netflix.test.js` | T15 | parser tests; live in your Netflix session: Definition of Done item 4 | yes (parser) | M |

### G6 — remaining sites (parallel)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T17 | Disney+ | `extension/src/sites/disney.js`, `test/fixtures/disney/*.html`, `test/sites/disney.test.js` | T16 | parser tests; fixture and site file marked "not verified live" | yes | S |
| T18 | HBO Max | `extension/src/sites/hbo.js`, `test/fixtures/hbo/*.html`, `test/sites/hbo.test.js` | T16 | same; confirm the current watch-page host before writing the manifest match | yes | S |

### G7 — polish and QA (sequential)

| Id | Task | Files | Depends | Verify | TDD | Size |
|---|---|---|---|---|---|---|
| T19 | Polish + QA | any UI file, `qa-reports/` | all | unslop; up to 3 screenshot rounds of every page at 375 and 1280 plus Dam's poses; juice checklist; qa-test; code-review; security-review (extension + API); Definition of Done walk-through with evidence | | L |

Rough total: about 3 weeks of work. The Netflix step needs you in your own Chrome.

## 6. Folder layout after the build

```
src/      main.js, store.js, migrate.js, sources.js, bricks.js, blueprints.js, building.js, log.js,
          dam.js, dam-view.js, variants.js, speech.js, cloze.js, stage.js, shadow.js, anki.js, inbox.js,
          home.js + the #8 pages (review, importer, watch, manage, settings), css/, data/
server/   api.js, providers.js
extension/ manifest.json, src/ (sw, bridge, overlay, popup, sample, sites/), dist/ (built, gitignored)
public/   manifest.webmanifest, sw.js, icons/, fonts/
scripts/  build-ext.mjs, make-icons.mjs, subset-silver.mjs, make-variants.mjs
test/     #8 tests unchanged + new tests, sites/, fixtures/<site>/
```

## 7. Risks

| Risk | Effect | Plan |
|---|---|---|
| Streaming sites change their player HTML | overlay finds no subtitles | parser tests on saved samples; "no subtitles found" in the popup; the save-sample button makes a new fixture easy |
| A title has image subtitles (no text) | nothing to read | say so in the popup; English is usually text |
| Disney+ and HBO Max can't be checked live | they may fail on the real site | marked "not verified live" in the code and the app until you capture a sample |
| Netflix player reacts badly to scripts | player error | the overlay only pauses and plays; it never seeks |
| Fullscreen hides the overlay | can't click words in fullscreen | mount the overlay inside the fullscreen element and re-mount on `fullscreenchange` |
| youtube-transcript breaks when YouTube changes | clip import fails | #8's error message stays; the extension overlay works without it |
| Speech recognition sends audio to Google, Chrome only | privacy, other browsers lack it | shadowing says so before the first use and is hidden where unsupported |
| Service worker caches the app on the same port as the dev server | stale pages in `npm run dev` | network first; dev mode unregisters it |
| localStorage is full | saves fail | translation cache capped (10 videos); #8's quota warning kept |
| #8 open at the same time on the same origin | two apps write the same keys | additive fields only; tell the user to close #8 |
| Testing the extension end to end needs a Chrome with it loaded | can't automate fully | unit tests for all logic; you load it unpacked once (Developer mode is yours to switch on); I check it with you live |

## 8. Cost notes (Claude Haiku 5.5: $0.10 / $0.50 per MTok; Gemini 3.5 Flash-Lite: $0.30 / $2.50 per 1M, aggregator figures)

| Use | Tokens (rough) | Haiku | Gemini |
|---|---|---|---|
| Meaning of one tapped word | ~150 in, ~40 out | < 0.01 baht | < 0.01 baht |
| Thai lines for a 20-min YouTube clip (translated ahead in batches) | ~8k in, ~12k out | ~0.2–0.5 baht | ~1–2 baht |
| Thai line on a 40-min streaming episode (one call per cue, ~600 cues, repeats cached) | ~70k in, ~25k out | ~1 baht | ~3 baht |

The Thai line has an off switch in the app and in the extension popup. Thinking stays off for these calls.

## 9. Definition of Done -> where it is proven

| DoD item | Proven by |
|---|---|
| 1. Old 89 tests + new tests (migration, US/UK, bricks, streak, cloze, each site's parser) | `npm test` output after T19 |
| 2. `npm run build` + extension loads unpacked without errors | T13, T14 |
| 3. Screenshots of every page at 375 px and desktop + Dam's poses | T19 |
| 4. One real Netflix word in the review queue | T16, live in your session |
| 5. Contrast ≥ 4.5:1, reduced motion, keyboard review and popup | `test/contrast.test.js`, T19 checks |

## Phase 4 (added 2026-12-14 by the user; sheet rows 123-125)
- T20 Extension download: build a zip of extension/dist that the app serves for download, plus install steps for Chrome (load unpacked). Safari needs `xcrun safari-web-extension-converter` + Xcode and an Apple developer signature to run outside dev; treat as optional.
- T21 Install guide page in the web app: step by step with screenshots (download zip, unzip, chrome://extensions, developer mode, load unpacked, check site access, reload after updates).
- T22 Deploy to a stage environment. Only after Gate 2 and an explicit yes. Open question: the server holds the AI key and the extension calls localhost:5188, so a hosted stage needs the server URL made configurable.
