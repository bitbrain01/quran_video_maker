# Quran Video Maker (Remotion)

- `npm install`, then `npm run studio` to preview. Render any surah: `npm run render -- 113` (or `-- surah_113 [background.jpg]`) → `out/surah_113.mp4`.
- Assets live in `public/`: `surah_110.json`, `surah_110.wav`, `Amiri-Regular.ttf`.
- Custom background: put an image in `public/` and set `backgroundImage` in `src/Root.tsx` (or in Studio props).
- Another surah: add `surah_<n>.json` + `surah_<n>.wav` to `public/`, then render by number.
