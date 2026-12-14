const LANG = { us: 'en-US', uk: 'en-GB' };

export function pickVoice(voices, region) {
  const lang = LANG[region];
  const hits = voices.filter((v) => v.lang?.replace('_', '-') === lang);
  // UK: on macOS Chrome the local en-GB voice (Daniel) played as the US voice in a user test; Google's UK voice sounded British
  const preferred = region === 'uk' && hits.find((v) => v.name === 'Google UK English Female');
  return preferred || (hits.find((v) => v.localService) ?? hits[0] ?? null);
}

export function speak(text, region, synth = globalThis.speechSynthesis) {
  const Utterance = globalThis.SpeechSynthesisUtterance;
  const voice = synth && Utterance ? pickVoice(synth.getVoices(), region) : null;
  if (!voice) return false;
  const u = new Utterance(text);
  u.lang = LANG[region];
  u.voice = voice;
  // network voice offline or failing: say it again with a local voice
  if (!voice.localService) u.onerror = () => {
    const local = synth.getVoices().find((v) => v.localService && v.lang?.replace('_', '-') === LANG[region]);
    if (!local) return;
    const again = new Utterance(text);
    again.lang = LANG[region];
    again.voice = local;
    synth.speak(again);
  };
  synth.cancel();
  synth.speak(u);
  return true;
}
