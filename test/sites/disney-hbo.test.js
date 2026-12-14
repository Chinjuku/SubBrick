// Fixtures are hand-written (not verified live); these tests pin the parser contract only.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import disney from '../../extension/src/sites/disney.js';
import hbo from '../../extension/src/sites/hbo.js';

const page = p => new JSDOM(readFileSync(new URL(`../fixtures/${p}.html`, import.meta.url), 'utf8')).window.document;

describe('disney parser', () => {
  it('knows watch pages', () => {
    expect(disney.isWatchPage('https://www.disneyplus.com/video/1a2b-3c4d')).toBe(true);
    expect(disney.isWatchPage('https://www.disneyplus.com/en-gb/play/1a2b')).toBe(true);
    expect(disney.isWatchPage('https://www.disneyplus.com/home')).toBe(false);
  });
  it('reads one line per cue element and the title', () => {
    const doc = page('disney/two-lines');
    expect(disney.readCue(disney.cueRoot(doc))).toEqual(['We need to find', 'the lighthouse keeper.']);
    expect(disney.readCue(null)).toEqual([]);
    expect(disney.title(doc)).toBe('Sample Show · S1:E1 Pilot');
    expect(disney.video(doc)?.tagName).toBe('VIDEO');
  });
});

describe('hbo parser', () => {
  it('knows watch pages', () => {
    expect(hbo.isWatchPage('https://play.hbomax.com/video/watch/abc/def')).toBe(true);
    expect(hbo.isWatchPage('https://play.hbomax.com/home')).toBe(false);
  });
  it('splits a cue at <br> and reads the title', () => {
    const doc = page('hbo/two-lines');
    expect(hbo.readCue(hbo.cueRoot(doc))).toEqual(['I told you', 'to wait outside.']);
    expect(hbo.title(doc)).toBe('Sample Show · S1 E1');
  });
});
