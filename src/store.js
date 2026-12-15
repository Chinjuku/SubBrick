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
    return true;
  } catch (e) {
    console.warn('save failed', e); // quota or private mode: app keeps working in memory
    return false;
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
export const PREFS_KEY = 'flashcards.prefs.v1';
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
    return true;
  } catch (e) {
    console.warn('save prefs failed', e);
    return false;
  }
}

// --- SubBricks keys (subbricks.*): a value of the wrong kind counts as missing ---
const kind = x => Array.isArray(x) ? 'array' : x === null ? 'null' : typeof x;
export function loadJson(storage, key, fallback) {
  try {
    const v = JSON.parse(storage.getItem(key));
    return kind(v) === kind(fallback) ? v : fallback;
  } catch {
    return fallback;
  }
}
export function saveJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn('save failed', key, e); // quota or private mode: app keeps working in memory
    return false;
  }
}

// --- level test history: [{d, vocab, levels, mode: 'typed'|'quick'|'import'}], oldest first, max 100 ---
export const TESTS_KEY = 'subbricks.tests.v1';
const cleanTest = t => {
  const l = cleanLevel(t);
  return l && typeof t.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.d) && l.vocab >= 0 && l.vocab <= 10000
    ? { d: t.d, ...l, mode: ['typed', 'quick', 'import'].includes(t.mode) ? t.mode : 'import' } : null;
};
export const loadTests = (storage = localStorage) => {
  const list = loadJson(storage, TESTS_KEY, []);
  return Array.isArray(list) ? list.map(cleanTest).filter(Boolean) : [];
};
// adds tests (skips ones with the same day and vocab), keeps them by day, and stores at most 100
export function addTests(list, more) {
  const out = [...list];
  for (const t of more.map(cleanTest).filter(Boolean)) if (!out.some(o => o.d === t.d && o.vocab === t.vocab)) out.push(t);
  return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).slice(-100);
}

const SETTINGS_KEY = 'subbricks.settings.v1';
export function loadSettings(storage = localStorage) {
  const s = loadJson(storage, SETTINGS_KEY, {});
  return {
    goal: Number.isInteger(s.goal) && s.goal >= 1 && s.goal <= 100 ? s.goal : 10,
    voice: s.voice === 'uk' ? 'uk' : 'us',
    thaiLine: typeof s.thaiLine === 'boolean' ? s.thaiLine : true,
    // study plan: weekdays 0 (Sunday) to 6, and an optional 'HH:MM' time; shown on the stats page only (no notifications)
    studyDays: Array.isArray(s.studyDays) ? [...new Set(s.studyDays.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [],
    studyTime: typeof s.studyTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.studyTime) ? s.studyTime : '',
  };
}
export const saveSettings = (settings, storage = localStorage) => saveJson(storage, SETTINGS_KEY, settings);

// --- backup file: v2 (SubBricks) adds settings/log/bricks/clips; v1 files from #8 still import ---
export const exportData = (cards, prefs, day, extra = {}) =>
  JSON.stringify({ app: 'subbricks', version: 2, exportedAt: day, cards, known: prefs.known, level: prefs.level, ...extra }, null, 2);
const EXTRA = { settings: 'object', log: 'object', bricks: 'object', clips: 'array', tests: 'array' };

const validCard = c => c && typeof c.id === 'string' && typeof c.word === 'string' && c.word.trim() && typeof c.meaning === 'string'
  && Number.isInteger(c.box) && c.box >= 1 && c.box <= 3 && /^\d{4}-\d{2}-\d{2}$/.test(c.due);

// Throws an Error with a Thai message if the text is not a usable backup.
export function parseBackup(text) {
  let b;
  try { b = JSON.parse(text); } catch { throw new Error('ไฟล์นี้อ่านไม่ได้ (ไม่ใช่ JSON)'); }
  if (!['flashcards', 'subbricks'].includes(b?.app) || !Array.isArray(b.cards)) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของแอปนี้');
  if (!b.cards.every(validCard)) throw new Error('ข้อมูลการ์ดในไฟล์ไม่ถูกต้อง ไม่ได้นำเข้าอะไรเลย');
  const extra = {};
  for (const [k, t] of Object.entries(EXTRA)) if (kind(b[k]) === t) extra[k] = b[k]; // shallow check; callers clean values when applying
  return { cards: b.cards, known: Array.isArray(b.known) ? b.known.filter(w => typeof w === 'string') : [], level: cleanLevel(b.level), extra };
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
