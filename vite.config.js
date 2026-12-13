import { defineConfig, loadEnv } from 'vite';
import { readdirSync } from 'node:fs';
import { apiPlugin } from './server/api.js';

// Lists the built files and public files for public/sw.js to cache on install, so review opens offline.
const precache = () => ({
  name: 'precache-list',
  apply: 'build',
  generateBundle(_, bundle) {
    const pub = dir => readdirSync('public/' + dir).filter(f => !f.endsWith('.md')).map(f => `/${dir}/${f}`);
    const files = [...Object.keys(bundle).filter(f => f !== 'index.html').map(f => '/' + f), ...pub('fonts'), ...pub('icons'), '/manifest.webmanifest'];
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify({ v: Date.now(), files }) });
  },
});

export default defineConfig(({ mode }) => {
  // Load only ANTHROPIC_*/GEMINI_*/AI_* from .env into the server process; never exposed to the browser (no VITE_ prefix)
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ['ANTHROPIC_', 'GEMINI_', 'AI_']))) if (v) process.env[k] = v;
  // localStorage belongs to one origin: the user's cards live at localhost:5188, so dev and preview never move ports
  const port = { port: 5188, strictPort: true };
  return { plugins: [apiPlugin(), precache()], server: port, preview: port };
});
