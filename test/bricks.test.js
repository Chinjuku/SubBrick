import { describe, it, expect } from 'vitest';
import { BLUEPRINTS, slots, toSvg } from '../src/blueprints.js';
import { syncBricks, layout, completePlan, pickPlan, planStatus } from '../src/bricks.js';

const empty = { earned: [], plan: null, built: [] };
const card = (word, box) => ({ word, box });
const ledger = (n, extra = {}) => ({ ...empty, earned: Array.from({ length: n }, (_, i) => ({ w: 'w' + i, d: '2026-01-01' })), ...extra });

describe('blueprints', () => {
  it('has the agreed sizes', () => {
    expect(Object.fromEntries(BLUEPRINTS.map(b => [b.id, b.size]))).toEqual({ lodge: 46, cottage: 72, lighthouse: 80, castle: 148, temple: 212, rocket: 112 });
  });
  it('places bottom row first, left to right', () => {
    const s = slots(BLUEPRINTS[0]);
    expect(s[0]).toMatchObject({ y: 4, x: 0 });
    expect(s[1]).toMatchObject({ y: 4, x: 1 });
    expect(s[12].y).toBe(3);
  });
  it('renders ghosts and a Thai label', () => {
    const svg = toSvg(BLUEPRINTS[0], 37);
    expect(svg).toContain('aria-label="บ้านแดม 37/46 ก้อน"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('stroke-dasharray="2 2"');
  });
});

describe('syncBricks', () => {
  it('gives retroactive bricks to box-3 cards only', () => {
    const b = syncBricks([card('cat', 3), card('dog', 1), card('fox', 3)], empty, '2026-03-01');
    expect(b.earned).toEqual([{ w: 'cat', d: '2026-03-01' }, { w: 'fox', d: '2026-03-01' }]);
    expect(empty.earned).toEqual([]);
  });
  it('never double-awards a word (case/space variants)', () => {
    const b = syncBricks([card(' Cat ', 3), card('cat', 3)], empty, 'd1');
    expect(b.earned).toHaveLength(1);
    expect(b.earned[0].w).toBe('cat');
    expect(syncBricks([card('CAT', 3)], b, 'd2')).toBe(b);
  });
  it('keeps the brick after a fall to box 1 or deletion', () => {
    const b = syncBricks([card('cat', 3)], empty, 'd1');
    expect(syncBricks([card('cat', 1)], b, 'd2')).toBe(b);
    expect(syncBricks([], b, 'd2').earned).toHaveLength(1);
  });
});

describe('layout', () => {
  it('fills finished, then current, then spare', () => {
    const b = ledger(46 + 80 + 5, { built: [{ id: 'lodge', d: 'x' }], plan: 'lighthouse' });
    const l = layout(b, BLUEPRINTS);
    expect(l.current).toMatchObject({ id: 'lighthouse', placed: 80, size: 80 });
    expect(l.current.words[0]).toBe('w46');
    expect(l.spare).toBe(5);
    expect(l.built).toEqual([{ id: 'lodge', d: 'x' }]);
  });
  it('spare goes into the next blueprint picked', () => {
    let b = ledger(50, { plan: 'lodge' });
    b = completePlan(b, BLUEPRINTS, '2026-02-02');
    expect(layout(b, BLUEPRINTS)).toMatchObject({ current: null, spare: 4 });
    b = pickPlan(b, 'cottage');
    expect(layout(b, BLUEPRINTS).current).toMatchObject({ placed: 4, words: ['w46', 'w47', 'w48', 'w49'] });
  });
});

describe('completePlan / pickPlan', () => {
  it('completes only a full plan', () => {
    const part = ledger(10, { plan: 'lodge' });
    expect(completePlan(part, BLUEPRINTS, 'd')).toBe(part);
    const full = ledger(46, { plan: 'lodge' });
    const done = completePlan(full, BLUEPRINTS, '2026-02-02');
    expect(done).toMatchObject({ plan: null, built: [{ id: 'lodge', d: '2026-02-02' }] });
    expect(full.plan).toBe('lodge');
  });
  it('picks any blueprint, and can switch the current plan', () => {
    expect(pickPlan(empty, 'nope')).toBe(empty);
    expect(pickPlan(empty, 'castle').plan).toBe('castle');
    expect(pickPlan(ledger(5, { plan: 'lodge' }), 'castle').plan).toBe('castle'); // switch before the current one is done
    expect(pickPlan(empty, 'lodge').plan).toBe('lodge');
    const active = ledger(5, { plan: 'lodge' });
    expect(pickPlan(active, 'lodge')).toBe(active);
    const after = ledger(50, { built: [{ id: 'lodge', d: 'x' }], plan: 'lodge' });
    const switched = pickPlan(after, 'cottage');
    expect(switched.plan).toBe('cottage');
    expect(layout(switched, BLUEPRINTS).current.placed).toBe(4); // bricks move with the plan
  });
});

describe('toSvg drop', () => {
  it('marks only the given brick for the drop animation', () => {
    const svg = toSvg(BLUEPRINTS[0], 3, 2, 2);
    expect(svg.match(/class="drop"/g)).toHaveLength(1);
    expect(toSvg(BLUEPRINTS[0], 3)).not.toContain('drop');
  });
});

import { nextBricks } from '../src/bricks.js';
describe('nextBricks', () => {
  it('counts box-2 cards not yet earned and finds the soonest due', () => {
    const cards = [
      { word: 'a', box: 2, due: '2026-12-17' }, { word: 'B', box: 2, due: '2026-12-15' },
      { word: 'c', box: 1, due: '2026-12-15' }, { word: 'd', box: 2, due: '2026-12-14' },
    ];
    expect(nextBricks(cards, { earned: [{ w: 'd', d: '2026-12-01' }] })).toEqual({ count: 2, soonest: '2026-12-15' });
    expect(nextBricks([], { earned: [] })).toEqual({ count: 0, soonest: null });
  });
});

describe('planStatus', () => {
  it('keeps every blueprint open', () => {
    const st = b => planStatus(b).map(p => `${p.id}:${p.unlocked ? 'open' : 'locked'}${p.built ? '+built' : ''}${p.current ? '+now' : ''}`);
    expect(st(empty)).toEqual(['lodge:open', 'cottage:open', 'lighthouse:open', 'castle:open', 'temple:open', 'rocket:open']);
    expect(st({ ...empty, plan: 'cottage', built: [{ id: 'lodge', d: 'x' }] }))
      .toEqual(['lodge:open+built', 'cottage:open+now', 'lighthouse:open', 'castle:open', 'temple:open', 'rocket:open']);
  });
});
