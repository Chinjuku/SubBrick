// The end-of-clip quiz dialog: pick a type, answer up to 10 questions, then save the missed words as cards.
import { fill, h } from './dom.js';
import { makeQuiz, scoreQuiz, QUIZ_TYPES } from './quiz.js';

// words: the clip's hard words (with meanings); save(word) -> true when a card was added
// done({right, total}) runs once per finished round (for the stats page)
export function openQuiz(words, { save, ended = false, done = () => {} }) {
  const body = h('div', { class: 'quiz-body' });
  const dlg = h('dialog', { class: 'quiz', 'aria-label': 'ควิซจากคลิป' },
    h('div', { class: 'quiz-head' },
      h('h2', {}, ended ? 'ดูจบแล้ว ลองควิซจากคลิปนี้' : 'ควิซจากคลิปนี้'),
      h('button', { type: 'button', class: 'btn small', onclick: () => dlg.close() }, 'ปิด')),
    body);
  dlg.addEventListener('close', () => dlg.remove());

  function start() {
    const usable = words.filter(w => w.meaning?.trim()).length;
    fill(body,
      h('p', {}, `ใช้คำยากจากคลิปนี้ที่มีความหมายแล้ว ${usable} คำ ข้อละ 4 ตัวเลือก สูงสุด 10 ข้อ`),
      usable < 4
        ? h('p', { class: 'error' }, 'ต้องมีคำที่มีความหมายอย่างน้อย 4 คำ รอให้ความหมายขึ้นครบ หรือเปิดระดับคำเพิ่ม')
        : h('div', { class: 'quiz-types' }, QUIZ_TYPES.map(([id, label]) =>
            h('button', { type: 'button', class: 'btn', onclick: () => run(makeQuiz(words, { type: id })) }, label))),
      h('ul', { class: 'muted quiz-help' },
        h('li', {}, 'คำศัพท์: เห็นคำอังกฤษ เลือกความหมายภาษาไทย'),
        h('li', {}, 'ประโยคจากคลิป: เห็นประโยคที่ได้ยินในคลิปแต่เว้นคำไว้ เลือกคำที่หายไป'),
        h('li', {}, 'ผสม: สลับทั้งสองแบบ')));
  }

  function run(qs) {
    if (!qs.length) return fill(body, h('p', { class: 'error' }, 'สร้างคำถามไม่ได้ ลองแบบอื่น'), h('button', { type: 'button', class: 'btn', onclick: start }, 'กลับ'));
    const answers = [];
    const ask = i => {
      if (i === qs.length) return result(qs, answers);
      const q = qs[i];
      const next = h('button', { type: 'button', class: 'btn primary', hidden: true, onclick: () => ask(i + 1) }, i + 1 === qs.length ? 'ดูคะแนน' : 'ข้อต่อไป');
      const note = h('p', { class: 'quiz-note', role: 'status' });
      const btns = q.choices.map(c => h('button', { type: 'button', class: 'btn quiz-choice', lang: q.kind === 'sentence' ? 'en' : 'th', onclick: () => pick(c) }, c));
      function pick(c) {
        answers[i] = c;
        for (const b of btns) {
          b.disabled = true;
          if (b.textContent === q.answer) b.classList.add('right');
          else if (b.textContent === c) b.classList.add('wrong');
        }
        note.textContent = c === q.answer ? 'ถูกต้อง' : `ยังไม่ถูก คำตอบคือ ${q.answer}`;
        next.hidden = false;
        next.focus();
      }
      fill(body,
        h('p', { class: 'muted' }, `ข้อ ${i + 1}/${qs.length} · ${q.kind === 'word' ? 'คำนี้แปลว่าอะไร' : 'เติมคำที่หายไปจากประโยคในคลิป'}`),
        q.kind === 'word'
          ? h('p', { class: 'quiz-q', lang: 'en' }, q.word)
          : h('p', { class: 'quiz-q sentence', lang: 'en' }, q.before, h('span', { class: 'blank' }, '_____'), q.after),
        h('div', { class: 'quiz-choices' }, btns), note, next);
      btns[0].focus();
    };
    ask(0);
  }

  function result(qs, answers) {
    const s = scoreQuiz(qs, answers);
    done({ right: s.right, total: s.total });
    const missed = words.filter(w => s.wrong.includes(w.word));
    const out = h('p', { role: 'status' });
    const saveBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => {
      const n = missed.filter(w => save(w)).length;
      out.textContent = n ? `เพิ่ม ${n} คำเข้าการ์ดแล้ว` : 'คำที่ตอบผิดมีในการ์ดแล้วทั้งหมด';
      saveBtn.disabled = true;
    } }, `เก็บคำที่ตอบผิด (${missed.length}) เข้าการ์ด`);
    fill(body,
      h('p', { class: 'quiz-score' }, `${s.right}/${s.total}`),
      h('p', {}, s.right === s.total ? 'ถูกหมดทุกข้อ เก่งมาก' : 'คำที่ตอบผิด:'),
      missed.length > 0 && h('ul', { class: 'quiz-missed' }, missed.map(w => h('li', {}, h('b', { lang: 'en' }, w.word), ` ${w.meaning}`))),
      h('div', { class: 'actions' }, missed.length > 0 && saveBtn,
        h('button', { type: 'button', class: 'btn', onclick: start }, 'ทำอีกรอบ'),
        h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'ปิด')),
      out);
  }

  start();
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}
