import { fill, h } from './dom.js';
import { dueCards, answer, nextDue, INTERVALS } from './scheduler.js';
import { today } from './clock.js';
import { formatTime } from './youtube.js';
import { clozeOf, modeOf } from './cloze.js';
import { sourceOf } from './sources.js';
import { variantOf } from './variants.js';
import { pickVoice, speak } from './speech.js';
import './css/review.css';

const thaiDate = s => new Date(s + 'T12:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
const SITE = { youtube: 'YouTube', netflix: 'Netflix', disney: 'Disney+', hbo: 'HBO Max' };
const REGION = { us: 'US', uk: 'UK' };

export const embedUrl = ({ videoId, t, end }) =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?start=${Math.floor(t)}&end=${Math.ceil(end ?? t + 4)}&autoplay=1`;

const hasVoice = region => 'speechSynthesis' in window && !!pickVoice(speechSynthesis.getVoices(), region);

export function renderReview(ctx) {
  const root = h('section', { class: 'review' });
  let flipped = false;
  let shown = null; // the card on screen; grade this one, not a re-picked one
  let done = 0; // cards graded this visit, for the progress bar
  let clip = false; // the clip player is only created after a click, one at a time

  function onVoices() {
    if (!root.isConnected) return speechSynthesis.removeEventListener('voiceschanged', onVoices);
    draw();
  }
  if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', onVoices);

  function onKey(e) {
    if (!root.isConnected) return removeEventListener('keydown', onKey);
    if (e.target.closest?.('input, textarea, button, a')) return; // buttons already flip/act on Space and Enter
    if (shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); flipped = !flipped; return draw(true); }
    if (!flipped) return;
    if (e.key === '1') grade(true);
    if (e.key === '2') grade(false);
  }
  addEventListener('keydown', onKey);

  function grade(correct) {
    if (!shown) return;
    const day = today();
    ctx.setCards(ctx.cards.map(c => (c.id === shown.id ? answer(c, correct, day) : c)));
    ctx.logReview?.(correct);
    flipped = clip = false;
    done++;
    draw(true);
  }

  // desktop side panel (hidden on phones by CSS): where the cards are in the 1/3/7-day boxes, and today's progress
  function side(due) {
    const boxes = [1, 2, 3].map(b => ({ b, n: ctx.cards.filter(c => c.box === b).length }));
    const max = Math.max(1, ...boxes.map(x => x.n));
    return h('aside', { class: 'review-aside', 'aria-label': 'สถิติ' },
      h('div', { class: 'panel' },
        h('h2', {}, 'วันนี้'),
        h('p', { class: 'stat' }, h('strong', {}, String(due.length)), ' ใบรอทบทวน'),
        h('p', { class: 'muted' }, `ทบทวนแล้ว ${done} ใบ`)),
      h('div', { class: 'panel' },
        h('h2', {}, `การ์ดทั้งหมด ${ctx.cards.length} ใบ`),
        ...boxes.map(({ b, n }) => h('div', { class: 'boxrow' },
          h('span', {}, `กล่อง ${b} · ทุก ${INTERVALS[b]} วัน`), h('strong', {}, String(n)),
          h('span', { class: 'bar' }, h('span', { style: `width:${Math.round(n / max * 100)}%` }))))));
  }

  function draw(focusCard = false) {
    const day = today();
    const due = dueCards(ctx.cards, day);
    shown = due[0] ?? null;
    if (!due.length) {
      const next = nextDue(ctx.cards);
      fill(root,
        h('div', { class: 'review-main' }, h('div', { class: 'empty' },
          h('h1', {}, 'วันนี้ทบทวนครบแล้ว'),
          h('p', { class: 'muted' }, next ? `รอบถัดไป ${thaiDate(next)}` : 'ยังไม่มีการ์ด'),
          !ctx.cards.length && h('a', { href: '#/cards', class: 'btn primary' }, 'เพิ่มการ์ด'),
        )),
        side(due),
      );
      return;
    }
    const card = due[0];
    const sentence = modeOf(card) === 'cloze' ? clozeOf(card) : null;
    const word = h('span', { class: 'word' }, card.word, flipped && card.pos && h('span', { class: 'pos' }, card.pos));
    const face = !flipped && sentence
      ? [h('span', { class: 'example rv-sentence' }, sentence.before, h('span', { class: 'rv-blank', 'aria-label': 'ช่องว่าง' }, '____'), sentence.after),
         h('span', { class: 'meaning' }, card.meaning), h('span', { class: 'hint muted' }, 'แตะเพื่อดูคำตอบ')]
      : !flipped
        ? [word, h('span', { class: 'hint muted' }, 'แตะเพื่อดูความหมาย')]
        : [word, h('span', { class: 'meaning' }, card.meaning),
           card.example && (sentence
             ? h('span', { class: 'example rv-sentence' }, sentence.before, h('strong', { class: 'rv-blank' }, sentence.blank), sentence.after)
             : h('span', { class: 'example' }, card.example))];

    const btn = h('button', {
      class: `card${flipped ? ' flipped' : ''}`,
      onclick: () => { flipped = !flipped; draw(true); },
    }, face);

    const v = variantOf(card.word);
    const src = sourceOf(card);
    const missing = ['us', 'uk'].filter(r => 'speechSynthesis' in window && !hasVoice(r));
    const say = r => () => speak(card.word, r);
    // a link or player can't live inside the card <button>, so the source sits below it
    const source = flipped && src && h('div', { class: 'rv-source' },
      src.site === 'youtube' && src.videoId && [
        h('button', { type: 'button', class: 'btn small blue', onclick: () => { clip = true; draw(); } }, 'ฟังประโยคจากคลิป'),
        clip && h('iframe', { class: 'rv-clip', src: embedUrl(src), title: `คลิป: ${src.title}`, allow: 'autoplay; encrypted-media', allowfullscreen: true })],
      src.site && src.site !== 'youtube' && h('p', { class: 'muted' },
        `${SITE[src.site] ?? src.site} · ${src.title} @ ${formatTime(src.t)}`),
      src.url && h('p', { class: 'source muted' }, 'จาก: ',
        h('a', { href: src.url, target: '_blank', rel: 'noopener' }, `${src.title} @ ${formatTime(src.t)}`)));

    fill(root, h('div', { class: 'review-main' },
      h('p', { class: 'muted progress' }, `ทบทวนแล้ว ${done} จาก ${done + due.length} ใบ`),
      h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'ความคืบหน้าวันนี้', 'aria-valuemin': 0, 'aria-valuemax': done + due.length, 'aria-valuenow': done },
        h('span', { style: `width:${Math.round(done / (done + due.length) * 100)}%` })),
      btn,
      flipped && v && h('p', { class: 'rv-variant' },
        h('span', { class: `tag ${v.region}` }, REGION[v.region]), ` ${REGION[v.region === 'us' ? 'uk' : 'us']}: ${v.other}`,
        v.kind === 'usage' && v.th && ` · ${v.th}`),
      h('div', { class: 'card-tools' },
        h('span', { class: 'muted' }, `กล่อง ${card.box} · ทบทวนทุก ${INTERVALS[card.box]} วัน`),
        'speechSynthesis' in window && h('span', { class: 'rv-say' },
          h('button', { type: 'button', class: 'btn small', disabled: !hasVoice(ctx.settings?.voice ?? 'us'), onclick: say(ctx.settings?.voice ?? 'us'), 'aria-label': `ฟังเสียงอ่าน ${card.word} สำเนียง ${REGION[ctx.settings?.voice ?? 'us']}` }, `ฟังเสียง (${REGION[ctx.settings?.voice ?? 'us']})`),
          ['us', 'uk'].map(r => h('button', { type: 'button', class: 'btn small', disabled: missing.includes(r), onclick: say(r), 'aria-label': `ฟังเสียง ${REGION[r]}` }, REGION[r])))),
      missing.length > 0 && h('p', { class: 'muted rv-note' }, missing.map(r => `เครื่องนี้ไม่มีเสียง ${REGION[r]}`).join(' · ')),
      source,
      h('div', { class: 'actions', hidden: !flipped },
        h('button', { class: 'btn primary', onclick: () => grade(true) }, 'จำได้ (1)'),
        h('button', { class: 'btn ghost-danger', onclick: () => grade(false) }, 'จำไม่ได้ (2)'),
      ),
    ), side(due));
    if (focusCard) btn.focus({ preventScroll: true });
  }

  draw(); // main.js focuses the card once it is in the DOM
  return root;
}
