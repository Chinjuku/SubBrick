// Runs in YouTube's own JS world (manifest "world": "MAIN"): only here does #movie_player have setOption/isSubtitlesOn.
// The overlay (isolated world) asks for English by posting a window message; this retries until the player is ready.
addEventListener('message', e => {
  if (e.source !== window || e.data?.ns !== 'subbricks' || e.data.type !== 'yt-english') return;
  let tries = 0;
  const go = () => {
    const p = document.getElementById('movie_player');
    if (p?.setOption && p.getOption) {
      const t = p.getOption('captions', 'track');
      if (!/^en/.test(t?.languageCode ?? '') || t.translationLanguage) p.setOption('captions', 'track', { languageCode: 'en' });
      if (!p.isSubtitlesOn()) p.toggleSubtitlesOn();
    } else if (++tries < 20) setTimeout(go, 500);
  };
  go();
});
