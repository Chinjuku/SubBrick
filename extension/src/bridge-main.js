// Content script on localhost:5188 (bundled to dist/bridge.js)
import { createBridge } from './bridge.js';

const bridge = createBridge({ win: window, storage: chrome.storage.local, origin: location.origin });
addEventListener('message', e => bridge.onMessage(e));
chrome.storage.onChanged.addListener((changes, area) => area === 'local' && bridge.onStorage(changes));
