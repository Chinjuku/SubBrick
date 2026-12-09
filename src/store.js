import { newCard } from './scheduler.js';
import { SEED } from './seed.js';

export const KEY = 'flashcards.v1';

// First open (key absent) seeds the starter deck; an empty saved deck stays empty.
export function load(storage, day) {
  const raw = storage.getItem(KEY);
  if (raw === null) {
    const cards = SEED.map(w => newCard(w, day));
    save(cards, storage);
    return cards;
  }
  try {
    const cards = JSON.parse(raw);
    return Array.isArray(cards) ? cards : [];
  } catch {
    storage.setItem(KEY + '.corrupt', raw); // keep unreadable data before the next save overwrites it
    return [];
  }
}

export function save(cards, storage) {
  try {
    storage.setItem(KEY, JSON.stringify(cards));
  } catch (e) {
    console.warn('save failed', e); // quota or private mode: app keeps working in memory
  }
}
