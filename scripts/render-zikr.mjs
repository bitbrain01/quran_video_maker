// Usage: npm run zikr -- <name> [--count=100] [--scene=night-sky|mountain-lake|dawn-clouds] [--style=emerald-glass]
//        [--format=vertical] [--translation=off] [--bismillah=on|off] [--frames=a-b]
// <name> = public/zikr/<name>.json  (see nasr.json). Either:
//   {title, source:"surah_110.wav", verses:[{arabic, english, from, to, bismillah?}], verseGapSeconds, gapSeconds}  -> Arabic parts are cut out of `source` and joined
//   {title, clipFile:"x.wav", verses:[{arabic, english}], gapSeconds}  -> one ready-made clip of the whole passage
import {execFileSync} from 'node:child_process';
import {readFileSync, mkdirSync} from 'node:fs';
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) ?? `=${d ?? ''}`).split('=')[1];
if (!name) { console.error('usage: npm run zikr -- <name> [--count=100] [--scene=..] [--style=..] [--format=vertical] [--translation=off] [--bismillah=on] [--frames=a-b]'); process.exit(1); }
const cfg = JSON.parse(readFileSync(`public/zikr/${name}.json`, 'utf8'));
const count = Number(flag('count', 100)), style = flag('style', 'emerald-glass'), scene = flag('scene', 'mountain-lake');
const vertical = flag('format') === 'vertical', frames = flag('frames');
const gap = Number(cfg.gapSeconds ?? 1.4), vgap = Number(cfg.verseGapSeconds ?? 0.55), lead = 1.2, tail = 2.5;
const withBis = flag('bismillah', cfg.includeBismillah ? 'on' : 'off') === 'on';
const noEn = flag('translation') === 'off';
const run = (cmd, a) => execFileSync(cmd, a, {stdio: ['ignore', 'pipe', 'inherit']}).toString().trim();
mkdirSync('public/zikr/_build', {recursive: true});
const B = 'public/zikr/_build';
let clip, segments = [], clipSeconds;
if (cfg.source) {
  const vs = cfg.verses.filter((v) => withBis || !v.bismillah);
  const parts = vs.map((v, i) => `[0:a]atrim=start=${v.from}:end=${v.to},asetpts=PTS-STARTPTS,afade=t=in:d=0.05,afade=t=out:st=${(v.to - v.from - 0.15).toFixed(3)}:d=0.15${i < vs.length - 1 ? `,apad=pad_dur=${vgap}` : ''}[a${i}]`);
  const fc = `${parts.join(';')};${vs.map((_, i) => `[a${i}]`).join('')}concat=n=${vs.length}:v=0:a=1[o]`;
  clip = `${B}/${name}_clip.wav`;
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', `public/${cfg.source}`, '-filter_complex', fc, '-map', '[o]', '-ac', '1', clip]);
  let at = 0;
  segments = vs.map((v) => { const d = v.to - v.from, s = {arabic: v.arabic, english: noEn ? '' : v.english, start: +at.toFixed(3), end: +(at + d).toFixed(3), label: v.label}; at += d + vgap; return s; });
} else {
  clip = `public/zikr/${cfg.clipFile}`;
  const d = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip]));
  segments = [{arabic: cfg.verses[0].arabic, english: noEn ? '' : cfg.verses[0].english, start: 0, end: d}];
}
clipSeconds = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip]));
const rate = run('ffprobe', ['-v', 'error', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', clip]).split('\n')[0];
const cycle = `${B}/${name}_cycle.wav`, looped = `${B}/${name}_x${count}.wav`;
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', clip, '-af', `apad=pad_dur=${gap}`, '-ac', '1', '-ar', rate, cycle]);
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', String(lead), '-i', `anullsrc=r=${rate}:cl=mono`, '-stream_loop', String(count - 1), '-i', cycle, '-filter_complex', '[0][1]concat=n=2:v=0:a=1', looped]);
const props = JSON.stringify({audioFile: `zikr/_build/${name}_x${count}.wav`, segments, title: cfg.title, count, clipSeconds, gapSeconds: gap, leadSeconds: lead, tailSeconds: tail, style, scene});
mkdirSync('out', {recursive: true});
const out = `out/zikr_${name}_x${count}_${scene}_${style}${vertical ? '_vertical' : ''}${frames ? '_preview' : ''}.mp4`;
execFileSync('npx', ['remotion', 'render', 'src/index.ts', vertical ? 'ZikrVertical' : 'Zikr', out, `--props=${props}`, ...(frames ? [`--frames=${frames}`] : [])], {stdio: 'inherit'});
console.log('wrote', out);
