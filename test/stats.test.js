import { describe, expect, it } from 'vitest';
import { badges, bySource, dayActivity, forecast, heat, longestStreak, monthGrid, planCheck, shift, summary, weekday } from '../src/stats.js';

const card = (o = {}) => ({ id: Math.random().toString(36), word: 'w', meaning: '', box: 1, due: '2026-05-01', ...o });

describe('dates', () => {
  it('shifts across months and years, and knows the weekday', () => {
    expect(shift('2026-12-31', 1)).toBe('2027-01-01');
    expect(shift('2026-03-01', -1)).toBe('2026-02-28');
    expect(weekday('2026-12-13')).toBe(0); // a Sunday
  });
  it('builds a Sunday-first month grid', () => {
    const g = monthGrid(2026, 12); // 1 Dec 2026 is a Tuesday
    expect(g[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(g.flat().filter(Boolean)).toHaveLength(31);
    expect(g.every(w => w.length === 7)).toBe(true);
    expect(monthGrid(2028, 2).flat().filter(Boolean)).toHaveLength(29); // leap year
    expect(monthGrid(2026, 2).flat().filter(Boolean).at(-1)).toBe('2026-02-28');
  });
});

describe('dayActivity / heat', () => {
  const cards = [card({ added: '2026-05-01' }), card({ added: '2026-05-01' }), card({ added: '2026-05-02' })];
  const bricks = { earned: [{ w: 'a', d: '2026-05-01' }], built: [] };
  it('reads the log counters', () => {
    const log = { '2026-05-01': { reviewed: 4, due: 5, correct: 3, words: 1, clips: 2, quizzes: 1, quizRight: 8, quizTotal: 10 } };
    expect(dayActivity(log, cards, bricks, '2026-05-01')).toEqual({ reviewed: 4, correct: 3, clips: 2, words: 1, quizzes: 1, quizRight: 8, quizTotal: 10, tests: 0, mastered: 1 });
  });
  it('counts words from cards on days recorded before the counters', () => {
    expect(dayActivity({ '2026-05-01': { reviewed: 0, due: 0 } }, cards, bricks, '2026-05-01').words).toBe(2);
    expect(dayActivity({}, cards, bricks, '2026-05-02').words).toBe(1);
  });
  it('steps heat from 0 to 4', () => {
    const a = n => ({ reviewed: n, words: 0, clips: 0, quizzes: 0, tests: 0 });
    expect([0, 1, 5, 15, 30, 200].map(n => heat(a(n)))).toEqual([0, 1, 2, 3, 4, 4]);
  });
});

describe('forecast', () => {
  it('puts overdue cards on today and ignores ones past the window', () => {
    const cards = [card({ due: '2026-04-01' }), card({ due: '2026-05-01' }), card({ due: '2026-05-03' }), card({ due: '2026-06-30' })];
    const f = forecast(cards, '2026-05-01', 7);
    expect(f).toHaveLength(7);
    expect(f[0]).toEqual({ day: '2026-05-01', due: 2 });
    expect(f[2]).toEqual({ day: '2026-05-03', due: 1 });
    expect(f.reduce((s, x) => s + x.due, 0)).toBe(3);
  });
});

describe('summary', () => {
  const log = {
    '2026-05-01': { reviewed: 10, due: 10 },            // before counters: no accuracy
    '2026-05-02': { reviewed: 10, due: 10, correct: 8 },
    '2026-05-03': { reviewed: 10, due: 10, correct: 6, clips: 2, quizzes: 2, quizRight: 15, quizTotal: 20, quizPerfect: 1 },
    '2026-05-05': { reviewed: 1, due: 9 },              // gap on the 4th, goal missed on the 5th
  };
  it('totals the deck, accuracy and streaks', () => {
    const s = summary({ cards: [card({ box: 1 }), card({ box: 3 }), card({ box: 3 })], log, bricks: { earned: [], built: [{ id: 'x', d: 'd' }] }, clips: [{}], tests: [{}], today: '2026-05-05', goal: 10 });
    expect(s).toMatchObject({ words: 3, box: [1, 0, 2], mastered: 2, reviewed: 31, accuracy: 70, longest: 3, streak: 0, clips: 2, quizzes: 2, quizAccuracy: 75, quizPerfect: 1, tests: 1, built: 1, activeDays: 4 });
  });
  it('has no accuracy before anything was graded', () => {
    expect(summary({ cards: [], log: {}, bricks: { earned: [], built: [] }, today: '2026-05-05', goal: 10 })).toMatchObject({ accuracy: null, quizAccuracy: null, longest: 0 });
  });
  it('longest streak breaks on a missing day', () => {
    expect(longestStreak({ '2026-01-01': { reviewed: 5, due: 5 }, '2026-01-03': { reviewed: 5, due: 5 } }, 10)).toBe(1);
  });
});

describe('bySource / planCheck / badges', () => {
  it('groups cards by site, old YouTube urls included', () => {
    const cards = [card({ source: { site: 'netflix', title: 't' } }), card({ source: { title: 't', url: 'https://youtu.be/dQw4w9WgXcQ' } }), card(), card()];
    expect(bySource(cards)).toEqual([{ site: 'none', name: 'เพิ่มเอง', count: 2 }, { site: 'netflix', name: 'Netflix', count: 1 }, { site: 'youtube', name: 'YouTube', count: 1 }]);
  });
  it('checks planned weekdays against activity', () => {
    const log = { '2026-12-14': { reviewed: 3, due: 3 }, '2026-12-16': { reviewed: 0, due: 3 } };
    const r = planCheck(log, [], { earned: [] }, [1, 3], '2026-12-13', '2026-12-19'); // Mon 14, Wed 16
    expect(r).toMatchObject({ planned: 2, done: 1 });
    expect(planCheck(log, [], {}, [], '2026-12-13', '2026-12-19').planned).toBe(0);
  });
  it('earns badges with progress', () => {
    const b = badges({ words: 60, mastered: 2, longest: 3, clips: 0, quizPerfect: 0, built: 0 });
    expect(b.find(x => x.id === 'word50')).toMatchObject({ earned: true, have: 50 });
    expect(b.find(x => x.id === 'word100')).toMatchObject({ earned: false, have: 60, goal: 100 });
    expect(b.find(x => x.id === 'streak3').earned).toBe(true);
  });
});
