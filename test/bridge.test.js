import { describe, it, expect, vi } from 'vitest';
import { createBridge, enqueue } from '../extension/src/bridge.js';

const ORIGIN = 'http://localhost:5188';
// chrome.storage.local look-alike: async get(keys) -> {key: value}, async set(obj)
function fakeStorage(init = {}) {
  const data = { ...init };
  return { data, get: async keys => Object.fromEntries([keys].flat().filter(k => k in data).map(k => [k, data[k]])), set: async o => Object.assign(data, o) };
}
function setup(init) {
  const win = { postMessage: vi.fn() };
  const storage = fakeStorage(init);
  const bridge = createBridge({ win, storage, origin: ORIGIN });
  const msg = (data, o = {}) => bridge.onMessage({ source: win, origin: ORIGIN, data: { ns: 'subbricks', ...data }, ...o });
  return { win, storage, bridge, msg };
}
const item = id => ({ id, kind: 'known', word: 'easy', at: 't' });

describe('bridge', () => {
  it('answers hello with the queue and records the hello time', async () => {
    const { win, storage, msg } = setup({ queue: [item('a')] });
    await msg({ type: 'hello', v: 1 });
    expect(win.postMessage).toHaveBeenCalledWith({ ns: 'subbricks', type: 'items', items: [item('a')] }, ORIGIN);
    expect(typeof storage.data.helloAt).toBe('string');
  });
  it('answers hello with an empty list when nothing waits', async () => {
    const { win, msg } = setup();
    await msg({ type: 'hello', v: 1 });
    expect(win.postMessage).toHaveBeenCalledWith({ ns: 'subbricks', type: 'items', items: [] }, ORIGIN);
  });
  it('removes acked items only', async () => {
    const { storage, msg } = setup({ queue: [item('a'), item('b')] });
    await msg({ type: 'ack', ids: ['a', 'zzz'] });
    expect(storage.data.queue).toEqual([item('b')]);
  });
  it('stores a snapshot of word lists', async () => {
    const { storage, msg } = setup();
    await msg({ type: 'snapshot', deck: ['brick'], known: ['easy'], levels: ['hard'] });
    expect(storage.data.snapshot).toMatchObject({ deck: ['brick'], known: ['easy'], levels: ['hard'] });
  });
  it.each([
    ['another window', { source: {} }],
    ['another origin', { origin: 'https://evil.example' }],
  ])('ignores messages from %s', async (_, o) => {
    const { win, storage, msg } = setup({ queue: [item('a')] });
    await msg({ type: 'hello' }, o);
    await msg({ type: 'ack', ids: ['a'] }, o);
    expect(win.postMessage).not.toHaveBeenCalled();
    expect(storage.data.queue).toHaveLength(1);
  });
  it('ignores other namespaces, its own items echo, and bad payloads', async () => {
    const { win, storage, bridge, msg } = setup({ queue: [item('a')] });
    await bridge.onMessage({ source: win, origin: ORIGIN, data: { ns: 'other', type: 'hello' } });
    await msg({ type: 'items', items: [] });
    await msg({ type: 'ack', ids: 'a' });
    await msg({ type: 'snapshot', deck: 'x' });
    expect(win.postMessage).not.toHaveBeenCalled();
    expect(storage.data.queue).toHaveLength(1);
    expect(storage.data.snapshot).toBeUndefined();
  });
  it('pushes the queue to the page when it grows, not when it shrinks', () => {
    const { win, bridge } = setup();
    bridge.onStorage({ queue: { oldValue: [item('a')], newValue: [item('a'), item('b')] } });
    expect(win.postMessage).toHaveBeenCalledTimes(1);
    bridge.onStorage({ queue: { oldValue: [item('a'), item('b')], newValue: [item('b')] } });
    bridge.onStorage({ other: { newValue: 1 } });
    expect(win.postMessage).toHaveBeenCalledTimes(1);
  });
});

describe('enqueue', () => {
  it('adds an item with a fixed id and time to the end', async () => {
    const storage = fakeStorage({ queue: [item('a')] });
    const added = await enqueue(storage, { kind: 'known', word: 'brick' });
    expect(added.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(typeof added.at).toBe('string');
    expect(storage.data.queue).toEqual([item('a'), added]);
  });
});
