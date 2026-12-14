// "Force English subtitles". Netflix: pick the English item in its audio/subtitle menu. YouTube: a script in the
// page's own world calls the player API (see yt-main.js), because the player's methods are invisible from here.
const ENGLISH = /^(English|อังกฤษ)/; // Netflix labels follow the user's Netflix language; Thai and English are covered
const label = li => li.textContent.trim();

// undefined = menu closed, null = nothing to click (already English / no English track), else the item to click
export function netflixPick(doc) {
  const items = [...doc.querySelectorAll('li[data-uia^="subtitle-item-"]')];
  if (!items.length) return undefined;
  const en = items.filter(li => ENGLISH.test(label(li)));
  if (en.some(li => li.getAttribute('data-uia').startsWith('subtitle-item-selected-'))) return null;
  return en.find(li => !label(li).includes('(')) ?? en[0] ?? null; // plain English before the hearing-impaired variant
}

let openedAt = 0;
// Called every tick until it returns true. Opens the menu once, then picks, then closes it again if nothing was clicked.
export function netflixEnglish(doc, now = Date.now()) {
  const button = doc.querySelector('[data-uia="control-audio-subtitle"]');
  const pick = netflixPick(doc);
  if (pick === undefined) {
    if (!button) { doc.dispatchEvent(new MouseEvent('mousemove', { bubbles: true })); return false; } // wake the hidden controls
    if (now - openedAt > 2000) { openedAt = now; button.click(); }
    return false;
  }
  if (pick) pick.click(); else button?.click(); // already English: close the menu we opened
  return true;
}

export const youtubeEnglish = (win = window) => { win.postMessage({ ns: 'subbricks', type: 'yt-english' }, win.location.origin); return true; };
