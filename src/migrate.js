import { KEY, PREFS_KEY, loadJson, saveJson } from './store.js';

const META = 'subbricks.meta.v1', BACKUP = 'subbricks.backup.v1';

// One-time upgrade from #8. The #8 keys stay the live data and are never rewritten;
// a raw copy is kept once. Run before load(), which seeds or rewrites the deck.
// Returns true only when the upgrade ran now; a failed write leaves no marker, so it retries next start.
export function migrate(storage, day) {
  if (loadJson(storage, META, {}).schema >= 2) return false;
  const backedUp = storage.getItem(BACKUP) !== null
    || saveJson(storage, BACKUP, { at: day, cards: storage.getItem(KEY), prefs: storage.getItem(PREFS_KEY) });
  return backedUp && saveJson(storage, META, { schema: 2, migratedAt: day });
}
