import { describe, it, expect, vi, afterEach } from 'vitest';
import { pickProvider, fillMeanings, ProviderError, GEMINI_MODEL_DEFAULT } from '../server/providers.js';

describe('pickProvider', () => {
  it.each([
    [{}, 'claude'],
    [{ ANTHROPIC_API_KEY: 'a' }, 'claude'],
    [{ GEMINI_API_KEY: 'g' }, 'gemini'],
    [{ ANTHROPIC_API_KEY: 'a', GEMINI_API_KEY: 'g' }, 'claude'],
    [{ ANTHROPIC_API_KEY: 'a', GEMINI_API_KEY: 'g', AI_PROVIDER: 'Gemini' }, 'gemini'],
    [{ GEMINI_API_KEY: 'g', AI_PROVIDER: 'claude' }, 'claude'],
    [{ GEMINI_API_KEY: 'g', AI_PROVIDER: 'nonsense' }, 'gemini'],
  ])('%j -> %s', (env, want) => expect(pickProvider(env)).toBe(want));
});

describe('gemini provider', () => {
  afterEach(() => vi.unstubAllGlobals());
  const env = { AI_PROVIDER: 'gemini', GEMINI_API_KEY: 'SECRET' };
  const reply = (status, body) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

  it('sends the key in a header only, with the default model and a JSON schema', async () => {
    const f = reply(200, { candidates: [{ content: { parts: [{ text: '{"items":[]}' }] }, finishReason: 'STOP' }] });
    vi.stubGlobal('fetch', f);
    expect(await fillMeanings('word | sentence', env)).toEqual({ text: '{"items":[]}', truncated: false });
    const [url, opt] = f.mock.calls[0];
    expect(url).toContain(`/models/${GEMINI_MODEL_DEFAULT}:generateContent`);
    expect(url).not.toContain('SECRET');
    expect(opt.headers['x-goog-api-key']).toBe('SECRET');
    expect(JSON.parse(opt.body).generationConfig.responseFormat.text.schema.type).toBe('object');
  });

  it('honours GEMINI_MODEL', async () => {
    const f = reply(200, { candidates: [{ content: { parts: [{ text: '{}' }] } }] });
    vi.stubGlobal('fetch', f);
    await fillMeanings('x', { ...env, GEMINI_MODEL: 'gemini-4-hydrogen' });
    expect(f.mock.calls[0][0]).toContain('/models/gemini-4-hydrogen:');
  });

  it('missing key -> 503 no_key without any request', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    await expect(fillMeanings('x', { AI_PROVIDER: 'gemini' })).rejects.toMatchObject({ http: 503, code: 'no_key' });
    expect(f).not.toHaveBeenCalled();
  });

  it.each([
    [400, { error: { message: 'API key not valid. Please pass a valid API key.' } }, 503, 'no_key'],
    [403, { error: { status: 'PERMISSION_DENIED' } }, 503, 'no_key'],
    [429, {}, 429, 'rate_limited'],
    [500, {}, 502, 'ai_error'],
    [400, { error: { message: 'bad schema' } }, 502, 'ai_error'],
  ])('HTTP %s -> %s %s', async (status, body, http, code) => {
    vi.stubGlobal('fetch', reply(status, body));
    const err = await fillMeanings('x', env, 1).catch(e => e);
    expect(err).toBeInstanceOf(ProviderError);
    expect({ http: err.http, code: err.code }).toEqual({ http, code });
  });

  it('retries a busy 503 and succeeds; gives up after 4 tries', async () => {
    const ok = { candidates: [{ content: { parts: [{ text: '{"items":[]}' }] } }] };
    const f = vi.fn().mockResolvedValueOnce(new Response('{}', { status: 503 })).mockResolvedValueOnce(new Response(JSON.stringify(ok), { status: 200 }));
    vi.stubGlobal('fetch', f);
    expect((await fillMeanings('x', env, 1)).text).toBe('{"items":[]}');
    expect(f).toHaveBeenCalledTimes(2);
    const g = vi.fn().mockImplementation(async () => new Response('{}', { status: 503 }));
    vi.stubGlobal('fetch', g);
    await expect(fillMeanings('x', env, 1)).rejects.toMatchObject({ http: 502, code: 'ai_error' });
    expect(g).toHaveBeenCalledTimes(4);
  });

  it('blocked prompt -> refused; MAX_TOKENS marked truncated', async () => {
    vi.stubGlobal('fetch', reply(200, { promptFeedback: { blockReason: 'SAFETY' } }));
    await expect(fillMeanings('x', env)).rejects.toMatchObject({ code: 'refused' });
    vi.stubGlobal('fetch', reply(200, { candidates: [{ content: { parts: [{ text: '{"it' }] }, finishReason: 'MAX_TOKENS' }] }));
    expect(await fillMeanings('x', env)).toMatchObject({ truncated: true });
  });
});

import { translateLines } from '../server/providers.js';

describe('claude request payloads', () => {
  const fake = text => ({ messages: { create: vi.fn().mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text }] }) } });
  const sent = c => c.messages.create.mock.calls[0][0];

  it('meanings: haiku 5.5, effort low, thinking disabled, schema has optional region/other', async () => {
    const c = fake('{"items":[]}');
    await fillMeanings('word | sentence', {}, 0, c);
    const body = sent(c);
    expect(body.model).toBe('claude-haiku-5-5');
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.output_config.effort).toBe('low');
    const item = body.output_config.format.schema.properties.items.items;
    expect(item.properties.region.enum).toEqual(['us', 'uk']);
    expect(item.properties.other.type).toBe('string');
    expect(item.required).toEqual(['word', 'meaning', 'pos']);
  });

  it('translations: same model/effort/thinking, schema {th: string[]}, lines in the prompt', async () => {
    const c = fake('{"th":["a"]}');
    expect(await translateLines(['Hello there'], {}, 0, c)).toEqual({ text: '{"th":["a"]}', truncated: false });
    const body = sent(c);
    expect(body.model).toBe('claude-haiku-5-5');
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.output_config.effort).toBe('low');
    expect(body.output_config.format.schema.properties.th).toEqual({ type: 'array', items: { type: 'string' } });
    expect(body.output_config.format.schema.required).toEqual(['th']);
    expect(body.messages[0].content).toContain('Hello there');
  });

  it('translations on gemini sends the th schema', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"th":[]}' }] } }] }), { status: 200 }));
    vi.stubGlobal('fetch', f);
    await translateLines(['x'], { AI_PROVIDER: 'gemini', GEMINI_API_KEY: 'k' });
    vi.unstubAllGlobals();
    expect(JSON.parse(f.mock.calls[0][1].body).generationConfig.responseFormat.text.schema.properties.th.type).toBe('array');
  });
});
