// YouTube watch page (fixture: test/fixtures/youtube). Reads the caption text already on screen; never touches the stream.
import { youtubeEnglish } from './english.js';
const text = el => el?.textContent.replace(/\s+/g, ' ').trim() ?? '';

export default {
  id: 'youtube',
  forceEnglish: () => youtubeEnglish(),
  hideCss: '.ytp-caption-window-container { opacity: 0 !important; }', // our overlay shows the same lines
  isWatchPage(url) {
    const u = new URL(url);
    return u.hostname === 'www.youtube.com' && u.pathname === '/watch' && u.searchParams.has('v');
  },
  cueRoot: doc => doc.querySelector('.ytp-caption-window-container'),
  readCue: root => (root ? [...root.querySelectorAll('.caption-visual-line')].map(text).filter(Boolean) : []),
  title: doc => text(doc.querySelector('h1.ytd-watch-metadata')) || doc.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube$/, ''),
  video: doc => doc.querySelector('video.html5-main-video') ?? doc.querySelector('video'),
  // YouTube cards can replay their sentence in review
  // watch?v=ID and /shorts/ID; nothing when the page has no video id (the word is still saved, without a replay link)
  link(url, t) {
    const u = new URL(url);
    const videoId = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|live)\/([\w-]{6,})/)?.[1];
    return videoId ? { videoId, url: `https://youtu.be/${videoId}?t=${Math.floor(t)}` } : {};
  },
};
