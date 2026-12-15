import { describe, it, expect } from 'vitest';
import { ICONS, iconSvg } from '../src/icons.js';

describe('nav icons', () => {
  it('has a 16x16 grid for each nav page', () => {
    for (const name of ['home', 'review', 'clips', 'cards', 'stats', 'settings']) {
      const g = ICONS[name];
      expect(g, name).toHaveLength(16);
      expect(g.every(r => r.length === 16), name).toBe(true);
    }
  });
  it('renders crisp, decorative SVG in the text color', () => {
    const s = iconSvg('home');
    expect(s).toMatch(/^<svg[^>]*viewBox="0 0 16 16"[^>]*aria-hidden="true"/);
    expect(s).toContain('crispEdges');
    expect(s).toContain('currentColor');
  });
});
