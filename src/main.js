import { load, save } from './store.js';
import { dueCards } from './scheduler.js';
import { today } from './clock.js';
import { renderReview } from './review.js';
import { renderManage } from './manage.js';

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

function route() {
  const onCards = location.hash === '#/cards';
  for (const [id, on] of [['tab-review', !onCards], ['tab-cards', onCards]]) {
    const tab = document.getElementById(id);
    on ? tab.setAttribute('aria-current', 'page') : tab.removeAttribute('aria-current');
  }
  app.replaceChildren((onCards ? renderManage : renderReview)(ctx));
  app.querySelector('.card')?.focus({ preventScroll: true }); // Space flips without tabbing first
  updateCount();
}

addEventListener('hashchange', route);
route();
