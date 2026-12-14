// Which SubBricks server the extension talks to: localhost by default, or a deployed https address set in the popup.
export const DEFAULT_SERVER = 'http://localhost:5188';

// user input -> origin ("https://host[:port]") or null; plain http only for this computer
export function normalizeServer(input) {
  let u;
  try { u = new URL(String(input ?? '').trim()); } catch { return null; }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) return null;
  if (u.username || u.password) return null;
  return u.origin;
}

export const getServer = async store => (await store.get('server')).server || DEFAULT_SERVER;
