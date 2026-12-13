import { describe, it, expect } from 'vitest';
import { POSES, toSvg, react, nextStep } from '../src/dam.js';

const base = { page: 'home', due: 0, goalLeft: 0, plan: 'p1', extension: true };
const step = o => nextStep({ ...base, ...o });

describe('react', () => {
  it('maps events to poses', () => {
    for (const e of ['correct', 'saved', 'brick']) expect(react(e)).toBe('happy');
    expect(react('wrong')).toBe('sad');
    expect(react('whatever')).toBe('idle');
    expect(react()).toBe('idle');
  });
});

describe('nextStep', () => {
  it('a: due cards off the review page point to review', () => {
    expect(step({ due: 12 })).toEqual({ pose: 'point', text: 'มี 12 คำรอทบทวน', href: '#/review' });
    expect(step({ due: 3, page: 'clips', plan: null }).href).toBe('#/review');
  });
  it('b: on review, shows remaining and goal, no href', () => {
    const a = step({ page: 'review', due: 5, goalLeft: 3 });
    expect(a.pose).toBe('idle');
    expect(a.text).toContain('5');
    expect(a.text).toContain('3');
    expect('href' in a).toBe(false);
    const b = step({ page: 'review', due: 5 });
    expect(b.text).toContain('5');
    expect(b.text).not.toContain('เป้า');
  });
  it('c: no plan asks for a blueprint; href omitted on home', () => {
    expect(step({ plan: null, page: 'cards' })).toMatchObject({ pose: 'point', href: '#/' });
    expect('href' in step({ plan: null })).toBe(false);
  });
  it('d: clips without extension warns, no href', () => {
    const s = step({ page: 'clips', extension: false });
    expect(s.pose).toBe('point');
    expect(s.text).toContain('Chrome');
    expect('href' in s).toBe(false);
  });
  it('e: nothing due sleeps and suggests clips; href omitted on clips', () => {
    expect(step({})).toMatchObject({ pose: 'sleep', href: '#/clips' });
    expect('href' in step({ page: 'clips' })).toBe(false);
  });
  it('priority: due beats plan, plan beats extension', () => {
    expect(step({ due: 1, plan: null, page: 'clips', extension: false }).href).toBe('#/review');
    expect(step({ plan: null, page: 'clips', extension: false }).text).not.toContain('Chrome');
  });
});

describe('toSvg', () => {
  it.each(['idle', 'happy', 'sad', 'sleep', 'point'])('%s is an accessible crisp svg', name => {
    const s = toSvg(POSES[name], 2, 'แดม');
    expect(s.startsWith('<svg')).toBe(true);
    expect(s.endsWith('</svg>')).toBe(true);
    expect(s).toContain('shape-rendering="crispEdges"');
    expect(s).toContain('role="img"');
    expect(s).toContain('aria-label="แดม"');
    expect(s).toContain('width="64"');
  });
});
