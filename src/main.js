import '@fontsource/ibm-plex-sans-thai/400.css';
import '@fontsource/ibm-plex-sans-thai/600.css';
import { load, save, loadPrefs, savePrefs } from './store.js';
import { migrate } from './migrate.js';
import { dueCards } from './scheduler.js';
import { today } from './clock.js';
import { renderReview } from './review.js';
import { renderManage } from './manage.js';
import { renderImport } from './importer.js';
import { renderSettings, renderLevel } from './settings.js';

const app = document.getElementById('app');
migrate(localStorage, today()); // before load(): back up #8 data untouched
const state = { cards: load(localStorage, today()), prefs: loadPrefs(localStorage) };

const ctx = {
  get cards() { return state.cards; },
  setCards(cards) {
    state.cards = cards;
    save(cards, localStorage);
    updateCount();
  },
  get prefs() { return state.prefs; },
  setPrefs(prefs) {
    state.prefs = prefs;
    savePrefs(prefs, localStorage);
  },
};

function updateCount() {
  const n = dueCards(state.cards, today()).length;
  document.getElementById('due-count').textContent = n ? String(n) : '';
}

const ROUTES = { '#/cards': ['tab-cards', renderManage], '#/import': ['tab-import', renderImport], '#/settings': ['tab-settings', renderSettings], '#/level': ['tab-settings', renderLevel] };

function route() {
  const [tabId, render] = ROUTES[location.hash] ?? ['tab-review', renderReview];
  for (const tab of document.querySelectorAll('.tabs a')) {
    tab.id === tabId ? tab.setAttribute('aria-current', 'page') : tab.removeAttribute('aria-current');
  }
  document.body.classList.remove('stage-mode'); // the import page turns it on while a clip is open
  app.replaceChildren(render(ctx));
  app.querySelector('.card')?.focus({ preventScroll: true }); // Space flips without tabbing first
  updateCount();
}

// first visit: offer the level test once (replaceState so Back does not bounce the user into it again)
if (!state.prefs.asked) {
  ctx.setPrefs({ ...state.prefs, asked: true });
  if (!location.hash.startsWith('#/level')) history.replaceState(null, '', '#/level');
}

addEventListener('hashchange', route);
route();
