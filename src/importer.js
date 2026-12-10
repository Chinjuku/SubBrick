import { h } from './dom.js';
import { newCard } from './scheduler.js';
import { today } from './clock.js';
import { extractHardWords, formatTime, timeLink } from './youtube.js';
import { renderWatch } from './watch.js';
import commonText from './data/common3000.txt?raw';

const COMMON = new Set(commonText.split('\n').map(w => w.trim()).filter(Boolean));
const BATCH = 50; // server accepts at most 50 words per meanings call

async function getJson(res) {
  const body = await res.json().catch(() => ({}));
  if (res.status === 404 && !body.error) throw new Error('หน้านี้ใช้ได้เฉพาะตอนรัน npm run dev');
  if (!res.ok) throw Object.assign(new Error(body.message || `ผิดพลาด (${res.status})`), { code: body.error });
  return body;
}

export function renderImport(ctx) {
  const root = h('section', { class: 'importer' });
  let video = null; // { id, title, words: [{ word, sentence, t, checked, meaning }] }

  const status = h('p', { class: 'muted status', role: 'status' });
  const error = h('p', { class: 'error', role: 'alert' });
  const urlInput = h('input', { id: 'yt-url', type: 'url', inputmode: 'url', placeholder: 'https://www.youtube.com/watch?v=…', required: true });
  const fetchBtn = h('button', { type: 'submit', class: 'btn primary' }, 'ดึงคำศัพท์');
  const watchBox = h('div');
  const results = h('div', { class: 'results' });
  let watch = null;

  root.append(
    h('form', { class: 'form', onsubmit: onFetch },
      h('h1', {}, 'นำเข้าจาก YouTube'),
      h('label', { for: 'yt-url' }, 'ลิงก์คลิป (ต้องมีซับภาษาอังกฤษ)'),
      urlInput,
      h('div', { class: 'actions' }, fetchBtn),
    ),
    status, error, watchBox, results,
  );

  const say = (msg = '', err = '') => { status.textContent = msg; error.textContent = err; };

  async function onFetch(e) {
    e.preventDefault();
    say('กำลังดึงซับ…');
    fetchBtn.disabled = true;
    results.replaceChildren();
    watchBox.replaceChildren();
    watch = null;
    try {
      const data = await getJson(await fetch(`/api/transcript?url=${encodeURIComponent(urlInput.value)}`));
      const words = extractHardWords(data.lines, COMMON, ctx.cards.map(c => c.word));
      video = { id: data.id, title: data.title, words: words.map(w => ({ ...w, checked: false, meaning: '' })) };
      say(words.length ? `พบคำยาก ${words.length} คำ กดเล่นแล้วเลือกคำที่ขึ้น หรือติ๊กจากรายการด้านล่าง` : 'ไม่พบคำยากที่ยังไม่มีในเด็ค');
      if (words.length) {
        watch = renderWatch(video, {
          onAdd: w => { addWords([w]); say(`เพิ่ม "${w.word}" แล้ว`); safeDraw(); },
          onFirstPlay: () => fillMeanings(video.words), // background fill for all words, only once playback starts
          onVisible: ensureMeanings,
        });
        watchBox.replaceChildren(watch.el);
      }
      draw();
    } catch (err) {
      say('', err.message);
    } finally {
      fetchBtn.disabled = false;
    }
  }

  const picked = () => video.words.filter(w => w.checked);

  let filling = false;
  // words shown live that still have no meaning get one retry each (the background fill may have failed on a busy AI)
  const tried = new Set();
  function ensureMeanings(words) {
    if (filling) return;
    const todo = words.filter(w => !w.meaning.trim() && !tried.has(w));
    if (!todo.length) return;
    todo.forEach(w => tried.add(w));
    fillMeanings(todo);
  }
  const safeDraw = () => { if (!results.contains(document.activeElement)) draw(); };

  async function fillMeanings(list) {
    if (filling) return;
    const todo = list.filter(w => !w.meaning.trim());
    if (!todo.length) return say('', 'ไม่มีคำที่ต้องเติมความหมาย');
    say('กำลังถาม AI…');
    filling = true;
    safeDraw();
    let lastErr = '';
    for (let i = 0; i < todo.length; i += BATCH) {
      const chunk = todo.slice(i, i + BATCH);
      try {
        const { meanings } = await getJson(await fetch('/api/meanings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ words: chunk.map(({ word, sentence }) => ({ word, sentence })) }),
        }));
        for (const w of chunk) {
          const m = meanings[w.word];
          if (m?.pos) w.pos = m.pos;
          // keep anything the user typed while waiting
          if (m?.meaning && !w.meaning.trim()) w.meaning = m.meaning;
        }
        watch?.refreshMeanings();
      } catch (err) {
        lastErr = err.message; // keep going: later chunks may still work
        if (err.code === 'no_key') break;
      }
    }
    if (lastErr) say('', `${lastErr} (คำที่ขึ้นมาแล้วไม่มีความหมาย จะลองถามใหม่ให้ทีละคำ หรือพิมพ์เองได้)`);
    else say('เติมความหมายแล้ว ตรวจและแก้ได้ก่อนเพิ่ม');
    filling = false;
    safeDraw();
  }

  function addWords(list) {
    const day = today();
    const cards = list.map(w => newCard({
      word: w.word,
      meaning: w.meaning.trim(),
      pos: w.pos,
      example: w.sentence,
      source: { title: video.title, url: timeLink(video.id, w.t), t: w.t },
    }, day));
    ctx.setCards([...cards, ...ctx.cards]);
    video.words = video.words.filter(w => !list.includes(w));
    return cards.length;
  }

  function onAdd() {
    const list = picked();
    if (!list.length) return say('', 'ยังไม่ได้ติ๊กคำ');
    const missing = list.filter(w => !w.meaning.trim());
    if (missing.length) return say('', `ยังไม่มีความหมาย: ${missing.map(w => w.word).join(', ')}`);
    say(`เพิ่ม ${addWords(list)} การ์ดแล้ว ไปทบทวนได้ที่แท็บทบทวน`);
    draw();
  }

  function draw() {
    if (!video) return;
    const n = picked().length;
    results.replaceChildren(
      h('h2', { class: 'video-title' }, video.title),
      h('div', { class: 'actions sticky' },
        h('button', { type: 'button', class: 'btn', onclick: () => fillMeanings(picked()), disabled: !n || filling }, `เติมความหมายด้วย AI (${n})`),
        h('button', { type: 'button', class: 'btn primary', onclick: onAdd, disabled: !n }, `เพิ่ม ${n} การ์ด`),
      ),
      h('ul', { class: 'list' }, video.words.map((w, i) => h('li', { class: 'pick' },
        h('label', { class: 'pick-head' },
          h('input', { type: 'checkbox', checked: w.checked, onchange: e => { w.checked = e.target.checked; draw(); focusRow(i); } }),
          h('strong', {}, w.word),
          w.pos && h('span', { class: 'pos' }, w.pos),
        ),
        h('span', { class: 'muted sentence' }, w.sentence, ' ',
          h('a', { href: timeLink(video.id, w.t), target: '_blank', rel: 'noopener', 'aria-label': `เปิดคลิปที่ ${formatTime(w.t)}` }, formatTime(w.t))),
        w.checked && h('label', { class: 'meaning-field' }, 'ความหมาย (ไทย)',
          h('input', { class: 'meaning-input', value: w.meaning, oninput: e => { w.meaning = e.target.value; } })),
      ))),
    );
  }

  // keep keyboard focus on the checkbox after a redraw
  const focusRow = i => results.querySelectorAll('.pick input[type=checkbox]')[i]?.focus({ preventScroll: true });

  return root;
}
