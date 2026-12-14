import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { netflixPick, netflixEnglish, youtubeEnglish } from '../extension/src/sites/english.js';

const page = n => new JSDOM(readFileSync(new URL(`./fixtures/netflix/${n}.html`, import.meta.url), 'utf8')).window.document;

describe('netflix English subtitles', () => {
  it('does nothing when English is already selected', () => {
    expect(netflixPick(page('menu-english-on'))).toBeNull();
  });
  it('picks plain English before the hearing-impaired variant when Thai is on', () => {
    expect(netflixPick(page('menu-thai-on')).textContent.trim()).toBe('อังกฤษ');
  });
  it('knows when the menu is closed', () => {
    expect(netflixPick(page('menu-closed'))).toBeUndefined();
  });
  it('opens the menu once, not on every tick', () => {
    const doc = page('menu-closed'), btn = doc.querySelector('button'), click = vi.spyOn(btn, 'click');
    expect(netflixEnglish(doc, 10_000)).toBe(false);
    expect(netflixEnglish(doc, 10_250)).toBe(false);
    expect(click).toHaveBeenCalledTimes(1);
  });
  it('clicks the English item, or closes the menu when it was already English', () => {
    const doc = page('menu-thai-on'), item = [...doc.querySelectorAll('li')].find(l => l.textContent.trim() === 'อังกฤษ');
    const click = vi.spyOn(item, 'click');
    expect(netflixEnglish(doc)).toBe(true);
    expect(click).toHaveBeenCalled();
  });
});

describe('youtube English subtitles', () => {
  it('asks the page-world script by window message', () => {
    const win = { location: { origin: 'https://www.youtube.com' }, postMessage: vi.fn() };
    expect(youtubeEnglish(win)).toBe(true);
    expect(win.postMessage).toHaveBeenCalledWith({ ns: 'subbricks', type: 'yt-english' }, 'https://www.youtube.com');
  });
});
