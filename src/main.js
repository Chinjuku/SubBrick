import { load, save } from './store.js';
import { dueCards } from './scheduler.js';
import { today } from './clock.js';
import { renderReview } from './review.js';
import { renderManage } from './manage.js';
import { renderImport } from './importer.js';

const app = document.getElementById('app');
const state = { cards: load(localStorage, today()) };

const ctx = {
  get cards() { return state.cards; },
  setCards(cards) {
    state.cards = cards;
    save(cards, localStorage);
    updateCount();
  },
};

function updateCount() {
  const n = dueCards(state.cards, today()).length;
  document.getElementById('due-count').textContent = n ? String(n) : '';
}

const ROUTES = { '#/cards': ['tab-cards', renderManage], '#/import': ['tab-import', renderImport] };

function route() {
  const [tabId, render] = ROUTES[location.hash] ?? ['tab-review', renderReview];
  for (const tab of document.querySelectorAll('.tabs a')) {
    tab.id === tabId ? tab.setAttribute('aria-current', 'page') : tab.removeAttribute('aria-current');
  }
  app.replaceChildren(render(ctx));
  app.querySelector('.card')?.focus({ preventScroll: true }); // Space flips without tabbing first
  updateCount();
}

addEventListener('hashchange', route);
route();
