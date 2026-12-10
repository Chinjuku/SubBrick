// Vocabulary placement test: yes/no on words sampled from the frequency list, with fake words to catch over-claiming.
export const FAKES = ['plinterate', 'drovanic', 'quessent', 'mundrible', 'stractive', 'belomar', 'vorquent', 'gladiphy', 'trevoline', 'sundrake', 'omblique', 'fenstral'];
const BANDS = [[0, 3000], [3000, 6000], [6000, 10000]]; // rank ranges; band 1 = "mid" level, band 2 = "hard"
const SIZES = BANDS.map(([a, b]) => b - a);

function pick(arr, n, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

export function buildTest(list, rng = Math.random, { perBand = 12, fakes = 12 } = {}) {
  const real = BANDS.flatMap(([a, b], band) => pick(list.slice(a, b), perBand, rng).map(word => ({ word, band, fake: false })));
  const fake = pick(FAKES, fakes, rng).map(word => ({ word, band: null, fake: true }));
  return pick([...real, ...fake], real.length + fake.length, rng);
}

// answers: [{ band, fake, known }]. Estimate = per-band known rate minus the false-alarm rate, scaled to the band size.
export function scoreTest(answers) {
  const rate = xs => (xs.length ? xs.filter(x => x.known).length / xs.length : 0);
  const f = rate(answers.filter(a => a.fake));
  const adj = BANDS.map((_, b) => Math.max(0, rate(answers.filter(a => !a.fake && a.band === b)) - f));
  const reliable = f <= 1 / 3;
  const levels = reliable ? [adj[1] < 0.85 && 'mid', adj[2] < 0.85 && 'hard', 'rare'].filter(Boolean) : ['mid', 'hard', 'rare'];
  const vocab = Math.round(adj.reduce((sum, r, b) => sum + r * SIZES[b], 0) / 100) * 100;
  return { vocab, levels, reliable, falseAlarm: f };
}
