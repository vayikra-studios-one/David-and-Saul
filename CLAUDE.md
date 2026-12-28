# Notes for Claude

- This game is played inside the VAYIKRa app through `src/vayikraBridge.ts`. Keep every saved value in localStorage under the `david-and-saul:` prefix (strings, small: well under 24 kB in all), and keep `completedLevels()` in `src/lib/store.ts` reading from storage.
- Don't rename the hash routes (`#/games/...`); `#/games` means "leave the game".
- Run `npm test` and `npm run build` before handing over changes. Never commit `node_modules` or `dist`.
- Give the owner beginner-friendly steps to upload changes and a suggested commit message.
