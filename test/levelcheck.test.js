import { describe, it, expect } from 'vitest';
import { normThai, localMatch, undecided, toScored, decidedCount, MIN_DECIDED } from '../src/levelcheck.js';
import { scoreTest } from '../src/level.js';

describe('normThai / localMatch', () => {
  it('ignores spaces, punctuation and nominal prefixes', () => {
    expect(normThai(' ความ สุข! ')).toBe('สุข');
    expect(normThai('การประชุม')).toBe('ประชุม');
  });
  it('matches the same meaning, or one inside the other', () => {
    expect(localMatch('กำหนดส่ง', ['กำหนดเวลาส่ง', 'กำหนดส่ง'])).toBe(true);
    expect(localMatch('รัฐบาล', ['รัฐบาลกลาง'])).toBe(true);
    expect(localMatch('ความสุข', ['สุข'])).toBe(true);
  });
  it('rejects other meanings and tiny answers', () => {
    expect(localMatch('แมว', ['สุนัข'])).toBe(false);
    expect(localMatch('ก', ['กา'])).toBe(false);
    expect(localMatch('', ['สุข'])).toBe(false);
    expect(localMatch('สุข', [null, ''])).toBe(false);
  });
});

describe('typed answers to a score', () => {
  const A = (kind, extra = {}) => ({ word: 'w', band: 0, fake: false, kind, ...extra });
  it('only right typed answers count as known; skips drop out', () => {
    const answers = [A('typed', { ok: true }), A('typed', { ok: false }), A('unknown'), A('skip'), A('typed', { fake: true, band: null })];
    expect(toScored(answers)).toEqual([
      { band: 0, fake: false, known: true },
      { band: 0, fake: false, known: false },
      { band: 0, fake: false, known: false },
      { band: null, fake: true, known: true }, // typed a meaning for a fake word
    ]);
  });
  it('unverified typed answers are not scored (the learner never grades themselves)', () => {
    expect(toScored([A('typed'), A('typed', { ok: true })])).toEqual([{ band: 0, fake: false, known: true }]);
  });
  it('counts real words with a verdict', () => {
    expect(decidedCount([A('typed'), A('typed', { ok: false }), A('unknown'), A('skip'), A('typed', { fake: true })])).toBe(2);
    expect(MIN_DECIDED).toBeGreaterThan(0);
  });
  it('a tiny fragment does not match a long meaning', () => {
    expect(localMatch('รัฐ', ['รัฐบาลกลางสหรัฐ'])).toBe(false);
  });
  it('lists typed real words not judged yet', () => {
    const list = [A('typed'), A('typed', { ok: true }), A('unknown'), A('typed', { fake: true })];
    expect(undecided(list)).toEqual([list[0]]);
  });
  it('feeds scoreTest', () => {
    const answers = [
      ...Array.from({ length: 8 }, () => A('typed', { band: 0, ok: true })),
      ...Array.from({ length: 8 }, (_, i) => A('typed', { band: 1, ok: i < 4 })),
      ...Array.from({ length: 8 }, () => A('unknown', { band: 2 })),
      ...Array.from({ length: 6 }, () => A('unknown', { fake: true, band: null })),
    ];
    const r = scoreTest(toScored(answers));
    expect(r.reliable).toBe(true);
    expect(r.vocab).toBe(4500); // 3000 + 50% of 3000
    expect(r.levels).toEqual(['mid', 'hard', 'rare']);
  });
});
