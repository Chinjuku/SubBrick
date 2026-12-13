# SubBricks

Learn English words from what you watch. Save words from YouTube clips (and, with the Chrome extension, from Netflix, Disney+ and HBO Max subtitles), review them in 1/3/7-day boxes, and every word that reaches box 3 becomes a brick for a pixel building. Dam the beaver shows you the next step.

Grown from project #8 (flashcards). Your #8 cards are kept: SubBricks runs on the same address, http://localhost:5188.

## Run

```bash
npm install
cp .env.example .env   # optional: add ANTHROPIC_API_KEY or GEMINI_API_KEY for Thai meanings
npm run dev            # http://localhost:5188
```

`npm start` builds the app and serves the production build on the same port. `npm test` runs the tests.

## Rules this app keeps

- AI keys stay in `.env` on the local server. The browser and the extension never see them.
- The extension reads only the subtitle text already on screen. It never downloads video or touches DRM. Personal use only.
