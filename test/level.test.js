import { describe, it, expect } from 'vitest';
import { buildTest, scoreTest, FAKES } from '../src/level.js';

const list = Array.from({ length: 10000 }, (_, i) => `w${i + 1}`);
const seeded = () => { let s = 42; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

describe('buildTest', () => {
  const items = buildTest(list, seeded(), { perBand: 12, fakes: 12 });
  const real = items.filter(i => !i.fake);

  it('samples each frequency band and adds fake words', () => {
    expect(items.length).toBe(48);
    expect(items.filter(i => i.fake).length).toBe(12);
    const rank = w => Number(w.word.slice(1));
    expect(real.filter(i => i.band === 0).every(i => rank(i) <= 3000)).toBe(true);
    expect(real.filter(i => i.band === 1).every(i => rank(i) > 3000 && rank(i) <= 6000)).toBe(true);
    expect(real.filter(i => i.band === 2).every(i => rank(i) > 6000)).toBe(true);
    expect([0, 1, 2].map(b => real.filter(i => i.band === b).length)).toEqual([12, 12, 12]);
  });
  it('has no duplicate words and fakes are not in the word list', () => {
    expect(new Set(items.map(i => i.word)).size).toBe(items.length);
    for (const f of FAKES) expect(list.includes(f)).toBe(false);
  });
  it('mixes fakes in (not all at the end)', () => {
    expect(items.slice(0, 24).some(i => i.fake)).toBe(true);
  });
});

describe('scoreTest', () => {
  const answers = (items, known) => items.map(i => ({ ...i, known: known(i) }));
  const items = buildTest(list, seeded(), { perBand: 12, fakes: 12 });

  it('honest expert: knows everything real, rejects fakes -> only rare words are left to learn', () => {
    const r = scoreTest(answers(items, i => !i.fake));
    expect(r.reliable).toBe(true);
    expect(r.levels).toEqual(['rare']);
    expect(r.vocab).toBe(10000);
  });
  it('knows only the basics -> all levels, small vocabulary', () => {
    const r = scoreTest(answers(items, i => !i.fake && i.band === 0));
    expect(r.levels).toEqual(['mid', 'hard', 'rare']);
    expect(r.vocab).toBe(3000);
  });
  it('knows up to band 2 -> hides mid, keeps hard', () => {
    const r = scoreTest(answers(items, i => !i.fake && i.band <= 1));
    expect(r.levels).toEqual(['hard', 'rare']);
    expect(r.vocab).toBe(6000);
  });
  it('clicking "know" on fakes lowers the estimate (guessing correction)', () => {
    const half = items.filter(i => i.fake).slice(0, 6).map(i => i.word);
    const r = scoreTest(answers(items, i => !i.fake || half.includes(i.word)));
    expect(r.vocab).toBeLessThan(10000);
    expect(r.vocab).toBeGreaterThan(3000);
  });
  it('says unreliable and keeps every level when most fakes are marked known', () => {
    const r = scoreTest(answers(items, () => true));
    expect(r.reliable).toBe(false);
    expect(r.levels).toEqual(['mid', 'hard', 'rare']);
  });
});
