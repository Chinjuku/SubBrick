import './css/home.css';
import { renderBuilding } from './building.js';
import { renderWeek } from './statspage.js';

const SITE = { youtube: 'YouTube', netflix: 'Netflix', disney: 'Disney+', hbo: 'HBO Max' };

export function renderHome(ctx) {
  const el = document.createElement('div');
  el.className = 'home';
  const t = ctx.today();
  el.innerHTML = `
    <div class="home-head"><h1>วันนี้</h1><a class="btn yellow" href="#/welcome">? วิธีใช้ SubBricks</a></div>
    <section class="panel today">
      <div class="stat"><span class="px px57" id="h-due"></span><span>คำรอทบทวน</span></div>
      <div class="meter"><ol aria-hidden="true"></ol><span class="px px19" id="h-goal"></span><span class="sr" id="h-goal-text"></span></div>
      <p id="h-streak"></p>
      <a class="btn primary" id="h-go"></a>
    </section>
    <section class="panel clips"><h2>คลิปล่าสุด</h2><ul class="clip-list"></ul></section>`;
  el.querySelector('#h-due').textContent = t.due;
  const ol = el.querySelector('.meter ol');
  for (let i = 0; i < t.target; i++) ol.insertAdjacentHTML('beforeend', `<li${i < t.reviewed ? ' class="on"' : ''}></li>`);
  el.querySelector('#h-goal').textContent = `${Math.min(t.reviewed, t.target)}/${t.target}`;
  if (!t.target) el.querySelector('.meter').hidden = true; // nothing was due: no meter, the streak line says it
  el.querySelector('#h-goal-text').textContent = t.met ? 'ถึงเป้าวันนี้แล้ว' : `เป้าวันนี้ ${t.target} ใบ`;
  el.querySelector('#h-streak').textContent = t.streak ? `${t.met ? 'ถึงเป้าวันนี้แล้ว · ' : ''}ทำต่อเนื่อง ${t.streak} วัน` : 'ถึงเป้าวันนี้เพื่อเริ่มนับวันต่อเนื่อง';
  const go = el.querySelector('#h-go');
  go.textContent = t.due ? 'เริ่มทบทวน' : 'หาคำใหม่จากคลิป';
  go.href = t.due ? '#/review' : '#/clips';

  const list = el.querySelector('.clip-list');
  const clips = ctx.clips.slice(0, 5);
  if (!clips.length) list.innerHTML = '<li class="muted">ยังไม่มีคลิป วางลิงก์ YouTube ในหน้าคลิปเพื่อเริ่ม</li>';
  for (const c of clips) {
    const li = document.createElement('li');
    const a = document.createElement(c.site === 'youtube' ? 'a' : 'span');
    if (c.site === 'youtube') a.href = `#/clips/${encodeURIComponent(c.key)}`;
    a.textContent = String(c.title ?? '');
    const meta = document.createElement('span');
    meta.className = 'muted';
    meta.textContent = ` · ${SITE[c.site] ?? ''} · เก็บ ${Number(c.saved) || 0} คำ`;
    li.append(a, meta);
    list.append(li);
  }
  el.querySelector('.today').after(renderBuilding(ctx));
  el.querySelector('.today').after(renderWeek(ctx)); // right under today's numbers, above the building
  return el;
}
