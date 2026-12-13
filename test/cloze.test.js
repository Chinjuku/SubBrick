import { describe, it, expect } from 'vitest';
import { clozeOf, modeOf } from '../src/cloze.js';

const c = (word, example, box = 2) => ({ word, example, box });

describe('clozeOf', () => {
  it('splits around the exact word, keeping written case', () => {
    expect(clozeOf(c('run', 'I Run fast.'))).toEqual({ before: 'I ', blank: 'Run', after: ' fast.' });
  });
  it.each([
    ['walk', 'She walks home', 'walks'], ['watch', 'He watches TV', 'watches'], ['jump', 'We jumped up', 'jumped'],
    ['use', 'It was used', 'used'], ['use', 'Using it', 'Using'], ['study', 'She studies hard', 'studies'],
    ['study', 'He studied it', 'studied'], ['stop', 'He stopped', 'stopped'], ['run', 'Running late', 'Running'],
    ['make', 'Making tea', 'Making'], ['walk', 'Walking now', 'Walking'],
  ])('%s matches inflection in "%s"', (w, ex, blank) => {
    expect(clozeOf(c(w, ex)).blank).toBe(blank);
  });
  it('needs a whole word', () => {
    expect(clozeOf(c('run', 'A prune is fruit'))).toBeNull();
    expect(clozeOf(c('car', 'Care for it'))).toBeNull();
  });
  it('is null without example or match', () => {
    expect(clozeOf(c('run', ''))).toBeNull();
    expect(clozeOf({ word: 'run', box: 1 })).toBeNull();
    expect(clozeOf(c('run', 'Nothing here'))).toBeNull();
  });
  it('escapes regex characters in the word', () => {
    expect(clozeOf(c('a.b', 'axb'))).toBeNull();
  });
});

describe('modeOf', () => {
  it('flips in box 1 or without cloze, else cloze', () => {
    expect(modeOf(c('run', 'I run', 1))).toBe('flip');
    expect(modeOf(c('run', 'I run', 2))).toBe('cloze');
    expect(modeOf(c('run', 'I run', 3))).toBe('cloze');
    expect(modeOf(c('run', 'nope', 3))).toBe('flip');
  });
});
