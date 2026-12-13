import { describe, it, expect } from 'vitest';
import { tokens, lineAt, translateWindow } from '../src/stage.js';

describe('tokens', () => {
  it('round-trips the line and marks words', () => {
    const line = "Don't stop, well-known \"friends\"! 42";
    const t = tokens(line);
    expect(t.map(x => x.text).join('')).toBe(line);
    expect(t.filter(x => x.word).map(x => x.word)).toEqual(["don't", 'stop', 'well-known', 'friends']);
    expect(t.find(x => x.text === ', ').word).toBeNull();
  });
  it('lowercases and handles empty', () => {
    expect(tokens('Hello')).toEqual([{ text: 'Hello', word: 'hello' }]);
    expect(tokens('')).toEqual([]);
  });
});

describe('lineAt', () => {
  const lines = [{ t: 1 }, { t: 5 }, { t: 9 }];
  it('finds the last line started', () => {
    expect(lineAt(lines, 0.5)).toBe(-1);
    expect(lineAt(lines, 1)).toBe(0);
    expect(lineAt(lines, 8.9)).toBe(1);
    expect(lineAt(lines, 100)).toBe(2);
    expect(lineAt([], 3)).toBe(-1);
  });
});

describe('translateWindow', () => {
  const lines = Array.from({ length: 100 }, (_, i) => ({ t: i }));
  it('lists missing lines in the window', () => {
    expect(translateWindow(lines, 2, { 3: 'x' }, 4)).toEqual([2, 4, 5]);
  });
  it('stays inside the array and caps at 40', () => {
    expect(translateWindow(lines, 98, {})).toEqual([98, 99]);
    expect(translateWindow(lines, 0, {}, 100)).toHaveLength(40);
  });
  it('defaults to 30 ahead and does not mutate', () => {
    const cache = {};
    expect(translateWindow(lines, 10, cache)).toHaveLength(30);
    expect(cache).toEqual({});
  });
});
