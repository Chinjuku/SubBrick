import './css/settings.css';
import { fill, h } from './dom.js';
import { today } from './clock.js';
import { exportData, loadJson, mergeBackup, parseBackup } from './store.js';
import { toAnkiTsv } from './anki.js';
import { buildTest, scoreTest } from './level.js';
import { LIST } from './words.js';
import { LEVELS } from './youtube.js';

// '' / 0 / 2.5 / 101 are errors, never silently rounded
export const parseGoal = t => (/^\d{1,3}$/.test(t.trim()) && +t >= 1 && +t <= 100 ? +t : null);

const levelName = id => LEVELS.find(([k]) => k === id)[1];

export const EXAMPLE = `{
  "app": "subbricks",
  "version": 2,
  "cards": [
    {
      "id": "any-unique-text",
      "word": "procrastinate",
      "meaning": "ผัดวันประกันพรุ่ง",
      "example": "I always procrastinate.",
      "pos": "v.",
      "box": 1,
      "due": "2026-12-10",
      "source": { "title": "Clip title", "url": "https://youtu.be/ID?t=463", "t": 463 }
    }
  ],
  "known": ["apple", "table"]
}`;

// the file format, so a backup can be written or edited by hand
function guide() {
  return h('details', { class: 'guide' },
    h('summary', {}, 'รูปแบบไฟล์ที่นำเข้าได้'),
    h('p', { class: 'muted' }, 'ไฟล์ .json แบบนี้ (เวอร์ชัน 2; ไฟล์เวอร์ชัน 1 เก่าก็นำเข้าได้ ไฟล์สำรองที่ดาวน์โหลดแก้ด้วยมือได้ และอาจมี settings, log, bricks, clips เพิ่มด้วย)'),
    h('pre', {}, EXAMPLE),
    h('ul', { class: 'guide-rules' },
      h('li', {}, h('code', {}, 'app'), ' เป็น "subbricks" (หรือ "flashcards" แบบเก่า) ส่วน ', h('code', {}, 'cards'), ' ต้องเป็นรายการ'),
      h('li', {}, 'การ์ดต้องมี ', h('code', {}, 'id'), ' (ข้อความไม่ซ้ำกัน), ', h('code', {}, 'word'), ', ', h('code', {}, 'meaning'), ', ', h('code', {}, 'box'), ' (เลข 1 ถึง 3) และ ', h('code', {}, 'due'), ' (วันที่ แบบ ปปปป-ดด-วว)'),
      h('li', {}, 'ใส่หรือไม่ใส่ก็ได้: ', h('code', {}, 'example'), ', ', h('code', {}, 'pos'), ', ', h('code', {}, 'source'), ', ', h('code', {}, 'known'), ', ', h('code', {}, 'level')),
      h('li', {}, 'ถ้ามีการ์ดผิดแม้ใบเดียว จะไม่นำเข้าอะไรเลยและบอกว่าไฟล์ไม่ถูกต้อง'),
      h('li', {}, 'คำที่มีในเด็คแล้ว (สะกดตรงกัน ไม่สนตัวพิมพ์ใหญ่เล็ก) จะถูกข้าม ไม่ทับการ์ดเดิม')));
}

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

  function save(a, b) {
    const url = URL.createObjectURL(new Blob([a], { type: b[0] }));
    const link = h('a', { href: url, download: b[1] });
    document.body.append(link); // Firefox ignores clicks on detached links
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); // revoking at once can cancel the download in Safari/Firefox
  }

  function download() {
    const extra = { settings: ctx.settings, log: loadJson(localStorage, 'subbricks.log.v1', {}), bricks: ctx.bricks, clips: ctx.clips };
    save(exportData(ctx.cards, ctx.prefs, today(), extra), ['application/json', `subbricks-backup-${today()}.json`]);
    msg.textContent = `สำรอง ${ctx.cards.length} การ์ดแล้ว`; err.textContent = '';
  }

  function anki() {
    save(toAnkiTsv(ctx.cards), ['text/tab-separated-values', `subbricks-anki-${today()}.txt`]);
    msg.textContent = `ส่งออก ${ctx.cards.length} การ์ดสำหรับ Anki แล้ว`; err.textContent = '';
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
      if (b.extra.settings) { ctx.setSettings(b.extra.settings); drawPrefs(); } // setSettings cleans bad values
      msg.textContent = `เพิ่ม ${r.addedCards} การ์ดใหม่ ข้าม ${r.skipped} ใบที่มีอยู่แล้ว (ไม่ทับของเดิม) · คำที่รู้แล้วเพิ่ม ${r.addedKnown} คำ`;
      drawKnown(); drawLevel();
    } catch (ex) {
      err.textContent = ex.message;
    }
  }

  const goalErr = h('p', { class: 'error', id: 'goal-err', role: 'alert' });
  const goalIn = h('input', { id: 's-goal', type: 'number', inputmode: 'numeric', min: 1, max: 100, 'aria-describedby': 'goal-err', onchange: () => {
    const g = parseGoal(goalIn.value);
    goalErr.textContent = g ? '' : 'ใส่เลขจำนวนเต็ม 1 ถึง 100';
    if (g) ctx.setSettings({ ...ctx.settings, goal: g });
  } });
  const voiceBtns = ['us', 'uk'].map(v => h('label', { class: 'opt' },
    h('input', { type: 'radio', name: 'voice', value: v, onchange: () => ctx.setSettings({ ...ctx.settings, voice: v }) }), v === 'us' ? 'US (อเมริกัน)' : 'UK (บริติช)'));
  const thaiIn = h('input', { id: 's-thai', type: 'checkbox', role: 'switch', onchange: () => ctx.setSettings({ ...ctx.settings, thaiLine: thaiIn.checked }) });
  function drawPrefs() {
    goalIn.value = ctx.settings.goal; goalErr.textContent = '';
    voiceBtns.forEach(l => { l.firstChild.checked = l.firstChild.value === ctx.settings.voice; });
    thaiIn.checked = ctx.settings.thaiLine;
  }
  drawPrefs();

  drawLevel(); drawKnown();
  root.append(
    h('h1', {}, 'ตั้งค่า'), msg, err,
    h('div', { class: 'panel' }, h('h2', {}, 'การเรียน'),
      h('div', { class: 'form-row' }, h('label', { for: 's-goal' }, 'เป้าต่อวัน (การ์ด)'), goalIn, goalErr),
      h('fieldset', { class: 'form-row' }, h('legend', {}, 'เสียงเริ่มต้น'), ...voiceBtns),
      h('div', { class: 'form-row sw' }, thaiIn, h('label', { for: 's-thai' }, 'แสดงบรรทัดแปลไทยใต้ซับ'))),
    h('div', { class: 'panel' }, h('h2', {}, 'ระดับของฉัน'), levelBox),
    h('div', { class: 'panel' }, h('h2', {}, 'คำที่รู้แล้ว'), knownBox),
    h('div', { class: 'settings-side' },
      h('div', { class: 'panel' }, h('h2', {}, 'ส่งออกไป Anki'),
        h('p', { class: 'muted' }, 'ใน Anki เลือกนำเข้าไฟล์ แบบคั่นด้วยแท็บ (tab-separated) มี 5 ช่อง: คำ, ความหมาย, ประโยค, ที่มา, แท็ก'),
        h('button', { type: 'button', class: 'btn', onclick: anki }, 'ดาวน์โหลดไฟล์ Anki (.txt)')),
      h('div', { class: 'panel' }, h('h2', {}, 'สำรองข้อมูล'),
        h('p', { class: 'muted' }, 'ข้อมูลอยู่ในเบราว์เซอร์นี้เท่านั้น ล้างข้อมูลเบราว์เซอร์แล้วจะหาย ควรสำรองไว้เป็นระยะ การนำเข้าจะเพิ่มเฉพาะคำที่ยังไม่มี ไม่ทับการ์ดเดิม'),
        h('p', { class: 'muted' }, 'นำเข้าจะใช้การ์ด คำที่รู้แล้ว และการตั้งค่า ส่วนบันทึกรายวัน อิฐ และคลิป ไม่ถูกเขียนทับ (อิฐสร้างใหม่จากการ์ดกล่อง 3 ให้เอง)'),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn primary', onclick: download }, 'ดาวน์โหลดไฟล์สำรอง'),
          h('label', { class: 'btn file' }, 'นำเข้าจากไฟล์', h('input', { type: 'file', accept: 'application/json,.json', onchange: restore }))),
        guide()),
      h('div', { class: 'panel' }, h('h2', {}, 'ส่วนขยาย Chrome'),
        h('p', {}, 'ใช้ได้เฉพาะ Chrome บนคอมพิวเตอร์ (ไม่ใช่มือถือ และไม่ใช่เบราว์เซอร์อื่น) อ่านเฉพาะข้อความซับที่อยู่บนหน้าจอ ไม่ดาวน์โหลดวิดีโอ และใช้ส่วนตัวเท่านั้น'),
        h('p', {}, h('b', {}, ctx.extension ? 'เชื่อมต่อกับส่วนขยายแล้ว' : 'ยังไม่พบส่วนขยายในเบราว์เซอร์นี้')),
        h('p', { class: 'muted' }, 'YouTube และ Netflix ทดสอบกับหน้าจริงแล้ว ส่วน Disney+ และ HBO Max ยังไม่ได้ทดสอบกับหน้าจริง ซับอาจไม่ขึ้น'),
        h('p', { class: 'muted' }, 'ติดตั้ง: รัน npm run build:ext แล้วใน Chrome > ส่วนขยาย > เปิดโหมดนักพัฒนาซอฟต์แวร์ > โหลดแบบยังไม่แพ็ก > เลือกโฟลเดอร์ extension/dist')),
      h('div', { class: 'panel' }, h('h2', {}, 'เครดิต'),
        h('ul', { class: 'credits' },
          h('li', {}, 'ฟอนต์ Silver โดย Poppy Works, CC BY 4.0 (', h('a', { href: 'https://poppyworks.itch.io/silver', target: '_blank', rel: 'noopener' }, 'poppyworks.itch.io/silver'), ')'),
          h('li', {}, 'ฟอนต์ IBM Plex Sans Thai, SIL OFL 1.1'),
          h('li', {}, 'รายการสะกด US/UK จาก VarCon โดย Kevin Atkinson (ลิขสิทธิ์แบบอนุญาตกว้าง ประกาศอยู่ใน src/data/VARCON-NOTICE.txt)'),
          h('li', {}, 'แดมและอาคารทั้งหมดเป็นภาพพิกเซลที่เราวาดเอง')))));
  return root;
}

export function renderLevel(ctx) {
  const root = h('section', { class: 'level' });
  let items = [], answers = [], i = 0, phase = 'intro';

  function onKey(e) {
    if (!root.isConnected) return removeEventListener('keydown', onKey);
    if (phase !== 'test') return;
    if (e.key === '1') answer(true);
    if (e.key === '2') answer(false);
  }
  addEventListener('keydown', onKey);

  function begin() { items = buildTest(LIST); answers = []; i = 0; phase = 'test'; draw(); } // a fresh random test each time

  function answer(known) {
    answers.push({ ...items[i], known });
    i++;
    draw();
  }

  function draw() {
    if (phase === 'intro') {
      fill(root,
        h('h1', {}, 'ทดสอบระดับคำศัพท์'),
        h('p', {}, `ดูคำทีละคำ 48 คำ (ประมาณ 3 นาที) แล้วกด "รู้" ถ้ารู้ความหมาย หรือ "ไม่รู้"`),
        h('p', { class: 'muted' }, 'มีคำปลอมปนอยู่ ถ้าไม่แน่ใจให้กด "ไม่รู้" ผลใช้ตั้งระดับคำเริ่มต้นในหน้านำเข้า และทดสอบใหม่ได้ทุกเมื่อ'),
        h('div', { class: 'actions' },
          h('a', { href: '#/', class: 'btn' }, 'ข้ามไปก่อน'),
          h('button', { type: 'button', class: 'btn primary', onclick: begin }, 'เริ่มทดสอบ')));
      return;
    }
    if (i >= items.length) {
      phase = 'result';
      const r = scoreTest(answers);
      if (r.reliable) ctx.setPrefs({ ...ctx.prefs, level: { vocab: r.vocab, levels: r.levels } }); // an unreliable run must not overwrite a good result
      fill(root,
        h('h1', {}, 'ผลทดสอบ'),
        !r.reliable && h('p', { class: 'error', role: 'alert' }, 'คุณกด "รู้" กับคำปลอมหลายคำ ผลนี้ไม่น่าเชื่อถือ ลองทำใหม่แล้วกด "ไม่รู้" ถ้าไม่แน่ใจ (หน้านำเข้าจะเปิดทุกระดับ)'),
        r.reliable && h('p', { class: 'result' }, `ประมาณ ${r.vocab.toLocaleString('th-TH')} คำ`, h('span', { class: 'muted' }, ' จาก 10,000 คำที่ใช้บ่อย')),
        h('p', {}, `หน้านำเข้าจะเปิดระดับ: ${r.levels.map(levelName).join(', ')} (ปรับเองได้ในหน้านำเข้า)`),
        h('p', { class: 'muted' }, 'เป็นค่าประมาณจากการกดตอบ ไม่ใช่คะแนนมาตรฐาน'),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn', onclick: begin }, 'ทำใหม่'),
          h('a', { href: '#/import', class: 'btn primary' }, 'ไปหน้านำเข้า')));
      return;
    }
    fill(root,
      h('p', { class: 'muted progress' }, `คำที่ ${i + 1} จาก ${items.length}`),
      h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'ความคืบหน้า', 'aria-valuemin': 0, 'aria-valuemax': items.length, 'aria-valuenow': i }, h('span', { style: `width:${Math.round(i / items.length * 100)}%` })),
      h('div', { class: 'card static' }, h('span', { class: 'word' }, items[i].word), h('span', { class: 'hint muted' }, 'รู้ความหมายไหม? ถ้าไม่แน่ใจให้กด "ไม่รู้"')),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => answer(true) }, 'รู้ (1)'),
        h('button', { type: 'button', class: 'btn', onclick: () => answer(false) }, 'ไม่รู้ (2)')));
  }

  draw();
  return root;
}
