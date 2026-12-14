import { describe, it, expect } from 'vitest';
import { makeSmoother } from '../extension/src/cues.js';

describe('subtitle smoother', () => {
  it('keeps the last line through a short gap between cues', () => {
    const s = makeSmoother({ linger: 800 });
    expect(s(['Hello there.'], 0)).toEqual(['Hello there.']);
    expect(s([], 250)).toBeNull();
    expect(s([], 750)).toBeNull();
    expect(s(['General Kenobi.'], 1000)).toEqual(['General Kenobi.']); // swaps at once, no blank in between
  });
  it('hides after a long silence, and only once', () => {
    const s = makeSmoother({ linger: 800 });
    s(['Hi.'], 0);
    expect(s([], 100)).toBeNull();
    expect(s([], 950)).toEqual([]);
    expect(s([], 1200)).toBeNull();
  });
  it('ignores repeats of the same lines', () => {
    const s = makeSmoother();
    s(['a', 'b'], 0);
    expect(s(['a', 'b'], 250)).toBeNull();
    expect(s(['a', 'b', 'c'], 500)).toEqual(['a', 'b', 'c']);
  });
  it('a new gap restarts the linger clock', () => {
    const s = makeSmoother({ linger: 800 });
    s(['one'], 0);
    s([], 100);
    s(['two'], 500);
    expect(s([], 600)).toBeNull();
    expect(s([], 1300)).toBeNull(); // only 700 ms into this gap
    expect(s([], 1450)).toEqual([]);
  });
});
