// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../server/standalone.js';

let server, base;
beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sb-'));
  const root = join(dir, 'dist');
  mkdirSync(root);
  writeFileSync(join(root, 'index.html'), '<!doctype html>hi');
  writeFileSync(join(dir, 'secret.txt'), 'no');
  server = await startServer(root, 0);
  base = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => server.close());

describe('standalone server', () => {
  it('serves index.html at /', async () => {
    const r = await fetch(base + '/');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toMatch(/text\/html/);
  });
  it('never serves files outside dist', async () => {
    for (const p of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt']) expect((await fetch(base + p)).status).not.toBe(200);
  });
  it('answers the API and its origin guard', async () => {
    expect((await fetch(base + '/api/health')).status).toBe(200);
    expect((await fetch(base + '/api/health', { headers: { origin: 'https://evil.example' } })).status).toBe(403);
  });
  it('rejects writes to static files', async () => {
    expect((await fetch(base + '/', { method: 'POST' })).status).toBe(405);
  });
});
