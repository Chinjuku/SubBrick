// HBO Max watch page (play.hbomax.com). NOT VERIFIED LIVE: selectors and fixtures (test/fixtures/hbo) are hand-written
// from the public player markup, not captured from a real session. Capture a sample with the popup and fix them when possible.
import { lines } from './lines.js';

export default {
  id: 'hbo',
  hideCss: '[data-testid="CueBoxContainer"] { opacity: 0 !important; }',
  isWatchPage(url) {
    const u = new URL(url);
    return u.hostname === 'play.hbomax.com' && /^\/video\/watch\//.test(u.pathname);
  },
  cueRoot: doc => doc.querySelector('[data-testid="CueBoxContainer"]'),
  readCue: root => (root ? lines([...root.querySelectorAll('[data-testid="cueBoxRowTextCue"]')]) : []),
  title: doc => ['player-ux-asset-title', 'player-ux-season-episode'].map(id => doc.querySelector(`[data-testid="${id}"]`)?.textContent.trim()).filter(Boolean).join(' · '),
  video: doc => doc.querySelector('video'),
};
