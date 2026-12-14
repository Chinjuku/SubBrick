import { describe, it, expect, vi } from 'vitest';
vi.mock('../src/css/welcome.css', () => ({}));
import { roadmap } from '../src/welcome.js';

const ctx = over => ({
  today: () => ({ reviewed: 0, met: false }), cards: [], clips: [], extension: false,
  prefs: {}, settings: { goal: 10 }, bricks: { earned: [] }, ...over,
});

describe('welcome roadmap', () => {
  it('starts with nothing done and the level test first', () => {
    const s = roadmap(ctx());
    expect(s.map(x => x.id)).toEqual(['level', 'clips', 'ext', 'review', 'goal', 'bricks', 'cards']);
    expect(s.every(x => !x.done)).toBe(true);
  });
  it('ticks steps from data the app already keeps', () => {
    const s = roadmap(ctx({ prefs: { level: { levels: ['hard'] } }, extension: true, cards: [{ box: 2 }], bricks: { earned: [{ w: 'a' }] } }));
    const done = Object.fromEntries(s.map(x => [x.id, x.done]));
    expect(done).toMatchObject({ level: true, clips: false, ext: true, review: true, bricks: true, cards: true, goal: false });
  });
  it('shows the user\'s own daily goal', () => {
    expect(roadmap(ctx({ settings: { goal: 25 } })).find(x => x.id === 'goal').time).toBe('เป้า 25 ใบ');
  });
});
