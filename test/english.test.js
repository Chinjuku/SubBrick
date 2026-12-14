import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { netflixPick, netflixEnglish, youtubeEnglish } from '../extension/src/sites/english.js';
import { english } from '../extension/src/yt-main.js';

const page = n => new JSDOM(readFileSync(new URL(`./fixtures/netflix/${n}.html`, import.meta.url), 'utf8')).window.document;
const text = el => el.textContent.trim();

describe('netflix English audio + subtitles', () => {
  it('does nothing when both are already English', () => {
    expect(netflixPick(page('menu-english-on'))).toBeNull();
  });
  it('switches the audio first, to the original English track', () => {
    const el = netflixPick(page('menu-thai-on'));
    expect(el.getAttribute('data-uia')).toBe('audio-item-อังกฤษ [ต้นฉบับ]');
  });
  it('then picks plain English subtitles before the hearing-impaired variant', () => {
    const el = netflixPick(page('menu-audio-en-subs-thai'));
    expect(el.getAttribute('data-uia')).toBe('subtitle-item-อังกฤษ');
  });
  it('treats English audio description as not English', () => {
    expect(text(netflixPick(page('menu-audio-described')))).toBe('อังกฤษ [ต้นฉบับ]');
  });
  it('knows when the menu is closed', () => {
    expect(netflixPick(page('menu-closed'))).toBeUndefined();
  });
  it('opens the menu once, then waits for it', () => {
    const doc = page('menu-closed'), click = vi.spyOn(doc.querySelector('button'), 'click');
    expect(netflixEnglish(doc, 10_000)).toBe(false);
    expect(netflixEnglish(doc, 10_250)).toBe(false);
    expect(click).toHaveBeenCalledTimes(1);
  });
  it('clicks one item per step and finishes only when nothing is left', () => {
    const doc = page('menu-thai-on');
    const item = doc.querySelector('[data-uia="audio-item-อังกฤษ [ต้นฉบับ]"]'), click = vi.spyOn(item, 'click');
    expect(netflixEnglish(doc, 50_000)).toBe(false);
    expect(click).toHaveBeenCalled();
    expect(netflixEnglish(page('menu-english-on'), 60_000)).toBe(true);
  });
});

describe('youtube English audio + subtitles', () => {
  const track = (id, extra = {}) => ({ getLanguageInfo: () => ({ id, ...extra }) });
  const player = (audio, tracks, caption) => ({
    getAudioTrack: () => audio, getAvailableAudioTracks: () => tracks, setAudioTrack: vi.fn(),
    getOption: () => caption, setOption: vi.fn(), isSubtitlesOn: () => false, toggleSubtitlesOn: vi.fn(),
  });
  it('moves a dubbed video back to the original English audio and turns English subtitles on', () => {
    const orig = track('en-US.4', { isDefault: true }), dub = track('en.3', { isAutoDubbed: true }), th = track('th.3');
    const p = player(th, [th, dub, orig], { languageCode: 'th' });
    english(p);
    expect(p.setAudioTrack).toHaveBeenCalledWith(orig);
    expect(p.setOption).toHaveBeenCalledWith('captions', 'track', { languageCode: 'en' });
    expect(p.toggleSubtitlesOn).toHaveBeenCalled();
  });
  it('leaves single-track and already-English videos alone', () => {
    const en = track('en.4');
    const p = player(en, [en], { languageCode: 'en' });
    english(p);
    expect(p.setAudioTrack).not.toHaveBeenCalled();
    expect(p.setOption).not.toHaveBeenCalled();
  });
  it('asks the page-world script by window message', () => {
    const win = { location: { origin: 'https://www.youtube.com' }, postMessage: vi.fn() };
    expect(youtubeEnglish(win)).toBe(true);
    expect(win.postMessage).toHaveBeenCalledWith({ ns: 'subbricks', type: 'yt-english' }, 'https://www.youtube.com');
  });
});
