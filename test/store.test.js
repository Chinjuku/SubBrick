import { describe, it, expect, beforeEach } from 'vitest';
import { load, save, KEY } from '../src/store.js';
import { SEED } from '../src/seed.js';

const mem = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};

describe('store', () => {
  let s;
  beforeEach(() => { s = mem(); });

  it('seeds starter words once, all due today', () => {
    const cards = load(s, '2026-12-10');
    expect(cards.length).toBe(SEED.length);
    expect(cards.every(c => c.box === 1 && c.due === '2026-12-10')).toBe(true);
  });

  it('does not re-seed after the user deletes everything', () => {
    load(s, '2026-12-10');
    save([], s);
    expect(load(s, '2026-12-11')).toEqual([]);
  });

  it('persists saved cards', () => {
    save([{ id: 'a', word: 'x', meaning: 'y', box: 2, due: '2026-12-13' }], s);
    expect(load(s, '2026-12-10')[0].id).toBe('a');
  });

  it('survives corrupt JSON by returning [] without throwing', () => {
    s.setItem(KEY, '{not json');
    expect(load(s, '2026-12-10')).toEqual([]);
    expect(s.getItem(KEY + '.corrupt')).toBe('{not json');
  });

  it('seed has about 30 complete words', () => {
    expect(SEED.length).toBeGreaterThanOrEqual(30);
    expect(SEED.every(w => w.word && w.meaning && w.example)).toBe(true);
  });
});
