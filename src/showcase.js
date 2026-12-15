// Full-screen view of a building, and an image of it to share or save (to show off).
import { toSvg } from './blueprints.js';
import { h } from './dom.js';

// SVG string -> PNG blob: the building on cream with a caption; pure drawing, no network
export async function toPng(bp, placed, caption) {
  const svg = toSvg(bp, placed, 1);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const pad = 48, scale = Math.max(2, Math.floor(800 / img.width));
  const w = img.width * scale + pad * 2, hgt = img.height * scale + pad * 2 + 70;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: hgt });
  const g = c.getContext('2d');
  g.fillStyle = '#FFF3D6'; g.fillRect(0, 0, w, hgt);
  g.strokeStyle = '#1D1A2B'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, hgt - 8);
  g.imageSmoothingEnabled = false;
  g.drawImage(img, pad, pad, img.width * scale, img.height * scale);
  g.fillStyle = '#1D1A2B'; g.font = '600 30px "IBM Plex Sans Thai", system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(caption, w / 2, hgt - 40);
  return new Promise(r => c.toBlob(r, 'image/png'));
}

export function openShowcase(bp, placed) {
  const done = placed >= bp.size;
  const caption = done ? `ฉันสร้าง${bp.name}เสร็จแล้ว ${bp.size} ก้อน · SubBricks` : `กำลังสร้าง${bp.name} ${placed}/${bp.size} ก้อน · SubBricks`;
  const out = h('p', { role: 'status', class: 'muted' });
  const dlg = h('dialog', { class: 'showcase', 'aria-label': `${bp.name} เต็มจอ` });
  async function share() {
    out.textContent = 'กำลังทำรูป…';
    try {
      const blob = await toPng(bp, placed, caption);
      const file = new File([blob], `subbricks-${bp.id}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'SubBricks', text: caption });
        out.textContent = '';
      } else {
        const url = URL.createObjectURL(blob);
        const a = h('a', { href: url, download: file.name });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        out.textContent = 'บันทึกรูปแล้ว เอาไปโพสต์อวดได้เลย';
      }
    } catch (e) {
      out.textContent = e?.name === 'AbortError' ? '' : 'ทำรูปไม่ได้';
    }
  }
  const art = h('div', { class: 'showcase-art' });
  art.innerHTML = toSvg(bp, placed, 1); // our own SVG
  dlg.append(
    h('h2', {}, caption.replace(' · SubBricks', '')),
    art,
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn primary', onclick: share }, 'แชร์ / บันทึกรูป'),
      h('button', { type: 'button', class: 'btn', onclick: () => dlg.close() }, 'ปิด')),
    out);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.body.append(dlg);
  dlg.showModal();
}
