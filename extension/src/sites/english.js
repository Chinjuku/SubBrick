// "Force English": English audio track and English subtitles. Netflix: click the items in its audio/subtitle menu.
// YouTube: a script in the page's own world calls the player API (see yt-main.js); its methods are invisible from here.
const ENGLISH = /^(English|อังกฤษ)/; // Netflix labels follow the user's Netflix language; Thai and English are covered
const DESCRIBED = /เสียงบรรยายภาพ|Audio Description/i; // narration for the blind: English, but not what we want
const label = li => li.textContent.trim();

// null = nothing to do in this list (already English, or no English at all), else the item to click
function pickFrom(items, kind, prefer) {
  const en = items.filter(li => ENGLISH.test(label(li)) && !DESCRIBED.test(label(li)));
  if (!en.length || en.some(li => li.getAttribute('data-uia').startsWith(`${kind}-item-selected-`))) return null;
  return en.find(li => prefer(label(li))) ?? en[0];
}

// undefined = menu closed, null = nothing to click, else the next item to click (audio first: it can reset subtitles)
export function netflixPick(doc) {
  const audio = [...doc.querySelectorAll('li[data-uia^="audio-item-"]')];
  const subs = [...doc.querySelectorAll('li[data-uia^="subtitle-item-"]')];
  if (!audio.length && !subs.length) return undefined;
  return pickFrom(audio, 'audio', l => /\[(ต้นฉบับ|Original)\]/.test(l)) ?? pickFrom(subs, 'subtitle', l => !l.includes('('));
}

let busyUntil = 0;
// Called every tick until it returns true: opens the menu, clicks audio then subtitles, closes the menu.
export function netflixEnglish(doc, now = Date.now()) {
  if (now < busyUntil) return false; // give the menu time to open or the player time to switch
  const button = doc.querySelector('[data-uia="control-audio-subtitle"]');
  const pick = netflixPick(doc);
  if (pick === undefined) {
    if (!button) { doc.dispatchEvent(new MouseEvent('mousemove', { bubbles: true })); return false; } // wake the hidden controls
    button.click(); busyUntil = now + 1500;
    return false;
  }
  if (pick) { pick.click(); busyUntil = now + 1500; return false; }
  button?.click(); // all English: close the menu we opened
  return true;
}

export const youtubeEnglish = (win = window) => { win.postMessage({ ns: 'subbricks', type: 'yt-english' }, win.location.origin); return true; };
