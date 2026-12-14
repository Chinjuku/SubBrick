// Chrome's on-device Translator (en -> th): free, no key. Only used when the model is already installed;
// warm() is called from a click (user activation) to start the one-time download.
const OPTS = { sourceLanguage: 'en', targetLanguage: 'th' };

export function makeLocal(T = globalThis.Translator) {
  let tr = null;
  const get = async (download) => {
    if (tr || !T) return tr;
    try {
      const a = await T.availability(OPTS);
      if (a === 'available' || (download && (a === 'downloadable' || a === 'downloading'))) tr = await T.create(OPTS);
    } catch { /* no local translator: caller falls back to the server */ }
    return tr;
  };
  return {
    translate: async line => (await get(false))?.translate(line).catch(() => null) ?? null,
    warm: () => get(true),
  };
}
