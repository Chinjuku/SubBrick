import { fill, h } from './dom.js';
import { filterCards, findByWord, newCard, isDue } from './scheduler.js';
import { today } from './clock.js';
import { variantOf } from './variants.js';
import { sourceOf } from './sources.js';

const SITES = { youtube: 'YouTube', netflix: 'Netflix', disney: 'Disney+', hbo: 'HBO Max' };

export function renderManage(ctx) {
  const root = h('section', { class: 'manage' });
  let editingId = null;
  let query = '', dueOnly = false;
  let undo = null, undoTimer = null; // last deleted card, restorable for a few seconds

  const field = (name, label, required) => {
    const input = h(name === 'example' ? 'textarea' : 'input', { id: `f-${name}`, name, required, rows: 2 });
    return [h('label', { for: `f-${name}` }, label), input];
  };

  const form = h('form', { class: 'form', hidden: true, onsubmit: onSubmit },
    h('h1', { id: 'form-title' }, 'เพิ่มการ์ด'),
    field('word', 'คำศัพท์ (อังกฤษ)', true),
    field('meaning', 'ความหมาย (ไทย)', true),
    field('example', 'ประโยคตัวอย่าง'),
    h('p', { class: 'error', id: 'form-error', role: 'alert' }),
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn ghost', id: 'cancel', onclick: closeForm }, 'ปิด'),
      h('button', { type: 'submit', class: 'btn primary', id: 'submit' }, 'เพิ่ม'),
    ),
  );
  const addBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => { reset(); openForm(); } }, 'เพิ่มการ์ด');
  const search = h('input', { type: 'search', class: 'search', 'aria-label': 'ค้นหาคำหรือความหมาย', placeholder: 'ค้นหาคำหรือความหมาย', oninput: e => { query = e.target.value; drawList(); } });
  const dueChip = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: () => { dueOnly = !dueOnly; drawList(); } });
  const undoBar = h('div', { class: 'undo', role: 'status' });
  // words saved from the extension that did not show up: pull them again (and re-read the deck from storage)
  const refreshMsg = h('div', { class: 'refresh-msg', role: 'status' });
  const refreshBtn = h('button', { type: 'button', class: 'btn', onclick: refresh }, 'รีเฟรชคำ');
  async function refresh() {
    if (!ctx.refreshWords) return;
    refreshBtn.disabled = true; refreshBtn.textContent = 'กำลังดึง…';
    const r = await ctx.refreshWords();
    if (!root.isConnected) return;
    refreshBtn.disabled = false; refreshBtn.textContent = 'รีเฟรชคำ';
    const dropped = r.dropped ? ` (มี ${r.dropped} คำที่ข้อมูลเสียจนเพิ่มไม่ได้)` : '';
    if (r.status === 'noext') {
      fill(refreshMsg, h('p', {}, 'ส่วนขยายไม่ตอบ ถ้าเพิ่งติดตั้งหรืออัปเดตส่วนขยาย ให้รีโหลดหน้านี้ 1 ครั้ง คำที่เก็บไว้จะเข้ามาเอง (ส่วนขยายใช้ได้เฉพาะ Chrome บนคอมพิวเตอร์)'),
        h('button', { type: 'button', class: 'btn small', onclick: () => location.reload() }, 'รีโหลดหน้านี้'));
    } else {
      fill(refreshMsg, h('p', {}, r.status === 'added' ? `เพิ่มคำใหม่ ${r.added} คำแล้ว${dropped}` : `ไม่มีคำใหม่ รายการเป็นปัจจุบันแล้ว${dropped}`));
      drawList();
    }
  }
  const list = h('ul', { class: 'list' });
  root.append(
    h('div', { class: 'page-head' }, h('h1', {}, 'การ์ดทั้งหมด'), h('div', { class: 'head-btns' }, refreshBtn, addBtn)),
    refreshMsg,
    form,
    h('div', { class: 'toolbar' }, search, dueChip),
    undoBar, list);

  function openForm() { form.hidden = false; form.elements.word.focus(); }
  function closeForm() { reset(); form.hidden = true; addBtn.focus(); }

  function reset() {
    editingId = null;
    form.reset();
    form.querySelector('#form-title').textContent = 'เพิ่มการ์ด';
    form.querySelector('#submit').textContent = 'เพิ่ม';
    form.querySelector('#form-error').textContent = '';
  }

  function onSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(['word', 'meaning', 'example'].map(k => [k, form.elements[k].value.trim()]));
    if (!data.word || !data.meaning) {
      form.querySelector('#form-error').textContent = 'กรอกคำศัพท์และความหมายก่อน';
      return;
    }
    const dup = findByWord(ctx.cards.filter(c => c.id !== editingId), data.word);
    if (dup) {
      form.querySelector('#form-error').textContent = `"${dup.word}" มีในเด็คแล้ว (${dup.meaning}) แก้การ์ดเดิมแทน`;
      return;
    }
    ctx.setCards(editingId
      ? ctx.cards.map(c => (c.id === editingId ? { ...c, ...data } : c))
      : [newCard(data, today()), ...ctx.cards]);
    const wasEditing = !!editingId;
    reset();
    drawList();
    if (wasEditing) closeForm(); else form.elements.word.focus(); // keep the form open for adding several in a row
  }

  function edit(card) {
    editingId = card.id;
    for (const k of ['word', 'meaning', 'example']) form.elements[k].value = card[k] || '';
    form.querySelector('#form-title').textContent = 'แก้ไขการ์ด';
    form.querySelector('#submit').textContent = 'บันทึก';
    openForm();
    form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function remove(card) {
    const index = ctx.cards.findIndex(c => c.id === card.id);
    ctx.setCards(ctx.cards.filter(c => c.id !== card.id));
    if (editingId === card.id) closeForm();
    undo = { card, index };
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => { undo = null; drawUndo(); }, 6000);
    drawList();
    drawUndo();
  }

  function restore() {
    if (!undo) return;
    const cards = [...ctx.cards];
    cards.splice(Math.min(undo.index, cards.length), 0, undo.card);
    ctx.setCards(cards);
    undo = null;
    clearTimeout(undoTimer);
    drawUndo();
    drawList();
  }

  function drawUndo() {
    undoBar.replaceChildren(...(undo ? [h('span', {}, `ลบ "${undo.card.word}" แล้ว`), h('button', { type: 'button', class: 'btn small', onclick: restore }, 'เลิกทำ')] : []));
    undoBar.classList.toggle('on', !!undo);
  }

  function tags(card) {
    const v = variantOf(card.word), site = SITES[sourceOf(card)?.site];
    return [v && h('span', { class: `tag ${v.region}`, title: `อีกแบบ: ${v.other}` }, v.region.toUpperCase()), site && h('span', { class: 'tag site' }, site)];
  }

  function drawList() {
    const day = today();
    const dueN = ctx.cards.filter(c => isDue(c, day)).length;
    dueChip.textContent = `ครบกำหนดวันนี้ (${dueN})`;
    dueChip.setAttribute('aria-pressed', String(dueOnly));
    const shown = filterCards(ctx.cards, query, dueOnly, day);
    fill(list,
      h('li', { class: 'muted list-head' }, shown.length === ctx.cards.length ? `ทั้งหมด ${ctx.cards.length} ใบ` : `แสดง ${shown.length} จาก ${ctx.cards.length} ใบ`),
      !shown.length && h('li', { class: 'muted empty-list' }, ctx.cards.length ? 'ไม่พบการ์ดที่ตรงกับที่ค้นหา' : 'ยังไม่มีการ์ด กด "เพิ่มการ์ด" เพื่อเริ่ม'),
      ...shown.map(card => h('li', { class: 'row' },
        h('div', { class: 'row-text' },
          h('strong', {}, card.word, card.pos && h('span', { class: 'pos' }, card.pos), ...tags(card)),
          h('span', { class: 'muted' }, card.meaning),
        ),
        h('button', { class: 'btn small ghost', onclick: () => edit(card), 'aria-label': `แก้ไข ${card.word}` }, 'แก้ไข'),
        h('button', { class: 'btn small ghost-danger', onclick: () => remove(card), 'aria-label': `ลบ ${card.word}` }, 'ลบ'),
      )),
    );
  }

  drawList();
  return root;
}
