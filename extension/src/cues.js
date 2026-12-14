// Steadies the subtitle box during fast dialogue. Sites blank the caption node for a moment between cues and
// YouTube's rolling captions change every few hundred ms; showing every blank made the box blink.
// Returns the lines to show now, or null when nothing should change. Pure: pass the clock.
export function makeSmoother({ linger = 800 } = {}) {
  let shown = [], emptySince = null;
  return (next, now) => {
    if (next.length) {
      emptySince = null;
      if (next.join('\n') === shown.join('\n')) return null;
      return (shown = next);
    }
    if (!shown.length) return null;
    emptySince ??= now;
    if (now - emptySince < linger) return null; // a short gap between cues: keep the last line up
    return (shown = []);
  };
}
