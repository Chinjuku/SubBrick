// Passes words saved in the extension to the open SubBricks tab (contract: docs/PLAN.md section 4, option A).
// Both sides only trust messages from this window, this origin, namespace 'subbricks'.
export const NS = 'subbricks';
const strings = a => Array.isArray(a) && a.every(s => typeof s === 'string');

export function createBridge({ win, storage, origin }) {
  const post = data => win.postMessage({ ns: NS, ...data }, origin);
  const sendQueue = async () => post({ type: 'items', items: (await storage.get('queue')).queue ?? [] });
  return {
    async onMessage(e) {
      const d = e.data;
      if (e.source !== win || e.origin !== origin || d?.ns !== NS) return;
      if (d.type === 'hello') {
        await storage.set({ helloAt: new Date().toISOString() });
        await sendQueue();
      } else if (d.type === 'ack' && strings(d.ids)) {
        const { queue = [] } = await storage.get('queue');
        await storage.set({ queue: queue.filter(i => !d.ids.includes(i.id)) });
      } else if (d.type === 'snapshot' && strings(d.deck) && strings(d.known) && strings(d.levels)) {
        const vocab = Number.isInteger(d.vocab) && d.vocab >= 0 && d.vocab <= 10000 ? d.vocab : 0; // level-test estimate, for highlighting
        await storage.set({ snapshot: { deck: d.deck, known: d.known, levels: d.levels, vocab, at: new Date().toISOString() } });
      }
    },
    // chrome.storage.onChanged: a word saved in another tab reaches an app tab that is already open
    onStorage(changes) {
      const q = changes.queue;
      if (q && (q.newValue?.length ?? 0) > (q.oldValue?.length ?? 0)) post({ type: 'items', items: q.newValue });
    },
  };
}

// The id is made once here and never changes, so the app can drop repeats (at-least-once delivery).
// shortcut: read-modify-write without a lock, fine while only the popup writes; T15 routes saves through the service worker
export async function enqueue(storage, item) {
  const added = { ...item, id: crypto.randomUUID(), at: new Date().toISOString() };
  const { queue = [] } = await storage.get('queue');
  await storage.set({ queue: [...queue, added] });
  return added;
}
