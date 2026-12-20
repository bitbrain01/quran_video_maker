// Usage: npm run render -- 113   (or: node scripts/render.mjs surah_113 [background.jpg])
// Renders public/surah_<n>.json + public/surah_<n>.wav to out/surah_<n>.mp4
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';

const arg = process.argv[2];
if (!arg) { console.error('Usage: npm run render -- <surah number | base filename> [backgroundImage]'); process.exit(1); }
const base = /^\d+$/.test(arg) ? `surah_${arg}` : arg.replace(/\.(json|wav)$/, '');
const bg = process.argv[3] ?? '';
for (const f of [`${base}.json`, `${base}.wav`]) {
  if (!existsSync(`public/${f}`)) { console.error(`Missing public/${f}`); process.exit(1); }
}
const props = JSON.stringify({dataFile: `${base}.json`, audioFile: `${base}.wav`, backgroundImage: bg, fadeSeconds: 0.4});
execFileSync('npx', ['remotion', 'render', 'src/index.ts', 'Surah', `out/${base}.mp4`, `--props=${props}`], {stdio: 'inherit'});
