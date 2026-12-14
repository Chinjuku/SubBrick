// End-of-clip quiz. Pure: pass `rand` (0..1) for tests.
// Two kinds of question, from the clip's own hard words:
//   word:     English word -> pick its Thai meaning (4 choices)
//   sentence: the clip's sentence with the word blanked -> pick the missing word (4 choices)
import { clozeOf } from './cloze.js';

export const QUIZ_TYPES = [['word', 'คำศัพท์'], ['sentence', 'ประโยคจากคลิป'], ['mix', 'ผสม']];

const shuffle = (list, rand) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// 3 wrong options + the answer, no repeats, in random order
function choicesFor(answer, pool, rand) {
  const wrong = shuffle([...new Set(pool.filter(x => x && x !== answer))], rand).slice(0, 3);
  return wrong.length < 3 ? null : shuffle([answer, ...wrong], rand);
}

// words: [{word, meaning, sentence, t}]; returns [] when there are fewer than 4 usable words
export function makeQuiz(words, { type = 'mix', n = 10, rand = Math.random } = {}) {
  const seen = new Set();
  const usable = words.filter(w => {
    const k = w.word.toLowerCase();
    if (!w.meaning?.trim() || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const meanings = usable.map(w => w.meaning.trim());
  const spellings = usable.map(w => w.word);
  const out = [];
  for (const [i, w] of shuffle(usable, rand).entries()) {
    if (out.length >= n) break;
    const kind = type === 'mix' ? (i % 2 ? 'sentence' : 'word') : type;
    const cloze = kind === 'sentence' && clozeOf({ word: w.word, example: w.sentence });
    if (cloze) {
      // the blank keeps the form used in the clip (e.g. "spreads"), the choices are dictionary forms
      const choices = choicesFor(w.word, spellings, rand);
      if (choices) out.push({ kind: 'sentence', word: w.word, before: cloze.before, after: cloze.after, t: w.t, choices, answer: w.word });
    } else if (kind === 'word' || type === 'mix') {
      const choices = choicesFor(w.meaning.trim(), meanings, rand);
      if (choices) out.push({ kind: 'word', word: w.word, t: w.t, choices, answer: w.meaning.trim() });
    }
  }
  return out;
}

export function scoreQuiz(questions, answers) {
  const wrong = questions.filter((q, i) => answers[i] !== q.answer).map(q => q.word);
  return { right: questions.length - wrong.length, total: questions.length, wrong };
}
