// split() with a capture group alternates [gap, word, gap, word, ...]
export const tokens = line =>
  line.split(/(\p{L}+(?:['’-]\p{L}+)*)/u)
    .map((text, i) => ({ text, word: i % 2 ? text.toLowerCase() : null }))
    .filter(t => t.text);

export function lineAt(lines, seconds) {
  let i = -1;
  while (i + 1 < lines.length && lines[i + 1].t <= seconds) i++;
  return i;
}

export function translateWindow(lines, index, cache, ahead = 30) {
  const out = [];
  for (let i = Math.max(0, index); i < Math.min(index + ahead, lines.length) && out.length < 40; i++) {
    if (cache[i] == null) out.push(i);
  }
  return out;
}
