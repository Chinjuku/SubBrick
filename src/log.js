// Log: {[day]: {reviewed, due, correct?, clips?, words?, quizzes?, quizRight?, quizTotal?, quizPerfect?, tests?}},
// day = local 'YYYY-MM-DD'. The optional counters feed the stats page. Pure; never mutates.
const KEEP = 400;

export function openDay(log, day, dueCount) {
  if (log[day]) return log;
  const out = { ...log, [day]: { reviewed: 0, due: dueCount } };
  Object.keys(out).sort().slice(0, -KEEP).forEach(k => delete out[k]);
  return out;
}

export const addReviewed = (log, day) => {
  const e = log[day] ?? { reviewed: 0, due: 0 };
  return { ...log, [day]: { ...e, reviewed: e.reviewed + 1 } };
};

export const COUNTERS = ['correct', 'clips', 'words', 'quizzes', 'quizRight', 'quizTotal', 'quizPerfect', 'tests'];
// adds counts ({clips: 1, ...}) to a day; unknown names and non-positive numbers are ignored
export function bump(log, day, counts) {
  const e = { reviewed: 0, due: 0, ...log[day] };
  let changed = false;
  for (const k of COUNTERS) {
    const n = counts?.[k];
    if (Number.isFinite(n) && n > 0) { e[k] = (Number(e[k]) || 0) + Math.floor(n); changed = true; }
  }
  return changed ? { ...log, [day]: e } : log;
}

export const goalMet = (entry, goal) => !!entry && entry.reviewed >= Math.min(goal, entry.due);

// UTC arithmetic on the date parts only, so DST and TZ cannot shift the day.
const prev = day => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
};

export function streak(log, today, goal) {
  let day = goalMet(log[today], goal) ? today : prev(today);
  let n = 0;
  while (goalMet(log[day], goal)) { n++; day = prev(day); }
  return n;
}
