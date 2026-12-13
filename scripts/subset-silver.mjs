// Silver (CC BY 4.0, Poppy Works) is 3.7 MB; the app uses it only for Latin, digits and a few marks (Thai is Plex).
// Run once: node scripts/subset-silver.mjs  (needs design/assets/Silver.ttf, which is gitignored)
import { readFile, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

let text = '’‘“”–—…·×→←↑↓★♪';
for (let c = 0x20; c <= 0x7e; c++) text += String.fromCharCode(c);
const out = await subsetFont(await readFile('design/assets/Silver.ttf'), text, { targetFormat: 'woff2' });
await writeFile('public/fonts/silver-latin.woff2', out);
console.log('public/fonts/silver-latin.woff2', out.length, 'bytes');
