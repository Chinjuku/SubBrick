import { describe, it, expect, beforeEach } from 'vitest';
import { load, save, KEY, loadPrefs, savePrefs, exportData, parseBackup, mergeBackup, cleanLevel } from '../src/store.js';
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

describe('prefs', () => {
  it('defaults to nothing known and no level result', () => {
    expect(loadPrefs(mem())).toEqual({ known: [], level: null, asked: false });
  });
  it('round-trips, and survives corrupt data', () => {
    const s = mem();
    savePrefs({ known: ['cat'], level: { vocab: 5000, levels: ['hard', 'rare'] } }, s);
    expect(loadPrefs(s).known).toEqual(['cat']);
    s.setItem('flashcards.prefs.v1', '{oops');
    expect(loadPrefs(s)).toEqual({ known: [], level: null, asked: false });
  });
  it('remembers that the first-visit test was offered', () => {
    const s = mem();
    savePrefs({ known: [], level: null, asked: true }, s);
    expect(loadPrefs(s).asked).toBe(true);
  });
});

describe('backup', () => {
  const card = { id: 'a', word: 'Light', meaning: 'แสง', example: '', box: 2, due: '2026-12-13' };
  const prefs = { known: ['cat'], level: null };

  it('exports then parses back the same data', () => {
    const b = parseBackup(exportData([card], prefs, '2026-12-10'));
    expect(b.cards).toEqual([card]);
    expect(b.known).toEqual(['cat']);
  });
  it('rejects things that are not a backup of this app', () => {
    expect(() => parseBackup('{oops')).toThrow(/ไฟล์/);
    expect(() => parseBackup('{"app":"other"}')).toThrow(/ไฟล์/);
    expect(() => parseBackup(JSON.stringify({ app: 'flashcards', version: 1, cards: [{ word: 'x' }], known: [] }))).toThrow(/การ์ด/);
    expect(() => parseBackup(JSON.stringify({ app: 'flashcards', version: 1, cards: [{ ...card, box: 9 }], known: [] }))).toThrow(/การ์ด/);
  });
  it('merge adds only unseen words, never overwrites, and unions known words', () => {
    const mine = { ...card, meaning: 'ของฉัน', box: 3 };
    const incoming = [{ ...card, id: 'z', word: ' light ', meaning: 'เปลี่ยน' }, { ...card, id: 'n', word: 'new' }];
    const r = mergeBackup([mine], ['dog'], { cards: incoming, known: ['cat', 'DOG'] });
    expect(r.cards.find(c => c.id === 'a')).toEqual(mine);
    expect(r.cards.map(c => c.word)).toEqual(['new', 'Light']);
    expect(r.addedCards).toBe(1);
    expect(r.skipped).toBe(1);
    expect(r.known.sort()).toEqual(['cat', 'dog']);
    expect(r.addedKnown).toBe(1);
  });
});

describe('format guide', () => {
  it('the example shown on the page is a valid backup', async () => {
    const { EXAMPLE } = await import('../src/settings.js');
    const b = parseBackup(EXAMPLE);
    expect(b.cards.length).toBe(1);
    expect(b.known).toEqual(['apple', 'table']);
  });
});

describe('level data is sanitized (bad data must not crash the settings page)', () => {
  it('cleanLevel keeps only a valid {vocab, levels}', () => {
    expect(cleanLevel({ vocab: 5000, levels: ['hard', 'rare'] })).toEqual({ vocab: 5000, levels: ['hard', 'rare'] });
    expect(cleanLevel({ vocab: 1, levels: ['x'] })).toBeNull();
    expect(cleanLevel({ vocab: 'a', levels: ['rare'] })).toBeNull();
    expect(cleanLevel({ vocab: 1, levels: ['mid', 'zzz'] })).toEqual({ vocab: 1, levels: ['mid'] });
    expect(cleanLevel(null)).toBeNull();
    expect(cleanLevel('x')).toBeNull();
  });
  it('loadPrefs and parseBackup apply it', () => {
    const s = mem();
    s.setItem('flashcards.prefs.v1', JSON.stringify({ known: [], level: { vocab: 1, levels: ['x'] }, asked: true }));
    expect(loadPrefs(s).level).toBeNull();
    const card = { id: 'a', word: 'x', meaning: 'y', box: 1, due: '2026-01-01' };
    expect(parseBackup(JSON.stringify({ app: 'flashcards', version: 1, cards: [card], known: [], level: { levels: 5 } })).level).toBeNull();
  });
  it('merge gives an incoming card a new id when that id is already used by a different word', () => {
    const mine = { id: 'same', word: 'cat', meaning: 'แมว', box: 1, due: '2026-01-01' };
    const incoming = { id: 'same', word: 'dog', meaning: 'หมา', box: 1, due: '2026-01-01' };
    const r = mergeBackup([mine], [], { cards: [incoming], known: [] });
    expect(new Set(r.cards.map(c => c.id)).size).toBe(2);
    expect(r.cards.find(c => c.word === 'cat').id).toBe('same');
  });
});
