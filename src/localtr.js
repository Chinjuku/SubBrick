// Chrome's on-device Translator (en -> th): free, no key. Only used when the model is already installed;
// warm() is called from a click (user activation) to start the one-time download.
const OPTS = { sourceLanguage: 'en', targetLanguage: 'th' };

// a Translator that never answers must not hold the Thai line forever: give up after this long and use the server
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

export function makeLocal(T = globalThis.Translator, ms = 4000) {
  let tr = null;
  const get = async (download) => {
    if (tr || !T) return tr;
    try {
      const a = await within(T.availability(OPTS), ms);
      if (a === 'available' || (download && (a === 'downloadable' || a === 'downloading'))) tr = await within(T.create(OPTS), download ? 600000 : ms);
    } catch { /* no local translator: caller falls back to the server */ }
    return tr;
  };
  return {
    translate: async line => (await get(false))?.translate(line).catch(() => null) ?? null,
    warm: () => get(true),
  };
}
