// Shared subtitle overlay: our own copy of the lines on screen, every word a button, in a closed shadow root.
// Subtitle text and AI replies are untrusted: everything is set with textContent, never innerHTML.
import { tokens } from '../../src/stage.js';
import { RANKS } from '../../src/words.js';
import { variantOf } from '../../src/variants.js';
import { speak } from '../../src/speech.js';
import { wordMark } from './marks.js';
import { makeLocal } from '../../src/localtr.js';
import { loadFonts, PIXEL, TEXT } from './fonts.js';
import { sanitize, sampleFile } from './sample.js';
import { makeSmoother } from './cues.js';

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; font-family: ${TEXT}; }
.box { position: fixed; transform: translateX(-50%); pointer-events: auto; text-align: center; color: #fff;
  background: rgba(29, 26, 43, .86); border: 3px solid #1D1A2B; border-radius: 3px; padding: 6px 14px; line-height: 1.35; }
.box:empty, .box.off { display: none; }
.en button { font: inherit; color: inherit; background: none; border: 0; padding: 0 1px; margin: 0; cursor: pointer; border-radius: 2px; }
.en button:hover { background: rgba(255, 255, 255, .18); }
.en button:focus-visible, .pop button:focus-visible, .pop input:focus-visible { outline: 3px dashed #5B8CFF; outline-offset: 2px; }
.en .level { color: #FFE68A; text-decoration: underline 2px; text-underline-offset: 3px; }
.en .deck, .en .known { opacity: .6; }
.th { font-size: .8em; color: #FFF3D6; margin-top: 2px; }
.th:empty { display: none; }
.th.stale { opacity: .45; } /* the previous Thai line stays (faded) until the new one arrives, so the box never jumps */
.box { transition: none; }
.pop { position: fixed; pointer-events: auto; width: min(340px, 90vw); transform: translateX(-50%); color: #1D1A2B; background: #FFFBF0;
  border: 3px solid #1D1A2B; border-radius: 3px; box-shadow: 6px 6px 0 #1D1A2B; padding: 12px 14px; font-size: 15px; line-height: 1.5; text-align: left; }
.pop[hidden] { display: none; }
.pop h2 { margin: 0 0 4px; font: 400 30px/1.2 ${PIXEL}; font-synthesis: none; }
.pop .tag { display: inline-block; font: 400 14px ${PIXEL}; font-synthesis: none; padding: 1px 6px; border: 2px solid #1D1A2B; border-radius: 2px; margin-right: 6px; color: #fff; }
.pop .tag.us { background: #2F5FD0; } .pop .tag.uk { background: #C8352A; }
.pop .muted { color: #4E4760; font-size: 13px; }
.pop .meaning { margin: 4px 0 0; font-size: 22px; font-weight: 700; line-height: 1.3; }
.pop .auto { margin: 2px 0 6px; font-size: 11px; }
.pop .auto:empty { display: none; }
.pop input { width: 100%; min-height: 40px; font: inherit; border: 3px solid #1D1A2B; border-radius: 3px; padding: 4px 8px; margin: 6px 0; }
.row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.pop button { min-height: 44px; padding: 0 12px; font: 600 14px ${TEXT}; color: #1D1A2B; background: #FFFBF0; border: 3px solid #1D1A2B;
  border-radius: 3px; box-shadow: 0 4px 0 #1D1A2B; cursor: pointer; }
.pop button.primary { background: #C8352A; color: #fff; }
.pop button:active { transform: translateY(3px); box-shadow: 0 1px 0 #1D1A2B; }
.pop button:disabled { opacity: .6; cursor: default; }
.pop .x { position: absolute; top: 6px; right: 6px; min-height: 36px; box-shadow: none; }
`;

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const local = makeLocal();
// sendMessage throws at once (not a rejected promise) when the extension was reloaded under an open tab
const ask = async msg => { try { return await chrome.runtime.sendMessage(msg); } catch { return { error: 'ส่วนขยายเพิ่งถูกโหลดใหม่ รีเฟรชหน้านี้หนึ่งครั้ง' }; } };

export function startOverlay(site) {
  loadFonts();
  let trTimer, snap, forceEn = true, doneFor = '', attempts = 0, thaiLine = true, trError = false, lines = [], key = '', pausedByUs = false, lastTitle = '';
  chrome.storage.local.get(['snapshot', 'thaiLine', 'forceEn']).then(d => { snap = d.snapshot; thaiLine = d.thaiLine !== false; forceEn = d.forceEn !== false; draw(); });
  chrome.storage.onChanged.addListener((c, area) => {
    if (area !== 'local') return;
    if (c.snapshot) snap = c.snapshot.newValue;
    if (c.forceEn) { forceEn = c.forceEn.newValue !== false; doneFor = ''; attempts = 0; }
    if (c.thaiLine) { thaiLine = c.thaiLine.newValue !== false; trError = false; }
    if (c.snapshot || c.thaiLine) draw();
  });

  const host = el('div');
  host.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none';
  const shadow = host.attachShadow({ mode: 'closed' });
  const en = el('div', { className: 'en', lang: 'en' }), th = el('div', { className: 'th', lang: 'th' });
  const box = el('div', { className: 'box' }, en, th);
  const pop = el('div', { className: 'pop', hidden: true, role: 'dialog' });
  shadow.append(el('style', { textContent: CSS }), box, pop);
  const hide = el('style', { textContent: site.hideCss ?? '' });

  function place() {
    const r = site.video(document)?.getBoundingClientRect();
    if (!r?.width) return;
    const bar = site.controls?.(document)?.getBoundingClientRect(); // lift above the player controls while they show
    const bottom = Math.max(innerHeight - r.bottom + r.height * 0.08, bar?.height ? innerHeight - bar.top + 8 : 0);
    Object.assign(box.style, { left: `${r.left + r.width / 2}px`, bottom: `${bottom}px`,
      maxWidth: `${r.width * 0.9}px`, fontSize: `${Math.max(16, Math.min(34, r.width / 36))}px` });
  }

  function draw() {
    box.classList.toggle('off', !lines.length);
    en.replaceChildren(...lines.map(line => el('div', {}, ...tokens(line).map(t => (t.word
      ? el('button', { type: 'button', className: wordMark(t.word, snap, RANKS), textContent: t.text, onclick: () => open(t.word, lines.join(' ')) })
      : t.text)))));
    if (!thaiLine || trError || !lines.length) { th.textContent = ''; th.classList.remove('stale'); return; }
    th.classList.add('stale');
    clearTimeout(trTimer);
    trTimer = setTimeout(translateNow, 300); // rolling captions change word by word: translate once they settle
  }

  function translateNow() {
    const asked = key;
    const line = lines.join(' ').slice(0, 300);
    // on-device first (free, instant); the server (AI key) is the fallback
    local.translate(line).then(v => (v != null ? { value: v } : ask({ type: 'translate', line }))).then(r => {
      if (asked !== key) return;
      th.classList.remove('stale');
      if (r.error) { trError = true; th.textContent = `แปลไทยไม่ได้: ${r.error}`; } else if (r.value) th.textContent = `${r.value} (แปลอัตโนมัติ)`;
    });
  }

  function close() {
    pop.hidden = true;
    if (pausedByUs) site.video(document)?.play().catch(() => {});
    pausedByUs = false;
  }

  function open(word, sentence) {
    local.warm(); // a click is the user activation Chrome needs to start the one-time model download
    const v = site.video(document);
    if (v && !v.paused) { v.pause(); pausedByUs = true; }
    const t = v?.currentTime ?? 0;
    const variant = variantOf(word);
    const meaningEl = el('p', { textContent: 'กำลังหาความหมาย…' });
    const autoEl = el('p', { className: 'muted auto' }); // small note under the meaning when it is machine-translated
    const shown = text => { meaningEl.className = 'meaning'; meaningEl.textContent = text; };
    const input = el('input', { placeholder: 'พิมพ์ความหมายเองได้', hidden: true });
    input.setAttribute('aria-label', 'ความหมาย (ไทย)');
    let meaning = '', pos = '';
    const saveBtn = el('button', { type: 'button', className: 'primary', textContent: 'เก็บ' });
    const knownBtn = el('button', { type: 'button', textContent: 'รู้แล้ว' });
    const done = (btn, text) => { saveBtn.disabled = knownBtn.disabled = true; btn.textContent = text; };
    saveBtn.onclick = async () => {
      const item = { kind: 'save', word, sentence: sentence.slice(0, 300), meaning: (input.value.trim() || meaning).slice(0, 200), pos: pos || undefined,
        site: site.id, title: (lastTitle || document.title || site.id).slice(0, 200), t, ...(site.link?.(location.href, t) ?? {}) };
      const r = await ask({ type: 'enqueue', item });
      if (r.error) { meaningEl.textContent = r.error; return; }
      done(saveBtn, 'เก็บแล้ว ✓');
      snap = { ...(snap ?? { known: [], levels: ['mid', 'hard', 'rare'] }), deck: [...(snap?.deck ?? []), word] };
      draw();
    };
    knownBtn.onclick = async () => {
      const r = await ask({ type: 'enqueue', item: { kind: 'known', word } });
      if (r.error) { meaningEl.textContent = r.error; return; }
      done(knownBtn, 'รู้แล้ว ✓');
      snap = { ...(snap ?? { deck: [], levels: ['mid', 'hard', 'rare'] }), known: [...(snap?.known ?? []), word] };
      draw();
    };
    // US/UK hint: our own lists first, the AI's region only when the lists know nothing
    const tagOf = (region, other, thai) => el('p', {}, el('span', { className: `tag ${region}`, textContent: region.toUpperCase() }),
      el('span', { className: 'muted', textContent: `${region === 'us' ? 'UK' : 'US'}: ${other}${thai ? ` (${thai})` : ''}` }));
    const tag = variant && tagOf(variant.region, variant.other, variant.th);
    pop.replaceChildren(
      el('button', { type: 'button', className: 'x', textContent: 'ปิด', onclick: close }),
      el('h2', { lang: 'en', textContent: word }), tag ?? '', meaningEl, autoEl, input, // replaceChildren would print null
      el('p', { className: 'muted', lang: 'en', textContent: sentence }),
      el('div', { className: 'row' },
        el('button', { type: 'button', textContent: 'ฟัง US', onclick: () => speak(word, 'us') }),
        el('button', { type: 'button', textContent: 'ฟัง UK', onclick: () => speak(word, 'uk') }), saveBtn, knownBtn),
      el('p', { className: 'muted', textContent: 'คำที่เก็บจะรอในส่วนขยาย จนกว่าจะเปิดแอป SubBricks' }));
    const b = box.getBoundingClientRect();
    Object.assign(pop.style, { left: `${b.left + b.width / 2}px`, bottom: `${innerHeight - b.top + 12}px` });
    pop.hidden = false;
    saveBtn.focus();
    ask({ type: 'meaning', word, sentence: sentence.slice(0, 300) }).then(r => {
      if (r.value) {
        meaning = r.value.meaning ?? ''; pos = r.value.pos ?? '';
        shown([meaning, pos && `(${pos})`].filter(Boolean).join(' '));
        if (!variant && r.value.region && r.value.other) meaningEl.before(tagOf(r.value.region, r.value.other));
      } else {
        input.hidden = false;
        // no AI answer (no key, offline): the on-device translator gives a plain translation of the single word
        local.translate(word).then(v => {
          if (v) { meaning = v; shown(v); autoEl.textContent = 'แปลอัตโนมัติจากคำเดี่ยว อาจไม่ตรงบริบท พิมพ์แก้ได้'; }
          else meaningEl.textContent = r.error ? `หาความหมายไม่ได้: ${r.error}` : 'ไม่พบความหมาย';
        });
      }
    });
  }

  const smooth = makeSmoother();

  addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);

  // shortcut: polls every 250 ms instead of observing, because sites replace the caption node; fine for one tab
  setInterval(() => {
    const watching = site.isWatchPage(location.href);
    // once per video: English audio + subtitles (the user can change them afterwards; we don't fight that)
    const page = location.pathname + (new URLSearchParams(location.search).get('v') ?? '');
    if (watching && forceEn && site.forceEnglish && doneFor !== page) {
      if (site.forceEnglish(document) || ++attempts > 80) { doneFor = page; attempts = 0; }
    }
    const root = watching ? site.cueRoot(document) : null;
    if (!root) { host.remove(); hide.remove(); return; }
    const parent = document.fullscreenElement ?? document.body; // inside the fullscreen element, or it would vanish
    if (host.parentNode !== parent) parent.append(host);
    if (!hide.isConnected) document.head.append(hide);
    place();
    lastTitle = site.title(document) || lastTitle; // Netflix shows its title only with the controls
    if (!pop.hidden) return; // the line stays put while its word popup is open
    const next = smooth(site.readCue(root), Date.now());
    if (next) { lines = next; key = next.join('\n'); draw(); }
  }, 250);

  // popup "save sample": the subtitle subtree only, sanitized
  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg?.type !== 'sample') return false;
    const root = site.cueRoot(document);
    if (!root?.textContent.trim()) reply({ error: 'ยังไม่มีซับบนจอ เปิดซับแล้วกดตอนที่ซับขึ้นอยู่' });
    else reply({ value: sampleFile({ site: site.id, url: location.href, title: site.title(document), html: sanitize(root, document).outerHTML }) });
    return false;
  });
}
