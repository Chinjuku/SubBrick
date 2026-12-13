# SubBricks — Design

Mood board: `design/moodboard.html` (serve the `design/` folder and open it). Screenshots: `design/moodboard-desktop.png` (1280 px wide) and `design/moodboard-phone.png` (375 px wide at 2x).

## Direction

An 8-bit building toy on a cream desk: bright brick colors, thick ink outlines, hard offset shadows, buttons shaped like bricks with two round studs on top, and Dam (แดม), a pixel beaver builder who reacts to everything you do. It should feel like a small game you open every day, while the learning content (English words, Thai meanings, sentences) stays plain and easy to read.

- **Style match** (ui-ux-pro-max design-system search, "Pixel Art"): requires text contrast 4.5:1, keyboard use, visible focus, reduced motion. All four are rules below.
- **Borrowed from 4You / zTranslate, usage patterns only**: tap a word in subtitles, line-by-line transcript, sentence loop, bilingual lines, shadowing, cloze. None of their names, logos, images, copy or code.
- **Must NOT look like**: the LEGO name or logo, a minifig (cylinder head, C-hands, yellow skin, studs on the head), the generic purple-gradient AI look, emoji used as icons, glassy blobs or glows.

## Color

Palette A (chosen in grill): NES-like bright colors on cream. Bright colors are fills and borders. Text is always ink on light fills or white on red/blue/dark green.

| Token | Hex | Role |
|---|---|---|
| `--cream` | `#FFF3D6` | page background |
| `--paper` | `#FFFBF0` | cards, popups, inputs |
| `--ink` | `#1D1A2B` | text, 3 px borders, hard shadows |
| `--ink-2` | `#4E4760` | secondary text |
| `--red` | `#C8352A` | primary brick (white label), "ยังไม่ได้", UK tag |
| `--red-dk` | `#8F2016` | error text |
| `--blue` | `#2F5FD0` | secondary brick (white label), focus ring, US tag |
| `--blue-dk` | `#1D3F96` | link text |
| `--yellow` | `#F8C630` | highlight, selected chip, "เก็บ" (ink label) |
| `--green` | `#3AA14A` | "จำได้", correct (ink label) |
| `--green-dk` | `#1F6E2D` | success text on light fills or white label |
| `--orange` | `#F28A2E` | word level tags (ink label) |
| `--brown` | `#9C5B2F` | Dam, wood bricks |

Palette B "night" (alternative shown in the mood board, can become dark mode later): background `#1B2140`, cards `#262E57`, text `#FFF3D6`, secondary text `#C9C3D9`, same brick colors.

Contrast, measured by `node design/contrast.mjs` (WCAG 2.x formula). Every text/background pair the design uses passes 4.5:1:

| Palette | Use | Text | Background | Ratio |
|---|---|---|---|---|
| A | body text | #1D1A2B | #FFF3D6 | 15.42 |
| A | body text on card | #1D1A2B | #FFFBF0 | 16.45 |
| A | secondary text | #4E4760 | #FFF3D6 | 7.95 |
| A | secondary text on card | #4E4760 | #FFFBF0 | 8.48 |
| A | red brick label | #FFFFFF | #C8352A | 5.25 |
| A | blue brick label | #FFFFFF | #2F5FD0 | 5.72 |
| A | yellow brick label | #1D1A2B | #F8C630 | 10.62 |
| A | green brick label | #1D1A2B | #3AA14A | 5.16 |
| A | dark green label | #FFFFFF | #1F6E2D | 6.31 |
| A | orange chip label | #1D1A2B | #F28A2E | 6.84 |
| A | error text | #8F2016 | #FFFBF0 | 8.51 |
| A | link text | #1D3F96 | #FFFBF0 | 9.22 |
| A | dark chip label | #FFF3D6 | #1D1A2B | 15.42 |
| B | body text | #FFF3D6 | #1B2140 | 14.23 |
| B | body text on card | #FFF3D6 | #262E57 | 11.82 |
| B | secondary text | #C9C3D9 | #1B2140 | 9.19 |
| B | secondary text on card | #C9C3D9 | #262E57 | 7.63 |

In the build this check becomes a test that reads the tokens from the stylesheet, so a later color change cannot silently drop below 4.5:1.

## Typography

**Finding from the mood board:** Silver (the pixel font picked in grill, CC BY 4.0 by Poppy Works) has Thai glyphs but no mark positioning. A tone mark over an upper vowel lands on top of it (ที่, สิ่ง, ปั้น, ทั้ง, นี้), and at 19 px Thai consonants are only 6 px tall. Rule chosen by the user (2026-12-14):

| Font | Used for | Sizes |
|---|---|---|
| Silver (Latin, digits, symbols only, via `unicode-range`) | logo, the English word being learned (card front, popup title), US/UK tags, standalone numbers (4/10, 37/46, box numbers) | 19, 38, 57 px only (its grid is 100 units per pixel, 1900 per em, so these sizes keep pixels square) |
| IBM Plex Sans Thai SemiBold 600 | every Thai label: headings, buttons, chips, bubbles, nav | 15, 16, 17, 24, 30 px |
| IBM Plex Sans Thai Regular 400 | meanings, sentences, help text | 14 (secondary), 16 (body), 18 (meaning), 20 (sentence) px; line-height 1.5–1.6 |

- Never mix Silver and Plex inside one line at the same size (Silver's x-height is much smaller). A line with Thai uses Plex for its digits too.
- `font-synthesis: none` on Silver so the browser never fakes a bold pixel font.
- Both fonts are self-hosted for the offline PWA: a Latin-only subset of Silver (`public/fonts/silver-latin.woff2`, made by `scripts/subset-silver.mjs`) and IBM Plex Sans Thai 400/600 from @fontsource.
- Not chosen: patch the font at build time with a small fontTools script that raises tone marks by 3 pixels after an upper vowel, and use Thai Silver only at 38 px headings. Extra work and risk, so not the default.

## Spacing, shape, depth

- 4 px base: 4, 8, 12, 16, 24, 32, 48.
- Borders 3 px `--ink` on cards, buttons, inputs; 2 px on small tags.
- Corners square to 3 px radius, never pill-round.
- Hard shadows, no blur: cards `6px 6px 0 ink`, bubbles `4px 4px 0 ink`, buttons `0 4px 0 ink`.
- Pressed button: `translateY(3px)` with shadow `0 1px 0 ink`.

## Components

- **Brick button**: fill color plus label color from the contrast table, 3 px ink border, two studs (14×10 px, same fill, ink outline, at 16% from each side) sitting on the top edge. Variants: red (primary), blue, yellow, green, ghost (paper), disabled (`#E6DFCF`, no shadow). Min height 44 px (small variant 36 px, only inside popups and dense rows). One primary brick per view.
- **Chip** (level filters): paper, 3 px border, `0 3px 0` shadow; selected = yellow plus `aria-pressed="true"`.
- **Tag**: Silver 19 px, 2 px border. US = blue/white, UK = red/white, level = orange/ink.
- **Card**: paper, 3 px border, 6 px hard shadow, 16 px padding.
- **Speech bubble**: paper, ink border, tail pointing at Dam. The text sits in an `aria-live="polite"` region so screen readers hear Dam's hint.
- **Meter** (daily goal): one small brick per card in the goal (filled red when done), with the number "4/10" in Silver beside it.
- **Building**: SVG of bricks seen from the side with a stud on top. Placed bricks are filled; the rest are dashed ghosts with a 6% ink fill. A text summary ("บ้านแดม 37/46 ก้อน") is the accessible name.
- **Word popup** (app and extension): English word in Silver 38 px, level tag, Thai meaning and part of speech, US/UK note, speak US / speak UK, "เก็บ" (yellow) and "รู้แล้ว" (ghost). The extension renders it inside a closed Shadow DOM, so streaming-site CSS can't touch it.
- **Navigation**: phone (< 1100 px) has a bottom bar with 5 items (หน้าแรก ทบทวน คลิป การ์ด ตั้งค่า), text labels plus 16×16 pixel icons drawn as grids, never emoji; the active item is yellow with an ink underline. Desktop (≥ 1100 px) keeps #8's layout A: a 200 px left nav, center content, right side panel.

## Dam (แดม)

- Own design: a beaver in a yellow hard hat, big front teeth, pink cheeks, light belly, flat tail with a scale pattern. 32×32 pixel grids in `design/dam.js` (moves to `src/` at build), palette of 12 colors, rendered as SVG with `shape-rendering: crispEdges` at integer scales (×1 = 32 px badge, ×2 = 64 px corner/bubble, ×3–4 = home and empty states).
- Poses (each pose is idle plus a few pixel edits, so the character stays consistent):

| Pose | When |
|---|---|
| idle | default on every page |
| happy (eyes ^ ^, arms up) | correct answer, word saved, brick earned |
| sad (worried brows, tear, frown) | wrong answer |
| sleep (closed eyes, z Z) | nothing due today |
| point (looks right, arm out) | suggests the next step, e.g. "มี 12 คำรอทบทวน" |

- Reactions last 1.2 s and return to the page's resting pose (idle, sleep or point).
- `role="img"` with a Thai label.

## Bricks and blueprints

- A card that reaches box 3 for the first time earns one brick.
- The user picks a blueprint; earned bricks fill it bottom row first, left to right; a finished blueprint stays on the home page and the user picks the next.
- Blueprints are character maps in `design/bricks.js` (own designs):
  1. บ้านแดม (beaver lodge): 46 bricks
  2. บ้านริมน้ำ (cottage): 72 bricks
  3. ประภาคาร (lighthouse): 80 bricks
  4. ปราสาท (castle): 148 bricks
- Brick colors come from the palette (red, blue, yellow, green, orange, brown, dark, cream, stone).

## Motion

- Frame-style motion only (`steps()`), at most two animated things per view:
  - Dam's 2-frame idle bob (1.2 s).
  - A new brick dropping into place (3 steps, 300 ms).
  - Button press (instant transform).
- `prefers-reduced-motion: reduce`: no bob, no drop. Poses still change, as still images.
- No sound in round 1.

## Accessibility and layout

- Contrast table above. Focus: 3 px dashed blue outline, 4–5 px offset, never removed.
- Review is keyboard-usable:
  - Space / Enter flips the card.
  - Separate keys grade remembered / not yet; the exact keys are listed on screen.
  - Focus moves to the next card.
- Touch targets ≥ 44 px for main actions (WCAG 2.2 minimum is 24 px), with ≥ 8 px gaps.
- Phone first; checked at 375, 768, 1024, 1280 and 1440 px; no horizontal scroll; the YouTube stage keeps #8's phone-portrait behavior (only the word panel scrolls).
- Images and sprites have Thai labels; the building has a text summary; level is never shown by color alone (the tag has text).

## Juice checklist (applied in the polish pass, not the first build)

- [ ] Dam reacts on correct, wrong, saved, brick earned.
- [ ] Brick drop animation on the home building when a new brick arrives.
- [ ] Button press sink.
- [ ] Goal meter fills brick by brick.
- [ ] Streak number in Silver on the home page; a short Dam line when the goal is met.
- [ ] All of the above off or static under reduced motion.

## Credits

- Silver font by Poppy Works, CC BY 4.0 (credit in Settings and README).
- IBM Plex Sans Thai, SIL OFL 1.1.
- Dam and the blueprints are drawn as pixel grids in our own code.
