import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Reads the color tokens from the stylesheet, so a later color change cannot silently drop text below 4.5:1.
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const root = css.match(/:root\s*{([^}]*)}/)[1];
const tokens = Object.fromEntries([...root.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]));
const color = name => name === 'white' ? '#FFFFFF' : tokens[name];

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// [text, background] pairs the design uses (design/DESIGN.md contrast table + theme states)
const PAIRS = [
  ['ink', 'cream'], ['ink', 'paper'], ['ink-2', 'cream'], ['ink-2', 'paper'],
  ['white', 'red'], ['white', 'blue'], ['ink', 'yellow'], ['ink', 'green'], ['white', 'green-dk'], ['ink', 'orange'],
  ['red-dk', 'paper'], ['blue-dk', 'paper'], ['blue-dk', 'cream'], ['green-dk', 'paper'], ['cream', 'ink'],
  ['ink', 'yellow-lt'], ['ink-2', 'off'],
  ['white', 'red-dk'], ['blue-dk', 'paper'], // stats: busiest calendar day, planned weekday labels
];

describe('theme contrast', () => {
  it('the formula matches known values', () => {
    expect(ratio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(ratio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });

  it.each(PAIRS)('%s text on %s is at least 4.5:1', (fg, bg) => {
    expect(color(fg), `token --${fg}`).toMatch(/^#/);
    expect(color(bg), `token --${bg}`).toMatch(/^#/);
    expect(ratio(color(fg), color(bg))).toBeGreaterThanOrEqual(4.5);
  });
});
