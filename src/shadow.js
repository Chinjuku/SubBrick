const norm = w => w.toLowerCase().replace(/’/g, "'").replace(/['-]/g, '');
const wordsOf = s => s.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];

export function scoreShadow(expected, heard) {
  const said = wordsOf(heard).map(norm);
  let from = 0;
  const words = wordsOf(expected).map(text => {
    const j = said.indexOf(norm(text), from);
    if (j >= 0) from = j + 1;
    return { text, ok: j >= 0 };
  });
  return { words, score: words.length ? Math.round(100 * words.filter(w => w.ok).length / words.length) : 0 };
}
