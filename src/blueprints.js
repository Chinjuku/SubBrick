// Blueprints: one character = one brick, '.' = empty. Bricks fill bottom row first, left to right.
export const BRICK = {
  r: '#C8352A', b: '#2F5FD0', y: '#F8C630', g: '#3AA14A', o: '#F28A2E',
  n: '#9C5B2F', k: '#3A3550', w: '#F4EEE0', s: '#B9BDCC',
};

const DATA = [
  { id: 'lodge', name: 'บ้านแดม', map: [
    '...nnnnnn...',
    '..nnonnonn..',
    '.nnnnkknnnn.',
    '.nonnkknnon.',
    'bbbbbbbbbbbb',
  ] },
  { id: 'cottage', name: 'บ้านริมน้ำ', map: [
    '....rr....',
    '...rrrr...',
    '..rrrrrr..',
    '.rrrrrrrr.',
    'rrrrrrrrrr',
    '.yyyyyyyy.',
    '.ybbyykyy.',
    '.ybbyykyy.',
    '.yyyyykyy.',
    'gggggggggg',
  ] },
  { id: 'lighthouse', name: 'ประภาคาร', map: [
    '...rr...',
    '..rrrr..',
    '..yyyy..',
    '.kkkkkk.',
    '..wwww..',
    '..rrrr..',
    '..wwww..',
    '..rrrr..',
    '..wwww..',
    '..rrrr..',
    '.wwwwww.',
    '.rrrrrr.',
    '.wwwwww.',
    '.rrrrrr.',
    'kkkkkkkk',
    'bbbbbbbb',
  ] },
  { id: 'castle', name: 'ปราสาท', map: [
    's.s..........s.s',
    'sss..........sss',
    'sbs.s.s.s.s..sbs',
    'ssssssssssssssss',
    'ssssssssssssssss',
    'sbsssssyysssssbs',
    'sssssssyysssssss',
    'sssssskkkkssssss',
    'sssssskkkkssssss',
    'sssssskkkkssssss',
    'gggggggggggggggg',
  ] },
  { id: 'temple', name: 'วัดทอง', map: [
    '..........y..........',
    '..........y..........',
    '.........yyy.........',
    '.........yoy.........',
    '........rrrrr........',
    '.......rrrrrrr.......',
    '......y.wwwww.y......',
    '.....rrrrrrrrrrr.....',
    '....rrrrrrrrrrrrr....',
    '...y.wwwwwwwwwww.y...',
    '..rrrrrrrrrrrrrrrrr..',
    '.rrrrrrrrrrrrrrrrrrr.',
    '..wwywwwwyyywwwwyww..',
    '..wwywwwwykywwwwyww..',
    '..wwywwwwykywwwwyww..',
    '.sssssssssssssssssss.',
    'sssssssssssssssssssss',
    'ggggggggggggggggggggg',
  ] },
  { id: 'rocket', name: 'จรวดอวกาศ', map: [
    '......r......',
    '.....rrr.....',
    '.....www.....',
    '....wwwww....',
    '....wbbbw....',
    '....wbbbw....',
    '....wwwww....',
    '....wwwww....',
    '....wrwrw....',
    '....wwwww....',
    '....wwwww....',
    '...rwwwwwr...',
    '..rrwwwwwrr..',
    '.rr.kkkkk.rr.',
    '....oyyyo....',
    '.....oyo.....',
    '.ss..o.o..ss.',
    'sssssssssssss',
    'kkkkkkkkkkkkk',
  ] },
];

export const brickCount = bp => bp.map.join('').replace(/\./g, '').length;

export const BLUEPRINTS = DATA.map(bp => ({ ...bp, size: brickCount(bp) }));

// Bricks in build order: bottom row first, left to right.
export function slots(bp) {
  const out = [];
  for (let y = bp.map.length - 1; y >= 0; y--) {
    [...bp.map[y]].forEach((ch, x) => { if (ch !== '.') out.push({ x, y, ch }); });
  }
  return out;
}

// Side view of bricks with a stud on top. Placed bricks are filled; the rest are dashed ghosts.
// drop: index of a brick to mark with class="drop" (the newest one) for the drop animation
export function toSvg(bp, placed, scale = 2, drop = -1) {
  const W = 16, H = 10, rows = bp.map.length, cols = bp.map[0].length;
  const all = slots(bp);
  let ghosts = '', solid = '';
  all.forEach((s, i) => {
    const x = s.x * W, y = s.y * H + 4;
    if (i < placed) {
      solid += (i === drop ? '<g class="drop">' : '') + `<rect x="${x + 4}" y="${y - 3}" width="8" height="4" fill="${BRICK[s.ch]}" stroke="#1D1A2B" stroke-width="1.5"/>`
        + `<rect x="${x + 1}" y="${y}" width="${W - 2}" height="${H - 1}" fill="${BRICK[s.ch]}" stroke="#1D1A2B" stroke-width="2"/>` + (i === drop ? '</g>' : '');
    } else {
      ghosts += `<rect x="${x + 1.5}" y="${y + 0.5}" width="${W - 3}" height="${H - 2}" fill="#1D1A2B" fill-opacity=".06" stroke="#1D1A2B" stroke-opacity=".4" stroke-width="1" stroke-dasharray="2 2"/>`;
    }
  });
  const w = cols * W, h = rows * H + 4;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" role="img" aria-label="${bp.name} ${Math.min(placed, all.length)}/${all.length} ก้อน">${ghosts}${solid}</svg>`;
}
