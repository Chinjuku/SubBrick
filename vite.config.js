import { defineConfig, loadEnv } from 'vite';
import { apiPlugin } from './server/api.js';

export default defineConfig(({ mode }) => {
  // Load only ANTHROPIC_* from .env into the server process; never exposed to the browser (no VITE_ prefix)
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), 'ANTHROPIC_'))) if (v) process.env[k] = v;
  return { plugins: [apiPlugin()] };
});
