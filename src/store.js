import { findByWord, newCard } from './scheduler.js';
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

const LEVEL_IDS = ['mid', 'hard', 'rare']; // same ids as LEVELS in youtube.js
// Anything stored or imported must be {vocab: number, levels: [known ids]}; otherwise it is dropped (a bad value used to crash the page).
export function cleanLevel(l) {
  if (!l || typeof l.vocab !== 'number' || !Array.isArray(l.levels)) return null;
  const levels = l.levels.filter(id => LEVEL_IDS.includes(id));
  return levels.length ? { vocab: l.vocab, levels } : null;
}

// --- prefs: words the user already knows (never offered on import) and the placement-test result ---
const PREFS_KEY = 'flashcards.prefs.v1';
const emptyPrefs = () => ({ known: [], level: null, asked: false }); // asked: the first-visit level test was offered

export function loadPrefs(storage) {
  try {
    const p = JSON.parse(storage.getItem(PREFS_KEY));
    return { known: Array.isArray(p?.known) ? p.known : [], level: cleanLevel(p?.level), asked: !!p?.asked };
  } catch {
    return emptyPrefs();
  }
}

export function savePrefs(prefs, storage) {
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (e) {
    console.warn('save prefs failed', e);
  }
}

// --- backup file ---
export const exportData = (cards, prefs, day) => JSON.stringify({ app: 'flashcards', version: 1, exportedAt: day, cards, known: prefs.known, level: prefs.level }, null, 2);

const validCard = c => c && typeof c.id === 'string' && typeof c.word === 'string' && c.word.trim() && typeof c.meaning === 'string'
  && Number.isInteger(c.box) && c.box >= 1 && c.box <= 3 && /^\d{4}-\d{2}-\d{2}$/.test(c.due);

// Throws an Error with a Thai message if the text is not a usable backup.
export function parseBackup(text) {
  let b;
  try { b = JSON.parse(text); } catch { throw new Error('ไฟล์นี้อ่านไม่ได้ (ไม่ใช่ JSON)'); }
  if (b?.app !== 'flashcards' || !Array.isArray(b.cards)) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของแอปนี้');
  if (!b.cards.every(validCard)) throw new Error('ข้อมูลการ์ดในไฟล์ไม่ถูกต้อง ไม่ได้นำเข้าอะไรเลย');
  return { cards: b.cards, known: Array.isArray(b.known) ? b.known.filter(w => typeof w === 'string') : [], level: cleanLevel(b.level) };
}

// Adds only words not in the deck yet (never overwrites a card or its progress) and unions the known words.
export function mergeBackup(cards, known, backup) {
  const out = [...cards], added = [];
  const ids = new Set(out.map(c => c.id));
  for (const c of backup.cards) {
    if (findByWord(out, c.word)) continue;
    const card = ids.has(c.id) ? { ...c, id: crypto.randomUUID() } : c; // two cards sharing an id would be graded/deleted together
    ids.add(card.id);
    out.unshift(card);
    added.push(card);
  }
  const norm = w => w.trim().toLowerCase();
  const knownSet = new Set(known.map(norm));
  const newKnown = [...new Set(backup.known.map(norm))].filter(w => w && !knownSet.has(w));
  return { cards: out, addedCards: added.length, skipped: backup.cards.length - added.length, known: [...knownSet, ...newKnown], addedKnown: newKnown.length };
}
