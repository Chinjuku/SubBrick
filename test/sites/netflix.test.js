import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import netflix from '../../extension/src/sites/netflix.js';

const page = name => new JSDOM(readFileSync(new URL(`../fixtures/netflix/${name}.html`, import.meta.url), 'utf8')).window.document;

describe('netflix parser', () => {
  it('knows watch pages', () => {
    expect(netflix.isWatchPage('https://www.netflix.com/watch/80077368?trackId=1')).toBe(true);
    expect(netflix.isWatchPage('https://www.netflix.com/browse')).toBe(false);
    expect(netflix.isWatchPage('https://www.netflix.com/title/80057281')).toBe(false);
  });
  it('splits a two-line cue at the line break', () => {
    const doc = page('two-lines');
    expect(netflix.readCue(netflix.cueRoot(doc))).toEqual(["Oh, Jesus, we're so screwed", "if it's the Demogorgon."]);
  });
  it('reads a one-line cue and nothing from no root', () => {
    expect(netflix.readCue(netflix.cueRoot(page('one-line-no-controls')))).toEqual(["What if it's the Demogorgon?"]);
    expect(netflix.readCue(null)).toEqual([]);
  });
  it('reads the title only while the controls show', () => {
    expect(netflix.title(page('two-lines'))).toBe('สเตรนเจอร์ ธิงส์ · ตอน 1 · บทที่หนึ่ง: การหายตัวไปของวิล ไบเออร์ส');
    expect(netflix.title(page('one-line-no-controls'))).toBe('');
  });
  it('finds the control bar only while it shows', () => {
    expect(netflix.controls(page('two-lines'))?.className).toBe('watch-video--bottom-controls-container');
    expect(netflix.controls(page('one-line-no-controls'))).toBeNull();
  });
  it('finds the video and links back to the episode and second', () => {
    expect(netflix.video(page('two-lines'))?.tagName).toBe('VIDEO');
    expect(netflix.link('https://www.netflix.com/watch/80077368?trackId=254743534', 116.5)).toEqual({ url: 'https://www.netflix.com/watch/80077368?t=116' });
  });
});
