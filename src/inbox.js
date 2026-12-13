import { findByWord, newCard } from './scheduler.js';

const SITES = ['youtube', 'netflix', 'disney', 'hbo'];
const str = (v, max = Infinity) => typeof v === 'string' && v.length <= max;
const opt = (v, max) => v === undefined || str(v, max);
const num = v => typeof v === 'number' && Number.isFinite(v);

export function validItem(x) {
  if (!x || typeof x !== 'object' || !str(x.id, 100) || !x.id) return false;
  if (!str(x.word) || x.word.trim().length < 1 || x.word.trim().length > 40) return false;
  if (x.kind === 'known') return true;
  return x.kind === 'save' && str(x.sentence, 300) && str(x.title, 200) && num(x.t) && x.t >= 0
    && SITES.includes(x.site) && (x.end === undefined || (num(x.end) && x.end >= x.t))
    && opt(x.meaning, 200) && opt(x.pos) && opt(x.url) && opt(x.videoId);
}

export function applyInbox({ cards, known }, items, seen, day) {
  const ids = new Set(seen);
  const fresh = [];
  const acked = [];
  let added = 0;
  for (const item of items) {
    if (typeof item?.id === 'string' && item.id) acked.push(item.id);
    if (!validItem(item) || ids.has(item.id)) continue;
    ids.add(item.id);
    fresh.push(item.id);
    const word = item.word.trim();
    if (item.kind === 'known') {
      if (!known.includes(word.toLowerCase())) known = [...known, word.toLowerCase()];
    } else if (!findByWord(cards, word)) {
      const { meaning, sentence, pos, title, t, end, url, site, videoId } = item;
      const source = { title, t, ...(end !== undefined && { end }), ...(url && { url }), site, ...(videoId && { videoId }) };
      cards = [{ ...newCard({ word, meaning: meaning || '', example: sentence, pos, source }, day), added: day }, ...cards];
      added++;
    }
  }
  return { cards, known, seen: [...seen, ...fresh].slice(-500), acked, added };
}
