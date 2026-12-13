import { describe, it, expect } from 'vitest';
import { variantOf } from '../src/variants.js';

describe('variantOf', () => {
  it('color/colour both ways', () => {
    expect(variantOf('color')).toEqual({ kind: 'spelling', region: 'us', other: 'colour' });
    expect(variantOf('colour')).toEqual({ kind: 'spelling', region: 'uk', other: 'color' });
  });
  it('center/centre', () => {
    expect(variantOf('center')).toMatchObject({ region: 'us', other: 'centre' });
    expect(variantOf('centre')).toMatchObject({ region: 'uk', other: 'center' });
  });
  it('usage pairs carry Thai', () => {
    expect(variantOf('apartment')).toEqual({ kind: 'usage', region: 'us', other: 'flat', th: 'อพาร์ตเมนต์' });
    expect(variantOf('lift')).toMatchObject({ kind: 'usage', region: 'uk', other: 'elevator' });
  });
  it('word without variant is null', () => {
    expect(variantOf('table')).toBeNull();
    expect(variantOf('')).toBeNull();
  });
  it('normalizes case and whitespace', () => {
    expect(variantOf('  Colour ')).toMatchObject({ region: 'uk', other: 'color' });
  });
  it('ambiguous license is not tagged', () => {
    expect(variantOf('license')).toBeNull();
  });
});

describe('variantOf skips words that would mislabel', () => {
  it('ambiguous everyday words and VarCon fragments get no tag', () => {
    for (const w of ['check', 'checks', 'tire', 'story', 'prize', 'learned', 'meter', 'among', 'dependent', 'ce', 'eq', 'eric', 'niger', 'sake', 'mats', 'perv'])
      expect(variantOf(w), w).toBeNull();
  });
});
