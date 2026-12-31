# Quran Video Maker — project notes (read first)

Owner's channel: **Quranic Tales** (@QuranicTales4U, ~4.4K subs). Goal: reusable Remotion (React + TypeScript) generator that turns a recitation audio + timing JSON into polished YouTube videos (landscape 1920x1080) and Shorts/Reels (vertical 1080x1920). Translation: Ali Quli Qarai (text only on screen). Say "Bismillah" (the user corrected "Basmala").

## Layout
- `public/` — inputs: `surah_<n>.json` + `surah_<n>.wav`, `Amiri-Regular.ttf`, `logo.png` (Quranic Tales logo: deep green `#0c2e29`, amber gold `#FFB600`, white), `mushaf/page-001..604.json` (15-line Madani layout, per-word text + verse locations; source github.com/zonetecde/mushaf-layout, licence unchecked) and `mushaf/index.json`, `youtube/` (title/description/tags kit + SRT per surah).
- `src/Reader.tsx` — **main composition** (verse-by-verse web reader, 3D window, camera). `src/styles.ts` — style registry. `src/Surah.tsx` (plain slides) and `src/Mushaf.tsx` (mushaf page + PiP close-up) are older layouts, still work.
- `scripts/render.mjs`, `scripts/build-mushaf-index.mjs`; `out/` — rendered videos.

## Render
`npm run render -- <n> --reader [--style=<id>] [--format=vertical] [--frames=a-b]` → `out/surah_<n>_reader[_<style>][_vertical][_preview].mp4`. Default style `quranic-night`. `--frames=240-780` = quick 18 s preview (previews are git-ignored). ~4-5 min per 55 s video here; run long renders in the background and poll.
Remotion config forces `yuv420p`/bt709 (earlier `yuvj420p` files would not open on the user's device).

## Styles (src/styles.ts)
`quranic-night` **LOCKED** (do not edit; copy to make a new style), `sand-dawn`, `emerald-glass`, `cinema-minimal`. A style = colours + window look + per-verse 3D camera poses (orbit/roll/dolly), rack focus, parallax. Vertical format reduces zoom/3D amount and keeps the progress bar clear of the Shorts UI.

## Timing JSON format
`{surahNumber, surahName, surahNameArabic, totalDuration, slides:[{label, verseNumber, arabic, english, startTime, endTime}]}`. A slide labelled "Bismillah" (no verse number) is its own gold card; older JSON with the Bismillah merged into verse 1 also works.

## Hard-won lessons
- Sync bugs come from the **timing JSON**, not the code. Surah 113's first JSON was one verse early because the audio has a lead-in (isti'adha/Bismillah). Always compare boundaries against real pauses: `ffmpeg -i x.wav -af silencedetect=noise=-35dB:d=0.35 -f null -`, then confirm with the user's ears. The user's "exact pack" zips (e.g. `surah_110_exact_pack.zip`) include correct timings, SRT, and a YouTube kit.
- Network in the cloud session blocks youtube.com, quran.com, tanzil.net; GitHub/npm are fine. Channel research was done with the vidIQ tools (public data only; ~10 credits for an audit).
- Channel audit takeaways: reach is scattered; best long videos are "x100" repetition recitations (~1.4K views) and best Short an occasion Short (840); breakout recitation Shorts in the niche use "Beautiful Quran Recitation / Heart Touching" style titles (e.g. "3 Quls" compilation). Idea queued: a "3 Quls" video (112, 113, 114).
- Deliver videos to the user with `SendUserFile` (they can't browse the container); also commit renders and push to `claude/serene-galileo-3f4xn4`. Do not open a PR unless asked.

## Rendered so far
Surah 110 (new 55.5 s pack): reader quranic-night, emerald-glass, cinema-minimal, emerald-glass vertical (+ `_compat` copy). Surah 113: reader quranic-night (older black-background render), plus older slides and mushaf videos.

## Planned / open
- **Full juz (~30 min, double-speed recitation, translation text only).** Needs: verse-level timestamps for the whole juz (pause detection is unreliable at 2x), Qarai translation text file for those verses, multi-surah JSON (per-slide surah, surah headers + Bismillah), windowed rendering (draw only verses near the active one; measure heights once), chunked rendering + ffmpeg concat (~54,000 frames), shorter camera moves, YouTube chapter timestamps per surah.
- Vertical Shorts for other surahs; end card; thumbnail; per-surah YouTube kit.
- User wants more style sets later; add them in `src/styles.ts`.

## Planned: "x100 repetition" videos (the user's best-performing format)
Short surah / ayah / dua recited 100 times. Only the tilawat audio, Arabic on screen (Amiri, no translation), a counter ("37 / 100", ring or bead row), and a calm matching background.
- Input: one clean clip of the passage; loop it 100x with an adjustable gap (ffmpeg concat) so the counter changes exactly on each repeat. If the user supplies a finished 100x file, detect repeat boundaries from pauses and verify.
- Background: procedural animated scenes inside the project (clouds, night sky, light rays, water ripples, particles); real nature footage only if the user uploads clips they own or that are royalty-free (stock sites are blocked here). vidIQ video generation costs credits: only on request.
- Use the style system in `src/styles.ts`; render long videos in chunks + ffmpeg concat (shared with the juz plan). Optional vertical Shorts cut (e.g. 10 repeats).
- BUILT (first version): `npm run zikr -- <name> --count=100` (see README); config in public/zikr/<name>.json. Not yet built: alternate backgrounds, chunked rendering for 1000x. Open questions for the user: first passage and its recording, gap length, background choice, counter style. Suggested test: Surah Ikhlas.

## Three video formats (user's definition, corrected)
1. **Surah-wise Reader (BUILT):** audio has BOTH Arabic tilawat and English translation voice per verse; screen shows Arabic + English text. Each verse's time window must cover both voices.
2. **Juz-wise (PLANNED):** ~30 min per juz, Arabic tilawat only at ~2x speed, English translation as TEXT only (no English voice).
3. **Repetition videos x100 / x200 / x1000 (PLANNED):** short surahs, ayahs, duas; Arabic tilawat only, counter, animated nature-style background, translation as text only (optional per video). 1000x is hours long: render in chunks, confirm platform length limits with the user.
