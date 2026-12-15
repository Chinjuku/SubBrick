import { BLUEPRINTS, toSvg } from './blueprints.js';
import { layout, nextBricks, pickPlan, planStatus } from './bricks.js';
import { openShowcase } from './showcase.js';

const bp = id => BLUEPRINTS.find(b => b.id === id);
const SEEN = 'subbricks.seen.v1'; // bricks already shown on the home building

// The current blueprint with its placed bricks, the picker when none is chosen, and finished buildings.
export function renderBuilding(ctx) {
  const el = document.createElement('section');
  el.className = 'panel building';
  const { current, built, spare } = layout(ctx.bricks, BLUEPRINTS);
  const n = nextBricks(ctx.cards, ctx.bricks);
  const why = document.createElement('p');
  why.className = 'next-bricks';
  const [, m, d] = (n.soonest ?? '').split('-');
  why.textContent = n.count
    ? `อีก ${n.count} ใบอยู่กล่อง 2 ทบทวนถูกอีกรอบ (เร็วสุด ${Number(d)}/${Number(m)}) ได้ใบละ 1 ก้อน`
    : 'อิฐได้ตอนการ์ดขึ้นกล่อง 3: ตอบถูก 2 รอบ ห่างกัน 3 วัน';
  const h2 = document.createElement('h2');
  el.append(h2);
  if (current) {
    const b = bp(current.id);
    h2.textContent = `กำลังสร้าง: ${b.name}`;
    const art = document.createElement('div');
    art.className = 'art';
    // the newest brick drops in once, the first time home shows it
    const total = ctx.bricks.earned.length, seen = Number(localStorage.getItem(SEEN) ?? total);
    localStorage.setItem(SEEN, total);
    art.innerHTML = toSvg(b, current.placed, 3, total > seen ? current.placed - 1 : -1); // our own SVG; blueprint names are ours
    const p = document.createElement('p');
    p.innerHTML = `<span class="px px38"></span> ก้อน`;
    p.firstChild.textContent = `${current.placed}/${current.size}`;
    const zoom = document.createElement('button');
    zoom.type = 'button'; zoom.className = 'btn small'; zoom.textContent = 'ดูเต็มจอ / แชร์';
    zoom.onclick = () => openShowcase(b, current.placed);
    art.onclick = zoom.onclick; art.title = 'กดเพื่อดูเต็มจอ';
    el.append(art, p, zoom, why);
    if (current.words.length) {
      const last = document.createElement('p');
      last.className = 'muted';
      last.textContent = `ก้อนล่าสุดจากคำว่า ${current.words.at(-1)}`;
      el.append(last);
    }
  } else {
    h2.textContent = 'เลือกแบบแปลนหลังต่อไป';
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = `มีก้อนรออยู่ ${spare} ก้อน จะเติมลงแบบที่เลือกทันที`;
    note.hidden = !spare; // the next-bricks line already explains how bricks come
    el.append(note, why);
  }
  el.append(planList(ctx, current));
  if (built.length) {
    const done = document.createElement('div');
    done.className = 'built';
    done.innerHTML = '<h3>สร้างเสร็จแล้ว</h3>';
    for (const { id } of built) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'built-item'; b.setAttribute('aria-label', `${bp(id).name} ดูเต็มจอและแชร์`);
      b.innerHTML = toSvg(bp(id), bp(id).size, 1);
      b.onclick = () => openShowcase(bp(id), bp(id).size);
      done.append(b);
    }
    el.append(done);
  }
  return el;
}

// Every blueprint, always visible: the current one, built ones, ones to pick, and locked ones with what opens them.
function planList(ctx, current) {
  const wrap = document.createElement('div');
  wrap.className = 'plan-list';
  const h3 = document.createElement('h3');
  h3.textContent = current ? 'แบบแปลนทั้งหมด (กดเพื่อเปลี่ยน ก้อนที่วางแล้วย้ายไปด้วย)' : 'แบบแปลนทั้งหมด';
  const list = document.createElement('div');
  list.className = 'plans';
  for (const s of planStatus(ctx.bricks)) {
    const b = bp(s.id);
    const btn = document.createElement('button');
    btn.className = 'plan-pick' + (s.current ? ' current' : '') + (s.unlocked ? '' : ' locked');
    btn.setAttribute('aria-pressed', String(s.current));
    btn.innerHTML = toSvg(b, s.current ? current.placed : s.built ? b.size : 0, 1) + '<span></span><small></small>';
    btn.children[1].textContent = `${b.name} · ${b.size} ก้อน`;
    btn.children[2].textContent = s.current ? 'กำลังสร้าง'
      : !s.unlocked ? `ล็อก: สร้าง${bp(s.after).name}ให้เสร็จก่อน`
      : s.built ? 'สร้างแล้ว สร้างอีกได้' : 'เลือกได้';
    btn.disabled = !s.unlocked || s.current;
    btn.onclick = () => { ctx.setBricks(pickPlan(ctx.bricks, s.id)); ctx.refresh(); };
    list.append(btn);
  }
  wrap.append(h3, list);
  return wrap;
}
