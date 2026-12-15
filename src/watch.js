// Watch stage: big YouTube player on the left, live word log on the right (newest on top, newest highlighted).
import { fill, h } from './dom.js';
import { formatTime, LEVELS, logWords, timeLink } from './youtube.js';
import { lineAt, tokens } from './stage.js';
import { scoreShadow } from './shadow.js';
import { speak } from './speech.js';
import { variantOf } from './variants.js';
import { openQuiz } from './clipquiz.js';

// translation cache {videoId: {d, th}}: keep the newest `keep` videos by day
export const pruneTr = (all, keep = 10) =>
  Object.fromEntries(Object.entries(all).sort((a, b) => b[1].d.localeCompare(a[1].d)).slice(0, keep));

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;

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
// lines: [{text,t,d}]; th: {[lineIndex]: string} (filled by the host); wantTr(index) asks the host to translate ahead;
// meaningOf(word, sentence) -> Promise<{meaning,pos,region?,other?}> (rejects with a Thai message)
export function renderWatch(video, { markOf = () => '', onQuiz = () => {}, lookup, onSave, onKnown, onFirstPlay, onVisible, onReset, lines, th, thaiLine, wantTr, meaningOf }) {
  const status = h('p', { class: 'muted', role: 'status' });
  const error = h('p', { class: 'error', role: 'alert' });
  const count = h('span', { class: 'muted' });
  const log = h('ol', { class: 'log', 'aria-label': 'คำศัพท์ที่ขึ้นแล้ว ใหม่สุดอยู่บน' });
  const empty = h('p', { class: 'muted empty-log' }, 'กดเล่นวิดีโอ คำยากจะขึ้นที่นี่ คำใหม่อยู่บนสุด');
  const slot = h('div', { id: 'yt-player' });
  const lineBox = h('p', { class: 'line-en', lang: 'en' });
  const thBox = h('p', { class: 'line-th', lang: 'th' });
  const trNote = h('span');
  const shadowNote = h('span');
  const shadowOut = h('p', { class: 'shadow-out', role: 'status' });
  const lookupBox = h('div', { class: 'lookup' });
  const transcript = h('ol', { class: 'transcript', 'aria-label': 'ทรานสคริปต์ กดเพื่อข้ามไปที่ประโยค' },
    lines.map((l, i) => h('li', {}, h('button', { type: 'button', class: 'tr-line', onclick: () => seekLine(i) },
      h('span', { class: 'tr-t' }, formatTime(l.t)), ' ', l.text))));
  const tabWords = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'true', onclick: () => showTab(false) }, 'คำศัพท์');
  const tabTr = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: () => showTab(true) }, 'ทรานสคริปต์');
  const loopBtn = h('button', { type: 'button', class: 'btn small', 'aria-pressed': 'false', onclick: toggleLoop }, 'วนประโยค');
  const speedBtn = h('button', { type: 'button', class: 'btn small', 'aria-pressed': 'false', onclick: toggleSpeed }, 'ช้า 0.75x');
  const thBtn = h('button', { type: 'button', class: 'btn small', 'aria-pressed': String(thaiLine), onclick: toggleTh }, 'ไทย');
  const shadowBtn = h('button', { type: 'button', class: 'btn small', onclick: startShadow }, 'ฝึกพูด');
  const chips = h('div', { class: 'chips level-chips', role: 'group', 'aria-label': 'ระดับความยากที่แสดง' });
  const bulk = h('div', { class: 'bulk' });
  let confirming = false;
  const fsBtn = h('button', { type: 'button', class: 'btn small', onclick: toggleFullscreen }, 'เต็มจอ');
  const quizBtn = h('button', { type: 'button', class: 'btn small yellow', onclick: () => quiz(false) }, 'ควิซ');
  const el = h('section', { class: 'stage', 'aria-label': 'ดูคลิปและเก็บคำศัพท์' },
    h('div', { class: 'stage-bar' },
      h('h2', { class: 'stage-title' }, video.title),
      quizBtn,
      document.fullscreenEnabled && fsBtn,
      h('button', { type: 'button', class: 'btn small', onclick: () => onReset() }, 'ล้างลิงก์'),
    ),
    h('div', { class: 'stage-video' }, h('div', { class: 'player' }, slot),
      h('div', { class: 'stage-line' }, lineBox, thBox, shadowOut),
      h('div', { class: 'stage-ctl' }, loopBtn, speedBtn, thBtn, shadowBtn),
      h('p', { class: 'muted stage-note' }, shadowNote, trNote)),
    h('aside', { class: 'stage-panel' },
      h('div', { class: 'stage-panel-head' },
        h('div', { class: 'chips', role: 'group', 'aria-label': 'มุมมอง' }, tabWords, tabTr),
        h('h2', {}, 'คำศัพท์ ', count), chips, bulk, status, error),
      lookupBox, log, empty, transcript,
    ));

  const entries = new Map(); // word object -> { li, slot, state, input }
  let player, started = false, blocked = false, shownKey = null;
  let tapped = null, shown = -2, loopIdx = null, slow = false, shadow = null, thOn = thaiLine, trTab = false, rec = null;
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

  // quiz on the clip's hard words (levels switched on, minus words marked known); opens by itself when the video ends
  function quiz(ended) {
    if (document.querySelector('dialog.quiz')) return;
    openQuiz(video.words.filter(w => levelOn(w) && !w.known), {
      ended,
      done: onQuiz,
      save: w => {
        if (w.saved || lookup(w.word) || !w.meaning.trim() || !onSave(w)) return false;
        w.saved = true;
        if (entries.has(w)) paintState(w);
        drawBulk();
        return true;
      },
    });
  }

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
    const v = variantOf(w.word) ?? (w.region ? { region: w.region, other: w.other } : null);
    e.tag.className = v ? `tag ${v.region}` : '';
    e.tag.textContent = v ? `${v.region.toUpperCase()}${v.other ? ` · ${v.other}` : ''}` : '';
  }

  function createEntry(w) {
    const e = { slot: h('div'), state: h('div'), pos: h('span', { class: 'pos' }), tag: h('span') };
    e.li = h('li', { class: 'entry' },
      h('div', { class: 'entry-head' }, h('strong', { class: 'entry-word' }, w.word), e.pos, e.tag),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn small', onclick: () => speak(w.word, 'us') || say('', 'เครื่องนี้ไม่มีเสียงอเมริกัน') }, 'ฟัง US'),
        h('button', { type: 'button', class: 'btn small', onclick: () => speak(w.word, 'uk') || say('', 'เครื่องนี้ไม่มีเสียงอังกฤษ') }, 'ฟัง UK')),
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
    for (const w of entries.keys()) if (!keep.has(w) && w !== tapped) entries.delete(w); // rewound past it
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
        onReady: () => player.setPlaybackRate(slow ? 0.75 : 1),
        onStateChange: e => {
          if (e.data === YT.PlayerState.PLAYING && !started) { started = true; onFirstPlay(); }
          if (e.data === YT.PlayerState.ENDED && loopIdx == null) {
            if (document.fullscreenElement === el) document.exitFullscreen();
            quiz(true);
          }
        },
        onError: () => {
          blocked = true; shownKey = null;
          say('', 'เล่นคลิปนี้ในแอปไม่ได้ (เจ้าของคลิปห้ามฝัง) แสดงคำทั้งหมดแทน เปิดดูที่ YouTube ได้จากลิงก์เวลาของแต่ละคำ');
          if (!started) { started = true; onFirstPlay(); }
        },
      },
    });
  }).catch(e => say('', e.message));

  const panel = el.querySelector('.stage-panel');
  const now = () => player?.getCurrentTime?.() ?? 0;
  const endOf = i => lines[i].d > 0 ? lines[i].t + lines[i].d : (lines[i + 1]?.t ?? lines[i].t + 3);

  function showTab(tr) {
    panel.classList.toggle('show-tr', tr);
    tabWords.setAttribute('aria-pressed', String(!tr));
    tabTr.setAttribute('aria-pressed', String(tr));
    if (tr) transcript.children[shown]?.scrollIntoView({ block: 'nearest' });
  }

  function seekLine(i) {
    player?.seekTo(lines[i].t, true);
    player?.playVideo();
    if (loopIdx != null) loopIdx = i;
    shown = -2;
  }

  function toggleLoop() {
    loopIdx = loopIdx == null ? Math.max(0, lineAt(lines, now())) : null;
    loopBtn.setAttribute('aria-pressed', String(loopIdx != null));
  }

  function toggleSpeed() {
    slow = !slow;
    speedBtn.setAttribute('aria-pressed', String(slow));
    player?.setPlaybackRate?.(slow ? 0.75 : 1);
  }

  function drawTh(i) {
    thBox.textContent = thOn && i >= 0 ? th[i] ?? '' : '';
    thBox.hidden = !thBox.textContent;
  }

  function toggleTh() {
    thOn = !thOn;
    thBtn.setAttribute('aria-pressed', String(thOn));
    drawTh(shown);
  }

  function drawLine(i) {
    fill(lineBox, i < 0
      ? h('span', { class: 'muted' }, 'กดเล่นวิดีโอ แล้วแตะคำในประโยคเพื่อดูความหมาย')
      : tokens(lines[i].text).map(t => t.word ? h('button', { type: 'button', class: `tok ${markOf(t.word)}`.trim(), onclick: () => tapWord(t.word, i) }, t.text) : t.text));
    drawTh(i);
    for (const b of transcript.querySelectorAll('[aria-current]')) b.removeAttribute('aria-current');
    const cur = transcript.children[i];
    if (cur) {
      cur.firstChild.setAttribute('aria-current', 'true');
      if (panel.classList.contains('show-tr')) cur.scrollIntoView({ block: 'nearest' }); // instant, never smooth
    }
  }

  async function tapWord(word, i) {
    const ln = lines[i];
    if (tapped) entries.delete(tapped);
    const w = tapped = { word, sentence: ln.text, t: ln.t, meaning: '', pos: '' };
    createEntry(w);
    lookupBox.replaceChildren(entries.get(w).li);
    showTab(false);
    panel.scrollTop = 0;
    say('กำลังถาม AI…');
    try {
      const m = await meaningOf(word, ln.text);
      if (m.pos) w.pos = m.pos;
      if (m.region) { w.region = m.region; w.other = m.other; }
      if (m.meaning && !w.meaning.trim()) w.meaning = m.meaning;
      if (tapped === w) { say(m.auto ? 'แปลอัตโนมัติจากคำเดี่ยว อาจไม่ตรงบริบท พิมพ์แก้ได้' : ''); }
    } catch (e) {
      if (tapped === w) say('', `${e.message} (พิมพ์ความหมายเองแล้วเก็บได้)`);
    }
    if (tapped === w) paintMeaning(w);
  }

  // shadowing: play the sentence from the video, pause at its end, then listen
  function startShadow() {
    const i = lineAt(lines, now());
    if (!player || blocked || shadow) return;
    if (i < 0) { shadowOut.textContent = 'เล่นวิดีโอถึงประโยคที่ต้องการก่อน'; return; }
    shadow = { i };
    shadowBtn.disabled = true;
    shadowOut.textContent = 'กำลังเล่นประโยค…';
    player.seekTo(lines[i].t, true);
    player.playVideo();
  }

  function listen() {
    const i = shadow.i;
    shadow.listening = true;
    shadowOut.textContent = 'พูดตามได้เลย…';
    rec = new (SR())();
    rec.lang = 'en-US';
    rec.onresult = e => {
      const { words, score } = scoreShadow(lines[i].text, e.results[0][0].transcript);
      fill(shadowOut, `${score}% `, words.flatMap(x => [h('span', { class: x.ok ? 'sh ok' : 'sh bad' }, `${x.ok ? '✓' : '✗'} ${x.text}`), ' ']));
    };
    rec.onerror = e => { shadowOut.textContent = e.error === 'not-allowed' ? 'เบราว์เซอร์ไม่อนุญาตให้ใช้ไมโครโฟน' : e.error === 'no-speech' ? 'ไม่ได้ยินเสียง ลองใหม่อีกครั้ง' : `ฟังไม่สำเร็จ (${e.error})`; };
    rec.onend = () => { shadow = rec = null; shadowBtn.disabled = false; };
    try { rec.start(); } catch { rec.onerror({ error: 'start' }); rec.onend(); }
  }

  function lineTick() {
    const t = now();
    if (shadow) { if (!shadow.listening && t >= endOf(shadow.i)) { player.pauseVideo(); listen(); } }
    else if (loopIdx != null && t >= endOf(loopIdx)) player.seekTo(lines[loopIdx].t, true);
    const i = lineAt(lines, t);
    if (i !== shown) { shown = i; drawLine(i); }
    if (thOn) wantTr(Math.max(0, i));
  }

  if (!SR()) { shadowBtn.disabled = true; shadowNote.textContent = 'ฝึกพูดตามต้องใช้ Chrome บนคอมพิวเตอร์หรือมือถือที่รองรับ '; }
  else shadowNote.textContent = 'ฝึกพูดตาม: เสียงของคุณจะถูกส่งไปที่เซิร์ฟเวอร์ของ Google เพื่อแปลงเป็นข้อความ ';

  drawChips();
  const timer = setInterval(() => {
    if (!el.isConnected) return api.destroy(); // page changed
    paint();
  }, 500);
  const lineTimer = setInterval(() => el.isConnected && lineTick(), 200);
  paint();

  const api = {
    el, say,
    // meanings arrive late: a box being typed in stays; every other waiting entry switches to text
    refreshMeanings() {
      for (const [w, e] of entries) if (e.input && w.meaning && document.activeElement !== e.input) paintMeaning(w);
    },
    refreshTh: () => drawTh(shown),
    note: msg => { trNote.textContent = msg; },
    destroy() {
      clearInterval(timer);
      clearInterval(lineTimer);
      rec?.abort();
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement === el) document.exitFullscreen();
      player?.destroy?.();
    },
  };
  return api;
}
