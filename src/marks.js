import { levelOf, stems } from './youtube.js';

// How a subtitle word is shown, in the extension overlay and on the clip page:
// 'deck' / 'known' dimmed, 'level' highlighted yellow (hard for this learner), '' plain.
// snap: { deck: [word], known: [word], levels: ['mid'|'hard'|'rare'], vocab?: number from the level test }.
// With a test result, a word is hard when its frequency rank is beyond the learner's estimated vocabulary;
// without one, the chosen level bands decide. The 3,000 most common words are never highlighted.
export function wordMark(word, snap, ranks) {
  const w = word.toLowerCase();
  if (snap?.deck?.includes(w)) return 'deck';
  if (snap?.known?.includes(w)) return 'known';
  if (/['\u2019]/.test(w)) return ''; // contractions (you're, didn't) are common words, not in the frequency list
  const rank = Math.min(...stems(w).map(s => ranks.get(s) ?? Infinity));
  if (rank <= 3000) return '';
  if (snap?.vocab > 0) return rank > Math.max(3000, snap.vocab) ? 'level' : '';
  return (snap?.levels ?? ['mid', 'hard', 'rare']).includes(levelOf(w, ranks)) ? 'level' : '';
}
