// Builds the unpacked extension into extension/dist: npm run build:ext, then Chrome > Extensions > Load unpacked > extension/dist
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';

const out = 'extension/dist';
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/icons`, { recursive: true });
// content scripts cannot be ES modules, so every entry is bundled to a plain script
await build({
  entryPoints: { bridge: 'extension/src/bridge-main.js', popup: 'extension/src/popup-main.js', sw: 'extension/src/sw.js',
    youtube: 'extension/src/content-youtube.js', netflix: 'extension/src/content-netflix.js',
    'yt-main': 'extension/src/yt-main.js', disney: 'extension/src/content-disney.js', hbo: 'extension/src/content-hbo.js' },
  // the app's word list is imported with Vite's ?raw; esbuild needs to be told it is text
  plugins: [{ name: 'raw', setup(b) {
    b.onResolve({ filter: /\?raw$/ }, a => ({ path: new URL(a.path.replace(/\?raw$/, ''), `file://${a.resolveDir}/`).pathname, namespace: 'raw' }));
    b.onLoad({ filter: /.*/, namespace: 'raw' }, a => ({ contents: readFileSync(a.path, 'utf8'), loader: 'text' }));
  } }],
  loader: { '.woff2': 'binary' }, bundle: true, format: 'iife', target: 'chrome120', outdir: out, logLevel: 'warning',
});
cpSync('extension/manifest.json', `${out}/manifest.json`);
for (const f of ['popup.html', 'popup.css']) cpSync(`extension/src/${f}`, `${out}/${f}`);
mkdirSync(`${out}/fonts`, { recursive: true });
for (const f of ['ibm-plex-sans-thai-thai-400-normal', 'ibm-plex-sans-thai-thai-600-normal', 'ibm-plex-sans-thai-latin-400-normal', 'ibm-plex-sans-thai-latin-600-normal']) cpSync(`node_modules/@fontsource/ibm-plex-sans-thai/files/${f}.woff2`, `${out}/fonts/${f.replace('ibm-plex-sans-thai-', 'plex-')}.woff2`);
cpSync('public/fonts/silver-latin.woff2', `${out}/fonts/silver-latin.woff2`);
for (const f of ['icon-192.png', 'icon-512.png']) cpSync(`public/icons/${f}`, `${out}/icons/${f}`);
console.log('built', out);
// The app serves this zip at /subbricks-extension.zip (public/ is copied into the production build).
// shortcut: uses the system `zip` (macOS/Linux), Windows needs Git Bash or WSL; swap for a node zip lib if that matters.
import { execFileSync } from 'node:child_process';
rmSync('public/subbricks-extension.zip', { force: true });
execFileSync('zip', ['-qr', '../../public/subbricks-extension.zip', '.'], { cwd: out });
console.log('zipped public/subbricks-extension.zip');
