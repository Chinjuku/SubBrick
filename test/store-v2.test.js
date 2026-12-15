import { describe, it, expect, vi } from 'vitest';
import { loadJson, saveJson, loadSettings, saveSettings, exportData, parseBackup, addTests, loadTests } from '../src/store.js';

const mem = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};

describe('loadJson / saveJson', () => {
  it('gives the fallback for a missing key, broken JSON or a value of the wrong type', () => {
    const s = mem({ bad: '{oops', str: '"x"', arr: '[1]', obj: '{"a":1}', nul: 'null' });
    expect(loadJson(s, 'missing', { a: 0 })).toEqual({ a: 0 });
    expect(loadJson(s, 'bad', { a: 0 })).toEqual({ a: 0 });
    expect(loadJson(s, 'str', { a: 0 })).toEqual({ a: 0 });
    expect(loadJson(s, 'nul', { a: 0 })).toEqual({ a: 0 });
    expect(loadJson(s, 'arr', { a: 0 })).toEqual({ a: 0 });
    expect(loadJson(s, 'obj', [])).toEqual([]);
  });

  it('returns stored values of the expected type', () => {
    const s = mem({ arr: '[1]', obj: '{"a":1}' });
    expect(loadJson(s, 'obj', { a: 0 })).toEqual({ a: 1 });
    expect(loadJson(s, 'arr', [])).toEqual([1]);
  });

  it('saveJson round-trips, and a full storage only warns', () => {
    const s = mem();
    saveJson(s, 'k', { list: [1, 2] });
    expect(loadJson(s, 'k', {})).toEqual({ list: [1, 2] });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => saveJson({ setItem: () => { throw new Error('quota'); } }, 'k', 1)).not.toThrow();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('settings', () => {
  it('defaults to a goal of 10 cards, the US voice and the Thai line on', () => {
    expect(loadSettings(mem())).toEqual({ goal: 10, voice: 'us', thaiLine: true, studyDays: [], studyTime: '' });
  });

  it('keeps valid saved values', () => {
    const s = mem();
    saveSettings({ goal: 25, voice: 'uk', thaiLine: false, studyDays: [5, 1, 1], studyTime: '19:30' }, s);
    expect(loadSettings(s)).toEqual({ goal: 25, voice: 'uk', thaiLine: false, studyDays: [1, 5], studyTime: '19:30' });
  });

  it('replaces each bad value with its default', () => {
    for (const bad of [{ goal: -3, voice: 'fr', thaiLine: 'yes', studyDays: [7, -1, 1.5, '2'], studyTime: '25:00' }, { goal: 2.5 }, { goal: 0 }, { goal: 101 }, { goal: '12' }]) {
      const s = mem({ 'subbricks.settings.v1': JSON.stringify(bad) });
      expect(loadSettings(s)).toEqual({ goal: 10, voice: 'us', thaiLine: true, studyDays: [], studyTime: '' });
    }
  });
});

describe('level test history', () => {
  it('cleans, de-duplicates by day + vocab, keeps order and at most 100', () => {
    const t = (d, vocab, mode = 'typed') => ({ d, vocab, levels: ['rare'], mode });
    let list = addTests([], [t('2026-02-01', 3000), t('2026-01-01', 2000), { d: 'x', vocab: 1, levels: ['rare'] }, t('2026-01-01', 2000, 'import')]);
    expect(list.map(x => x.d)).toEqual(['2026-01-01', '2026-02-01']);
    for (let i = 0; i < 120; i++) list = addTests(list, [t(`2027-01-${String(i % 28 + 1).padStart(2, '0')}`, i)]);
    expect(list).toHaveLength(100);
    expect(loadTests(mem({ 'subbricks.tests.v1': JSON.stringify([t('2026-01-01', 99999), 5, t('2026-03-03', 100, 'weird')]) }))).toEqual([{ d: '2026-03-03', vocab: 100, levels: ['rare'], mode: 'import' }]);
  });
});

describe('backup file v2', () => {
  const card = { id: 'a', word: 'light', meaning: 'แสง', example: 'Turn off the light.', box: 3, due: '2026-12-20', source: { title: 'Show S1:E2', t: 12, end: 14, site: 'netflix' } };
  const prefs = { known: ['cat'], level: { vocab: 5000, levels: ['hard', 'rare'] } };
  const extra = {
    settings: { goal: 15, voice: 'uk', thaiLine: false },
    log: { '2026-12-14': { reviewed: 3, due: 5 } },
    bricks: { earned: [{ w: 'light', d: '2026-12-14' }], plan: 'lodge', built: [] },
    clips: [{ site: 'youtube', key: 'dQw4w9WgXcQ', title: 'Clip', d: '2026-12-14', saved: 2 }],
  };

  it('exports a SubBricks v2 file that parses back with the cards, prefs and SubBricks data', () => {
    const text = exportData([card], prefs, '2026-12-14', extra);
    expect(JSON.parse(text)).toMatchObject({ app: 'subbricks', version: 2, exportedAt: '2026-12-14' });
    const b = parseBackup(text);
    expect(b.cards).toEqual([card]);
    expect(b.known).toEqual(['cat']);
    expect(b.level).toEqual({ vocab: 5000, levels: ['hard', 'rare'] });
    expect(b.extra).toEqual(extra);
  });

  it('still imports a #8 (v1) file, which has no SubBricks data', () => {
    const v1 = JSON.stringify({ app: 'flashcards', version: 1, exportedAt: '2026-12-10', cards: [card], known: ['dog'], level: null });
    const b = parseBackup(v1);
    expect(b.cards).toEqual([card]);
    expect(b.known).toEqual(['dog']);
    expect(b.extra).toEqual({});
  });

  it('drops SubBricks data of the wrong type instead of importing it', () => {
    const text = JSON.stringify({ app: 'subbricks', version: 2, cards: [card], known: [], settings: 'x', log: 5, bricks: [1], clips: {} });
    expect(parseBackup(text).extra).toEqual({});
  });
});

import { save as saveCards, savePrefs as savePrefsFn } from '../src/store.js';
describe('save results', () => {
  const ok = { setItem() {} }, full = { setItem() { throw new Error('quota'); } };
  it('tells whether cards and prefs were written', () => {
    expect(saveCards([], ok)).toBe(true);
    expect(savePrefsFn({}, ok)).toBe(true);
    const warn = console.warn; console.warn = () => {};
    expect(saveCards([], full)).toBe(false);
    expect(savePrefsFn({}, full)).toBe(false);
    console.warn = warn;
  });
});
