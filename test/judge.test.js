import { describe, it, expect, vi } from 'vitest';
import { judge } from '../server/api.js';
import { ProviderError } from '../server/providers.js';

function call(body, ask) {
  const raw = JSON.stringify(body);
  const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield raw; } };
  return new Promise(resolve => {
    const res = { setHeader() {}, end(s) { resolve({ status: res.statusCode, json: JSON.parse(s) }); } };
    judge(req, res, ask);
  });
}

describe('/api/judge', () => {
  it('returns ok per word, only for words that were asked', async () => {
    const ask = vi.fn(async () => ({ text: JSON.stringify({ items: [{ word: 'Panic', ok: true }, { word: 'thesis', ok: false }, { word: 'extra', ok: true }] }) }));
    const r = await call({ items: [{ word: 'panic', answer: 'ตกใจ' }, { word: 'thesis', answer: 'แมว' }] }, ask);
    expect(r).toEqual({ status: 200, json: { ok: { panic: true, thesis: false } } });
    expect(ask).toHaveBeenCalledWith([{ word: 'panic', answer: 'ตกใจ' }, { word: 'thesis', answer: 'แมว' }]);
  });
  it('rejects bad input without calling the AI', async () => {
    const ask = vi.fn();
    for (const items of [[], 'x', [{ word: 'a' }], [{ word: 'a', answer: 'x'.repeat(101) }], Array.from({ length: 51 }, () => ({ word: 'a', answer: 'b' }))]) {
      expect((await call({ items }, ask)).status).toBe(400);
    }
    expect(ask).not.toHaveBeenCalled();
  });
  it('passes provider errors through (no key -> 503)', async () => {
    const r = await call({ items: [{ word: 'a', answer: 'b' }] }, async () => { throw new ProviderError(503, 'no_key', 'ไม่มี key'); });
    expect(r).toMatchObject({ status: 503, json: { error: 'no_key' } });
  });
  it('502 on a reply that is not the expected JSON', async () => {
    expect((await call({ items: [{ word: 'a', answer: 'b' }] }, async () => ({ text: 'nope' }))).status).toBe(502);
  });
});
