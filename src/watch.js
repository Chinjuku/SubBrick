// "Watch & pick": embedded YouTube player + live panel showing up to 3 hard words around the current time.
import { h } from './dom.js';
import { visibleWords } from './youtube.js';

let apiReady;
function loadApi() {
  return apiReady ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    document.head.append(h('script', {
      src: 'https://www.youtube.com/iframe_api',
      onerror: () => { apiReady = null; reject(new Error('โหลดเครื่องเล่น YouTube ไม่ได้')); },
    }));
  });
}

// video.words is read fresh on every tick (the importer reassigns it). onAdd(word) adds one card; onFirstPlay runs once.
export function renderWatch(video, { onAdd, onFirstPlay, onVisible }) {
  const slot = h('div', { id: 'yt-player' });
  const msg = h('p', { class: 'error', role: 'alert' });
  const live = h('div', { class: 'live', role: 'region', 'aria-label': 'คำยากตอนนี้', tabindex: '-1' });
  const el = h('section', { class: 'watch' }, h('div', { class: 'player' }, slot), msg, live);
  const inputs = new Map();
  let player, shownKey = null, started = false, shown = new Set();

  function paint(force = false) {
    const a = document.activeElement;
    if (!force && a?.tagName === 'INPUT' && live.contains(a)) return; // don't swap words under someone who is typing
    const words = visibleWords(video.words, player?.getCurrentTime?.() ?? 0);
    if (started) onVisible?.(words);
    const key = words.map(w => w.word).join();
    if (key === shownKey && !force) return;
    shownKey = key;
    inputs.clear();
    const prev = shown;
    shown = new Set(words.map(w => w.word));
    live.replaceChildren(...(words.length ? words.map(w => card(w, !prev.has(w.word))) : [h('p', { class: 'muted' }, 'เล่นวิดีโอ คำยากจะขึ้นตรงนี้ (ทีละไม่เกิน 3 คำ)')]));
  }

  function card(w, isNew) {
    // AI meaning present: just show it (one tap to add). Missing (no key / still loading): fall back to typing.
    const input = w.meaning ? null : h('input', { class: 'meaning-input', oninput: e => { w.meaning = e.target.value; } });
    if (input) inputs.set(w, input);
    const done = fn => () => { fn(); paint(true); live.focus({ preventScroll: true }); };
    return h('div', { class: `live-card${isNew ? ' pop' : ''}` }, // only words that just appeared animate
      h('div', { class: 'live-head' }, h('strong', { class: 'live-word' }, w.word), w.pos && h('span', { class: 'pos' }, w.pos)),
      input ? h('label', { class: 'meaning-field' }, 'ความหมาย (ไทย)', input) : h('span', { class: 'live-meaning' }, w.meaning),
      h('span', { class: 'muted sentence' }, w.sentence),
      h('div', { class: 'actions' },
        h('button', {
          type: 'button', class: 'btn primary',
          onclick: () => {
            if (!w.meaning.trim()) { msg.textContent = `ยังไม่มีความหมายของ ${w.word} พิมพ์ก่อน`; input?.focus(); return; }
            msg.textContent = '';
            done(() => onAdd(w))();
          },
        }, 'เพิ่ม'),
        h('button', { type: 'button', class: 'btn', onclick: done(() => { w.skipped = true; }) }, 'ข้าม'),
      ));
  }

  loadApi().then(YT => {
    player = new YT.Player(slot, {
      videoId: video.id, width: '100%', height: '100%', playerVars: { playsinline: 1 },
      events: {
        onStateChange: e => { if (e.data === YT.PlayerState.PLAYING && !started) { started = true; onFirstPlay(); } },
        onError: () => { msg.textContent = 'เล่นคลิปนี้ในแอปไม่ได้ (เจ้าของคลิปห้ามฝัง) เปิดดูที่ YouTube แล้วใช้รายการคำด้านล่างแทน'; },
      },
    });
  }).catch(e => { msg.textContent = e.message; });

  const timer = setInterval(() => {
    if (!el.isConnected) { clearInterval(timer); player?.destroy?.(); return; } // page changed or a new link was loaded
    paint();
  }, 500);
  paint();

  return {
    el,
    // meanings arrive late: fill empty boxes that are showing, never one being typed in
    refreshMeanings() {
      // a shown card whose AI meaning just arrived turns into the one-tap version, unless its box is being typed in
      for (const [w, input] of inputs) if (!input.value && w.meaning && document.activeElement !== input) { paint(true); return; }
    },
  };
}
