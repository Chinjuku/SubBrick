// Netflix watch page (fixture: test/fixtures/netflix). Reads the caption text on screen only; never touches the stream or DRM.
// Never set video.currentTime here: Netflix treats a direct seek as an error and leaves the player.
import { lines } from './lines.js';
import { netflixEnglish } from './english.js';

export default {
  id: 'netflix',
  hideCss: '.player-timedtext { opacity: 0 !important; }',
  isWatchPage(url) {
    const u = new URL(url);
    return u.hostname === 'www.netflix.com' && /^\/watch\/\d+/.test(u.pathname);
  },
  cueRoot: doc => doc.querySelector('.player-timedtext'),
  readCue: root => (root ? lines([root]) : []),
  // only present while the player controls show; the overlay keeps the last one it saw
  title: doc => [...(doc.querySelector('[data-uia="video-title"]')?.children ?? [])].map(e => e.textContent.trim()).filter(Boolean).join(' · '),
  // bottom bar (time, play, subtitles); Netflix removes it from the page when it hides
  forceEnglish: doc => netflixEnglish(doc),
  controls: doc => doc.querySelector('.watch-video--bottom-controls-container'),
  video: doc => doc.querySelector('[data-uia="video-canvas"] video') ?? doc.querySelector('video'),
  link: (url, t) => ({ url: `https://www.netflix.com/watch/${new URL(url).pathname.split('/')[2]}?t=${Math.floor(t)}` }),
};
