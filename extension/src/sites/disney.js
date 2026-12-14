// Disney+ watch page. NOT VERIFIED LIVE: selectors and fixtures (test/fixtures/disney) are hand-written from the
// public player markup, not captured from a real session. Capture a sample with the popup and fix them when possible.
import { lines } from './lines.js';

export default {
  id: 'disney',
  hideCss: '.dss-subtitle-renderer-cue-window { opacity: 0 !important; }',
  isWatchPage(url) {
    const u = new URL(url);
    return u.hostname === 'www.disneyplus.com' && /^(\/[a-z]{2}(-[a-z]{2})?)?\/(video|play)\/[\w-]+/.test(u.pathname);
  },
  cueRoot: doc => doc.querySelector('.dss-subtitle-renderer-cue-window'),
  readCue: root => (root ? lines([...root.querySelectorAll('.dss-subtitle-renderer-cue')]) : []),
  title: doc => [...doc.querySelectorAll('.title-field, .subtitle-field')].map(e => e.textContent.trim()).filter(Boolean).join(' · '),
  video: doc => doc.querySelector('video'),
};
