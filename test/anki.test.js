import { describe, it, expect } from 'vitest';
import { toAnkiTsv } from '../src/anki.js';

const base = { word: 'run', meaning: 'วิ่ง', example: 'I run.', box: 2 };

describe('toAnkiTsv', () => {
  it('has headers and one row per card', () => {
    expect(toAnkiTsv([]).split('\n').slice(0, 2)).toEqual(['#separator:tab', '#html:false']);
    expect(toAnkiTsv([base, base]).split('\n')).toHaveLength(4);
  });
  it('writes a YouTube link', () => {
    const row = toAnkiTsv([{ ...base, source: { title: 'T', t: 83.7, site: 'youtube', videoId: 'abcdefghijk' } }]).split('\n')[2];
    expect(row).toBe('run\tวิ่ง\tI run.\thttps://youtu.be/abcdefghijk?t=83\tsubbricks box2 youtube');
  });
  it('derives YouTube from an old #8 url', () => {
    const row = toAnkiTsv([{ ...base, source: { title: 'T', t: 5, url: 'https://youtu.be/abcdefghijk' } }]).split('\n')[2];
    expect(row.split('\t')[3]).toBe('https://youtu.be/abcdefghijk?t=5');
  });
  it('writes streaming source and tag', () => {
    const row = toAnkiTsv([{ ...base, box: 3, source: { title: 'Show', t: 75, site: 'netflix' } }]).split('\n')[2];
    expect(row.split('\t').slice(3)).toEqual(['Netflix: Show @ 1:15', 'subbricks box3 netflix']);
  });
  it('has empty source and no site tag without source; cleans fields', () => {
    const row = toAnkiTsv([{ ...base, meaning: 'a\tb\nc' }]).split('\n')[2];
    expect(row).toBe('run\ta b c\tI run.\t\tsubbricks box2');
  });
});
