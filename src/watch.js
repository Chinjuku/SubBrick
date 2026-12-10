// Watch stage: big YouTube player on the left, live word log on the right (newest on top, newest highlighted).
import { fill, h } from './dom.js';
import { formatTime, LEVELS, logWords, timeLink } from './youtube.js';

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

// video.words is read fresh on every tick.
// lookup(word) -> existing card or undefined; onSave(word) -> true if saved, false if it turned out to be a duplicate.
export function renderWatch(video, { lookup, onSave, onKnown, onFirstPlay, onVisible, onReset }) {
  const status = h('p', { class: 'muted', role: 'status' });
  const error = h('p', { class: 'error', role: 'alert' });
  const count = h('span', { class: 'muted' });
  const log = h('ol', { class: 'log', 'aria-label': 'คำศัพท์ที่ขึ้นแล้ว ใหม่สุดอยู่บน' });
  const empty = h('p', { class: 'muted empty-log' }, 'กดเล่นวิดีโอ คำยากจะขึ้นที่นี่ คำใหม่อยู่บนสุด');
  const slot = h('div', { id: 'yt-player' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'ระดับความยากที่แสดง' });
  const bulk = h('div', { class: 'bulk' });
  let confirming = false;
  const fsBtn = h('button', { type: 'button', class: 'btn small', onclick: toggleFullscreen }, 'เต็มจอ');
  const el = h('section', { class: 'stage', 'aria-label': 'ดูคลิปและเก็บคำศัพท์' },
    h('div', { class: 'stage-bar' },
      h('h2', { class: 'stage-title' }, video.title),
      document.fullscreenEnabled && fsBtn,
      h('button', { type: 'button', class: 'btn small', onclick: () => onReset() }, 'ล้างลิงก์'),
    ),
    h('div', { class: 'stage-video' }, h('div', { class: 'player' }, slot)),
    h('aside', { class: 'stage-panel' },
      h('div', { class: 'stage-panel-head' }, h('h2', {}, 'คำศัพท์ ', count), chips, bulk, status, error),
      log, empty,
    ));

  const entries = new Map(); // word object -> { li, slot, state, input }
  let player, started = false, blocked = false, shownKey = null;
  const levelOn = w => video.levels.has(w.level);

  function drawChips() {
    chips.replaceChildren(...LEVELS.map(([id, label]) => h('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(video.levels.has(id)),
      onclick: () => { video.levels.has(id) ? video.levels.delete(id) : video.levels.add(id); confirming = false; shownKey = null; drawChips(); paint(); },
    }, `${label} (${video.words.filter(w => w.level === id).length})`)));
  }

  // "save all": the words in the log (already filtered by level) that are not in the deck yet and have a meaning
  const shownWords = () => (blocked ? video.words : logWords(video.words, player?.getCurrentTime?.() ?? 0)).filter(levelOn);
  const open = ws => ws.filter(w => !w.saved && !w.known && !lookup(w.word));

  let bulkKey = '';
  function drawBulk() {
    const todo = open(shownWords()), ready = todo.filter(w => w.meaning.trim());
    const skipped = todo.length - ready.length;
    const key = `${confirming}|${ready.length}|${skipped}`;
    if (key === bulkKey) return; // rebuilding on every tick would drop keyboard focus and swallow clicks
    bulkKey = key;
    const hadFocus = bulk.contains(document.activeElement);
    fill(bulk, confirming
      ? h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn primary', onclick: saveAll }, `ยืนยันเก็บ ${ready.length} คำ`),
          h('button', { type: 'button', class: 'btn', onclick: () => { confirming = false; drawBulk(); } }, 'ยกเลิก'))
      : h('button', { type: 'button', class: 'btn', disabled: !ready.length, onclick: () => { confirming = true; drawBulk(); } },
          `เก็บทั้งหมดที่เห็น (${ready.length})`),
      skipped > 0 && !confirming && h('p', { class: 'muted bulk-note' }, `ข้าม ${skipped} คำที่ยังไม่มีความหมาย`));
    if (hadFocus) bulk.querySelector('button')?.focus();
  }

  function saveAll() {
    const ready = open(shownWords()).filter(w => w.meaning.trim());
    let n = 0;
    for (const w of ready) if (onSave(w)) { w.saved = true; n++; paintState(w); }
    confirming = false;
    say(`เก็บ ${n} คำแล้ว`);
    drawBulk();
  }

  const say = (msg = '', err = '') => { status.textContent = msg; error.textContent = err; };

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().catch(() => say('', 'เปิดเต็มจอไม่ได้'));
  }
  const onFsChange = () => { fsBtn.textContent = document.fullscreenElement === el ? 'ออกจากเต็มจอ' : 'เต็มจอ'; };
  document.addEventListener('fullscreenchange', onFsChange);

  function saveClicked(w) {
    if (!w.meaning.trim()) { say('', `ยังไม่มีความหมายของ ${w.word} พิมพ์ก่อน`); entries.get(w).input?.focus(); return; }
    const saved = onSave(w);
    if (saved) w.saved = true;
    say(saved ? `เก็บ "${w.word}" แล้ว` : '', saved ? '' : `"${w.word}" มีในเด็คแล้ว ไม่บันทึกซ้ำ`);
    paintState(w);
    drawBulk();
  }

  function paintState(w) {
    const e = entries.get(w);
    const dup = !w.saved && lookup(w.word);
    const setKnown = on => { w.known = on; onKnown(w, on); paintState(w); drawBulk(); };
    e.state.replaceChildren(w.saved
      ? h('p', { class: 'entry-note ok' }, '✓ เก็บแล้ว')
      : w.known
        ? h('div', { class: 'actions' }, h('p', { class: 'entry-note' }, 'รู้แล้ว · ไม่ขึ้นในคลิปอื่น'), h('button', { type: 'button', class: 'btn small', onclick: () => setKnown(false) }, 'ยกเลิก'))
        : dup
          ? h('p', { class: 'entry-note' }, `มีในเด็คแล้ว · ${dup.meaning}`)
          : h('div', { class: 'actions' },
              h('button', { type: 'button', class: 'btn primary', onclick: () => saveClicked(w) }, 'เก็บคำนี้'),
              h('button', { type: 'button', class: 'btn', onclick: () => setKnown(true) }, 'รู้แล้ว')));
  }

  function paintMeaning(w) {
    const e = entries.get(w);
    // AI meaning present: plain text. Missing (no key / still loading): a box to type in.
    e.input = w.meaning ? null : h('input', { class: 'meaning-input', 'aria-label': `ความหมายของ ${w.word}`, placeholder: 'ความหมาย (ไทย)', oninput: ev => { w.meaning = ev.target.value; } });
    e.slot.replaceChildren(e.input ?? h('span', { class: 'entry-meaning' }, w.meaning));
    e.pos.textContent = w.pos || ''; // the part of speech arrives together with the meaning
    e.pos.hidden = !w.pos;
  }

  function createEntry(w) {
    const e = { slot: h('div'), state: h('div'), pos: h('span', { class: 'pos' }) };
    e.li = h('li', { class: 'entry' },
      h('div', { class: 'entry-head' }, h('strong', { class: 'entry-word' }, w.word), e.pos),
      e.slot,
      h('span', { class: 'muted sentence' }, w.sentence, ' ',
        h('a', { href: timeLink(video.id, w.t), target: '_blank', rel: 'noopener', 'aria-label': `เปิดคลิปที่ ${formatTime(w.t)}` }, formatTime(w.t))),
      e.state);
    e.li.addEventListener('animationend', () => e.li.classList.remove('pop')); // else re-inserting the node would replay it
    entries.set(w, e);
    paintMeaning(w);
    paintState(w);
    return e;
  }

  function paint() {
    const a = document.activeElement;
    if (a?.tagName === 'INPUT' && log.contains(a)) return; // don't reshuffle under someone who is typing
    const now = player?.getCurrentTime?.() ?? 0;
    // embed blocked: no clock, so list everything in order instead of a time-synced log
    const ordered = (blocked ? video.words : logWords(video.words, now)).filter(levelOn);
    drawBulk();
    onVisible?.(ordered.slice(0, 5));
    const key = ordered.map(w => w.word).join();
    if (key === shownKey) return;
    shownKey = key;
    const keep = new Set(ordered);
    for (const w of entries.keys()) if (!keep.has(w)) entries.delete(w); // rewound past it
    const fresh = ordered.filter(w => !entries.has(w));
    for (const w of fresh) createEntry(w);
    // a jump forward reveals many words at once: animate only when one or two arrive
    if (fresh.length && fresh.length <= 2 && !blocked) for (const w of fresh) entries.get(w).li.classList.add('pop');
    ordered.forEach((w, i) => entries.get(w).li.classList.toggle('latest', i === 0 && !blocked));
    log.replaceChildren(...ordered.map(w => entries.get(w).li));
    empty.hidden = ordered.length > 0;
    count.textContent = `(${ordered.length}/${video.words.filter(levelOn).length})`;
  }

  loadApi().then(YT => {
    player = new YT.Player(slot, {
      videoId: video.id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, fs: 0 }, // YouTube's own fullscreen would hide the word panel; ours covers both
      events: {
        onStateChange: e => { if (e.data === YT.PlayerState.PLAYING && !started) { started = true; onFirstPlay(); } },
        onError: () => {
          blocked = true; shownKey = null;
          say('', 'เล่นคลิปนี้ในแอปไม่ได้ (เจ้าของคลิปห้ามฝัง) แสดงคำทั้งหมดแทน เปิดดูที่ YouTube ได้จากลิงก์เวลาของแต่ละคำ');
          if (!started) { started = true; onFirstPlay(); }
        },
      },
    });
  }).catch(e => say('', e.message));

  drawChips();
  const timer = setInterval(() => {
    if (!el.isConnected) return api.destroy(); // page changed
    paint();
  }, 500);
  paint();

  const api = {
    el, say,
    // meanings arrive late: a box being typed in stays; every other waiting entry switches to text
    refreshMeanings() {
      for (const [w, e] of entries) if (e.input && w.meaning && document.activeElement !== e.input) paintMeaning(w);
    },
    destroy() {
      clearInterval(timer);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement === el) document.exitFullscreen();
      player?.destroy?.();
    },
  };
  return api;
}
