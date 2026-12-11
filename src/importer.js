import { h } from './dom.js';
import { findByWord, newCard } from './scheduler.js';
import { today } from './clock.js';
import { extractHardWords, timeLink } from './youtube.js';
import { renderWatch } from './watch.js';
import { COMMON, RANKS } from './words.js';

const BATCH = 50; // server accepts at most 50 words per meanings call

// fetch + JSON with a timeout, so a stuck request frees the UI instead of spinning forever
async function fetchJson(url, opts = {}, ms = 25000) {
  let res;
  try {
    res = await fetch(url, { ...opts, signal: AbortSignal.timeout(ms) });
  } catch (e) {
    if (e.name === 'TimeoutError') throw new Error('รอนานเกินไป ลองใหม่อีกครั้ง');
    throw e;
  }
  return getJson(res);
}

async function getJson(res) {
  const body = await res.json().catch(() => ({}));
  if (res.status === 404 && !body.error) throw new Error('หน้านี้ใช้ได้เฉพาะตอนรัน npm run dev');
  if (!res.ok) throw Object.assign(new Error(body.message || `ผิดพลาด (${res.status})`), { code: body.error });
  return body;
}

export function renderImport(ctx) {
  const root = h('section', { class: 'importer' });
  let video = null; // { id, title, words: [{ word, sentence, t, at, meaning, pos, saved }] }
  let watch = null;
  let filling = false;
  const tried = new Set(); // words shown in the log that already got one retry for a missing meaning

  const status = h('p', { class: 'muted status', role: 'status' });
  const error = h('p', { class: 'error', role: 'alert' });
  const urlInput = h('input', { id: 'yt-url', type: 'url', inputmode: 'url', placeholder: 'https://www.youtube.com/watch?v=…', required: true });
  const fetchBtn = h('button', { type: 'submit', class: 'btn primary' }, 'ดึงคำศัพท์');
  const form = h('form', { class: 'form', onsubmit: onFetch },
    h('h1', {}, 'นำเข้าจาก YouTube'),
    h('label', { for: 'yt-url' }, 'ลิงก์คลิป (ต้องมีซับภาษาอังกฤษ)'),
    urlInput,
    h('div', { class: 'actions' }, fetchBtn),
  );
  const stageBox = h('div', { class: 'stage-box' });
  const intro = h('div', { class: 'import-intro' }, form,
    h('div', { class: 'panel steps' },
      h('h2', {}, 'ทำงานอย่างไร'),
      h('ol', {},
        h('li', {}, 'วางลิงก์ YouTube ที่มีซับภาษาอังกฤษ'),
        h('li', {}, 'ดูคลิป คำยากจะเด้งขึ้นตามเวลาที่พูด พร้อมความหมายจาก AI'),
        h('li', {}, 'กด "เก็บคำนี้" เป็นการ์ด หรือ "รู้แล้ว" เพื่อไม่ให้เจออีก'),
        h('li', {}, 'คำที่มีในเด็คแล้วจะไม่ถูกบันทึกทับ')),
      h('p', { class: 'muted' }, 'เลือกระดับความยากได้ที่ชิปเหนือรายการคำ ทำแบบทดสอบระดับเพื่อให้ระบบเลือกให้')));
  root.append(intro, status, error, stageBox);

  // messages go to the stage panel while a clip is open, otherwise under the form
  const say = (msg = '', err = '') => {
    if (watch) watch.say(msg, err);
    else { status.textContent = msg; error.textContent = err; }
  };

  async function onFetch(e) {
    e.preventDefault();
    say('กำลังดึงซับ…');
    fetchBtn.disabled = true;
    try {
      const data = await fetchJson(`/api/transcript?url=${encodeURIComponent(urlInput.value)}`);
      const words = extractHardWords(data.lines, COMMON, [...ctx.cards.map(c => c.word), ...ctx.prefs.known], RANKS);
      if (!words.length) return say('ไม่พบคำยากที่ยังไม่มีในเด็ค');
      // levels start from the placement test result if there is one
      video = { id: data.id, title: data.title, levels: new Set(ctx.prefs.level?.levels ?? ['mid', 'hard', 'rare']), words: words.map(w => ({ ...w, meaning: '', pos: '', saved: false })) };
      say('');
      openStage();
    } catch (err) {
      say('', err.message);
    } finally {
      fetchBtn.disabled = false;
    }
  }

  function openStage() {
    filling = false;
    tried.clear();
    watch = renderWatch(video, {
      lookup: word => findByWord(ctx.cards, word),
      onSave: saveWord,
      onKnown: (w, on) => ctx.setPrefs({ ...ctx.prefs, known: on ? [...new Set([...ctx.prefs.known, w.word])] : ctx.prefs.known.filter(k => k !== w.word) }),
      onFirstPlay: () => fillMeanings(video.words.filter(w => video.levels.has(w.level))), // background fill only for the levels switched on, once playback starts
      onVisible: ensureMeanings,
      onReset: closeStage,
    });
    stageBox.replaceChildren(watch.el);
    intro.hidden = true;
    document.body.classList.add('stage-mode');
  }

  // "ล้างลิงก์": drop the clip and go back to an empty link field
  function closeStage() {
    watch?.destroy();
    watch = null;
    video = null;
    stageBox.replaceChildren();
    document.body.classList.remove('stage-mode');
    intro.hidden = false;
    urlInput.value = '';
    say('');
    urlInput.focus();
  }

  // Saves one word as a card. Never overwrites: a word already in the deck (same spelling) is refused.
  function saveWord(w) {
    if (findByWord(ctx.cards, w.word)) return false;
    ctx.setCards([newCard({
      word: w.word,
      meaning: w.meaning.trim(),
      pos: w.pos,
      example: w.sentence,
      source: { title: video.title, url: timeLink(video.id, w.t), t: w.t },
    }, today()), ...ctx.cards]);
    return true;
  }

  // words in the log that still have no meaning get one retry each (the background fill may have failed on a busy AI)
  function ensureMeanings(words) {
    if (filling) return;
    const todo = words.filter(w => !w.meaning.trim() && !tried.has(w));
    if (!todo.length) return;
    todo.forEach(w => tried.add(w));
    fillMeanings(todo);
  }

  async function fillMeanings(list) {
    if (filling) return;
    const todo = list.filter(w => !w.meaning.trim());
    if (!todo.length) return;
    const owner = video; // the clip can be cleared while waiting
    say('กำลังถาม AI…');
    filling = true;
    let lastErr = '';
    for (let i = 0; i < todo.length; i += BATCH) {
      const chunk = todo.slice(i, i + BATCH);
      try {
        const { meanings } = await fetchJson('/api/meanings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ words: chunk.map(({ word, sentence }) => ({ word, sentence })) }),
        }, 90000);
        for (const w of chunk) {
          const m = meanings[w.word];
          if (m?.pos) w.pos = m.pos;
          // keep anything the user typed while waiting
          if (m?.meaning && !w.meaning.trim()) w.meaning = m.meaning;
        }
        if (owner === video) watch?.refreshMeanings();
      } catch (err) {
        lastErr = err.message; // keep going: later chunks may still work
        if (err.code === 'no_key') break;
      }
    }
    filling = false;
    if (owner !== video) return;
    say('', lastErr ? `${lastErr} (คำที่ไม่มีความหมาย จะลองถามใหม่ให้ทีละคำ หรือพิมพ์เองได้)` : '');
  }

  return root;
}
