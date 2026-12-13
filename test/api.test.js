import { describe, it, expect, vi } from 'vitest';
import { handle } from '../server/api.js';
import { ProviderError } from '../server/providers.js';

// minimal fake req/res: req is async-iterable over the body
function call(method, url, { headers = {}, body, ct = 'application/json' } = {}, translate = vi.fn()) {
  const raw = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  const req = { method, url, headers: { ...(raw && ct ? { 'content-type': ct } : {}), ...headers }, async *[Symbol.asyncIterator]() { if (raw) yield raw; } };
  return new Promise(resolve => {
    const res = { setHeader() {}, end(s) { resolve({ status: res.statusCode, json: s ? JSON.parse(s) : null }); } };
    handle(req, res, translate);
  });
}

describe('origin guard', () => {
  it('403 for a foreign origin', async () => {
    const r = await call('GET', '/api/health', { headers: { origin: 'https://evil.example' } });
    expect(r.status).toBe(403);
    expect(r.json.error).toBe('origin');
    expect(r.json.message).toMatch(/[ก-๙]/);
  });
  it('403 even for lookalike localhost origins', async () => {
    expect((await call('GET', '/api/health', { headers: { origin: 'http://localhost:5188.evil.com' } })).status).toBe(403);
    expect((await call('GET', '/api/health', { headers: { origin: 'http://localhost:3000' } })).status).toBe(403);
  });
  it('allows the app origin, chrome-extension and no origin', async () => {
    for (const origin of ['http://localhost:5188', 'chrome-extension://abcdef', undefined]) {
      expect((await call('GET', '/api/health', { headers: origin ? { origin } : {} })).status).toBe(200);
    }
  });
});

describe('/api/health', () => {
  it('200 {ok:true}; 405 for POST', async () => {
    expect(await call('GET', '/api/health')).toEqual({ status: 200, json: { ok: true } });
    expect((await call('POST', '/api/health')).status).toBe(405);
  });
});

describe('/api/translations', () => {
  const ok = vi.fn(async lines => ({ text: JSON.stringify({ th: lines.map(l => `th:${l}`) }), truncated: false }));

  it('happy path keeps length and order', async () => {
    const r = await call('POST', '/api/translations', { body: { lines: ['a', 'b'] } }, ok);
    expect(r).toEqual({ status: 200, json: { th: ['th:a', 'th:b'] } });
    expect(ok).toHaveBeenCalledWith(['a', 'b']);
  });
  it('415 when not JSON', async () => {
    expect((await call('POST', '/api/translations', { body: 'lines=a', ct: 'text/plain' }, ok)).status).toBe(415);
  });
  it.each([
    ['0 lines', []],
    ['41 lines', Array(41).fill('x')],
    ['301-char line', ['x'.repeat(301)]],
    ['non-string', ['ok', 5]],
    ['not an array', 'hello'],
  ])('400 for %s', async (_, lines) => {
    expect((await call('POST', '/api/translations', { body: { lines } }, ok)).status).toBe(400);
  });
  it('400 for broken JSON and 400 for oversize body', async () => {
    expect((await call('POST', '/api/translations', { body: '{nope' }, ok)).status).toBe(400);
    expect((await call('POST', '/api/translations', { body: { lines: ['x'], pad: 'y'.repeat(21_000) } }, ok)).status).toBe(400);
  });
  it('accepts exactly 40 lines of 300 chars', async () => {
    const t = vi.fn(async l => ({ text: JSON.stringify({ th: l.map(() => 'ก') }) }));
    expect((await call('POST', '/api/translations', { body: { lines: Array(40).fill('x'.repeat(300)) } }, t)).status).toBe(200);
  });
  it('502 bad_reply on length mismatch or unparsable reply', async () => {
    const short = async () => ({ text: '{"th":["only one"]}' });
    const r = await call('POST', '/api/translations', { body: { lines: ['a', 'b'] } }, short);
    expect(r.status).toBe(502);
    expect(r.json.error).toBe('bad_reply');
    const junk = async () => ({ text: '{"th":', truncated: true });
    expect((await call('POST', '/api/translations', { body: { lines: ['a'] } }, junk)).json.error).toBe('bad_reply');
  });
  it('503 no_key from the provider', async () => {
    const nokey = async () => { throw new ProviderError(503, 'no_key', 'ยังไม่ได้ตั้งค่า key'); };
    const r = await call('POST', '/api/translations', { body: { lines: ['a'] } }, nokey);
    expect(r).toEqual({ status: 503, json: { error: 'no_key', message: 'ยังไม่ได้ตั้งค่า key' } });
  });
  it('502 ai_error on unexpected failure', async () => {
    const boom = async () => { throw new Error('x'); };
    expect((await call('POST', '/api/translations', { body: { lines: ['a'] } }, boom)).json.error).toBe('ai_error');
  });
  it('405 for GET', async () => {
    expect((await call('GET', '/api/translations')).status).toBe(405);
  });
});
