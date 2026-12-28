# David and Saul: The Escape

A Vayikra Studios game, played in the VAYIKRa app (app.vayikramedia.com and the phone apps), or on its own at https://vayikra-studios-one.github.io/David-and-Saul/.

A seven-level side-scrolling chase through Judah and Philistia (1 Samuel 19–27). What you know about the story decides whether Saul catches you: 589 questions at three difficulties, each with its Bible reference, read aloud, with characters voiced.

## Running it

    npm install
    npm run dev        # play it locally
    npm test           # checks
    npm run build      # the site, in dist/

Every push to `main` is tested and published to GitHub Pages by `.github/workflows/pages.yml`.

## In the VAYIKRa app

The app opens this game full screen and keeps the player's progress with their account. They talk through `src/vayikraBridge.ts` (see the app's `docs/studio-games.md`):

- Everything the game saves is in localStorage under keys starting `david-and-saul:`, which the bridge sends to the app; progress from another device comes back the same way.
- The game reports its level count and the levels completed, for Profile → Game record.
- "Back to the games" asks the app to close the game; game events go to the app's analytics; people and places open in the app.
- Players who played when the game was still part of the app (before December 2026) get their progress handed over the first time they open it.

## Content

- Questions: `src/content/questions/davidVsSaul.json` and `davidVsSaulMore.json` (each new question needs its recording in `public/audio/dvs/q/`, made with the VAYIKRa app's `scripts/voices/generate.py`).
- Levels and the lines spoken in them: `src/content/games/davidVsSaul.ts` and `davidVsSaulVoice.json`.

Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission. All rights reserved.
