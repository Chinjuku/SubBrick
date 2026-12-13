const LANG = { us: 'en-US', uk: 'en-GB' };

export function pickVoice(voices, region) {
  const lang = LANG[region];
  const hits = voices.filter((v) => v.lang?.replace('_', '-') === lang);
  return hits.find((v) => v.localService) ?? hits[0] ?? null;
}

export function speak(text, region, synth = globalThis.speechSynthesis) {
  const Utterance = globalThis.SpeechSynthesisUtterance;
  const voice = synth && Utterance ? pickVoice(synth.getVoices(), region) : null;
  if (!voice) return false;
  const u = new Utterance(text);
  u.lang = LANG[region];
  u.voice = voice;
  synth.cancel();
  synth.speak(u);
  return true;
}
