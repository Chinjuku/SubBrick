import './css/welcome.css';
import { h } from './dom.js';
import { INTERVALS } from './scheduler.js';
import { BLUEPRINTS } from './blueprints.js';

// The roadmap's "done" marks come from data the app already keeps; nothing new is stored.
export function roadmap(ctx) {
  const t = ctx.today(), cards = ctx.cards;
  return [
    { id: 'level', img: [['level', 'หน้าทดสอบระดับ: คำทีละคำ กับปุ่ม รู้ และ ไม่รู้']], done: !!ctx.prefs.level, title: 'วัดระดับคำศัพท์', time: '3 นาที', href: '#/level', cta: 'เริ่มทดสอบ',
      body: ['ดูคำทีละคำ 48 คำ แล้วกด "รู้" หรือ "ไม่รู้" (มีคำปลอมปนอยู่ ไม่แน่ใจให้กด "ไม่รู้")',
        'ผลใช้เลือกว่าจะขีดเส้นใต้คำระดับไหนในคลิปและซับ คำง่ายที่คุณรู้แล้วจะไม่มากวน', 'ข้ามไปก่อนได้ และทดสอบใหม่ได้ทุกเมื่อในหน้าตั้งค่า'] },
    { id: 'clips', img: [['clips', 'ช่องวางลิงก์ YouTube และปุ่ม ดึงคำศัพท์']], done: ctx.clips.length > 0, title: 'เก็บคำจากคลิป YouTube', time: '5 นาที', href: '#/clips', cta: 'ไปหน้าคลิป',
      body: ['วางลิงก์คลิปที่มีซับภาษาอังกฤษ แล้วกด "ดึงคำศัพท์"', 'แตะคำที่อยากจำ ใส่ความหมาย คำนั้นจะกลายเป็นการ์ด พร้อมประโยคและเวลาในคลิป',
        'ตอนทบทวน กดเล่นประโยคนั้นจากคลิปซ้ำได้'] },
    { id: 'ext', img: [['ext-word', 'ป๊อปอัปตอนกดคำบนวิดีโอ: คำแปล ปุ่มฟังเสียง เก็บ และ รู้แล้ว'], ['ext-popup', 'ป๊อปอัปของส่วนขยายบนแถบเครื่องมือ Chrome: สถานะและสวิตช์']], done: ctx.extension, title: 'ติดตั้งส่วนขยาย Chrome (Netflix, YouTube)', time: '5 นาที', href: '#/install', cta: 'วิธีติดตั้ง',
      body: ['ดูหนังในบัญชีของคุณตามปกติ ซับจะกลายเป็นซับของ SubBricks ที่กดได้ทีละคำ', 'มีบรรทัดแปลไทยใต้ซับให้อัตโนมัติ (แปลในเครื่อง ฟรี อาจผิดกับสำนวน) และเลือกเสียงกับซับภาษาอังกฤษให้เอง',
        'กดคำแล้ววิดีโอหยุด กด "เก็บ" คำจะเข้าแอปพร้อมชื่อเรื่องและเวลา', 'ใช้ได้เฉพาะ Chrome บนคอมพิวเตอร์ Safari ยังไม่รองรับ Disney+ กับ HBO Max ยังไม่ได้ทดสอบกับหน้าจริง'] },
    { id: 'review', img: [['review', 'การ์ดที่พลิกแล้ว: คำ ความหมาย ประโยคตัวอย่าง และปุ่ม จำได้ จำไม่ได้']], done: t.reviewed > 0 || cards.some(c => c.box > 1), title: 'ทบทวนการ์ดทุกวัน', time: 'วันละ 5–10 นาที', href: '#/review', cta: 'ไปทบทวน',
      body: ['ดูคำ นึกความหมาย แล้วพลิกการ์ด ตอบตามจริงว่า "จำได้" หรือ "จำไม่ได้" ฟังเสียง US หรือ UK ได้',
        'การ์ดอยู่ใน 3 กล่อง ตอบถูกเลื่อนขึ้นกล่อง ตอบผิดกลับกล่อง 1'], boxes: true },
    { id: 'goal', img: [['goal', 'กล่องวันนี้ในหน้าแรก: จำนวนคำรอทบทวนและแถบเป้าประจำวัน']], done: t.met, title: 'เควสประจำวัน', time: `เป้า ${ctx.settings.goal} ใบ`, href: '#/', cta: 'ดูเป้าวันนี้',
      body: [`ทบทวนให้ครบ ${ctx.settings.goal} ใบต่อวัน (หรือครบทุกใบที่ถึงกำหนด ถ้ามีน้อยกว่านั้น) ถือว่าผ่านเควสวันนั้น`,
        'ผ่านติดกันหลายวันจะนับเป็นวันต่อเนื่อง ขาดวันเดียวเริ่มนับใหม่', 'เปลี่ยนเป้าได้ 1–100 ใบในหน้าตั้งค่า แดมจะบอกเสมอว่าเหลืออีกกี่ใบ'] },
    { id: 'bricks', img: [['bricks', 'เลือกแบบแปลนบ้านในหน้าแรก']], done: ctx.bricks.earned.length > 0, title: 'ต่ออิฐสร้างบ้าน', time: 'สะสมไปเรื่อยๆ', href: '#/', cta: 'เลือกแบบแปลน',
      body: ['การ์ดที่ขึ้นกล่อง 3 ได้ครั้งแรก = อิฐ 1 ก้อน (ตอบถูก 2 รอบติดกัน ห่างกันอย่างน้อย 3 วัน)',
        'เลือกแบบแปลนในหน้าแรก อิฐจะวางลงทีละก้อน สร้างเสร็จแล้วเลือกหลังต่อไปได้'], plans: true },
    { id: 'cards', img: [['cards', 'รายการการ์ด ค้นหา แก้ไข ลบ']], done: cards.length > 0, title: 'ดูและจัดการการ์ด', time: 'เมื่อไหร่ก็ได้', href: '#/cards', cta: 'ไปหน้าการ์ด',
      body: ['ค้นหา แก้ความหมาย ลบ หรือเพิ่มการ์ดเอง', 'ข้อมูลอยู่ในเบราว์เซอร์นี้เท่านั้น สำรองไฟล์ไว้เป็นระยะในหน้าตั้งค่า (ส่งออกไป Anki ได้ด้วย)'] },
  ];
}

const boxes = () => h('ol', { class: 'boxes', 'aria-label': 'ระยะทบทวนของแต่ละกล่อง' },
  Object.entries(INTERVALS).map(([box, days]) => h('li', {}, h('span', { class: 'px' }, `กล่อง ${box}`), h('span', {}, `ทบทวนทุก ${days} วัน`))));

const plans = () => h('table', { class: 'plans' },
  h('caption', { class: 'muted' }, 'เวลาโดยประมาณ ถ้าได้อิฐวันละ 5 ก้อน'),
  h('thead', {}, h('tr', {}, h('th', {}, 'แบบแปลน'), h('th', {}, 'อิฐ'), h('th', {}, 'ประมาณ'))),
  h('tbody', {}, BLUEPRINTS.map(b => h('tr', {}, h('td', {}, b.name), h('td', {}, `${b.size} ก้อน`), h('td', {}, `${Math.ceil(b.size / 5)} วัน`)))))

export function renderWelcome(ctx) {
  const steps = roadmap(ctx), done = steps.filter(s => s.done).length;
  const next = steps.find(s => !s.done);
  return h('section', { class: 'welcome' },
    h('div', { class: 'panel hero' },
      h('h1', {}, 'ยินดีต้อนรับสู่ ', h('span', { class: 'px logo' }, 'SubBricks')),
      h('p', {}, 'เก็บคำศัพท์จากคลิปและซีรีส์ที่คุณดูอยู่แล้ว ทบทวนวันละนิด คำที่จำได้จริงจะกลายเป็นอิฐ ค่อยๆ สร้างบ้านพิกเซลของคุณทีละก้อน'),
      h('p', { class: 'muted' }, 'ทำตามแผนด้านล่างทีละขั้น ไม่ต้องครบในวันเดียว ขั้นที่ทำแล้วจะมีเครื่องหมายถูก'),
      h('p', {}, h('b', {}, `ทำแล้ว ${done} จาก ${steps.length} ขั้น`)),
      h('div', { class: 'actions' },
        next ? h('a', { class: 'btn primary', href: next.href }, `ขั้นถัดไป: ${next.title}`) : h('a', { class: 'btn primary', href: '#/' }, 'ไปหน้าแรก'),
        h('a', { class: 'btn', href: '#/' }, 'ข้ามไปหน้าแรก'))),
    h('ol', { class: 'road' }, steps.map((s, i) => h('li', { class: s.done ? 'done' : '' },
      h('span', { class: 'num px', 'aria-hidden': 'true' }, s.done ? '✓' : String(i + 1)),
      h('div', { class: 'panel' },
        h('h2', {}, s.title, s.done && h('span', { class: 'sr' }, ' (ทำแล้ว)')),
        h('p', { class: 'muted' }, s.time),
        h('ul', { class: 'pts' }, s.body.map(b => h('li', {}, b))),
        h('div', { class: `shots n${s.img.length}` }, s.img.map(([f, alt]) => h('img', { src: `/welcome/${f}.jpg`, alt, loading: 'lazy' }))),
        s.boxes && boxes(), s.plans && plans(),
        h('a', { class: 'btn small', href: s.href }, s.cta))))),
    h('p', { class: 'muted' }, 'กลับมาดูหน้านี้ได้ทุกเมื่อจากหน้าแรกหรือหน้าตั้งค่า'));
}
