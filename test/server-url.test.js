import { describe, it, expect } from 'vitest';
import { normalizeServer, getServer, DEFAULT_SERVER } from '../extension/src/server.js';

describe('normalizeServer', () => {
  it('keeps https origins and drops paths', () => {
    expect(normalizeServer(' https://sub.example.com/app/ ')).toBe('https://sub.example.com');
    expect(normalizeServer('https://sub.example.com:8443')).toBe('https://sub.example.com:8443');
  });
  it('allows plain http only for this computer', () => {
    expect(normalizeServer('http://localhost:5188')).toBe('http://localhost:5188');
    expect(normalizeServer('http://127.0.0.1:5188')).toBe('http://127.0.0.1:5188');
    expect(normalizeServer('http://sub.example.com')).toBeNull();
  });
  it('rejects junk, other schemes and credentials', () => {
    for (const bad of ['', 'sub.example.com', 'javascript:alert(1)', 'ftp://x.com', 'https://u:p@x.com', null]) expect(normalizeServer(bad)).toBeNull();
  });
});

describe('getServer', () => {
  it('falls back to localhost', async () => {
    expect(await getServer({ get: async () => ({}) })).toBe(DEFAULT_SERVER);
    expect(await getServer({ get: async () => ({ server: 'https://a.example' }) })).toBe('https://a.example');
  });
});
