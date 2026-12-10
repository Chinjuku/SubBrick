import { describe, it, expect } from 'vitest';
import { filterCards, findByWord, newCard, answer, isDue, dueCards, nextDue, addDays, toDateStr } from '../src/scheduler.js';

const T = '2026-12-10';

describe('newCard pos', () => {
  it('keeps part of speech only when given', () => {
    expect(newCard({ word: 'a', meaning: 'b', pos: 'adj.' }, '2026-01-01').pos).toBe('adj.');
    expect('pos' in newCard({ word: 'a', meaning: 'b' }, '2026-01-01')).toBe(false);
  });
});

describe('scheduler', () => {
  it('new card starts in box 1 and is due today', () => {
    const c = newCard({ word: 'vivid', meaning: 'สดใส', example: '' }, T);
    expect(c.box).toBe(1);
    expect(c.due).toBe(T);
    expect(c.id).toBeTruthy();
  });

  it('right answer moves up a box: 1->3 days, 2->7 days', () => {
    const c1 = answer({ box: 1, due: T }, true, T);
    expect(c1).toMatchObject({ box: 2, due: '2026-12-13' });
    const c2 = answer(c1, true, T);
    expect(c2).toMatchObject({ box: 3, due: '2026-12-17' });
  });

  it('box is capped at 3 (7 days)', () => {
    expect(answer({ box: 3, due: T }, true, T)).toMatchObject({ box: 3, due: '2026-12-17' });
  });

  it('wrong answer goes back to box 1, due tomorrow', () => {
    expect(answer({ box: 3, due: T }, false, T)).toMatchObject({ box: 1, due: '2026-12-11' });
  });

  it('answer does not mutate the input card', () => {
    const c = { box: 1, due: T, word: 'x' };
    answer(c, true, T);
    expect(c).toEqual({ box: 1, due: T, word: 'x' });
  });

  it('isDue: past and today are due, future is not', () => {
    expect(isDue({ due: '2026-12-09' }, T)).toBe(true);
    expect(isDue({ due: T }, T)).toBe(true);
    expect(isDue({ due: '2026-12-11' }, T)).toBe(false);
  });

  it('dueCards keeps only due cards', () => {
    const cards = [{ id: 'a', due: T }, { id: 'b', due: '2027-01-01' }, { id: 'c', due: '2026-11-01' }];
    expect(dueCards(cards, T).map(c => c.id)).toEqual(['a', 'c']);
  });

  it('nextDue gives the earliest due date', () => {
    expect(nextDue([{ due: '2026-12-20' }, { due: '2026-12-12' }])).toBe('2026-12-12');
    expect(nextDue([])).toBeUndefined();
  });

  it('addDays crosses month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2027-02-27', 3)).toBe('2027-03-02');
  });

  it('addDays is stable across DST change days', () => {
    // US DST start 2027-03-14; local-date math must not drift
    expect(addDays('2027-03-13', 1)).toBe('2027-03-14');
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15');
  });

  it('toDateStr uses local date parts', () => {
    expect(toDateStr(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('findByWord', () => {
  const cards = [{ word: 'Light', meaning: 'x' }, { word: 'figure out', meaning: 'y' }];
  it('matches ignoring case and spaces', () => {
    expect(findByWord(cards, ' light ')).toBe(cards[0]);
    expect(findByWord(cards, 'FIGURE OUT')).toBe(cards[1]);
  });
  it('returns undefined when absent', () => expect(findByWord(cards, 'lighter')).toBeUndefined());
});

describe('filterCards', () => {
  const cards = [{ word: 'Light', meaning: 'แสง', due: '2026-01-01' }, { word: 'figure out', meaning: 'คิดออก', due: '2026-02-01' }];
  it('matches word or meaning, ignoring case', () => {
    expect(filterCards(cards, 'LIG', false, '2026-03-01')).toEqual([cards[0]]);
    expect(filterCards(cards, 'คิด', false, '2026-03-01')).toEqual([cards[1]]);
    expect(filterCards(cards, '  ', false, '2026-03-01')).toEqual(cards);
  });
  it('can keep only cards due by the given day', () => {
    expect(filterCards(cards, '', true, '2026-01-15')).toEqual([cards[0]]);
    expect(filterCards(cards, 'fig', true, '2026-01-15')).toEqual([]);
  });
});
