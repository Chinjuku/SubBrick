// Draws Dam (happy pose) into the PWA icons as PNGs: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { POSES, COLORS } from '../src/dam.js';

const CREAM = [0xff, 0xf3, 0xd6];
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

// size px square, Dam's 32x32 grid scaled by a whole number and centered on cream
function png(size, scale) {
  const grid = POSES.happy, n = grid.length, pad = Math.floor((size - n * scale) / 2);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - pad) / scale), gy = Math.floor((y - pad) / scale);
      const c = grid[gy]?.[gx];
      const px = c && c !== '.' ? rgb(COLORS[c]) : CREAM;
      px.forEach((v, i) => { raw[y * (size * 3 + 1) + 1 + x * 3 + i] = v; });
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// maskable: Dam stays inside the central 80% safe zone
for (const [name, size, scale] of [['icon-192.png', 192, 5], ['icon-512.png', 512, 14], ['maskable-512.png', 512, 10]]) {
  const buf = png(size, scale);
  if (buf.readUInt32BE(16) !== size || buf.readUInt32BE(20) !== size) throw new Error(`${name}: wrong size`);
  writeFileSync(`public/icons/${name}`, buf);
  console.log(name, buf.length, 'bytes');
}
