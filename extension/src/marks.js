import { levelOf, stems } from '../../src/youtube.js';

// How the overlay shows a word: deck/known dimmed, words at the user's levels highlighted, common words plain.
export function wordMark(word, snap, ranks) {
  if (snap?.deck.includes(word)) return 'deck';
  if (snap?.known.includes(word)) return 'known';
  if (Math.min(...stems(word).map(s => ranks.get(s) ?? Infinity)) <= 3000) return '';
  return (snap?.levels ?? ['mid', 'hard', 'rare']).includes(levelOf(word, ranks)) ? 'level' : '';
}
