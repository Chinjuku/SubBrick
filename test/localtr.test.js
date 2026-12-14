import { describe, it, expect, vi } from 'vitest';
import { makeLocal } from '../extension/src/localtr.js';

const fake = (status, out = 'สวัสดี') => ({
  availability: vi.fn(async () => status),
  create: vi.fn(async () => ({ translate: async s => `${out}:${s}` })),
});

describe('local translator', () => {
  it('returns null when the browser has no Translator', async () => {
    expect(await makeLocal(undefined).translate('hi')).toBeNull();
  });
  it('translates when the model is already installed, creating it once', async () => {
    const T = fake('available');
    const l = makeLocal(T);
    expect(await l.translate('a')).toBe('สวัสดี:a');
    await l.translate('b');
    expect(T.create).toHaveBeenCalledTimes(1);
    expect(T.create).toHaveBeenCalledWith({ sourceLanguage: 'en', targetLanguage: 'th' });
  });
  it('does not start a download without a click, but warm() does', async () => {
    const T = fake('downloadable');
    const l = makeLocal(T);
    expect(await l.translate('a')).toBeNull();
    expect(T.create).not.toHaveBeenCalled();
    await l.warm();
    expect(T.create).toHaveBeenCalledTimes(1);
    expect(await l.translate('a')).toBe('สวัสดี:a');
  });
  it('gives up when the browser never answers', async () => {
    const T = { availability: () => new Promise(() => {}), create: vi.fn() };
    expect(await makeLocal(T, 20).translate('a')).toBeNull();
  });
  it('gives up quietly when unavailable or when create throws', async () => {
    expect(await makeLocal(fake('unavailable')).translate('a')).toBeNull();
    const T = fake('available'); T.create.mockRejectedValue(new Error('x'));
    expect(await makeLocal(T).translate('a')).toBeNull();
  });
});
