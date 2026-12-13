import { describe, it, expect } from 'vitest';
import { scoreShadow } from '../src/shadow.js';

describe('scoreShadow', () => {
  it('scores matched words in order, ignoring case and punctuation', () => {
    const r = scoreShadow("Don't stop me now!", 'dont stop NOW');
    expect(r.words.map(w => w.ok)).toEqual([true, true, false, true]);
    expect(r.words.map(w => w.text)).toEqual(["Don't", 'stop', 'me', 'now']);
    expect(r.score).toBe(75);
  });
  it('perfect and empty', () => {
    expect(scoreShadow('Hello, world.', 'hello world').score).toBe(100);
    expect(scoreShadow('', 'anything')).toEqual({ words: [], score: 0 });
    expect(scoreShadow('hi there', '').score).toBe(0);
  });
  it('requires order', () => {
    expect(scoreShadow('a b c', 'c b a').score).toBe(33);
  });
});
