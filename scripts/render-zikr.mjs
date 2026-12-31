// Usage: npm run zikr -- <name> [--count=100] [--style=emerald-glass] [--format=vertical] [--translation=off] [--frames=a-b]
// <name> = public/zikr/<name>.json  {title, arabic, english, clipFile, gapSeconds}
import {execFileSync} from 'node:child_process';
import {readFileSync, mkdirSync} from 'node:fs';
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) ?? `=${d ?? ''}`).split('=')[1];
if (!name) { console.error('usage: npm run zikr -- <name> [--count=100] [--style=..] [--format=vertical] [--translation=off] [--frames=a-b]'); process.exit(1); }
const cfg = JSON.parse(readFileSync(`public/zikr/${name}.json`, 'utf8'));
const count = Number(flag('count', 100)), style = flag('style', 'emerald-glass'), vertical = flag('format') === 'vertical';
const frames = flag('frames'), gap = Number(cfg.gapSeconds ?? 1.2), lead = 1.2, tail = 2.5;
const probe = (f, e) => execFileSync('ffprobe', ['-v', 'error', '-show_entries', e, '-of', 'csv=p=0', f]).toString().trim();
const clip = `public/zikr/${cfg.clipFile}`;
const clipSeconds = Number(probe(clip, 'format=duration')), rate = probe(clip, 'stream=sample_rate').split('\n')[0];
mkdirSync('public/zikr/_build', {recursive: true});
const cycle = `public/zikr/_build/${name}_cycle.wav`, looped = `public/zikr/_build/${name}_x${count}.wav`;
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', clip, '-af', `apad=pad_dur=${gap}`, '-ac', '1', '-ar', rate, cycle]);
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-t', String(lead), '-i', `anullsrc=r=${rate}:cl=mono`, '-stream_loop', String(count - 1), '-i', cycle, '-filter_complex', '[0][1]concat=n=2:v=0:a=1', looped]);
const props = JSON.stringify({audioFile: `zikr/_build/${name}_x${count}.wav`, arabic: cfg.arabic, english: flag('translation') === 'off' ? '' : cfg.english, title: cfg.title, count, clipSeconds, gapSeconds: gap, leadSeconds: lead, tailSeconds: tail, style});
mkdirSync('out', {recursive: true});
const out = `out/zikr_${name}_x${count}_${style}${vertical ? '_vertical' : ''}${frames ? '_preview' : ''}.mp4`;
execFileSync('npx', ['remotion', 'render', 'src/index.ts', vertical ? 'ZikrVertical' : 'Zikr', out, `--props=${props}`, ...(frames ? [`--frames=${frames}`] : [])], {stdio: 'inherit'});
console.log('wrote', out);
