import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { sanitize, sampleFile } from '../extension/src/sample.js';

describe('save sample', () => {
  it('keeps tags, class, style, data-* and text only', () => {
    const { document } = new JSDOM('<div id="me" class="cue" style="left:1px" data-x="1" onclick="steal()" aria-label="Jo"><span title="account">Hi<script>x()</script></span><!-- c --><img src="https://t/?a=1"></div>').window;
    const out = sanitize(document.querySelector('div'), document).outerHTML;
    expect(out).toBe('<div class="cue" style="left:1px" data-x="1"><span>Hi</span><img></div>');
  });
  it('names the file and drops the query string', () => {
    const f = sampleFile({ site: 'netflix', url: 'https://www.netflix.com/watch/81?trackId=9&tctx=abc', title: 'Show', html: '<div></div>', now: new Date('2026-12-14T10:20:30Z') });
    expect(f.name).toBe('subbricks-sample-netflix-20261214-102030.html');
    expect(f.text).toContain('https://www.netflix.com/watch/81');
    expect(f.text).not.toContain('trackId');
    expect(f.text).toContain('<div></div>');
  });
});
