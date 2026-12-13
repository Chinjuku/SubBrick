import { describe, it, expect } from 'vitest';
import { sourceOf } from '../src/sources.js';

describe('sourceOf: one shape for #8 and SubBricks card sources', () => {
  it('fills site and videoId for a #8 YouTube card', () => {
    const card = { word: 'x', source: { title: 'TED', url: 'https://youtu.be/dQw4w9WgXcQ?t=42', t: 42.5 } };
    expect(sourceOf(card)).toEqual({ title: 'TED', url: 'https://youtu.be/dQw4w9WgXcQ?t=42', t: 42.5, site: 'youtube', videoId: 'dQw4w9WgXcQ' });
  });

  it('leaves a source that already names its site untouched', () => {
    const src = { title: 'Show S1:E2', t: 741, end: 744, site: 'netflix' };
    expect(sourceOf({ word: 'x', source: src })).toEqual({ title: 'Show S1:E2', t: 741, end: 744, site: 'netflix' });
  });

  it('gives no site to a link that is not a YouTube video', () => {
    expect(sourceOf({ word: 'x', source: { title: 'x', url: 'https://example.com/v', t: 1 } })).toEqual({ title: 'x', url: 'https://example.com/v', t: 1 });
    expect(sourceOf({ word: 'x', source: { title: 'x', url: 'https://youtu.be/ID?t=463', t: 463 } }).site).toBeUndefined();
  });

  it('returns null for a card without a source', () => {
    expect(sourceOf({ word: 'x' })).toBeNull();
  });
});
