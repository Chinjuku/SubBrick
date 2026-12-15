// Stats page numbers (pure; pass `today`). Day = local 'YYYY-MM-DD'.
// Counters start with the stats feature (log.js bump); older days fall back to what the cards and bricks already record.
import { goalMet, streak } from './log.js';
import { sourceOf } from './sources.js';

const num = v => (Number.isFinite(v) ? v : 0);

// UTC arithmetic on the date parts only, so DST and TZ cannot shift the day (same idea as log.js)
const parts = day => day.split('-').map(Number);
const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
export const shift = (day, n) => { const [y, m, d] = parts(day); return iso(y, m, d + n); };
export const weekday = day => { const [y, m, d] = parts(day); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }; // 0 = Sunday

// everything one day saw
export function dayActivity(log, cards, bricks, day) {
  const e = log[day] ?? {};
  return {
    reviewed: num(e.reviewed), correct: num(e.correct), clips: num(e.clips),
    words: 'words' in e ? num(e.words) : cards.filter(c => c.added === day).length,
    quizzes: num(e.quizzes), quizRight: num(e.quizRight), quizTotal: num(e.quizTotal), tests: num(e.tests),
    mastered: (bricks?.earned ?? []).filter(b => b.d === day).length,
  };
}

export const actions = a => a.reviewed + a.words + a.clips + a.quizzes + a.tests;
export const active = a => actions(a) > 0;
// 0 (nothing) to 4; fixed steps so a month is comparable to another
export const heat = a => { const n = actions(a); return n === 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : n < 30 ? 3 : 4; };

// month = 1..12 -> weeks of 7 cells, Sunday first; cells outside the month are null
export function monthGrid(year, month) {
  const first = iso(year, month, 1);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = [...Array(weekday(first)).fill(null), ...Array.from({ length: days }, (_, i) => iso(year, month, i + 1))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

// cards due per day for the next n days; anything overdue is due today
export function forecast(cards, today, n = 14) {
  const out = Array.from({ length: n }, (_, i) => ({ day: shift(today, i), due: 0 }));
  const at = new Map(out.map((o, i) => [o.day, i]));
  for (const c of cards) {
    if (typeof c.due !== 'string') continue;
    const i = c.due <= today ? 0 : at.get(c.due);
    if (i !== undefined) out[i].due++;
  }
  return out;
}

export function longestStreak(log, goal) {
  let best = 0, run = 0, prev = null;
  for (const day of Object.keys(log).sort()) {
    if (!goalMet(log[day], goal)) { run = 0; prev = day; continue; }
    run = prev && shift(prev, 1) === day && run ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}

export function summary({ cards, log, bricks, clips = [], tests = [], today, goal }) {
  const days = Object.values(log);
  const sum = k => days.reduce((s, e) => s + num(e?.[k]), 0);
  const graded = days.filter(e => Number.isFinite(e?.correct)); // accuracy only over days recorded since the feature
  const gReviewed = graded.reduce((s, e) => s + num(e.reviewed), 0);
  const quizTotal = sum('quizTotal');
  const box = [1, 2, 3].map(b => cards.filter(c => c.box === b).length);
  return {
    words: cards.length, box, mastered: box[2],
    reviewed: sum('reviewed'),
    accuracy: gReviewed ? Math.round(graded.reduce((s, e) => s + num(e.correct), 0) / gReviewed * 100) : null,
    streak: streak(log, today, goal), longest: Math.max(longestStreak(log, goal), streak(log, today, goal)),
    clips: Math.max(sum('clips'), clips.length),
    quizzes: sum('quizzes'), quizAccuracy: quizTotal ? Math.round(sum('quizRight') / quizTotal * 100) : null, quizPerfect: sum('quizPerfect'),
    tests: Math.max(sum('tests'), tests.length),
    activeDays: days.filter(e => num(e?.reviewed) + num(e?.words) + num(e?.clips) + num(e?.quizzes) + num(e?.tests) > 0).length,
    built: (bricks?.built ?? []).length, bricks: (bricks?.earned ?? []).length,
  };
}

export const SITES = { youtube: 'YouTube', netflix: 'Netflix', disney: 'Disney+', hbo: 'HBO Max', none: 'เพิ่มเอง' };
// cards per source site, biggest first
export function bySource(cards) {
  const n = {};
  for (const c of cards) { const s = sourceOf(c)?.site; const k = s in SITES ? s : 'none'; n[k] = (n[k] ?? 0) + 1; }
  return Object.entries(n).map(([site, count]) => ({ site, name: SITES[site], count })).sort((a, b) => b.count - a.count);
}

// planned weekdays between from and to (inclusive, both days): which ones had any activity
export function planCheck(log, cards, bricks, studyDays, from, to) {
  const out = [];
  if (!studyDays?.length) return { planned: 0, done: 0, days: out };
  for (let d = from; d <= to; d = shift(d, 1)) {
    if (studyDays.includes(weekday(d))) out.push({ day: d, done: active(dayActivity(log, cards, bricks, d)) });
  }
  return { planned: out.length, done: out.filter(x => x.done).length, days: out };
}

export const BADGES = [
  ['word1', 'คำแรก', 'เก็บคำแรก', s => s.words, 1],
  ['word50', 'นักสะสม', 'เก็บ 50 คำ', s => s.words, 50],
  ['word100', 'ร้อยคำ', 'เก็บ 100 คำ', s => s.words, 100],
  ['word500', 'คลังคำ', 'เก็บ 500 คำ', s => s.words, 500],
  ['master10', 'จำได้แม่น', 'จำได้ 10 คำ (กล่อง 3)', s => s.mastered, 10],
  ['streak3', 'ติดลม', 'ทำต่อเนื่อง 3 วัน', s => s.longest, 3],
  ['streak7', 'ครบสัปดาห์', 'ทำต่อเนื่อง 7 วัน', s => s.longest, 7],
  ['clips10', 'นักดู', 'ดู 10 คลิป', s => s.clips, 10],
  ['quiz', 'เต็มสิบ', 'ควิซได้เต็ม 1 ครั้ง', s => s.quizPerfect, 1],
  ['house', 'สร้างเสร็จ', 'สร้างอาคารเสร็จ 1 หลัง', s => s.built, 1],
].map(([id, name, need, get, goal]) => ({ id, name, need, get, goal }));

export const badges = s => BADGES.map(b => {
  const have = Math.min(num(b.get(s)), b.goal);
  return { id: b.id, name: b.name, need: b.need, have, goal: b.goal, earned: have >= b.goal };
});
