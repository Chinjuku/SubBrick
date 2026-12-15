import { describe, it, expect } from 'vitest';
import { openDay, addReviewed, goalMet, streak, bump } from '../src/log.js';

const met = (reviewed, due) => ({ reviewed, due });

describe('openDay / addReviewed', () => {
  it('records due once per day', () => {
    const a = openDay({}, '2026-05-01', 7);
    expect(a['2026-05-01']).toEqual({ reviewed: 0, due: 7 });
    expect(openDay(a, '2026-05-01', 99)['2026-05-01'].due).toBe(7);
  });
  it('adds reviewed without mutating, creating missing entries', () => {
    const a = openDay({}, 'd', 3);
    expect(addReviewed(a, 'd').d.reviewed).toBe(1);
    expect(a.d.reviewed).toBe(0);
    expect(addReviewed({}, 'e').e).toEqual({ reviewed: 1, due: 0 });
  });
  it('keeps only the last 400 days', () => {
    let log = {};
    for (let i = 0; i < 400; i++) log[`2024-01-01-${String(i).padStart(3, '0')}`] = met(1, 1);
    const out = openDay(log, '2026-01-01', 1);
    expect(Object.keys(out)).toHaveLength(400);
    expect(out['2024-01-01-000']).toBeUndefined();
    expect(out['2026-01-01']).toBeDefined();
  });
});

describe('goalMet', () => {
  it('needs an entry and reviewed >= min(goal, due)', () => {
    expect(goalMet(undefined, 10)).toBe(false);
    expect(goalMet(met(3, 5), 10)).toBe(false);
    expect(goalMet(met(5, 5), 10)).toBe(true);
    expect(goalMet(met(10, 50), 10)).toBe(true);
    expect(goalMet(met(0, 0), 10)).toBe(true);
  });
});

describe('streak', () => {
  it('counts consecutive met days ending today', () => {
    const log = { '2026-05-01': met(5, 5), '2026-05-02': met(5, 5), '2026-05-03': met(5, 5) };
    expect(streak(log, '2026-05-03', 5)).toBe(3);
  });
  it('is not broken because today is not done yet', () => {
    const log = { '2026-05-01': met(5, 5), '2026-05-02': met(5, 5), '2026-05-03': met(0, 5) };
    expect(streak(log, '2026-05-03', 5)).toBe(2);
  });
  it('breaks on a missed day or a day with no entry', () => {
    const log = { '2026-05-01': met(5, 5), '2026-05-03': met(5, 5), '2026-05-04': met(5, 5) };
    expect(streak(log, '2026-05-04', 5)).toBe(2);
  });
  it('counts a nothing-due day as met', () => {
    const log = { '2026-05-02': met(5, 5), '2026-05-03': met(0, 0) };
    expect(streak(log, '2026-05-03', 5)).toBe(2);
  });
  it('is 0 when neither today nor yesterday is met', () => {
    expect(streak({ '2026-05-01': met(5, 5) }, '2026-05-03', 5)).toBe(0);
  });
  it('crosses month and year ends, including leap day', () => {
    const log = { '2023-12-31': met(1, 1), '2024-01-01': met(1, 1), '2024-02-29': met(1, 1), '2024-03-01': met(1, 1) };
    expect(streak(log, '2024-01-01', 1)).toBe(2);
    expect(streak(log, '2024-03-01', 1)).toBe(2);
  });
});

describe('bump', () => {
  it('adds known counters to a day without mutating', () => {
    const a = openDay({}, 'd', 4);
    const b = bump(bump(a, 'd', { clips: 1, words: 2 }), 'd', { words: 1, quizzes: 1, quizRight: 7, quizTotal: 10 });
    expect(b.d).toEqual({ reviewed: 0, due: 4, clips: 1, words: 3, quizzes: 1, quizRight: 7, quizTotal: 10 });
    expect(a.d).toEqual({ reviewed: 0, due: 4 });
  });
  it('ignores unknown names, zero, negative and non-numbers', () => {
    const a = { d: { reviewed: 1, due: 1 } };
    expect(bump(a, 'd', { nope: 3, words: 0, clips: -1, tests: 'x' })).toBe(a);
    expect(bump({}, 'e', { correct: 1 }).e).toEqual({ reviewed: 0, due: 0, correct: 1 });
  });
});
