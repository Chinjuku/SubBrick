const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Word or a simple inflection of it, as a whole word, in the card's example sentence.
export function clozeOf(card) {
  const ex = card.example;
  const w = card.word?.trim().toLowerCase();
  if (!ex || !w) return null;
  const last = w.slice(-1);
  const forms = [w, w + 's', w + 'es', w + 'ed', w + 'd', w + 'ing', w + last + 'ed', w + last + 'ing'];
  if (w.endsWith('y')) forms.push(w.slice(0, -1) + 'ies', w.slice(0, -1) + 'ied');
  if (w.endsWith('e')) forms.push(w.slice(0, -1) + 'ing');
  const m = new RegExp(`(?<![A-Za-z])(?:${forms.map(esc).join('|')})(?![A-Za-z])`, 'i').exec(ex);
  return m && { before: ex.slice(0, m.index), blank: m[0], after: ex.slice(m.index + m[0].length) };
}

export const modeOf = card => (card.box === 1 || !clozeOf(card) ? 'flip' : 'cloze');
