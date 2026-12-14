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

describe('wordMark with a level test result', () => {
  it('highlights words ranked beyond the estimated vocabulary', () => {
    const tested = { deck: [], known: [], levels: ['mid', 'hard', 'rare'], vocab: 5000 };
    expect(wordMark('studying', tested, ranks)).toBe(''); // rank 4000 < 5000: probably known
    expect(wordMark('procrastinate', tested, ranks)).toBe('level'); // 9000
    expect(wordMark('zyzzyva', tested, ranks)).toBe('level'); // not in the list
    expect(wordMark('studying', { ...tested, vocab: 3500 }, ranks)).toBe('level');
    expect(wordMark('the', { ...tested, vocab: 100 }, ranks)).toBe(''); // top 3,000 never
  });
  it('ignores case', () => {
    expect(wordMark('Brick', snap, ranks)).toBe('deck');
    expect(wordMark('Procrastinate', snap, ranks)).toBe('level');
  });
});

describe('wordMark contractions', () => {
  it('never highlights contractions', () => {
    expect(wordMark("you're", snap, ranks)).toBe('');
    expect(wordMark('didn\u2019t', snap, ranks)).toBe('');
  });
});
