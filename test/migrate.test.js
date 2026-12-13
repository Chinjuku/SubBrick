import { describe, it, expect, vi } from 'vitest';
import { migrate } from '../src/migrate.js';
import { load, loadPrefs, KEY } from '../src/store.js';
import { SEED } from '../src/seed.js';

const mem = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};

// what #8 (flashcards) leaves in localStorage
const OLD_CARDS = JSON.stringify([
  { id: 'a', word: 'stubborn', meaning: 'ดื้อ', example: "She's too stubborn.", box: 3, due: '2026-12-20', source: { title: 'Clip', url: 'https://youtu.be/dQw4w9WgXcQ?t=42', t: 42.5 } },
  { id: 'b', word: 'light', meaning: 'แสง', example: '', box: 1, due: '2026-12-10' },
]);
const OLD_PREFS = JSON.stringify({ known: ['cat'], level: { vocab: 5000, levels: ['hard', 'rare'] }, asked: true });
const DAY = '2026-12-14';

describe('migrate: upgrade pass from #8', () => {
  it('keeps every #8 card and pref readable and leaves the old keys byte-identical', () => {
    const s = mem({ 'flashcards.v1': OLD_CARDS, 'flashcards.prefs.v1': OLD_PREFS });
    migrate(s, DAY);
    expect(s.getItem('flashcards.v1')).toBe(OLD_CARDS);
    expect(s.getItem('flashcards.prefs.v1')).toBe(OLD_PREFS);
    expect(load(s, DAY).map(c => c.word)).toEqual(['stubborn', 'light']);
    expect(loadPrefs(s)).toEqual({ known: ['cat'], level: { vocab: 5000, levels: ['hard', 'rare'] }, asked: true });
  });

  it('saves a raw copy of both #8 keys and a schema marker', () => {
    const s = mem({ 'flashcards.v1': OLD_CARDS, 'flashcards.prefs.v1': OLD_PREFS });
    expect(migrate(s, DAY)).toBe(true);
    expect(JSON.parse(s.getItem('subbricks.backup.v1'))).toEqual({ at: DAY, cards: OLD_CARDS, prefs: OLD_PREFS });
    expect(JSON.parse(s.getItem('subbricks.meta.v1'))).toEqual({ schema: 2, migratedAt: DAY });
  });

  it('runs once: a later run changes nothing and never overwrites the backup', () => {
    const s = mem({ 'flashcards.v1': OLD_CARDS });
    migrate(s, DAY);
    const backup = s.getItem('subbricks.backup.v1');
    s.setItem('flashcards.v1', '[]'); // the user deletes everything afterwards
    expect(migrate(s, '2026-12-15')).toBe(false);
    expect(s.getItem('subbricks.backup.v1')).toBe(backup);
    expect(JSON.parse(s.getItem('subbricks.meta.v1')).migratedAt).toBe(DAY);
  });

  it('keeps an existing backup when an earlier run stopped before the schema marker', () => {
    const earlier = JSON.stringify({ at: '2026-12-01', cards: OLD_CARDS, prefs: null });
    const s = mem({ 'flashcards.v1': '[]', 'subbricks.backup.v1': earlier });
    migrate(s, DAY);
    expect(s.getItem('subbricks.backup.v1')).toBe(earlier);
    expect(JSON.parse(s.getItem('subbricks.meta.v1')).schema).toBe(2);
  });

  it('fresh install: the backup holds nothing and the starter deck is seeded as in #8', () => {
    const s = mem();
    migrate(s, DAY);
    expect(JSON.parse(s.getItem('subbricks.backup.v1'))).toEqual({ at: DAY, cards: null, prefs: null });
    expect(load(s, DAY).length).toBe(SEED.length);
  });

  it('corrupt #8 data is backed up as raw text and load still keeps its .corrupt copy', () => {
    const s = mem({ 'flashcards.v1': '{broken' });
    migrate(s, DAY);
    expect(JSON.parse(s.getItem('subbricks.backup.v1')).cards).toBe('{broken');
    expect(load(s, DAY)).toEqual([]);
    expect(s.getItem(KEY + '.corrupt')).toBe('{broken');
  });

  it('a full storage does not crash the app and the upgrade is retried next time', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
    expect(migrate(full, DAY)).toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
