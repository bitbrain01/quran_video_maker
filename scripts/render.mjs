// Usage: npm run render -- 113 [background.jpg]            -> out/surah_113.mp4        (slides layout)
//        npm run render -- 113 --reader [--style=sand-dawn|emerald-glass|cinema-minimal] [--format=vertical] [--frames=0-359] [background.jpg]  -> out/surah_113_reader.mp4 (verse-by-verse web reader, recommended)
//        npm run render -- 113 --mushaf [background.jpg]  -> out/surah_113_mushaf.mp4 (page + close-up camera)
// Renders public/surah_<n>.json + public/surah_<n>.wav to out/surah_<n>.mp4
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const mushaf = process.argv.includes('--mushaf');
const reader = process.argv.includes('--reader');
const flag = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? '').split('=')[1];
const style = flag('style') ?? 'quranic-night';
const frames = flag('frames');
const vertical = flag('format') === 'vertical';
const arg = args[0];
if (!arg) { console.error('Usage: npm run render -- <surah number | base filename> [backgroundImage]'); process.exit(1); }
const base = /^\d+$/.test(arg) ? `surah_${arg}` : arg.replace(/\.(json|wav)$/, '');
const bg = args[1] ?? '';
for (const f of [`${base}.json`, `${base}.wav`]) {
  if (!existsSync(`public/${f}`)) { console.error(`Missing public/${f}`); process.exit(1); }
}
const props = JSON.stringify({dataFile: `${base}.json`, audioFile: `${base}.wav`, backgroundImage: bg, style, fadeSeconds: 0.4});
execFileSync('npx', ['remotion', 'render', 'src/index.ts', reader ? (vertical ? 'ReaderVertical' : 'Reader') : mushaf ? 'Mushaf' : 'Surah', `out/${base}${reader ? '_reader' : mushaf ? '_mushaf' : ''}${reader && style !== 'quranic-night' ? '_' + style : ''}${reader && vertical ? '_vertical' : ''}${frames ? '_preview' : ''}.mp4`, `--props=${props}`, ...(frames ? [`--frames=${frames}`] : [])], {stdio: 'inherit'});
