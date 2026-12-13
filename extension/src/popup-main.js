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
show();
chrome.storage.onChanged.addListener(show);
