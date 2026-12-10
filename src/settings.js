import { fill, h } from './dom.js';
import { today } from './clock.js';
import { exportData, mergeBackup, parseBackup } from './store.js';
import { buildTest, scoreTest } from './level.js';
import { LIST } from './words.js';
import { LEVELS } from './youtube.js';

const levelName = id => LEVELS.find(([k]) => k === id)[1];

export function renderSettings(ctx) {
  const root = h('section', { class: 'settings' });
  const msg = h('p', { class: 'muted', role: 'status' });
  const err = h('p', { class: 'error', role: 'alert' });

  const levelBox = h('div');
  const knownBox = h('div');

  function drawLevel() {
    const l = ctx.prefs.level;
    fill(levelBox,
      h('p', {}, l
        ? `คำศัพท์ประมาณ ${l.vocab.toLocaleString('th-TH')} คำ (จาก 10,000 คำที่ใช้บ่อย) · หน้านำเข้าเปิดระดับ: ${l.levels.map(levelName).join(', ')}`
        : 'ยังไม่ได้ทดสอบ หน้านำเข้าจะเปิดทุกระดับ'),
      h('a', { href: '#/level', class: 'btn' }, l ? 'ทดสอบใหม่' : 'ทดสอบระดับ'));
  }

  function drawKnown() {
    const known = ctx.prefs.known;
    fill(knownBox,
      h('p', { class: 'muted' }, known.length ? `${known.length} คำ จะไม่ขึ้นในรายการนำเข้า` : 'ยังไม่มี กด "รู้แล้ว" ที่คำในหน้านำเข้า'),
      h('ul', { class: 'list known' }, known.map(w => h('li', { class: 'row' },
        h('strong', { class: 'row-text' }, w),
        h('button', { type: 'button', class: 'btn small ghost', 'aria-label': `เอา ${w} ออกจากคำที่รู้แล้ว`, onclick: () => { ctx.setPrefs({ ...ctx.prefs, known: ctx.prefs.known.filter(k => k !== w) }); drawKnown(); } }, 'เอาออก')))));
  }

  function download() {
    const blob = new Blob([exportData(ctx.cards, ctx.prefs, today())], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `flashcards-backup-${today()}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
    msg.textContent = `สำรอง ${ctx.cards.length} การ์ดแล้ว`; err.textContent = '';
  }

  async function restore(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    msg.textContent = ''; err.textContent = '';
    try {
      const b = parseBackup(await file.text());
      const r = mergeBackup(ctx.cards, ctx.prefs.known, b);
      ctx.setCards(r.cards);
      ctx.setPrefs({ ...ctx.prefs, known: r.known, level: ctx.prefs.level ?? b.level });
      msg.textContent = `เพิ่ม ${r.addedCards} การ์ดใหม่ ข้าม ${r.skipped} ใบที่มีอยู่แล้ว (ไม่ทับของเดิม) · คำที่รู้แล้วเพิ่ม ${r.addedKnown} คำ`;
      drawKnown(); drawLevel();
    } catch (ex) {
      err.textContent = ex.message;
    }
  }

  drawLevel(); drawKnown();
  root.append(
    h('h1', {}, 'ตั้งค่า'), msg, err,
    h('div', { class: 'panel' }, h('h2', {}, 'ระดับของฉัน'), levelBox),
    h('div', { class: 'panel' }, h('h2', {}, 'คำที่รู้แล้ว'), knownBox),
    h('div', { class: 'panel' }, h('h2', {}, 'สำรองข้อมูล'),
      h('p', { class: 'muted' }, 'ข้อมูลอยู่ในเบราว์เซอร์นี้เท่านั้น ล้างข้อมูลเบราว์เซอร์แล้วจะหาย ควรสำรองไว้เป็นระยะ การนำเข้าจะเพิ่มเฉพาะคำที่ยังไม่มี ไม่ทับการ์ดเดิม'),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: download }, 'ดาวน์โหลดไฟล์สำรอง'),
        h('label', { class: 'btn file' }, 'นำเข้าจากไฟล์', h('input', { type: 'file', accept: 'application/json,.json', onchange: restore })))));
  return root;
}

export function renderLevel(ctx) {
  const root = h('section', { class: 'level' });
  const items = buildTest(LIST);
  const answers = [];
  let i = 0;

  function onKey(e) {
    if (!root.isConnected) return removeEventListener('keydown', onKey);
    if (e.key === '1') answer(true);
    if (e.key === '2') answer(false);
  }
  addEventListener('keydown', onKey);

  function answer(known) {
    if (i >= items.length) return;
    answers.push({ ...items[i], known });
    i++;
    draw();
  }

  function draw() {
    if (i >= items.length) {
      const r = scoreTest(answers);
      if (r.reliable) ctx.setPrefs({ ...ctx.prefs, level: { vocab: r.vocab, levels: r.levels } }); // an unreliable run must not overwrite a good result
      fill(root,
        h('h1', {}, 'ผลทดสอบ'),
        !r.reliable && h('p', { class: 'error', role: 'alert' }, 'คุณกด "รู้" กับคำปลอมหลายคำ ผลนี้ไม่น่าเชื่อถือ ลองทำใหม่แล้วกด "ไม่รู้" ถ้าไม่แน่ใจ (หน้านำเข้าจะเปิดทุกระดับ)'),
        r.reliable && h('p', { class: 'result' }, `ประมาณ ${r.vocab.toLocaleString('th-TH')} คำ`, h('span', { class: 'muted' }, ' จาก 10,000 คำที่ใช้บ่อย')),
        h('p', {}, `หน้านำเข้าจะเปิดระดับ: ${r.levels.map(levelName).join(', ')} (ปรับเองได้ในหน้านำเข้า)`),
        h('p', { class: 'muted' }, 'เป็นค่าประมาณจากการกดตอบ ไม่ใช่คะแนนมาตรฐาน'),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn', onclick: () => location.reload() }, 'ทำใหม่'), // a fresh page builds a fresh random test
          h('a', { href: '#/import', class: 'btn primary' }, 'ไปหน้านำเข้า')),
      );
      return;
    }
    fill(root,
      h('p', { class: 'muted progress' }, `คำที่ ${i + 1} จาก ${items.length}`),
      h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'ความคืบหน้า', 'aria-valuemin': 0, 'aria-valuemax': items.length, 'aria-valuenow': i }, h('span', { style: `width:${Math.round(i / items.length * 100)}%` })),
      h('div', { class: 'card static' }, h('span', { class: 'word' }, items[i].word), h('span', { class: 'hint muted' }, 'รู้ความหมายไหม? มีคำปลอมปนอยู่ ถ้าไม่แน่ใจให้กด "ไม่รู้"')),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => answer(true) }, 'รู้ (1)'),
        h('button', { type: 'button', class: 'btn', onclick: () => answer(false) }, 'ไม่รู้ (2)')),
    );
  }

  draw();
  return root;
}
