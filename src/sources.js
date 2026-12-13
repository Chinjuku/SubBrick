import { parseVideoId } from './youtube.js';

// #8 cards store only {title, url, t}; derive the site and video id without rewriting the card.
export function sourceOf(card) {
  const src = card.source;
  if (!src) return null;
  if (src.site) return src;
  const videoId = src.url && parseVideoId(src.url);
  return videoId ? { ...src, site: 'youtube', videoId } : src;
}
