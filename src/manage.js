import { h } from './dom.js';
import { newCard } from './scheduler.js';
import { today } from './clock.js';

export function renderManage(ctx) {
  const root = h('section', { class: 'manage' });
  let editingId = null;

  const field = (name, label, required) => {
    const input = h(name === 'example' ? 'textarea' : 'input', { id: `f-${name}`, name, required, rows: 2 });
    return [h('label', { for: `f-${name}` }, label), input];
  };

  const form = h('form', { class: 'form', onsubmit: onSubmit },
    h('h1', { id: 'form-title' }, 'เพิ่มการ์ด'),
    field('word', 'คำศัพท์ (อังกฤษ)', true),
    field('meaning', 'ความหมาย (ไทย)', true),
    field('example', 'ประโยคตัวอย่าง'),
    h('p', { class: 'error', id: 'form-error', role: 'alert' }),
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn ghost', id: 'cancel', hidden: true, onclick: reset }, 'ยกเลิก'),
      h('button', { type: 'submit', class: 'btn primary', id: 'submit' }, 'เพิ่ม'),
    ),
  );
  const list = h('ul', { class: 'list' });
  root.append(form, list);

  function reset() {
    editingId = null;
    form.reset();
    form.querySelector('#form-title').textContent = 'เพิ่มการ์ด';
    form.querySelector('#submit').textContent = 'เพิ่ม';
    form.querySelector('#cancel').hidden = true;
    form.querySelector('#form-error').textContent = '';
  }

  function onSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(['word', 'meaning', 'example'].map(k => [k, form.elements[k].value.trim()]));
    if (!data.word || !data.meaning) {
      form.querySelector('#form-error').textContent = 'กรอกคำศัพท์และความหมายก่อน';
      return;
    }
    ctx.setCards(editingId
      ? ctx.cards.map(c => (c.id === editingId ? { ...c, ...data } : c))
      : [newCard(data, today()), ...ctx.cards]);
    reset();
    drawList();
    form.elements.word.focus();
  }

  function edit(card) {
    editingId = card.id;
    for (const k of ['word', 'meaning', 'example']) form.elements[k].value = card[k] || '';
    form.querySelector('#form-title').textContent = 'แก้ไขการ์ด';
    form.querySelector('#submit').textContent = 'บันทึก';
    form.querySelector('#cancel').hidden = false;
    form.elements.word.focus();
    form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function remove(card) {
    if (!confirm(`ลบ "${card.word}"?`)) return;
    ctx.setCards(ctx.cards.filter(c => c.id !== card.id));
    if (editingId === card.id) reset();
    drawList();
  }

  function drawList() {
    list.replaceChildren(
      h('li', { class: 'muted list-head' }, `ทั้งหมด ${ctx.cards.length} ใบ`),
      ...ctx.cards.map(card => h('li', { class: 'row' },
        h('div', { class: 'row-text' },
          h('strong', {}, card.word, card.pos && h('span', { class: 'pos' }, card.pos)),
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
