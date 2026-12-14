// Typed level test (T28): the learner types the Thai meaning; it is checked instead of trusting "I know it".
// Pure. Each answer: { word, band, fake, kind: 'typed' | 'skip' | 'unknown', answer?, ok?: true|false|undefined }.
//   typed + ok true  -> known
//   typed + ok false -> not known
//   unknown          -> not known
//   skip             -> left out of the score
//   fake word + any typed answer -> claimed a word that does not exist (false alarm)

// Thai text reduced for comparing: no spaces, punctuation, repeat mark, or nominal prefixes (การ/ความ), lower case
export function normThai(s) {
  return String(s ?? '').toLowerCase()
    .replace(/[\s.,;:!?'"()\[\]\/\-–—…ๆ]/g, '')
    .replace(/^(การ|ความ|ที่|อย่าง)/, '');
}

// candidates: reference meanings (e.g. the on-device translation). Match when one contains the other,
// and the shorter is at least half the longer (so a tiny fragment cannot pass as the whole meaning).
export function localMatch(answer, candidates) {
  const a = normThai(answer);
  if (a.length < 2) return false;
  return candidates.some(c => {
    const r = normThai(c);
    return r.length >= 2 && (r === a || ((r.includes(a) || a.includes(r)) && Math.min(a.length, r.length) / Math.max(a.length, r.length) >= 0.5));
  });
}

// answers still needing a decision (typed, real word, not yet judged)
export const undecided = answers => answers.filter(a => a.kind === 'typed' && !a.fake && a.ok === undefined);

// to scoreTest() input: [{ band, fake, known }]. Skipped words and typed answers nobody could verify drop out:
// the learner never grades their own answer (it would favour themselves).
export function toScored(answers) {
  return answers.filter(a => a.kind !== 'skip' && !(undecided([a]).length)).map(a => ({
    band: a.band, fake: a.fake,
    known: a.kind === 'typed' && (a.fake ? true : a.ok === true),
  }));
}

// A run needs at least this many real words with a verdict (right, wrong or "don't know") to be worth saving
export const MIN_DECIDED = 12;
export const decidedCount = answers => answers.filter(a => !a.fake && a.kind !== 'skip' && !undecided([a]).length).length;
