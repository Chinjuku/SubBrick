// Popup: server, last app hello and queue size; a test word to check the whole path once.
import { enqueue } from './bridge.js';

const $ = id => document.getElementById(id);
const store = chrome.storage.local;

async function show() {
  const { queue = [], helloAt } = await store.get(['queue', 'helloAt']);
  $('queue').textContent = String(queue.length);
  $('hello').textContent = helloAt ? new Date(helloAt).toLocaleString('th-TH') : 'ยังไม่เคยเชื่อมต่อ';
}

fetch('http://localhost:5188/api/health')
  .then(r => r.json()).then(d => { $('server').textContent = d.ok ? 'เชื่อมต่อได้' : 'ตอบผิดรูปแบบ'; })
  .catch(() => { $('server').textContent = 'ติดต่อไม่ได้ (รัน npm start หรือยัง?)'; });

$('test').onclick = async () => {
  await enqueue(store, { kind: 'save', word: 'brick', sentence: 'Every brick counts.', meaning: 'อิฐ ก้อนอิฐ', site: 'netflix', title: 'ทดสอบส่วนขยาย SubBricks', t: 0 });
  $('msg').textContent = 'ใส่คิวแล้ว เปิดหรือสลับไปที่แท็บ SubBricks เพื่อรับคำ';
  show();
};
// Thai line on by default; the overlay listens for the change
store.get('thaiLine').then(d => { $('thai').checked = d.thaiLine !== false; });
$('thai').onchange = () => store.set({ thaiLine: $('thai').checked });
store.get('forceEn').then(d => { $('english').checked = d.forceEn !== false; });
$('english').onchange = () => store.set({ forceEn: $('english').checked });

// save sample: the tab's overlay returns the sanitized subtitle HTML, saved to Downloads
$('sample').onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const r = await chrome.tabs.sendMessage(tab.id, { type: 'sample' }).catch(() => ({ error: 'หน้านี้ไม่ใช่หน้าดูวิดีโอที่ส่วนขยายรู้จัก' }));
  if (r.error) { $('msg').textContent = r.error; return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([r.value.text], { type: 'text/html' })), download: r.value.name });
  a.click();
  $('msg').textContent = `บันทึก ${r.value.name} แล้ว`;
};

show();
chrome.storage.onChanged.addListener(show);
