import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import youtube from '../../extension/src/sites/youtube.js';

const page = name => new JSDOM(readFileSync(new URL(`../fixtures/youtube/${name}.html`, import.meta.url), 'utf8')).window.document;

describe('youtube parser', () => {
  it('knows watch pages', () => {
    expect(youtube.isWatchPage('https://www.youtube.com/watch?v=arj7oStGLkU&t=180s')).toBe(true);
    expect(youtube.isWatchPage('https://www.youtube.com/')).toBe(false);
    expect(youtube.isWatchPage('https://www.youtube.com/shorts/abc')).toBe(false);
    expect(youtube.isWatchPage('https://evil.example/watch?v=x')).toBe(false);
  });
  it('reads the visible lines in order', () => {
    const doc = page('two-lines');
    expect(youtube.readCue(youtube.cueRoot(doc))).toEqual(['what goes on in the heads', 'of procrastinators,']);
  });
  it('reads nothing between cues', () => {
    const doc = page('no-caption');
    expect(youtube.cueRoot(doc)).not.toBeNull();
    expect(youtube.readCue(youtube.cueRoot(doc))).toEqual([]);
    expect(youtube.readCue(null)).toEqual([]);
  });
  it('finds the title and the video', () => {
    const doc = page('two-lines');
    expect(youtube.title(doc)).toBe('Inside the Mind of a Master Procrastinator | Tim Urban | TED');
    expect(page('no-caption').documentElement && youtube.title(page('no-caption'))).toBe('Inside the Mind of a Master Procrastinator | Tim Urban | TED');
    expect(youtube.video(doc)?.tagName).toBe('VIDEO');
  });
  it('links a saved word back to the clip and second', () => {
    expect(youtube.link('https://www.youtube.com/watch?v=arj7oStGLkU&t=180s', 186.7)).toEqual({ videoId: 'arj7oStGLkU', url: 'https://youtu.be/arj7oStGLkU?t=186' });
    expect(youtube.link('https://www.youtube.com/shorts/abcDEF12345', 3)).toEqual({ videoId: 'abcDEF12345', url: 'https://youtu.be/abcDEF12345?t=3' });
    expect(youtube.link('https://www.youtube.com/', 3)).toEqual({}); // no id: saved without a link, never videoId null
  });
});
