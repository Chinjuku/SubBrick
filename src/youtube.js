// Pure helpers for the YouTube import (no DOM, no network) so both the dev server and the page can use them.

const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be']);

export function parseVideoId(input) {
  const s = String(input).trim();
  if (ID.test(s)) return s;
  let url;
  try { url = new URL(s); } catch { return null; }
  if (!HOSTS.has(url.hostname)) return null;
  const id = url.hostname === 'youtu.be'
    ? url.pathname.slice(1)
    : url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  return id && ID.test(id) ? id : null;
}

export const timeLink = (id, t) => `https://youtu.be/${id}?t=${Math.floor(t)}`;

export function formatTime(sec) {
  const s = Math.floor(sec);
  const [h, m, r] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
  const pad = n => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
}

const ENTITIES = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
const decode = s => s.replace(/&(?:amp|quot|#39|lt|gt|nbsp);/g, m => ENTITIES[m]);

// youtube-transcript returns offset/duration in ms (srv3) or seconds (legacy XML).
// shortcut: a caption lasting >100 or starting past 10h is read as ms; fine for real captions.
export function normalizeLines(raw) {
  const ms = raw.some(l => l.duration > 100 || l.offset > 36000);
  const lines = raw.map(l => ({
    text: decode(decode(String(l.text))).replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(),
    t: ms ? l.offset / 1000 : l.offset,
    d: Math.max(0, (ms ? l.duration / 1000 : l.duration) || 0),
  }));
  // auto captions overlap: a line is never spoken past the start of the next one
  lines.forEach((l, i) => { if (lines[i + 1]?.t > l.t) l.d = Math.min(l.d, lines[i + 1].t - l.t); });
  return lines.filter(l => l.text);
}

// Candidate base forms for simple English inflections (running -> run, studies -> study, used -> use)
export function stems(w) {
  const out = [w];
  const add = (base) => {
    out.push(base, base + 'e');
    if (/([b-df-hj-np-tv-z])\1$/.test(base)) out.push(base.slice(0, -1));
  };
  if (w.endsWith('ies')) out.push(w.slice(0, -3) + 'y');
  if (w.endsWith('ily')) out.push(w.slice(0, -3) + 'y');
  if (w.endsWith('ied')) out.push(w.slice(0, -3) + 'y');
  for (const suf of ['ing', 'ed', 'es', 's', 'ly', 'est']) if (w.endsWith(suf) && w.length - suf.length >= 2) add(w.slice(0, -suf.length));
  return out;
}

export const LEVELS = [['mid', 'กลาง'], ['hard', 'ยาก'], ['rare', 'ยากมาก']];
// Level by frequency rank (3,001-6,000 mid, 6,001-10,000 hard, not in the list rare); stems count, e.g. studying -> study.
export function levelOf(word, ranks) {
  const best = Math.min(...stems(word).map(s => ranks.get(s) ?? Infinity));
  return best <= 6000 ? 'mid' : best <= 10000 ? 'hard' : 'rare';
}

export function extractHardWords(lines, common, deckWords, ranks = new Map()) {
  const deck = new Set(deckWords.map(w => w.toLowerCase().trim()));
  const tokenize = text => text.replace(/[\u2018\u2019]/g, "'").split(/[^A-Za-z']+/).filter(Boolean);
  // a word that never appears lowercase is most likely a name (Nancy, Kerrigan)
  const lowerSeen = new Set(lines.flatMap(l => tokenize(l.text)).filter(tk => tk === tk.toLowerCase()));
  const seen = new Set();
  const out = [];
  for (const { text, t, d = 0 } of lines) {
    const norm = text.replace(/[\u2018\u2019]/g, "'");
    let from = 0;
    for (const token of tokenize(text)) {
      const idx = norm.indexOf(token, from);
      from = idx + token.length;
      if (token.includes("'")) continue;
      const w = token.toLowerCase();
      if (w.length < 3 || seen.has(w) || deck.has(w) || !lowerSeen.has(w)) continue;
      seen.add(w);
      if (stems(w).some(s => common.has(s))) continue;
      // `at`: estimated moment the word is spoken, by its character position in the caption line (captions have no per-word times)
      out.push({ word: w, level: levelOf(w, ranks), sentence: text, t, at: t + d * (idx / Math.max(1, norm.length)) });
    }
  }
  return out;
}

// The live log: every word spoken so far (estimated time, 0.5s lookahead), newest first. Rewinding the video shrinks it.
export function logWords(words, now) {
  return words.filter(w => (w.at ?? w.t) <= now + 0.5).reverse();
}
