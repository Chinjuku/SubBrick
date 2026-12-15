import { describe, it, expect } from 'vitest';
import { validItem, applyInbox } from '../src/inbox.js';

const save = (o = {}) => ({ id: 'a1', kind: 'save', word: 'Brick', sentence: 'A brick.', site: 'netflix', title: 'Show', t: 10, at: 1, ...o });
const known = (o = {}) => ({ id: 'k1', kind: 'known', word: ' Easy ', at: 1, ...o });

describe('validItem', () => {
  it('accepts good items', () => {
    expect(validItem(save())).toBe(true);
    expect(validItem(save({ end: 12, meaning: 'ก้อน', pos: 'n', url: 'u', videoId: 'v' }))).toBe(true);
    expect(validItem(known())).toBe(true);
  });
  it.each([
    [null], ['x'], [save({ id: '' })], [save({ id: 'x'.repeat(101) })], [save({ id: 5 })], [save({ kind: 'other' })],
    [save({ word: '  ' })], [save({ word: 'w'.repeat(41) })], [save({ sentence: 's'.repeat(301) })], [save({ sentence: 1 })],
    [save({ title: 't'.repeat(201) })], [save({ t: -1 })], [save({ t: NaN })], [save({ t: '3' })], [save({ site: 'hulu' })],
    [save({ end: 5 })], [save({ end: Infinity })], [save({ meaning: 'm'.repeat(201) })], [save({ pos: 1 })], [save({ url: 1 })],
    [save({ videoId: 1 })], [known({ word: '' })],
  ])('rejects %j', x => expect(validItem(x)).toBe(false));
});

const state = () => ({ cards: [{ id: 'old', word: 'old', meaning: '', example: '', box: 1, due: '2026-01-01' }], known: [] });

describe('applyInbox', () => {
  it('adds a save to the front with source and added day', () => {
    const r = applyInbox(state(), [save({ end: 12, url: 'https://x', meaning: 'ก้อน' })], [], '2026-02-02');
    expect(r.added).toBe(1);
    expect(r.acked).toEqual(['a1']);
    expect(r.seen).toEqual(['a1']);
    expect(r.cards).toHaveLength(2);
    expect(r.cards[1].id).toBe('old');
    expect(r.cards[0]).toMatchObject({
      word: 'Brick', meaning: 'ก้อน', example: 'A brick.', box: 1, due: '2026-02-02', added: '2026-02-02',
      source: { title: 'Show', t: 10, end: 12, url: 'https://x', site: 'netflix' },
    });
    expect(r.cards[0].source).not.toHaveProperty('videoId');
  });
  it('defaults meaning to empty', () => {
    expect(applyInbox(state(), [save()], [], 'd').cards[0].meaning).toBe('');
  });
  it('acks a duplicate word without a card', () => {
    const r = applyInbox(state(), [save({ word: ' OLD ' })], [], 'd');
    expect(r).toMatchObject({ added: 0, acked: ['a1'] });
    expect(r.cards).toHaveLength(1);
  });
  it('adds normalized known words once', () => {
    const r = applyInbox({ cards: [], known: ['easy'] }, [known(), known({ id: 'k2', word: 'Hard' })], [], 'd');
    expect(r.known).toEqual(['easy', 'hard']);
    expect(r.acked).toEqual(['k1', 'k2']);
  });
  it('is a no-op ack when delivered twice', () => {
    const once = applyInbox(state(), [save()], [], 'd');
    const twice = applyInbox({ cards: once.cards, known: once.known }, [save()], once.seen, 'd');
    expect(twice.cards).toEqual(once.cards);
    expect(twice).toMatchObject({ added: 0, acked: ['a1'], seen: ['a1'] });
    expect(applyInbox(state(), [save(), save()], [], 'd').added).toBe(1);
  });
  it('acks and drops invalid items', () => {
    const r = applyInbox(state(), [save({ site: 'hulu' }), { id: 'z' }], [], 'd'); // t: -1 is repaired now, an unknown site is not
    expect(r).toMatchObject({ added: 0, acked: ['a1', 'z'] });
    expect(r.cards).toHaveLength(1);
  });
  it('keeps the last 500 seen ids and does not mutate', () => {
    const seen = Array.from({ length: 499 }, (_, i) => 's' + i);
    const s = state(), frozen = JSON.stringify(s);
    const r = applyInbox(s, [save(), known()], seen, 'd');
    expect(r.seen).toHaveLength(500);
    expect(r.seen.slice(-2)).toEqual(['a1', 'k1']);
    expect(r.seen[0]).toBe('s1');
    expect(JSON.stringify(s)).toBe(frozen);
    expect(seen).toHaveLength(499);
  });
});

describe('repairItem via applyInbox', () => {
  it('keeps words that only had fixable problems (videoId null from Shorts, long text, bad time)', () => {
    const items = [
      save({ id: 'r1', word: 'one', videoId: null, url: null }),
      save({ id: 'r2', word: 'two', sentence: 's'.repeat(400), title: 't'.repeat(300), meaning: 'm'.repeat(300), t: NaN, end: -5 }),
    ];
    const r = applyInbox(state(), items, [], '2026-01-01');
    expect(r.added).toBe(2);
    expect(r.dropped).toBe(0);
    const two = r.cards.find(c => c.word === 'two');
    expect(two.example).toHaveLength(300);
    expect(two.meaning).toHaveLength(200);
    expect(two.source).toMatchObject({ t: 0 });
    expect(two.source.end).toBeUndefined();
    expect(r.cards.find(c => c.word === 'one').source.videoId).toBeUndefined();
  });
  it('counts words it still cannot use', () => {
    const r = applyInbox(state(), [save({ id: 'x1', site: 'hulu' }), save({ id: 'x2', word: ' ' })], [], '2026-01-01');
    expect(r).toMatchObject({ added: 0, dropped: 2, acked: ['x1', 'x2'] });
  });
});
