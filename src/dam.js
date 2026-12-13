// Dam (แดม), the beaver builder: 32x32 pixel sprites drawn as text grids.
// Every pose is the idle grid plus a few pixel edits, so the character stays the same between poses.
export const COLORS = {
  K: '#2A1A12', // outline
  B: '#9C5B2F', // fur
  D: '#6E3C1C', // fur shade, paws, feet
  L: '#E9C38F', // muzzle, belly
  W: '#FFFFFF', // teeth, eye shine
  P: '#F09A8A', // cheeks
  Y: '#F7C531', // hard hat
  y: '#FFE68A', // hat highlight
  O: '#D49316', // hat shade
  T: '#5A3A26', // tail
  t: '#7C5638', // tail scales
  Q: '#2E5BDA', // tear, sleep z
};

const IDLE = [
  '................................',
  '............KKKKKKKK............',
  '..........KKYYYOOYYYKK..........',
  '.........KYyyYYOOYYYYYK.........',
  '........KYyYYYYOOYYYYYOK........',
  '........KYYYYYYOOYYYYYOK........',
  '......KYYYYYYYYYYYYYYYYYYK......',
  '......KOOOOOOOOOOOOOOOOOOK......',
  '......KKKBBBBBBBBBBBBBBKKK......',
  '.......KBBBBBBBBBBBBBBBBK.......',
  '.......KBBBWKBBBBBBWKBBBK.......',
  '.......KBBBKKBBBBBBKKBBBK.......',
  '.......KBBBKKBBBBBBKKBBBK.......',
  '.......KBPPBLLKKKKLLBPPBK.......',
  '.......KBBBLLLLKKLLLLBBBK.......',
  '.......KBBBLLLKWWKLLLBBBK.......',
  '........KBBBLLKWWKLLBBBK........',
  '.........KBBBBLKKLBBBBK.........',
  '........KBBDDDDDDDDDDBBK........',
  '.....KBBKBBBLLLLLLLLBBBKBBK.....',
  '.....KBBKBBBLLLLLLLLBBBKBBK.....',
  '.....KBBKBBBLLLLLLLLBBBKBBK.....',
  '.....KBBKBBBLLLLLLLLBBBKBBK.....',
  '.....KBBKBBBLLLLLLLLBBBKBBK.....',
  '.....KDDKBBBLLLLLLLLBBBKDDK.....',
  '......KKKBBBLLLLLLLLBBBKKK......',
  '........KBBBLLLLLLLLBBBKKKKKKK..',
  '........KBBBLLLLLLLLBBBKTtTtTtK.',
  '.........KBBBBBBBBBBBBKTtTtTtTK.',
  '........KDDDDKKKKKKDDDDKTtTtTtK.',
  '........KKKKKK....KKKKKKKKKKKK..',
  '................................',
];

// [row, col, pixels]: '.' clears a pixel, ' ' keeps it, any other key of COLORS paints it.
const EDITS = {
  idle: [],
  happy: [ // eyes ^ ^ and both arms up
    [10, 11, 'KK'], [10, 19, 'KK'], [11, 10, 'KBBK'], [11, 18, 'KBBK'], [12, 11, 'BB'], [12, 19, 'BB'],
    [10, 4, 'KK'], [11, 3, 'KDDK'], [12, 3, 'KDDK'], [13, 3, 'KBBK'], [14, 3, 'KBBK'], [15, 3, 'KBBK'],
    [16, 4, 'KBBK'], [17, 5, 'KBBK'], [18, 6, 'KBB'], [19, 5, '..KK'],
    [20, 5, '...'], [21, 5, '...'], [22, 5, '...'], [23, 5, '...'], [24, 5, '...'], [25, 6, '..'],
    [10, 26, 'KK'], [11, 25, 'KDDK'], [12, 25, 'KDDK'], [13, 25, 'KBBK'], [14, 25, 'KBBK'], [15, 25, 'KBBK'],
    [16, 24, 'KBBK'], [17, 23, 'KBBK'], [18, 23, 'BBK'], [19, 23, 'KK..'],
    [20, 24, '...'], [21, 24, '...'], [22, 24, '...'], [23, 24, '...'], [24, 24, '...'], [25, 24, '..'],
  ],
  sad: [ // worried brows, eyes looking down, no blush, a tear, a frown instead of teeth
    [8, 12, 'KK'], [9, 10, 'KK'], [8, 18, 'KK'], [9, 20, 'KK'],
    [10, 11, 'BB'], [10, 19, 'BB'],
    [13, 9, 'BBQ'], [13, 21, 'BB'], [14, 11, 'Q'],
    [15, 14, 'LKKL'], [16, 14, 'KLLK'], [17, 15, 'LL'],
  ],
  sleep: [ // closed eyes and z Z
    [10, 11, 'BB'], [10, 19, 'BB'], [11, 10, 'KBBK'], [11, 18, 'KBBK'],
    [0, 26, 'QQQQQ'], [1, 29, 'Q'], [2, 28, 'Q'], [3, 27, 'Q'], [4, 26, 'QQQQQ'],
    [7, 27, 'QQQQ'], [8, 29, 'Q'], [9, 28, 'Q'], [10, 27, 'QQQQ'],
  ],
  point: [ // looks right, right arm points right
    [10, 11, 'BWK'], [10, 19, 'BWK'], [11, 11, 'BKK'], [11, 19, 'BKK'], [12, 11, 'BKK'], [12, 19, 'BKK'],
    [18, 24, 'KKKKKKK'], [19, 23, 'BBBBBDDDK'], [20, 23, 'BBBBBDDK'], [21, 23, 'KKKKKKK'],
    [22, 24, '...'], [23, 24, '...'], [24, 24, '...'], [25, 24, '..'],
  ],
};

function apply(base, edits) {
  const g = base.map(r => [...r]);
  for (const [r, c, px] of edits) [...px].forEach((ch, i) => { if (ch !== ' ') g[r][c + i] = ch; });
  return g.map(r => r.join(''));
}

export const POSES = Object.fromEntries(Object.entries(EDITS).map(([name, e]) => [name, apply(IDLE, e)]));

// One <rect> per horizontal run of one color; crispEdges keeps the pixels square at any scale.
export function toSvg(grid, scale = 4, label = 'แดม บีเวอร์ผู้ก่อสร้าง') {
  let rects = '';
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      let w = 1;
      while (row[x + w] === row[x]) w++;
      if (row[x] !== '.') rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${COLORS[row[x]]}"/>`;
      x += w;
    }
  });
  const n = grid.length;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${n * scale}" height="${n * scale}" shape-rendering="crispEdges" role="img" aria-label="${label}">${rects}</svg>`;
}

export const react = e => (['correct', 'saved', 'brick'].includes(e) ? 'happy' : e === 'wrong' ? 'sad' : 'idle');

// Rules in priority order; href is left out when already on the target page.
export function nextStep({ page, due, goalLeft, plan, extension }) {
  const to = (pose, text, href, here) => (href && page !== here ? { pose, text, href } : { pose, text });
  if (due > 0 && page !== 'review') return to('point', `มี ${due} คำรอทบทวน`, '#/review');
  if (due > 0) return to('idle', goalLeft > 0 ? `เหลืออีก ${due} คำ ทบทวนอีก ${goalLeft} คำก็ถึงเป้าวันนี้` : `เหลืออีก ${due} คำ`);
  if (plan === null) return to('point', 'เลือกแบบแปลนอาคารหลังถัดไปกันเถอะ', '#/', 'home');
  if (page === 'clips' && extension === false) return to('point', 'ส่วนขยายสำหรับ Netflix, Disney+ และ HBO Max ใช้ได้เฉพาะ Chrome บนคอมพิวเตอร์');
  return to('sleep', 'วันนี้ทบทวนครบแล้ว ไปหาคำใหม่จากคลิปกัน', '#/clips', 'clips');
}
