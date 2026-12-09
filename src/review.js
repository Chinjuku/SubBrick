import { h } from './dom.js';
import { today, dueCards, answer } from './scheduler.js';

const thaiDate = s => new Date(s + 'T12:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });

export function renderReview(ctx) {
  const root = h('section', { class: 'review' });
  let flipped = false;

  function onKey(e) {
    if (!root.isConnected) return removeEventListener('keydown', onKey);
    if (!flipped || e.target.closest('input, textarea')) return;
    if (e.key === '1') grade(true);
    if (e.key === '2') grade(false);
  }
  addEventListener('keydown', onKey);

  function grade(correct) {
    const day = today();
    const [card] = dueCards(ctx.cards, day);
    ctx.setCards(ctx.cards.map(c => (c.id === card.id ? answer(c, correct, day) : c)));
    flipped = false;
    draw(true);
  }

  function draw(focusCard = false) {
    const day = today();
    const due = dueCards(ctx.cards, day);
    if (!due.length) {
      const next = ctx.cards.map(c => c.due).sort()[0];
      root.replaceChildren(
        h('div', { class: 'empty' },
          h('h1', {}, 'วันนี้ทบทวนครบแล้ว'),
          h('p', { class: 'muted' }, next ? `รอบถัดไป ${thaiDate(next)}` : 'ยังไม่มีการ์ด'),
          !ctx.cards.length && h('a', { href: '#/cards', class: 'btn primary' }, 'เพิ่มการ์ด'),
        ),
      );
      return;
    }
    const card = due[0];
    const face = flipped
      ? [h('span', { class: 'word small' }, card.word),
         h('span', { class: 'meaning' }, card.meaning),
         card.example && h('span', { class: 'example' }, card.example),
         card.source?.url && h('span', { class: 'muted source' }, `จาก: ${card.source.title || card.source.url}`)]
      : [h('span', { class: 'word' }, card.word), h('span', { class: 'hint muted' }, 'แตะเพื่อดูความหมาย')];

    const btn = h('button', {
      class: `card${flipped ? ' flipped' : ''}`,
      'aria-label': flipped ? `${card.word}: ${card.meaning}` : `${card.word} แตะเพื่อดูความหมาย`,
      onclick: () => { flipped = !flipped; draw(true); },
    }, face);

    root.replaceChildren(
      h('p', { class: 'muted progress' }, `เหลือ ${due.length} ใบ · กล่อง ${card.box}`),
      btn,
      h('div', { class: 'actions', hidden: !flipped },
        h('button', { class: 'btn ghost-danger', onclick: () => grade(false) }, 'จำไม่ได้'),
        h('button', { class: 'btn primary', onclick: () => grade(true) }, 'จำได้'),
      ),
    );
    if (focusCard) btn.focus();
  }

  draw();
  return root;
}
