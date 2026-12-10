// Leitner boxes: box -> days until next review
export const INTERVALS = { 1: 1, 2: 3, 3: 7 };
const MAX_BOX = 3;

const pad = n => String(n).padStart(2, '0');
export const toDateStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  // noon avoids DST edges; Date normalizes month/year overflow
  return toDateStr(new Date(y, m - 1, d + days, 12));
}

export function newCard({ word, meaning, example = '', pos, source }, day) {
  return { id: crypto.randomUUID(), word, meaning, example, ...(pos && { pos }), ...(source && { source }), box: 1, due: day };
}

export function answer(card, correct, day) {
  const box = correct ? Math.min(card.box + 1, MAX_BOX) : 1;
  return { ...card, box, due: addDays(day, INTERVALS[box]) };
}

// YYYY-MM-DD strings compare correctly as text
export const isDue = (card, day) => card.due <= day;
export const dueCards = (cards, day) => cards.filter(c => isDue(c, day));
export const nextDue = cards => cards.map(c => c.due).sort()[0];

// Same spelling (ignoring case and surrounding spaces) counts as the same word.
export const findByWord = (cards, word) => cards.find(c => c.word.trim().toLowerCase() === word.trim().toLowerCase());

// Card list filter: text in word or meaning (ignoring case), optionally only cards due on `day`.
export function filterCards(cards, query, dueOnly, day) {
  const q = query.trim().toLowerCase();
  return cards.filter(c => (!dueOnly || isDue(c, day)) && (!q || c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q)));
}
