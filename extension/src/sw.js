// Extension service worker: the only code that calls our server (the API key stays in the server's .env).
import { enqueue } from './bridge.js';
import { getServer } from './server.js';

const store = chrome.storage.local;
let chain = Promise.resolve(); // queue writes one at a time, so two tabs saving at once both land

async function api(path, body) {
  const r = await fetch((await getServer(store)) + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .catch(() => { throw new Error('ติดต่อเซิร์ฟเวอร์ SubBricks ไม่ได้ (รัน npm start หรือยัง? หรือเช็กที่อยู่เซิร์ฟเวอร์ในป๊อปอัป)'); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || `เซิร์ฟเวอร์ตอบ ${r.status}`);
  return d;
}

// answers cached in chrome.storage.local (newest 500), so a replayed scene costs nothing
async function cached(key, id, make) {
  const { [key]: c = {} } = await store.get(key);
  if (id in c) return c[id];
  const v = await make();
  if (v == null) return v;
  const next = { ...c, [id]: v };
  for (const k of Object.keys(next).slice(0, -500)) delete next[k];
  await store.set({ [key]: next });
  return v;
}

const handlers = {
  meaning: m => cached('mcache', `${m.word}|${m.sentence}`,
    async () => (await api('/api/meanings', { words: [{ word: m.word, sentence: m.sentence }] })).meanings?.[m.word] ?? null),
  translate: m => cached('tcache', m.line, async () => (await api('/api/translations', { lines: [m.line] })).th?.[0] ?? null),
  enqueue: m => (chain = chain.then(() => enqueue(store, m.item))),
};

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const run = handlers[msg?.type];
  if (!run) return false;
  run(msg).then(value => reply({ value }), e => reply({ error: e.message }));
  return true; // reply comes later
});
