import spelling from './data/us-uk-spelling.json';
import usage from './data/us-uk-usage.json';

export function variantOf(word) {
  const w = String(word).trim().toLowerCase();
  if (Object.hasOwn(spelling, w)) return { kind: 'spelling', ...spelling[w] };
  if (Object.hasOwn(usage, w)) return { kind: 'usage', ...usage[w] };
  return null;
}
