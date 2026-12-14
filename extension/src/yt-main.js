// Runs in YouTube's own JS world (manifest "world": "MAIN"): only here does #movie_player have its API.
// The overlay (isolated world) asks for English by posting a window message; this retries until the player is ready.
const lang = t => t?.getLanguageInfo?.() ?? {};
const isEn = t => /^en(-|\.|$)/.test(lang(t).id ?? '');

export function english(p) {
  // audio: only videos with several tracks (dubs); prefer the original over an auto-dub
  const tracks = p.getAvailableAudioTracks?.() ?? [];
  if (tracks.length > 1 && !isEn(p.getAudioTrack?.())) {
    const en = tracks.filter(isEn);
    const best = en.find(t => lang(t).isDefault && !lang(t).isAutoDubbed) ?? en.find(t => !lang(t).isAutoDubbed) ?? en[0];
    if (best) p.setAudioTrack(best);
  }
  const t = p.getOption('captions', 'track');
  if (!/^en/.test(t?.languageCode ?? '') || t.translationLanguage) p.setOption('captions', 'track', { languageCode: 'en' });
  if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
}

globalThis.addEventListener?.('message', e => { // ?. : absent when tests import english()
  if (e.source !== window || e.data?.ns !== 'subbricks' || e.data.type !== 'yt-english') return;
  let tries = 0;
  const go = () => {
    const p = document.getElementById('movie_player');
    if (p?.setOption && p.getOption) english(p);
    else if (++tries < 20) setTimeout(go, 500);
  };
  go();
});
