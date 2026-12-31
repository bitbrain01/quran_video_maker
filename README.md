# Quran Video Maker (Remotion)

- `npm install`, then `npm run studio` to preview. Render any surah: `npm run render -- 113` (or `-- surah_113 [background.jpg]`) → `out/surah_113.mp4`.
- Assets live in `public/`: `surah_110.json`, `surah_110.wav`, `Amiri-Regular.ttf`.
- Custom background: put an image in `public/` and set `backgroundImage` in `src/Root.tsx` (or in Studio props).
- Another surah: add `surah_<n>.json` + `surah_<n>.wav` to `public/`, then render by number.

## Mushaf walkthrough layout
`npm run render -- 113 --mushaf` → `out/surah_113_mushaf.mp4`: the real 15-line Madani page (wide, tilted "web page" window) with the recited verse highlighted, a picture-in-picture close-up camera that pans to it, automatic page turns, and the translation below.
Page layout data: `public/mushaf/page-001..604.json` (from github.com/zonetecde/mushaf-layout, per-word text with verse locations); `public/mushaf/index.json` is built by `node scripts/build-mushaf-index.mjs`. Check that dataset's license before publishing commercially.

## Reader layout (recommended for YouTube)
`npm run render -- 113 --reader` → `out/surah_113_reader.mp4`: animated intro title, drifting-glow background, a 3D-tilted browser window with one card per verse (Arabic + translation), gold highlight with light sweep on the verse being recited, a camera that pulls out and pushes in per verse, and a verse progress bar. Optional `backgroundImage` works here too. If a surah's first verse starts with the Bismillah in the JSON, it is shown as its own header above verse 1.

## Branding / theme
`src/theme.ts` holds the colours (taken from `public/logo.png`: deep green, amber gold, white). The Reader uses it for the background, highlight, header and logo watermark/intro. Replace `public/logo.png` and edit `theme.ts` to rebrand.
JSON format: a slide labelled "Bismillah" (no verse number) is shown as its own gold card; older JSON with the Bismillah merged into verse 1 still works. `public/youtube/` keeps each surah's title/description/tags kit and SRT.

## Styles (Reader)
Pick one with `--style=<id>`; default is `quranic-night`. Definitions live in `src/styles.ts` (colours, window look, 3D camera poses, rack focus, parallax).

| id | look | camera |
|---|---|---|
| `quranic-night` **(locked)** | deep green + gold, white cards, tilted browser window | steady, gentle sway |
| `sand-dawn` | warm sand daylight, deep-green card | orbit: swings around each verse |
| `emerald-glass` | frosted glass over emerald/blue glow | orbit + roll + dolly, rack focus, parallax |
| `cinema-minimal` | no frame, verses on near-black with gold lines | slow dolly, strong rack focus |

Examples: `npm run render -- 110 --reader --style=emerald-glass` · quick 18-second preview: add `--frames=240-780`.
`quranic-night` is locked: don't edit it (copy it to make a new style). Camera poses are per verse `{rotY, rotX, rotZ, dz}` = orbit / tilt / roll / dolly, cycled through the verses and blended smoothly between them.

## Vertical (Shorts / Reels)
Add `--format=vertical` to render 1080x1920: `npm run render -- 110 --reader --style=emerald-glass --format=vertical` → `out/surah_110_reader_emerald-glass_vertical.mp4`. Works with every style (tall window, gentler 3D moves, progress bar kept clear of the bottom UI area).

## Zikr / repetition videos
`npm run zikr -- <name> [--count=100] [--scene=night-sky|mountain-lake|dawn-clouds] [--style=emerald-glass] [--format=vertical] [--translation=off] [--bismillah=on] [--frames=a-b]`
Reads `public/zikr/<name>.json`. With `source` + `verses` (from/to in seconds) it cuts the Arabic-only parts out of a recording (e.g. `surah_110.wav`, which also holds the English voice), joins them into one repeat of the whole surah, loops it `count` times with the gap, and renders the verses (active one glows), a counter ring, an animated scene and slow camera moves. Example: `public/zikr/nasr.json`. Raw renders are large (~190 MB for 5 min); re-encode with `ffmpeg -crf 30 -maxrate 3500k` before sharing. ~4 min of render per minute of video.
