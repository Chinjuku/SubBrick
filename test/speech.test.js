import { describe, it, expect, afterEach } from 'vitest';
import { pickVoice, speak } from '../src/speech.js';

const v = (lang, localService = false, name = lang) => ({ lang, localService, name });

describe('pickVoice', () => {
  it('exact language match', () => {
    const gb = v('en-GB');
    expect(pickVoice([v('en-AU'), gb, v('en-US')], 'uk')).toBe(gb);
  });
  it('accepts underscore langs', () => {
    const us = v('en_US');
    expect(pickVoice([us], 'us')).toBe(us);
  });
  it('prefers local service voices', () => {
    const local = v('en-US', true, 'local');
    expect(pickVoice([v('en-US', false, 'net'), local], 'us')).toBe(local);
  });
  it('UK prefers Google UK English Female over the local en-GB voice', () => {
    const g = v('en-GB', false, 'Google UK English Female');
    expect(pickVoice([v('en-GB', true, 'Daniel'), g], 'uk')).toBe(g);
    expect(pickVoice([v('en-US', false, 'Google US English'), v('en-US', true, 'Samantha')], 'us').name).toBe('Samantha');
  });
  it('missing voice gives null', () => {
    expect(pickVoice([v('en-US')], 'uk')).toBeNull();
    expect(pickVoice([], 'us')).toBeNull();
  });
});

describe('speak', () => {
  afterEach(() => { delete globalThis.SpeechSynthesisUtterance; });
  const stub = function (text) { this.text = text; };

  it('returns false without a voice', () => {
    globalThis.SpeechSynthesisUtterance = stub;
    const synth = { getVoices: () => [], speak() { throw new Error('no'); }, cancel() {} };
    expect(speak('hi', 'uk', synth)).toBe(false);
  });
  it('returns false without speechSynthesis or utterance ctor', () => {
    expect(speak('hi', 'us', undefined)).toBe(false);
    expect(speak('hi', 'us', { getVoices: () => [v('en-US')] })).toBe(false);
  });
  it('cancels then speaks with lang and voice', () => {
    globalThis.SpeechSynthesisUtterance = stub;
    const voice = v('en-GB');
    const calls = [];
    const synth = { getVoices: () => [voice], cancel: () => calls.push('cancel'), speak: (u) => calls.push(u) };
    expect(speak('colour', 'uk', synth)).toBe(true);
    expect(calls[0]).toBe('cancel');
    expect(calls[1]).toMatchObject({ text: 'colour', lang: 'en-GB', voice });
  });
});
