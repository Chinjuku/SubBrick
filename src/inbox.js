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

// Fixes what can be fixed instead of dropping the word: long text is cut, a bad time becomes 0,
// optional fields of the wrong type (e.g. videoId null from a YouTube Shorts page) are left out.
export function repairItem(x) {
  if (!x || typeof x !== 'object' || x.kind !== 'save') return x;
  const cut = (v, max) => (typeof v === 'string' ? v.slice(0, max) : undefined);
  const t = num(x.t) && x.t >= 0 ? x.t : 0;
  const out = { ...x, sentence: cut(x.sentence, 300) ?? '', title: cut(x.title, 200) || x.site || '', t };
  for (const [k, max] of [['meaning', 200], ['pos', 20], ['url', 2000], ['videoId', 64]]) {
    const v = cut(x[k], max);
    if (v) out[k] = v; else delete out[k];
  }
  if (!(num(x.end) && x.end >= t)) delete out.end;
  return out;
}

export function applyInbox({ cards, known }, items, seen, day) {
  const ids = new Set(seen);
  const fresh = [];
  const acked = [];
  let added = 0, dropped = 0;
  for (const raw of items) {
    const item = repairItem(raw);
    if (typeof item?.id === 'string' && item.id) acked.push(item.id);
    if (ids.has(item?.id)) continue;
    if (!validItem(item)) { dropped++; continue; }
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
  return { cards, known, seen: [...seen, ...fresh].slice(-500), acked, added, dropped };
}
