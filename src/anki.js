import { sourceOf } from './sources.js';
import { formatTime, timeLink } from './youtube.js';

const SITES = { youtube: 'YouTube', netflix: 'Netflix', disney: 'Disney+', hbo: 'HBO Max' };
const clean = s => String(s ?? '').replace(/\r\n|[\t\r\n]/g, ' ');

function sourceText(src) {
  if (!src) return '';
  if (src.site === 'youtube' && src.videoId) return timeLink(src.videoId, src.t);
  return `${SITES[src.site] ? SITES[src.site] + ': ' : ''}${src.title} @ ${formatTime(src.t)}`;
}

export function toAnkiTsv(cards) {
  const rows = cards.map(c => {
    const src = sourceOf(c);
    const tags = ['subbricks', `box${c.box}`, src?.site].filter(Boolean).join(' ');
    return [c.word, c.meaning, c.example, sourceText(src), tags].map(clean).join('\t');
  });
  return ['#separator:tab', '#html:false', ...rows].join('\n');
}
