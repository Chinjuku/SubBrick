// A small server for the desktop app: serves the built app (dist/) and the /api/* routes on localhost:5188,
// without Vite. `npm start` keeps using `vite preview`; this is for the packaged app (and `node server/standalone.js`).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, sep } from 'node:path';
import { handle } from './api.js';

export const PORT = 5188;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.zip': 'application/zip', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

async function serveFile(root, req, res) {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  if (!file.startsWith(root + sep)) { res.statusCode = 403; return res.end(); }
  try {
    if (!(await stat(file)).isFile()) throw new Error('dir');
    res.setHeader('Content-Type', TYPES[extname(file)] || 'application/octet-stream');
    // index.html and the service worker must stay fresh; hashed assets can be cached
    if (path === '/index.html' || path === '/sw.js') res.setHeader('Cache-Control', 'no-cache');
    res.end(await readFile(file));
  } catch {
    res.statusCode = 404;
    res.end('not found');
  }
}

// Resolves with the server once it listens; rejects with EADDRINUSE when port 5188 is taken.
export function startServer(root, port = PORT) {
  const server = createServer((req, res) => {
    if (req.url.startsWith('/api/')) return handle(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; return res.end(); }
    return serveFile(root, req, res);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    // 127.0.0.1 only: nothing on the network can reach it
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = normalize(join(import.meta.dirname, '..', 'dist'));
  startServer(root).then(() => console.log(`SubBricks: http://localhost:${PORT}`));
}
