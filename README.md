# Quran Video Maker (Remotion)

- `npm install`, then `npm run studio` to preview. Render any surah: `npm run render -- 113` (or `-- surah_113 [background.jpg]`) → `out/surah_113.mp4`.
- Assets live in `public/`: `surah_110.json`, `surah_110.wav`, `Amiri-Regular.ttf`.
- Custom background: put an image in `public/` and set `backgroundImage` in `src/Root.tsx` (or in Studio props).
- Another surah: add `surah_<n>.json` + `surah_<n>.wav` to `public/`, then render by number.

## Mushaf walkthrough layout
`npm run render -- 113 --mushaf` → `out/surah_113_mushaf.mp4`: the real 15-line Madani page (wide, tilted "web page" window) with the recited verse highlighted, a picture-in-picture close-up camera that pans to it, automatic page turns, and the translation below.
Page layout data: `public/mushaf/page-001..604.json` (from github.com/zonetecde/mushaf-layout, per-word text with verse locations); `public/mushaf/index.json` is built by `node scripts/build-mushaf-index.mjs`. Check that dataset's license before publishing commercially.
