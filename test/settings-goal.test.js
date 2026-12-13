import { describe, expect, it } from 'vitest';
import { parseGoal } from '../src/settings.js';

describe('parseGoal', () => {
  it('accepts whole numbers 1 to 100', () => {
    expect(parseGoal('1')).toBe(1);
    expect(parseGoal(' 15 ')).toBe(15);
    expect(parseGoal('100')).toBe(100);
  });
  it('rejects everything else', () => {
    for (const s of ['', '0', '101', '2.5', 'abc', '-3', '1e1']) expect(parseGoal(s)).toBeNull();
  });
});
