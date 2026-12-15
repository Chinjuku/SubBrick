import { h } from './dom.js';
import { findByWord, newCard } from './scheduler.js';
import { today } from './clock.js';
import { extractHardWords, parseVideoId, timeLink } from './youtube.js';
import { pruneTr, renderWatch } from './watch.js';
import { translateWindow } from './stage.js';
import { makeLocal } from './localtr.js';
import './css/stage.css';
import { COMMON, RANKS } from './words.js';
import { wordMark } from './marks.js';

const TR = 'subbricks.tr.v1';
const local = makeLocal(); // Chrome's on-device translator: free, no key; the server (AI key) is the fallback

// Thai for these lines: on-device when every line comes back, else one server call for all of them
async function thaiLines(lines) {
  const loc = await Promise.all(lines.map(l => local.translate(l)));
  if (loc.every(t => typeof t === 'string')) return loc;
  return (await fetchJson('/api/translations', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lines }),
  }, 60000)).th;
}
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
  let clip = null; // the recent-clips record for the open video
  let tr = null; // { th, busy, stop } translation state of the open video
  const meaningCache = new Map(); // word -> meaning object, per clip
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
  const extNote = h('p', { class: 'muted' }, 'ส่วนขยาย Chrome สำหรับ Netflix / Disney+ / HBO Max ใช้ได้เฉพาะ Chrome บนคอมพิวเตอร์เท่านั้น');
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
  intro.append(extNote);
  root.append(intro, status, error, stageBox);

  // messages go to the stage panel while a clip is open, otherwise under the form
  const say = (msg = '', err = '') => {
    if (watch) watch.say(msg, err);
    else { status.textContent = msg; error.textContent = err; }
  };

  function onFetch(e) { e.preventDefault(); local.warm(); load(urlInput.value); } // a click lets Chrome download the translator once

  async function load(url) {
    say('กำลังดึงซับ…');
    fetchBtn.disabled = true;
    try {
      const data = await fetchJson(`/api/transcript?url=${encodeURIComponent(url)}`);
      if (!root.isConnected) return; // left the page while waiting
      const words = extractHardWords(data.lines, COMMON, [...ctx.cards.map(c => c.word), ...ctx.prefs.known], RANKS);
      // levels start from the placement test result if there is one
      video = { id: data.id, title: data.title, lines: data.lines, levels: new Set(ctx.prefs.level?.levels ?? ['mid', 'hard', 'rare']), words: words.map(w => ({ ...w, meaning: '', pos: '', saved: false })) };
      clip = { site: 'youtube', key: data.id, title: data.title, url: timeLink(data.id, 0), d: today(), saved: ctx.cards.filter(c => c.source?.videoId === data.id).length };
      ctx.addClip(clip);
      ctx.logEvent?.({ clips: 1 });
      history.replaceState(null, '', `#/clips/${data.id}`);
      say('');
      openStage();
    } catch (err) {
      say('', err.message);
    } finally {
      fetchBtn.disabled = false;
    }
  }

  // '#/clips/<videoId>' (home page recent clips) opens that clip straight away
  const hashId = parseVideoId(decodeURIComponent(location.hash.split('/')[2] ?? ''));
  if (hashId) { urlInput.value = `https://youtu.be/${hashId}`; load(urlInput.value); }

  // translate ~30 lines ahead, one request at a time; any failure stops asking for this clip
  function wantTr(index) {
    if (!tr || tr.busy || tr.stop) return;
    const idx = translateWindow(video.lines, index, tr.th);
    if (!idx.length) return;
    const owner = video;
    tr.busy = true;
    thaiLines(idx.map(i => video.lines[i].text.slice(0, 300))).then(th => {
      if (owner !== video) return;
      idx.forEach((i, k) => { if (typeof th[k] === 'string') tr.th[i] = th[k]; });
      try {
        const all = JSON.parse(localStorage.getItem(TR) || '{}');
        all[owner.id] = { d: today(), th: tr.th };
        localStorage.setItem(TR, JSON.stringify(pruneTr(all)));
      } catch { /* storage full or corrupt: keep going without the cache */ }
      watch?.refreshTh();
    }).catch(err => {
      if (owner !== video) return;
      tr.stop = true;
      watch?.note(`แปลบรรทัดไทยไม่ได้: ${err.message} `);
    }).finally(() => { if (owner === video) tr.busy = false; });
  }

  // meaning of one tapped word in its sentence; cached per clip, rejects with a Thai message
  async function meaningOf(word, sentence) {
    const known = video.words.find(w => w.word === word && w.meaning);
    if (known) return known;
    if (meaningCache.has(word)) return meaningCache.get(word);
    let m;
    try {
      const { meanings } = await fetchJson('/api/meanings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words: [{ word, sentence }] }),
      }, 60000);
      m = meanings[word] ?? Object.values(meanings)[0];
      if (!m?.meaning) throw new Error('AI ไม่ได้ตอบความหมาย');
    } catch (err) {
      // no AI key or AI down: the word alone through Chrome's on-device translator, flagged as a guess
      const t = await local.translate(word);
      if (typeof t !== 'string' || !t.trim()) throw err;
      m = { meaning: t.trim(), pos: '', auto: true };
    }
    meaningCache.set(word, m);
    return m;
  }

  function openStage() {
    filling = false;
    tried.clear();
    meaningCache.clear();
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(TR) || '{}')[video.id]?.th ?? {}; } catch { /* bad cache: start empty */ }
    tr = { th: saved, busy: false, stop: false };
    watch = renderWatch(video, {
      lines: video.lines, th: tr.th, thaiLine: ctx.settings.thaiLine !== false, wantTr, meaningOf,
      onQuiz: s => ctx.logEvent?.({ quizzes: 1, quizRight: s.right, quizTotal: s.total, quizPerfect: s.total > 0 && s.right === s.total ? 1 : 0 }),
      // yellow = hard for this learner (level test), dimmed = already a card or marked known; same rule as the extension
      markOf: word => wordMark(word, { deck: ctx.cards.map(c => c.word.toLowerCase()), known: ctx.prefs.known ?? [],
        levels: [...video.levels], vocab: ctx.prefs.level?.vocab ?? 0 }, RANKS),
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
    video = clip = tr = null;
    history.replaceState(null, '', '#/clips');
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
    const line = video.lines.find(l => l.t === w.t);
    ctx.setCards([{ ...newCard({
      word: w.word,
      meaning: w.meaning.trim(),
      pos: w.pos,
      example: w.sentence,
      source: { title: video.title, url: timeLink(video.id, w.t), t: w.t, end: w.t + (line?.d ?? 0), site: 'youtube', videoId: video.id },
    }, today()), added: today() }, ...ctx.cards]);
    ctx.addClip({ ...clip, saved: ++clip.saved });
    ctx.logEvent?.({ words: 1 });
    ctx.dam?.react?.('saved');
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
          if (m?.region) { w.region = m.region; w.other = m.other; }
          // keep anything the user typed while waiting
          if (m?.meaning && !w.meaning.trim()) w.meaning = m.meaning;
        }
        if (owner === video) watch?.refreshMeanings();
      } catch (err) {
        lastErr = err.message; // keep going: later chunks may still work
        if (err.code === 'no_key') break;
      }
    }
    // AI failed for some words: the word alone through Chrome's on-device translator (kept unless the user typed one)
    let auto = 0;
    if (lastErr) {
      for (const w of todo) {
        if (w.meaning.trim()) continue;
        const t = await local.translate(w.word);
        if (typeof t === 'string' && t.trim() && !w.meaning.trim()) { w.meaning = t.trim(); auto++; }
      }
      if (auto && owner === video) watch?.refreshMeanings();
    }
    filling = false;
    if (owner !== video) return;
    const left = todo.some(w => !w.meaning.trim());
    if (!lastErr) say();
    else if (!left) say(`ความหมาย ${auto} คำแปลอัตโนมัติจากคำเดี่ยว อาจไม่ตรงบริบท พิมพ์แก้ได้`);
    else say('', `${lastErr} (คำที่ไม่มีความหมาย จะลองถามใหม่ให้ทีละคำ หรือพิมพ์เองได้)`);
  }

  return root;
}
