import { describe, expect, it } from 'vitest';
import { levelExport, parseLevelFile } from '../src/levelfile.js';

const level = { vocab: 4200, levels: ['hard', 'rare'] };
const answers = [
  { word: 'apple', band: 0, fake: false, kind: 'typed', answer: 'แอปเปิ้ล', ok: true, ref: 'x' },
  { word: 'fenstral', band: null, fake: true, kind: 'unknown' },
  { word: 'bad', kind: 'weird' },
];

describe('level test file', () => {
  it('round-trips the result and the answers', () => {
    const r = parseLevelFile(levelExport(level, answers, '2026-12-15'));
    expect(r.level).toEqual(level);
    expect(r.exportedAt).toBe('2026-12-15');
    expect(r.answers).toHaveLength(2); // the malformed one is dropped
    expect(r.answers[0]).toMatchObject({ word: 'apple', answer: 'แอปเปิ้ล', ok: true });
    expect(r.answers[0].ref).toBeUndefined();
  });
  it('refuses to export without a result', () => {
    expect(() => levelExport(null)).toThrow();
  });
  it('rejects other files and bad values', () => {
    expect(() => parseLevelFile('nope')).toThrow('JSON');
    expect(() => parseLevelFile(JSON.stringify({ app: 'subbricks', version: 2, cards: [] }))).toThrow('ผลทดสอบ');
    expect(() => parseLevelFile(JSON.stringify({ app: 'subbricks', kind: 'level-test', level: { vocab: 99999, levels: ['rare'] } }))).toThrow();
    expect(() => parseLevelFile(JSON.stringify({ app: 'subbricks', kind: 'level-test', level: { vocab: 100, levels: ['x'] } }))).toThrow();
  });
});
