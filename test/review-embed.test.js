import { describe, it, expect } from 'vitest';
import { embedUrl } from '../src/review.js';

describe('embedUrl', () => {
  it('plays from floor(t) to ceil(end)', () => {
    expect(embedUrl({ videoId: 'abc', t: 12.7, end: 15.2 }))
      .toBe('https://www.youtube-nocookie.com/embed/abc?start=12&end=16&autoplay=1');
  });
  it('defaults the end to t + 4', () => {
    expect(embedUrl({ videoId: 'abc', t: 10 })).toContain('start=10&end=14&');
  });
});
