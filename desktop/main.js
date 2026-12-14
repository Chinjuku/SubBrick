// SubBricks desktop app (Electron). It runs the local server on localhost:5188 and opens the app in a window.
// The window is Google Chrome in app mode when Chrome is installed: same cards as Chrome at localhost:5188,
// the SubBricks extension, the on-device translator and Google voices all keep working.
// Without Chrome it falls back to an Electron window (no extension, no on-device translator).
import { app, BrowserWindow, Menu, Tray, nativeImage, shell, dialog } from 'electron';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { startServer, PORT } from '../server/standalone.js';

const URL_APP = `http://localhost:${PORT}/`;
const root = join(app.getAppPath(), 'dist');
const icon = nativeImage.createFromPath(join(root, 'icons', 'icon-512.png'));
let tray = null;

if (!app.requestSingleInstanceLock()) app.quit();

// --- AI keys: a .env file in the app's own data folder, read here, never sent to the window ---
const envFile = () => join(app.getPath('userData'), '.env');
const ENV_TEMPLATE = `# SubBricks: ใส่ key อย่างใดอย่างหนึ่ง (ไม่ใส่ก็ใช้ได้ แอปจะใช้ตัวแปลในเครื่องของ Chrome)
# แก้เสร็จแล้วบันทึกไฟล์ แล้วกด "โหลด key ใหม่" ที่ไอคอน SubBricks
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=
AI_PROVIDER=
`;
const KEYS = /^(ANTHROPIC_|GEMINI_|AI_)/;
function loadEnv() {
  if (!existsSync(envFile())) return 0;
  let n = 0;
  for (const line of readFileSync(envFile(), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || !KEYS.test(m[1])) continue;
    const v = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (v) { process.env[m[1]] = v; n++; } else delete process.env[m[1]];
  }
  return n;
}
function editKeys() {
  if (!existsSync(envFile())) writeFileSync(envFile(), ENV_TEMPLATE);
  shell.openPath(envFile());
}

// --- opening the window ---
function findChrome() {
  const local = process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local');
  const candidates = {
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', join(homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome')],
    win32: [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], local].filter(Boolean).map(d => join(d, 'Google', 'Chrome', 'Application', 'chrome.exe')),
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome'],
  }[process.platform] || [];
  return candidates.find(p => existsSync(p)) || null;
}

let win = null;
function openElectronWindow() {
  if (win && !win.isDestroyed()) return win.focus();
  win = new BrowserWindow({ width: 1280, height: 860, icon, title: 'SubBricks', autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true } });
  win.loadURL(URL_APP);
  // links to other sites (YouTube, help pages) open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

function openApp() {
  const chrome = findChrome();
  if (!chrome) return openElectronWindow();
  spawn(chrome, [`--app=${URL_APP}`], { detached: true, stdio: 'ignore' }).unref();
}

function buildTray() {
  const small = icon.resize({ width: process.platform === 'darwin' ? 18 : 16 });
  tray = new Tray(small);
  tray.setToolTip('SubBricks');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'เปิด SubBricks', click: openApp },
    { label: 'เปิดในหน้าต่างของแอปเอง (ไม่มีส่วนขยาย)', click: openElectronWindow },
    { type: 'separator' },
    { label: 'ใส่ AI key (ไม่ใส่ก็ได้)', click: editKeys },
    { label: 'โหลด key ใหม่', click: () => dialog.showMessageBox({ message: `โหลด key แล้ว ${loadEnv()} ค่า` }) },
    { type: 'separator' },
    { label: 'ปิด SubBricks', click: () => app.quit() },
  ]));
}

app.on('second-instance', openApp);
app.on('activate', openApp); // click on the Dock icon
app.on('window-all-closed', () => {}); // keep the server running until "ปิด SubBricks"

app.whenReady().then(async () => {
  if (process.platform === 'darwin') app.dock.setIcon(icon);
  loadEnv();
  try {
    await startServer(root);
  } catch (e) {
    // port taken: fine when it is SubBricks already (npm start), otherwise tell the user
    const ok = await fetch(`${URL_APP}api/health`).then(r => r.ok).catch(() => false);
    if (!ok) {
      await dialog.showMessageBox({ type: 'error', message: `เปิด SubBricks ไม่ได้: พอร์ต ${PORT} ถูกโปรแกรมอื่นใช้อยู่`, detail: 'ปิดโปรแกรมที่ใช้พอร์ตนี้ แล้วเปิด SubBricks ใหม่' });
      return app.quit();
    }
  }
  buildTray();
  openApp();
});
