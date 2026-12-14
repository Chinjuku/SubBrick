// Popup: server (and its address), last app hello, queue size and the two switches.
import { DEFAULT_SERVER, getServer, normalizeServer } from './server.js';

const $ = id => document.getElementById(id);
const store = chrome.storage.local;

async function show() {
  const { queue = [], helloAt } = await store.get(['queue', 'helloAt']);
  $('queue').textContent = String(queue.length);
  $('hello').textContent = helloAt ? new Date(helloAt).toLocaleString('th-TH') : 'ยังไม่เคยเชื่อมต่อ';
}

function check(server) {
  $('server-url').textContent = server.replace(/^https?:\/\//, '');
  $('server').textContent = 'กำลังเช็ก…';
  fetch(server + '/api/health')
    .then(r => r.json()).then(d => { $('server').textContent = d.ok ? 'เชื่อมต่อได้' : 'ตอบผิดรูปแบบ'; })
    .catch(() => { $('server').textContent = server === DEFAULT_SERVER ? 'ติดต่อไม่ได้ (รัน npm start หรือยัง?)' : 'ติดต่อไม่ได้'; });
}

// the app page on that server needs the bridge too, so saved words reach it
async function useServer(server) {
  await chrome.scripting.unregisterContentScripts({ ids: ['bridge-custom'] }).catch(() => {});
  if (server !== DEFAULT_SERVER) {
    await chrome.scripting.registerContentScripts([{ id: 'bridge-custom', matches: [server + '/*'], js: ['bridge.js'], runAt: 'document_start' }]);
  }
  await store.set({ server });
  $('server-input').value = server;
  check(server);
}

getServer(store).then(s => { $('server-input').value = s; check(s); });
$('server-form').onsubmit = async e => {
  e.preventDefault();
  const server = normalizeServer($('server-input').value);
  if (!server) { $('server-note').textContent = 'ใช้ https:// หรือ http://localhost เท่านั้น'; return; }
  // https servers need Chrome's permission once (asked here, inside the click)
  if (server !== DEFAULT_SERVER && !server.startsWith('http://') && !(await chrome.permissions.request({ origins: [server + '/*'] }))) {
    $('server-note').textContent = 'ไม่ได้อนุญาต เลยยังใช้เซิร์ฟเวอร์เดิม';
    return;
  }
  await useServer(server);
  $('server-note').textContent = 'บันทึกแล้ว รีเฟรชหน้าแอปและหน้าวิดีโอที่เปิดอยู่หนึ่งครั้ง';
};
$('server-reset').onclick = async () => { await useServer(DEFAULT_SERVER); $('server-note').textContent = 'กลับไปใช้ localhost แล้ว'; };

// Thai line on by default; the overlay listens for the change
store.get('thaiLine').then(d => { $('thai').checked = d.thaiLine !== false; });
$('thai').onchange = () => store.set({ thaiLine: $('thai').checked });
store.get('forceEn').then(d => { $('english').checked = d.forceEn !== false; });
$('english').onchange = () => store.set({ forceEn: $('english').checked });

show();
chrome.storage.onChanged.addListener(show);
