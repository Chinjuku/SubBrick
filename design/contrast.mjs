// WCAG 2.x contrast for every text/background pair the design uses. Run: node design/contrast.mjs
const lin = c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = h => { const [r, g, b] = h.slice(1).match(/../g).map(x => lin(parseInt(x, 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const A = { cream: '#FFF3D6', paper: '#FFFBF0', ink: '#1D1A2B', ink2: '#4E4760', white: '#FFFFFF',
  red: '#C8352A', redDk: '#8F2016', blue: '#2F5FD0', blueDk: '#1D3F96', yellow: '#F8C630', green: '#3AA14A', greenDk: '#1F6E2D', orange: '#F28A2E' };
const B = { bg: '#1B2140', surface: '#262E57', text: '#FFF3D6', text2: '#C9C3D9' };

const pairs = [
  ['A', 'body text', A.ink, A.cream], ['A', 'body text on card', A.ink, A.paper],
  ['A', 'secondary text', A.ink2, A.cream], ['A', 'secondary text on card', A.ink2, A.paper],
  ['A', 'red brick label', A.white, A.red], ['A', 'blue brick label', A.white, A.blue],
  ['A', 'yellow brick label', A.ink, A.yellow], ['A', 'green brick label', A.ink, A.green],
  ['A', 'dark green label', A.white, A.greenDk], ['A', 'orange chip label', A.ink, A.orange],
  ['A', 'error text', A.redDk, A.paper], ['A', 'link text', A.blueDk, A.paper],
  ['A', 'dark chip label', A.cream, A.ink],
  ['B', 'body text', B.text, B.bg], ['B', 'body text on card', B.text, B.surface],
  ['B', 'secondary text', B.text2, B.bg], ['B', 'secondary text on card', B.text2, B.surface],
  ['B', 'yellow brick label', A.ink, A.yellow], ['B', 'red brick label', A.white, A.red],
];

console.log('| Palette | Use | Text | Background | Ratio | 4.5:1 |\n|---|---|---|---|---|---|');
let fail = 0;
for (const [p, use, fg, bg] of pairs) {
  const r = ratio(fg, bg);
  if (r < 4.5) fail++;
  console.log(`| ${p} | ${use} | ${fg} | ${bg} | ${r.toFixed(2)} | ${r >= 4.5 ? 'pass' : 'FAIL'} |`);
}
process.exitCode = fail ? 1 : 0;
