import '@fontsource/ibm-plex-sans-thai/400.css';
import '@fontsource/ibm-plex-sans-thai/600.css';
import { load, save, loadPrefs, savePrefs, loadSettings, saveSettings, loadJson, saveJson, loadTests, addTests, TESTS_KEY } from './store.js';
import { migrate } from './migrate.js';
import { dueCards } from './scheduler.js';
import { today } from './clock.js';
import { syncBricks, completePlan } from './bricks.js';
import { BLUEPRINTS } from './blueprints.js';
import { openDay, addReviewed, goalMet, streak, bump } from './log.js';
import { nextStep } from './dam.js';
import { mountDam } from './dam-view.js';
import { iconSvg } from './icons.js';
import { applyInbox } from './inbox.js';
import { renderHome } from './home.js';
import { renderReview } from './review.js';
import { renderManage } from './manage.js';
import { renderImport } from './importer.js';
import { renderSettings } from './settings.js';
import { renderLevel } from './leveltest.js';
import { renderInstall } from './install.js';
import { renderWelcome } from './welcome.js';
import { renderStats } from './statspage.js';

const LOG = 'subbricks.log.v1', BRICKS = 'subbricks.bricks.v1', CLIPS = 'subbricks.clips.v1', INBOX = 'subbricks.inbox.v1';
const app = document.getElementById('app');
migrate(localStorage, today()); // before load(): back up #8 data untouched
// the built app works offline; the dev server shares the port, so dev drops any worker to avoid stale files
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) navigator.serviceWorker.register('/sw.js');
  else navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister()));
}
const state = {
  cards: load(localStorage, today()),
  prefs: loadPrefs(localStorage),
  settings: loadSettings(),
  log: loadJson(localStorage, LOG, {}),
  bricks: loadJson(localStorage, BRICKS, { earned: [], plan: null, built: [] }),
  extension: false, // true once the Chrome extension's bridge answers
};
const dam = mountDam(document.getElementById('dam'));
for (const a of document.querySelectorAll('.tabs a')) a.querySelector('.label').insertAdjacentHTML('beforebegin', iconSvg(a.id.slice(4)));
const dueNow = () => dueCards(state.cards, today()).length;
let page = 'home';
// Dam's hint for the current page; call before dam.react so the reaction ends on the fresh resting pose
function hint() {
  const t = ctx.today();
  dam.say(nextStep({ page, due: t.due, goalLeft: t.goalLeft, plan: state.bricks.plan, extension: state.extension }));
}

function setLog(log) { if (log !== state.log) { state.log = log; saveJson(localStorage, LOG, log); } }
// box-3 cards earn bricks (retroactive on first open); a full blueprint moves to "built"
function syncAll() {
  const before = state.bricks.earned.length;
  const b = completePlan(syncBricks(state.cards, state.bricks, today()), BLUEPRINTS, today());
  if (b !== state.bricks) { state.bricks = b; saveJson(localStorage, BRICKS, b); }
  return state.bricks.earned.length > before;
}
syncAll();
setLog(openDay(state.log, today(), dueNow()));

const ctx = {
  dam,
  get cards() { return state.cards; },
  setCards(cards) {
    state.cards = cards;
    const ok = save(cards, localStorage);
    if (syncAll()) dam.react('brick');
    updateCount();
    sendSnapshot();
    return ok;
  },
  get prefs() { return state.prefs; },
  setPrefs(prefs) { state.prefs = prefs; const ok = savePrefs(prefs, localStorage); sendSnapshot(); return ok; },
  get extension() { return state.extension; },
  get settings() { return state.settings; },
  setSettings(s) { saveSettings(s); state.settings = loadSettings(); }, // stored, then read back cleaned
  get bricks() { return state.bricks; },
  setBricks(b) { state.bricks = b; saveJson(localStorage, BRICKS, b); syncAll(); },
  get clips() { return loadJson(localStorage, CLIPS, []); },
  // clip = {site, key, title, url?, d, saved}; newest first, unique by site + key, max 20
  addClip(clip) { saveJson(localStorage, CLIPS, [clip, ...ctx.clips.filter(c => c.site !== clip.site || c.key !== clip.key)].slice(0, 20)); },
  get log() { return state.log; },
  // stats counters for today ({clips: 1}, {words: 2}, ...); see COUNTERS in log.js
  logEvent(counts) { setLog(bump(openDay(state.log, today(), dueNow()), today(), counts)); },
  get tests() { return loadTests(localStorage); },
  // level test results for the history chart; returns the stored list
  addTests(more) { const list = addTests(loadTests(localStorage), more); saveJson(localStorage, TESTS_KEY, list); return list; },
  logReview(correct) {
    setLog(bump(addReviewed(openDay(state.log, today(), dueNow()), today()), today(), { correct: correct ? 1 : 0 }));
    hint();
    dam.react(correct ? 'correct' : 'wrong');
  },
  // today's numbers for the home page and Dam
  today() {
    const day = today(), e = state.log[day] ?? { reviewed: 0, due: dueNow() };
    const target = Math.min(state.settings.goal, e.due);
    return { due: dueNow(), reviewed: e.reviewed, target, goalLeft: Math.max(0, Math.min(target - e.reviewed, dueNow())), // never more than what is left to review
      met: goalMet(e, state.settings.goal), streak: streak(state.log, day, state.settings.goal) };
  },
  refresh: () => route(),
};

function updateCount() {
  const n = dueNow();
  document.getElementById('due-count').textContent = n ? String(n) : '';
}

// '#/clips/<videoId>' and the like share their page with '#/clips'; '#/import' is #8's old name for clips
const ROUTES = {
  '#/': ['home', renderHome], '#/review': ['review', renderReview], '#/clips': ['clips', renderImport], '#/import': ['clips', renderImport],
  '#/cards': ['cards', renderManage], '#/settings': ['settings', renderSettings], '#/level': ['settings', renderLevel], '#/install': ['settings', renderInstall], '#/welcome': ['home', renderWelcome], '#/stats': ['home', renderStats],
};

function route() {
  const base = '#/' + (location.hash.split('/')[1] ?? '');
  let render;
  [page, render] = ROUTES[base] ?? ROUTES['#/'];
  for (const tab of document.querySelectorAll('.tabs a')) {
    tab.id === 'tab-' + page ? tab.setAttribute('aria-current', 'page') : tab.removeAttribute('aria-current');
  }
  document.body.classList.remove('stage-mode'); // the clips page turns it on while a clip is open
  app.replaceChildren(render(ctx));
  app.querySelector('.card')?.focus({ preventScroll: true }); // Space flips without tabbing first
  hint();
  updateCount();
}

// first visit: the welcome roadmap once (its first step is the level test); replaceState so Back does not bounce back
if (!state.prefs.asked) {
  ctx.setPrefs({ ...state.prefs, asked: true });
  if (!location.hash.startsWith('#/welcome')) history.replaceState(null, '', '#/welcome');
}

// Chrome extension bridge (docs/PLAN.md section 4): words saved on streaming sites arrive here
const bridgeOk = e => e.source === window && e.origin === location.origin && e.data?.ns === 'subbricks';
const toBridge = data => postMessage({ ns: 'subbricks', ...data }, location.origin);
function sendSnapshot() {
  if (!state.extension) return;
  toBridge({ type: 'snapshot', deck: state.cards.map(c => c.word.toLowerCase()), known: state.prefs.known ?? [],
    levels: state.prefs.level?.levels ?? ['mid', 'hard', 'rare'], vocab: state.prefs.level?.vocab ?? 0 });
}
addEventListener('message', e => {
  if (!bridgeOk(e) || e.data.type !== 'items' || !Array.isArray(e.data.items)) return;
  const first = !state.extension;
  state.extension = true;
  const inbox = loadJson(localStorage, INBOX, { seen: [] });
  const r = applyInbox({ cards: state.cards, known: state.prefs.known ?? [] }, e.data.items, inbox.seen, today());
  // ack only what is stored, so nothing is lost if storage is full
  const stored = (r.cards === state.cards || ctx.setCards(r.cards))
    && (r.known === (state.prefs.known ?? []) || ctx.setPrefs({ ...state.prefs, known: r.known }))
    && saveJson(localStorage, INBOX, { seen: r.seen });
  if (stored && r.acked.length) toBridge({ type: 'ack', ids: r.acked });
  if (first) sendSnapshot();
  if (r.added) { ctx.logEvent({ words: r.added }); dam.react('saved'); }
  if (first || (r.added && page === 'home')) route(); // Dam's clips hint and the home counts change
});

addEventListener('hashchange', route);
route();
toBridge({ type: 'hello', v: 1 }); // no answer = no extension in this browser
