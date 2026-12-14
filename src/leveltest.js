// Level test page (#/level). Default: type the Thai meaning, it gets checked (T28). Quick mode: the old know / don't-know taps.
// Checking order for a typed answer: fake word -> wrong; on-device translation matches -> right;
// otherwise the AI judges (if the server has a key); whatever is still open, the learner checks against the reference.
import { fill, h } from './dom.js';
import { buildTest, scoreTest } from './level.js';
import { localMatch, toScored, undecided } from './levelcheck.js';
import { makeLocal } from './localtr.js';
import { LIST } from './words.js';
import { LEVELS } from './youtube.js';

const levelName = id => LEVELS.find(([k]) => k === id)[1];
const local = makeLocal();

async function aiJudge(items) {
  try {
    const r = await fetch('/api/judge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }), signal: AbortSignal.timeout(30_000) });
    return r.ok ? (await r.json()).ok ?? {} : {};
  } catch { return {}; }
}

export function renderLevel(ctx) {
  const root = h('section', { class: 'level' });
  let items = [], answers = [], i = 0, phase = 'intro', typed = true, checks = [];

  function onKey(e) {
    if (!root.isConnected) return removeEventListener('keydown', onKey);
    if (phase !== 'test' || typed) return;
    if (e.key === '1') answer('typed', true);
    if (e.key === '2') answer('unknown');
  }
  addEventListener('keydown', onKey);

  function begin(useTyped) {
    typed = useTyped;
    if (typed) local.warm(); // a click: lets Chrome start its one-time translator download
    items = typed ? buildTest(LIST, Math.random, { perBand: 8, fakes: 6 }) : buildTest(LIST); // fresh random test each time
    answers = []; checks = []; i = 0; phase = 'test';
    draw();
  }

  // kind: 'typed' | 'unknown' | 'skip'; quick mode passes ok directly
  function answer(kind, okOrText) {
    const it = items[i];
    const a = { ...it, kind };
    if (kind === 'typed' && !typed) a.ok = okOrText; // quick mode: "I know it" is taken as is
    if (kind === 'typed' && typed) {
      a.answer = okOrText;
      if (it.fake) a.ok = false;
      else checks.push(local.translate(it.word).then(ref => { a.ref = ref; if (ref && localMatch(a.answer, [ref])) a.ok = true; }));
    }
    answers.push(a);
    i++;
    draw();
  }

  async function finish() {
    phase = 'checking';
    fill(root, h('h1', {}, 'กำลังตรวจคำตอบ…'), h('p', { class: 'muted' }, 'เทียบกับคำแปลในเครื่อง แล้วให้ AI ช่วยตรวจข้อที่ไม่ตรงตัว'));
    await Promise.all(checks);
    const open = undecided(answers);
    if (open.length) {
      const ok = await aiJudge(open.map(a => ({ word: a.word, answer: a.answer.slice(0, 100) })));
      for (const a of open) if (typeof ok[a.word] === 'boolean') { a.ok = ok[a.word]; a.byAi = true; }
    }
    selfCheck();
  }

  // whatever neither check could decide: the learner compares with the reference translation
  function selfCheck() {
    const open = undecided(answers);
    if (!open.length) return result();
    phase = 'self';
    const a = open[0];
    fill(root,
      h('h1', {}, 'ช่วยตรวจคำตอบ'),
      h('p', { class: 'muted' }, `เหลือ ${open.length} ข้อที่เครื่องตัดสินไม่ได้ ดูคำแปลอ้างอิงแล้วกดตามจริง`),
      h('div', { class: 'card static' },
        h('span', { class: 'word', lang: 'en' }, a.word),
        h('p', {}, 'คุณตอบ: ', h('b', {}, a.answer)),
        h('p', { class: 'muted' }, a.ref ? `คำแปลจากเครื่อง: ${a.ref}` : 'ไม่มีคำแปลอ้างอิง (เบราว์เซอร์นี้ไม่มีตัวแปลในเครื่อง) ตัดสินจากที่คุณรู้')),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => { a.ok = true; selfCheck(); } }, 'ความหมายตรง'),
        h('button', { type: 'button', class: 'btn', onclick: () => { a.ok = false; selfCheck(); } }, 'ไม่ตรง')));
  }

  function result() {
    phase = 'result';
    const r = scoreTest(toScored(answers));
    if (r.reliable) ctx.setPrefs({ ...ctx.prefs, level: { vocab: r.vocab, levels: r.levels } }); // an unreliable run must not overwrite a good result
    const shown = answers.filter(a => a.kind === 'typed' && !a.fake);
    fill(root,
      h('h1', {}, 'ผลทดสอบ'),
      !r.reliable && h('p', { class: 'error', role: 'alert' }, typed
        ? 'คุณตอบความหมายให้คำปลอมหลายคำ ผลนี้ไม่น่าเชื่อถือ ลองทำใหม่ (หน้านำเข้าจะเปิดทุกระดับ)'
        : 'คุณกด "รู้" กับคำปลอมหลายคำ ผลนี้ไม่น่าเชื่อถือ ลองทำใหม่แล้วกด "ไม่รู้" ถ้าไม่แน่ใจ (หน้านำเข้าจะเปิดทุกระดับ)'),
      r.reliable && h('p', { class: 'result' }, `ประมาณ ${r.vocab.toLocaleString('th-TH')} คำ`, h('span', { class: 'muted' }, ' จาก 10,000 คำที่ใช้บ่อย')),
      h('p', {}, `หน้านำเข้าจะเปิดระดับ: ${r.levels.map(levelName).join(', ')} (ปรับเองได้ในหน้านำเข้า)`),
      typed && shown.length > 0 && h('details', { class: 'answers' }, h('summary', {}, `ดูคำตอบ (ถูก ${shown.filter(a => a.ok).length}/${shown.length})`),
        h('ul', {}, shown.map(a => h('li', { class: a.ok ? 'ok' : 'bad' }, `${a.ok ? '✓' : '✗'} `, h('b', { lang: 'en' }, a.word), ` ${a.answer}`, a.ref && h('span', { class: 'muted' }, ` (เครื่องแปล: ${a.ref})`))))),
      h('p', { class: 'muted' }, 'เป็นค่าประมาณ ไม่ใช่คะแนนมาตรฐาน คำที่กดข้ามไม่ถูกนับ'),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => begin(typed) }, 'ทำใหม่'),
        h('a', { href: '#/import', class: 'btn primary' }, 'ไปหน้านำเข้า')));
  }

  function draw() {
    if (phase === 'intro') {
      fill(root,
        h('h1', {}, 'ทดสอบระดับคำศัพท์'),
        h('p', {}, 'พิมพ์ความหมายภาษาไทยของแต่ละคำ 30 คำ (ประมาณ 5 นาที) แอปจะตรวจว่าตรงไหม ถ้าไม่รู้ให้กด "ไม่รู้" ถ้าไม่อยากตอบคำนั้นกด "ข้าม" (ไม่นับคะแนน)'),
        h('p', { class: 'muted' }, 'มีคำปลอมปนอยู่ ถ้าไม่เคยเห็นคำไหนให้กด "ไม่รู้" ผลใช้ตั้งระดับคำและไฮไลต์คำยาก ทดสอบใหม่ได้ทุกเมื่อ'),
        h('div', { class: 'actions' },
          h('a', { href: '#/', class: 'btn' }, 'ข้ามไปก่อน'),
          h('button', { type: 'button', class: 'btn', onclick: () => begin(false) }, 'แบบเร็ว: กดรู้/ไม่รู้ 48 คำ'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => begin(true) }, 'เริ่มทดสอบ (พิมพ์ความหมาย)')));
      return;
    }
    if (i >= items.length) return typed ? finish() : result();
    const progress = [
      h('p', { class: 'muted progress' }, `คำที่ ${i + 1} จาก ${items.length}`),
      h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'ความคืบหน้า', 'aria-valuemin': 0, 'aria-valuemax': items.length, 'aria-valuenow': i }, h('span', { style: `width:${Math.round(i / items.length * 100)}%` })),
    ];
    if (!typed) {
      fill(root, progress,
        h('div', { class: 'card static' }, h('span', { class: 'word' }, items[i].word), h('span', { class: 'hint muted' }, 'รู้ความหมายไหม? ถ้าไม่แน่ใจให้กด "ไม่รู้"')),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn primary', onclick: () => answer('typed', true) }, 'รู้ (1)'),
          h('button', { type: 'button', class: 'btn', onclick: () => answer('unknown') }, 'ไม่รู้ (2)')));
      return;
    }
    const input = h('input', { class: 'meaning-input', lang: 'th', autocomplete: 'off', 'aria-label': `ความหมายของ ${items[i].word}`, placeholder: 'พิมพ์ความหมายภาษาไทย', maxlength: 100 });
    const form = h('form', { class: 'typed-answer', onsubmit: e => { e.preventDefault(); const v = input.value.trim(); v ? answer('typed', v) : input.focus(); } },
      input,
      h('div', { class: 'actions' },
        h('button', { type: 'submit', class: 'btn primary' }, 'ตอบ (Enter)'),
        h('button', { type: 'button', class: 'btn', onclick: () => answer('unknown') }, 'ไม่รู้'),
        h('button', { type: 'button', class: 'btn', onclick: () => answer('skip') }, 'ข้าม')));
    fill(root, progress, h('div', { class: 'card static' }, h('span', { class: 'word', lang: 'en' }, items[i].word)), form);
    input.focus();
  }

  draw();
  return root;
}
