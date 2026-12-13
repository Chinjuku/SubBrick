import { describe, it, expect } from 'vitest';
import { wordMark } from '../extension/src/marks.js';

const ranks = new Map([['the', 1], ['study', 4000], ['heads', 900], ['procrastinate', 9000]]);
const snap = { deck: ['brick'], known: ['heads'], levels: ['hard', 'rare'] };

describe('wordMark', () => {
  it('dims deck and known words', () => {
    expect(wordMark('brick', snap, ranks)).toBe('deck');
    expect(wordMark('heads', snap, ranks)).toBe('known');
  });
  it('highlights words at the chosen levels only', () => {
    expect(wordMark('procrastinate', snap, ranks)).toBe('level'); // hard
    expect(wordMark('zyzzyva', snap, ranks)).toBe('level'); // rare
    expect(wordMark('studying', snap, ranks)).toBe(''); // mid, not chosen
    expect(wordMark('the', snap, ranks)).toBe('');
  });
  it('uses every level when there is no snapshot yet', () => {
    expect(wordMark('studying', undefined, ranks)).toBe('level');
  });
});
