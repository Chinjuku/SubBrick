import commonText from './data/common10000.txt?raw';

export const LIST = commonText.split('\n').map(w => w.trim()).filter(Boolean); // ordered by frequency
export const COMMON = new Set(LIST.slice(0, 3000));
export const RANKS = new Map(LIST.map((w, i) => [w, i + 1]));
