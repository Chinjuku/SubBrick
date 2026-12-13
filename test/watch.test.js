import { describe, expect, it } from 'vitest';
import { pruneTr } from '../src/watch.js';

describe('pruneTr', () => {
  const mk = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [`v${i}`, { d: `2026-01-${String(i + 1).padStart(2, '0')}`, th: {} }]));
  it('keeps everything up to the limit', () => expect(Object.keys(pruneTr(mk(10)))).toHaveLength(10));
  it('drops the oldest videos by d beyond 10', () => {
    const out = pruneTr(mk(12));
    expect(Object.keys(out)).toHaveLength(10);
    expect(out.v0).toBeUndefined();
    expect(out.v1).toBeUndefined();
    expect(out.v11).toBeDefined();
  });
});
