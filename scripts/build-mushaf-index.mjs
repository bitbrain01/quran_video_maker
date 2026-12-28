// Builds public/mushaf/index.json: "surah:verse" -> first page it appears on.
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
const idx = {};
for (const f of readdirSync('public/mushaf').filter((f) => /^page-\d+\.json$/.test(f)).sort()) {
  const page = JSON.parse(readFileSync(`public/mushaf/${f}`, 'utf8'));
  for (const line of page.lines) {
    for (const w of line.words ?? []) {
      const [s, v] = w.location.split(':');
      idx[`${+s}:${+v}`] ??= page.page;
    }
  }
}
writeFileSync('public/mushaf/index.json', JSON.stringify(idx));
console.log('verses indexed:', Object.keys(idx).length);
