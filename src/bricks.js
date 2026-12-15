import { BLUEPRINTS } from './blueprints.js';
// Ledger: {earned: [{w, d}], plan: id | null, built: [{id, d}]}. Pure; never mutates.
const norm = w => w.trim().toLowerCase();

export function syncBricks(cards, bricks, day) {
  const seen = new Set(bricks.earned.map(e => e.w));
  const add = [];
  for (const c of cards) {
    const w = norm(c.word);
    if (c.box === 3 && !seen.has(w)) { seen.add(w); add.push({ w, d: day }); }
  }
  return add.length ? { ...bricks, earned: [...bricks.earned, ...add] } : bricks;
}

const sizeOf = (list, id) => list.find(b => b.id === id)?.size ?? 0;

export function layout(bricks, blueprints) {
  const used = bricks.built.reduce((n, b) => n + sizeOf(blueprints, b.id), 0);
  const rest = bricks.earned.slice(used);
  if (!bricks.plan) return { current: null, built: bricks.built, spare: rest.length };
  const size = sizeOf(blueprints, bricks.plan);
  const mine = rest.slice(0, size);
  return {
    current: { id: bricks.plan, placed: mine.length, size, words: mine.map(e => e.w) },
    built: bricks.built,
    spare: rest.length - mine.length,
  };
}

export function completePlan(bricks, blueprints, day) {
  const { current } = layout(bricks, blueprints);
  if (!current || current.placed < current.size) return bricks;
  return { ...bricks, plan: null, built: [...bricks.built, { id: current.id, d: day }] };
}

// Blueprints unlock in order: the first is open, each next one opens when the one before it is built.
// A built blueprint can be built again; the current plan can be switched to any blueprint at any time (placed bricks move with it).
export function planStatus(bricks, blueprints = BLUEPRINTS) {
  const built = new Set(bricks.built.map(b => b.id));
  return blueprints.map((b, i) => ({
    id: b.id,
    current: bricks.plan === b.id,
    built: built.has(b.id),
    unlocked: true, // the learner picks freely (feedback 2026-12-15); no build order
    after: i ? blueprints[i - 1].id : null,
  }));
}

export function pickPlan(bricks, id) {
  const s = planStatus(bricks).find(p => p.id === id);
  return s?.unlocked && !s.current ? { ...bricks, plan: id } : bricks;
}

// cards one correct review away from a brick: box 2, word not yet earned; soonest = earliest due date among them
export function nextBricks(cards, bricks) {
  const seen = new Set(bricks.earned.map(e => e.w));
  const near = cards.filter(c => c.box === 2 && !seen.has(norm(c.word)));
  return { count: near.length, soonest: near.map(c => c.due).sort()[0] ?? null };
}
