import { describe, it, expect } from 'vitest';
import { parseVideoId, timeLink, formatTime, normalizeLines, extractHardWords, visibleWords } from '../src/youtube.js';

describe('parseVideoId', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=30', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['  dQw4w9WgXcQ ', 'dQw4w9WgXcQ'],
  ])('%s', (url, id) => expect(parseVideoId(url)).toBe(id));

  it.each(['', 'hello', 'https://vimeo.com/123', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com/watch?v=short'])(
    'rejects %s', url => expect(parseVideoId(url)).toBeNull());
});

describe('time helpers', () => {
  it('timeLink floors seconds', () => expect(timeLink('abc', 75.9)).toBe('https://youtu.be/abc?t=75'));
  it('formatTime', () => {
    expect(formatTime(5)).toBe('0:05');
    expect(formatTime(75.9)).toBe('1:15');
    expect(formatTime(3725)).toBe('1:02:05');
  });
});

describe('normalizeLines', () => {
  it('converts ms offsets to seconds when values are clearly ms', () => {
    const out = normalizeLines([{ text: 'a', offset: 1500 }, { text: 'b', offset: 120000 }]);
    expect(out.map(l => l.t)).toEqual([1.5, 120]);
  });
  it('keeps second offsets', () => {
    expect(normalizeLines([{ text: 'a', offset: 1.5, duration: 2 }, { text: 'b', offset: 300, duration: 3 }]).map(l => l.t)).toEqual([1.5, 300]);
  });
  it('detects ms from duration on short clips', () => {
    expect(normalizeLines([{ text: 'a', offset: 1500, duration: 2000 }, { text: 'b', offset: 20000, duration: 1800 }]).map(l => l.t)).toEqual([1.5, 20]);
  });
  it('decodes entities, drops [Music] tags and blank lines', () => {
    const out = normalizeLines([{ text: 'it&amp;#39;s [Music] fine', offset: 1 }, { text: '[Applause]', offset: 2 }, { text: '(Laughter)', offset: 3 }]);
    expect(out).toEqual([{ text: "it's fine", t: 1, d: 0 }]);
  });
});

describe('spoken-time estimate', () => {
  it('normalizeLines keeps a duration in seconds, clamped to the gap before the next line', () => {
    const out = normalizeLines([{ text: 'a', offset: 1000, duration: 5000 }, { text: 'b', offset: 3000, duration: 2000 }]);
    expect(out.map(l => [l.t, l.d])).toEqual([[1, 2], [3, 2]]);
  });
  it('places a word inside its line by character position', () => {
    const [w] = extractHardWords([{ text: 'the meticulous analysis', t: 10, d: 4 }], new Set(['the']), []);
    expect(w.t).toBe(10); // link target stays the line start
    expect(w.at).toBeCloseTo(10 + 4 * (4 / 23), 5);
  });
  it('first word of a line is spoken at the line start', () => {
    expect(extractHardWords([{ text: 'meticulous work', t: 7, d: 3 }], new Set(['work']), [])[0].at).toBe(7);
  });
});

describe('extractHardWords', () => {
  const common = new Set(['the', 'run', 'make', 'happy', 'study', 'big', 'was', 'very', 'she', 'and', 'use']);
  const lines = [
    { text: 'She was running very fast', t: 1 },
    { text: 'The meticulous analysis was BIG', t: 5 },
    { text: 'Meticulous again and studies, happily used', t: 9 },
    { text: "don't serendipity", t: 12 },
  ];

  it('keeps rare words once, with first sentence and time, in order', () => {
    expect(extractHardWords(lines, common, [])).toEqual([
      { word: 'fast', sentence: 'She was running very fast', t: 1, at: 1 },
      { word: 'meticulous', sentence: 'The meticulous analysis was BIG', t: 5, at: 5 },
      { word: 'analysis', sentence: 'The meticulous analysis was BIG', t: 5, at: 5 },
      { word: 'again', sentence: 'Meticulous again and studies, happily used', t: 9, at: 9 },
      { word: 'serendipity', sentence: "don't serendipity", t: 12, at: 12 },
    ]);
  });

  it('treats simple inflections of common words as common', () => {
    const words = extractHardWords(lines, common, []).map(w => w.word);
    for (const w of ['running', 'studies', 'happily', 'used']) expect(words).not.toContain(w);
  });

  it('drops likely names: words never seen in lowercase', () => {
    const words = extractHardWords(
      [{ text: 'Nancy Kerrigan skated', t: 1 }, { text: 'Gratitude helps; gratitude matters', t: 2 }],
      new Set(['helps', 'matters']), []).map(w => w.word);
    expect(words).toEqual(['skated', 'gratitude']);
  });

  it('ignores curly-apostrophe contractions and does not stem -er words', () => {
    const words = extractHardWords([{ text: 'it doesn’t matter, isn’t it, summer corner', t: 1 }], new Set(['matter', 'sum', 'corn']), []).map(w => w.word);
    expect(words).toEqual(['summer', 'corner']);
  });

  it('skips words already in the deck (case-insensitive) and short words / contractions', () => {
    const words = extractHardWords(lines, common, ['Meticulous', 'figure out']).map(w => w.word);
    expect(words).not.toContain('meticulous');
    expect(words).not.toContain("don't");
    expect(words).not.toContain('don');
  });
});

describe('visibleWords', () => {
  const w = (word, t, extra = {}) => ({ word, t, ...extra });
  const words = [w('a', 5), w('b', 20), w('c', 22), w('d', 25), w('e', 26), w('f', 40)];

  it('shows words from the last 12s up to now, at most 3, latest ones, in time order', () => {
    expect(visibleWords(words, 26).map(x => x.word)).toEqual(['c', 'd', 'e']);
    expect(visibleWords(words, 20).map(x => x.word)).toEqual(['b']);
  });
  it('shows nothing before the first word and after the window', () => {
    expect(visibleWords(words, 2)).toEqual([]);
    expect(visibleWords(words, 100)).toEqual([]);
  });
  it('shows a word as it is spoken (0.5s lookahead), using the estimated time when present', () => {
    expect(visibleWords(words, 39.6).map(x => x.word)).toEqual(['f']);
    expect(visibleWords(words, 39.4)).toEqual([]);
    const late = [w('x', 10, { at: 14 })];
    expect(visibleWords(late, 12)).toEqual([]);
    expect(visibleWords(late, 13.6).map(x => x.word)).toEqual(['x']);
  });
  it('hides skipped words and respects max', () => {
    expect(visibleWords([w('a', 1), w('b', 2, { skipped: true }), w('c', 3)], 3).map(x => x.word)).toEqual(['a', 'c']);
    expect(visibleWords(words, 26, 2).map(x => x.word)).toEqual(['d', 'e']);
  });
});
