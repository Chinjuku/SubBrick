// Popup: server, last app hello, queue size and the two switches.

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

// Thai line on by default; the overlay listens for the change
store.get('thaiLine').then(d => { $('thai').checked = d.thaiLine !== false; });
$('thai').onchange = () => store.set({ thaiLine: $('thai').checked });
store.get('forceEn').then(d => { $('english').checked = d.forceEn !== false; });
$('english').onchange = () => store.set({ forceEn: $('english').checked });

show();
chrome.storage.onChanged.addListener(show);
