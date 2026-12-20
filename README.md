# Quran Video Maker (Remotion)

- `npm install`, then `npm run studio` to preview or `npm run render` → `out/surah_110.mp4`.
- Assets live in `public/`: `surah_110.json`, `surah_110.wav`, `Amiri-Regular.ttf`.
- Custom background: put an image in `public/` and set `backgroundImage` in `src/Root.tsx` (or in Studio props).
- Another surah: add its JSON + audio to `public/` and change `dataFile` / `audioFile`.
