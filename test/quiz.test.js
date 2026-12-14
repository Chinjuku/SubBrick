import { describe, it, expect } from 'vitest';
import { makeQuiz, scoreQuiz } from '../src/quiz.js';

// deterministic rand
const seq = () => { let s = 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const W = (word, meaning, sentence) => ({ word, meaning, sentence, t: 1 });
const words = [
  W('spread', 'กระจาย', 'The news spread fast.'),
  W('heavier', 'หนักกว่า', 'This box is heavier than that one.'),
  W('deadline', 'กำหนดส่ง', 'The deadline is Friday.'),
  W('procrastinate', 'ผัดวันประกันพรุ่ง', 'I procrastinate a lot.'),
  W('panic', 'ตื่นตระหนก', 'Do not panic now.'),
];

describe('makeQuiz', () => {
  it('word questions: 4 distinct meanings that include the answer', () => {
    const q = makeQuiz(words, { type: 'word', rand: seq() });
    expect(q).toHaveLength(5);
    for (const x of q) {
      expect(x.kind).toBe('word');
      expect(new Set(x.choices).size).toBe(4);
      expect(x.choices).toContain(x.answer);
      expect(x.answer).toBe(words.find(w => w.word === x.word).meaning);
    }
  });
  it('sentence questions blank the word out of the clip sentence', () => {
    const q = makeQuiz(words, { type: 'sentence', rand: seq() });
    const spread = q.find(x => x.word === 'spread');
    expect(spread).toMatchObject({ kind: 'sentence', before: 'The news ', after: ' fast.', answer: 'spread' });
    expect(spread.choices).toContain('spread');
    expect(q.every(x => !`${x.before}${x.after}`.includes(x.answer))).toBe(true);
  });
  it('mix uses both kinds and respects n', () => {
    const q = makeQuiz(words, { type: 'mix', n: 4, rand: seq() });
    expect(q).toHaveLength(4);
    expect(new Set(q.map(x => x.kind))).toEqual(new Set(['word', 'sentence']));
  });
  it('skips words without a meaning and needs at least 4 words', () => {
    expect(makeQuiz(words.slice(0, 3), { rand: seq() })).toEqual([]);
    expect(makeQuiz([...words.slice(0, 3), W('empty', '', 'x')], { rand: seq() })).toEqual([]);
  });
  it('counts a repeated word once', () => {
    expect(makeQuiz([...words, { ...words[0] }], { type: 'word', rand: seq() })).toHaveLength(5);
  });
});

describe('scoreQuiz', () => {
  it('lists the words answered wrong', () => {
    const q = makeQuiz(words, { type: 'word', rand: seq() });
    const answers = q.map((x, i) => (i === 0 ? 'ผิด' : x.answer));
    expect(scoreQuiz(q, answers)).toEqual({ right: q.length - 1, total: q.length, wrong: [q[0].word] });
  });
});
