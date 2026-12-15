// Stats page (#/stats): totals, activity calendar, review forecast, study plan, level history, sources, badges.
import './css/stats.css';
import { fill, h } from './dom.js';
import { today } from './clock.js';
import { badges, bySource, dayActivity, forecast, heat, monthGrid, planCheck, shift, summary, weekday } from './stats.js';
import { loadJson, saveJson } from './store.js';

const BADGES_SEEN = 'subbricks.badges.v1'; // badge ids already shown, so a new one makes Dam happy once
const WEEK = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const HEAT = ['ไม่มีกิจกรรม', 'นิดหน่อย', 'ปานกลาง', 'เยอะ', 'เยอะมาก'];
const n = v => v.toLocaleString('th-TH');
const dayNum = day => Number(day.slice(8));
const shortDay = day => `${dayNum(day)} ${MONTHS[Number(day.slice(5, 7)) - 1].slice(0, 3)}`;

// one line for screen readers and the day detail
export function describe(a) {
  const bits = [];
  if (a.reviewed) bits.push(`ทบทวน ${a.reviewed} ใบ${a.correct ? ` (ถูก ${a.correct})` : ''}`);
  if (a.words) bits.push(`เก็บ ${a.words} คำ`);
  if (a.clips) bits.push(`ดู ${a.clips} คลิป`);
  if (a.quizzes) bits.push(`ควิซ ${a.quizzes} ครั้ง (ถูก ${a.quizRight}/${a.quizTotal})`);
  if (a.tests) bits.push(`ทดสอบระดับ ${a.tests} ครั้ง`);
  if (a.mastered) bits.push(`จำได้เพิ่ม ${a.mastered} คำ`);
  return bits.length ? bits.join(' · ') : 'ไม่มีกิจกรรม';
}

// the stepped vocab line: one point per test, square markers, y from 0 to 10,000
function levelChart(tests) {
  const W = 320, H = 140, P = 28, top = 10000;
  const x = i => P + (tests.length === 1 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (tests.length - 1));
  const y = v => H - P - (v / top) * (H - 2 * P);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'level-chart', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' });
  for (const v of [0, 5000, 10000]) {
    svg.append(el('line', { x1: P, x2: W - 8, y1: y(v), y2: y(v), class: 'grid' }));
    const t = el('text', { x: P - 4, y: y(v) + 4, 'text-anchor': 'end', class: 'axis' }); t.textContent = v ? `${v / 1000}k` : '0'; svg.append(t);
  }
  let d = '';
  tests.forEach((t, i) => { d += i ? ` H${x(i)} V${y(t.vocab)}` : `M${x(i)} ${y(t.vocab)}`; }); // steps: across, then up or down
  svg.append(el('path', { d, class: 'line' }));
  tests.forEach((t, i) => svg.append(el('rect', { x: x(i) - 4, y: y(t.vocab) - 4, width: 8, height: 8, class: 'dot' })));
  return svg;
}

export function renderStats(ctx) {
  const day0 = today();
  const root = h('section', { class: 'stats' });
  const cards = ctx.cards, log = ctx.log ?? {}, bricks = ctx.bricks ?? { earned: [], built: [] }, tests = ctx.tests ?? [];
  const s = summary({ cards, log, bricks, clips: ctx.clips ?? [], tests, today: day0, goal: ctx.settings.goal });
  const act = day => dayActivity(log, cards, bricks, day);

  // --- totals ---
  const tile = (value, label, sub) => h('div', { class: 'tile' }, h('span', { class: 'px px38' }, value), h('span', {}, label), sub && h('small', { class: 'muted' }, sub));
  const totals = h('section', { class: 'panel' }, h('h2', {}, 'ภาพรวม'),
    h('div', { class: 'tiles' },
      tile(n(s.words), 'คำทั้งหมด', `จำได้แล้ว ${n(s.mastered)} คำ`),
      tile(s.accuracy === null ? '-' : `${s.accuracy}%`, 'ตอบถูกตอนทบทวน', `ทบทวนรวม ${n(s.reviewed)} ใบ`),
      tile(n(s.streak), 'วันต่อเนื่อง', `สูงสุด ${n(s.longest)} วัน`),
      tile(n(s.clips), 'คลิปที่ดู', `ใช้งาน ${n(s.activeDays)} วัน`),
      tile(n(s.quizzes), 'ควิซจากคลิป', s.quizAccuracy === null ? 'ยังไม่เคยทำ' : `ถูก ${s.quizAccuracy}%`),
      tile(n(s.tests), 'ทดสอบระดับ', ctx.prefs.level ? `ล่าสุด ~${n(ctx.prefs.level.vocab)} คำ` : 'ยังไม่ได้ทดสอบ')));

  // --- calendar ---
  let [y, m] = day0.split('-').map(Number);
  let picked = day0;
  const cal = h('div', { class: 'cal' }), title = h('h3', { 'aria-live': 'polite' }), detail = h('p', { class: 'day-detail', role: 'status' });
  const plan = () => ctx.settings.studyDays ?? [];
  function drawCal() {
    title.textContent = `${MONTHS[m - 1]} ${y + 543}`;
    const weeks = monthGrid(y, m);
    fill(cal,
      WEEK.map((w, i) => h('span', { class: `wd${plan().includes(i) ? ' plan' : ''}`, 'aria-hidden': 'true' }, w)),
      weeks.flat().map((d, i) => {
        if (!d) return h('span', { class: 'cell empty', 'aria-hidden': 'true' });
        const a = act(d), lv = d > day0 ? 0 : heat(a);
        return h('button', {
          type: 'button', class: `cell h${lv}${plan().includes(i % 7) ? ' plan' : ''}${d === day0 ? ' today' : ''}${d === picked ? ' picked' : ''}`,
          'aria-label': `${shortDay(d)}: ${describe(a)}${plan().includes(i % 7) ? ' (วันตามแผน)' : ''}`, 'aria-pressed': String(d === picked),
          onclick: () => { picked = d; drawCal(); },
        }, String(dayNum(d)));
      }));
    const a = act(picked);
    detail.textContent = `${shortDay(picked)}${picked === day0 ? ' (วันนี้)' : ''}: ${describe(a)}`;
  }
  const move = k => { m += k; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } drawCal(); };
  const calendar = h('section', { class: 'panel' }, h('h2', {}, 'ปฏิทินกิจกรรม'),
    h('div', { class: 'cal-head' },
      h('button', { type: 'button', class: 'btn small', 'aria-label': 'เดือนก่อน', onclick: () => move(-1) }, '‹'), title,
      h('button', { type: 'button', class: 'btn small', 'aria-label': 'เดือนถัดไป', onclick: () => move(1) }, '›')),
    cal, detail,
    h('div', { class: 'legend' }, h('span', { class: 'muted' }, 'น้อย'), HEAT.map((t, i) => h('span', { class: `cell h${i}`, title: t, 'aria-label': t }, '')), h('span', { class: 'muted' }, 'มาก'),
      h('span', { class: 'cell plan key', 'aria-hidden': 'true' }), h('span', { class: 'muted' }, 'วันตามแผน')));

  // --- forecast ---
  const f = forecast(cards, day0, 14), top = Math.max(1, ...f.map(x => x.due));
  const fc = h('section', { class: 'panel' }, h('h2', {}, 'ตารางทบทวน 14 วันข้างหน้า'),
    h('p', { class: 'muted' }, 'จำนวนการ์ดที่ถึงคิวแต่ละวัน (การ์ดที่เลยกำหนดนับรวมในวันนี้)'),
    h('ol', { class: 'bars' }, f.map((x, i) => h('li', {},
      h('span', { class: 'bar-val' }, String(x.due)),
      h('span', { class: `bar-fill${i === 0 ? ' now' : ''}`, style: `height:${Math.round(x.due / top * 100)}%` }),
      h('span', { class: 'bar-day' }, i === 0 ? 'วันนี้' : `${WEEK[weekday(x.day)]} ${dayNum(x.day)}`)))));

  // --- study plan ---
  const planNote = h('p', { role: 'status' });
  function drawPlanNote() {
    const from = `${day0.slice(0, 8)}01`;
    const r = planCheck(log, cards, bricks, plan(), from, day0);
    planNote.textContent = plan().length
      ? `เดือนนี้ทำตามแผน ${r.done}/${r.planned} วัน${ctx.settings.studyTime ? ` · เวลาที่ตั้งไว้ ${ctx.settings.studyTime} น.` : ''}`
      : 'ยังไม่ได้ตั้งแผน เลือกวันที่ตั้งใจจะเรียน แล้วปฏิทินจะทำกรอบประไว้';
  }
  const setPlan = (days, time) => { ctx.setSettings({ ...ctx.settings, studyDays: days, studyTime: time }); drawPlanNote(); drawCal(); };
  const time = h('input', { type: 'time', id: 'plan-time', value: ctx.settings.studyTime ?? '', onchange: () => setPlan(plan(), time.value) });
  const planBox = h('section', { class: 'panel' }, h('h2', {}, 'แผนการเรียน'),
    h('fieldset', { class: 'plan-days' }, h('legend', {}, 'วันที่ตั้งใจจะเรียน'),
      WEEK.map((w, i) => h('label', { class: 'opt' },
        h('input', { type: 'checkbox', checked: plan().includes(i), onchange: e => setPlan(e.target.checked ? [...plan(), i] : plan().filter(d => d !== i), ctx.settings.studyTime ?? '') }), w))),
    h('label', { for: 'plan-time', class: 'plan-time' }, 'เวลา (ไม่บังคับ)', time),
    planNote,
    h('p', { class: 'muted' }, 'แอปไม่ส่งการแจ้งเตือน แผนนี้ใช้เทียบกับสิ่งที่ทำจริงในปฏิทิน'));

  // --- level history ---
  const lv = h('section', { class: 'panel' }, h('h2', {}, 'ระดับคำศัพท์'),
    tests.length === 0
      ? [h('p', {}, 'ยังไม่มีประวัติการทดสอบ'), h('a', { class: 'btn', href: '#/level' }, 'ทดสอบระดับ')]
      : [levelChart(tests),
        h('ol', { class: 'test-list' }, tests.slice().reverse().slice(0, 10).map(t => h('li', {}, `${shortDay(t.d)} ${Number(t.d.slice(0, 4)) + 543}: ประมาณ ${n(t.vocab)} คำ`,
          h('span', { class: 'muted' }, ` (${t.mode === 'typed' ? 'พิมพ์ความหมาย' : t.mode === 'quick' ? 'แบบเร็ว' : 'นำเข้า'})`)))),
        h('a', { class: 'btn', href: '#/level' }, 'ทดสอบใหม่')]);

  // --- sources + boxes ---
  const barList = (rows, total) => h('ul', { class: 'hbars' }, rows.map(r => h('li', {},
    h('span', { class: 'hb-name' }, r.name), h('span', { class: 'hb-track' }, h('span', { class: 'hb-fill', style: `width:${total ? Math.round(r.count / total * 100) : 0}%` })), h('span', { class: 'hb-val' }, n(r.count)))));
  const src = bySource(cards);
  const mix = h('section', { class: 'panel' }, h('h2', {}, 'คำมาจากไหน + อยู่กล่องไหน'),
    cards.length ? [h('h3', {}, 'แหล่งที่มา'), barList(src, cards.length),
      h('h3', {}, 'กล่องทบทวน'), barList(s.box.map((c, i) => ({ name: `กล่อง ${i + 1}${i === 2 ? ' (จำได้)' : ''}`, count: c })), cards.length)]
      : h('p', {}, 'ยังไม่มีการ์ด'));

  // --- badges ---
  const list = badges(s);
  const seen = new Set(loadJson(localStorage, BADGES_SEEN, []));
  const fresh = list.filter(b => b.earned && !seen.has(b.id));
  const badgeBox = h('section', { class: 'panel' }, h('h2', {}, `เหรียญ (${list.filter(b => b.earned).length}/${list.length})`),
    h('ul', { class: 'badges' }, list.map(b => h('li', { class: `badge${b.earned ? ' on' : ''}${fresh.includes(b) ? ' new' : ''}` },
      h('span', { class: 'medal', 'aria-hidden': 'true' }), h('b', {}, b.name), h('small', {}, b.need),
      h('small', { class: 'muted' }, b.earned ? (fresh.includes(b) ? 'ได้ใหม่!' : 'ได้แล้ว') : `${n(b.have)}/${n(b.goal)}`)))));
  if (fresh.length) {
    saveJson(localStorage, BADGES_SEEN, [...seen, ...fresh.map(b => b.id)]);
    setTimeout(() => ctx.dam?.react?.('brick'), 0); // after route()'s hint, so the happy pose shows
  }

  drawCal(); drawPlanNote();
  fill(root, h('div', { class: 'stats-head' }, h('h1', {}, 'สถิติของฉัน'), h('a', { class: 'btn', href: '#/' }, 'กลับหน้าแรก')),
    totals, calendar, fc, planBox, lv, mix, badgeBox);
  return root;
}

// Home panel: the last 7 days as a strip, plus the plan check for this week
export function renderWeek(ctx, day0 = today()) {
  const log = ctx.log ?? {}, cards = ctx.cards, bricks = ctx.bricks ?? { earned: [] };
  const days = Array.from({ length: 7 }, (_, i) => shift(day0, i - 6));
  const plan = ctx.settings.studyDays ?? [];
  const acts = days.map(d => dayActivity(log, cards, bricks, d));
  const r = planCheck(log, cards, bricks, plan, days[0], day0);
  const sum = k => acts.reduce((t, a) => t + a[k], 0);
  return h('section', { class: 'panel week' }, h('h2', {}, '7 วันที่ผ่านมา'),
    h('ol', { class: 'week-strip' }, days.map((d, i) => h('li', { class: `cell h${heat(acts[i])}${plan.includes(weekday(d)) ? ' plan' : ''}${d === day0 ? ' today' : ''}`, 'aria-label': `${shortDay(d)}: ${describe(acts[i])}` },
      h('span', { 'aria-hidden': 'true' }, WEEK[weekday(d)])))),
    h('p', {}, `ทบทวน ${n(sum('reviewed'))} ใบ · เก็บ ${n(sum('words'))} คำ · ดู ${n(sum('clips'))} คลิป · ควิซ ${n(sum('quizzes'))} ครั้ง`),
    plan.length > 0 && h('p', { class: 'muted' }, `ทำตามแผน ${r.done}/${r.planned} วัน`),
    h('a', { class: 'btn', href: '#/stats' }, 'ดูสถิติทั้งหมด'));
}
