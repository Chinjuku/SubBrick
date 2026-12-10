import { h } from './dom.js';
import { dueCards, answer, nextDue } from './scheduler.js';
import { today } from './clock.js';
import { formatTime } from './youtube.js';

const thaiDate = s => new Date(s + 'T12:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });

export function renderReview(ctx) {
  const root = h('section', { class: 'review' });
  let flipped = false;
  let shown = null; // the card on screen; grade this one, not a re-picked one

  function onKey(e) {
    if (!root.isConnected) return removeEventListener('keydown', onKey);
    if (!flipped || e.target.closest?.('input, textarea')) return;
    if (e.key === '1') grade(true);
    if (e.key === '2') grade(false);
  }
  addEventListener('keydown', onKey);

  function grade(correct) {
    if (!shown) return;
    const day = today();
    ctx.setCards(ctx.cards.map(c => (c.id === shown.id ? answer(c, correct, day) : c)));
    flipped = false;
    draw(true);
  }

  function draw(focusCard = false) {
    const day = today();
    const due = dueCards(ctx.cards, day);
    shown = due[0] ?? null;
    if (!due.length) {
      const next = nextDue(ctx.cards);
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
      ? [h('span', { class: 'word small' }, card.word, card.pos && h('span', { class: 'pos' }, card.pos)),
         h('span', { class: 'meaning' }, card.meaning),
         card.example && h('span', { class: 'example' }, card.example)]
      : [h('span', { class: 'word' }, card.word), h('span', { class: 'hint muted' }, 'แตะเพื่อดูความหมาย')];

    const btn = h('button', {
      class: `card${flipped ? ' flipped' : ''}`,
      onclick: () => { flipped = !flipped; draw(true); },
    }, face);

    // replaceChildren turns false/undefined into the text "false"/"undefined", so drop the empty slots
    root.replaceChildren(...[
      h('p', { class: 'muted progress' }, `เหลือ ${due.length} ใบ · กล่อง ${card.box}`),
      btn,
      // a link can't live inside the card <button>, so the clip source sits below it
      flipped && card.source?.url && h('p', { class: 'source muted' }, 'จาก: ',
        h('a', { href: card.source.url, target: '_blank', rel: 'noopener' },
          `${card.source.title} @ ${formatTime(card.source.t)}`)),
      h('div', { class: 'actions', hidden: !flipped },
        h('button', { class: 'btn primary', onclick: () => grade(true) }, 'จำได้ (1)'),
        h('button', { class: 'btn ghost-danger', onclick: () => grade(false) }, 'จำไม่ได้ (2)'),
      ),
    ].filter(Boolean));
    if (focusCard) btn.focus({ preventScroll: true });
  }

  draw(); // main.js focuses the card once it is in the DOM
  return root;
}
