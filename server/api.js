// API endpoints, mounted on both the dev server (`npm run dev`) and the preview server (`npm start`). AI keys stay here, never in the browser bundle.
import { fetchTranscript } from 'youtube-transcript';
import { parseVideoId, normalizeLines } from '../src/youtube.js';
import { fillMeanings, translateLines, judgeAnswers, ProviderError, POS } from './providers.js';

const MAX_WORDS = 50;
const MAX_BODY = 20_000;
const MAX_LINES = 40;
const MAX_LINE = 300;

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
};

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > MAX_BODY) throw new Error('too_large');
  }
  return JSON.parse(body);
}

async function videoTitle(id) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
    if (r.ok) return (await r.json()).title || id;
  } catch {}
  return id;
}

export async function transcript(req, res) {
  const id = parseVideoId(new URL(req.url, 'http://x').searchParams.get('url') || '');
  if (!id) return send(res, 400, { error: 'bad_url', message: 'ลิงก์ YouTube ไม่ถูกต้อง' });
  try {
    const [raw, title] = await Promise.all([fetchTranscript(id, { lang: 'en' }), videoTitle(id)]);
    const lines = normalizeLines(raw);
    if (!lines.length) return send(res, 404, { error: 'no_transcript', message: 'คลิปนี้ไม่มีซับภาษาอังกฤษ' });
    send(res, 200, { id, title, lines });
  } catch (e) {
    // youtube-transcript errors: disabled captions, no English track, unavailable video, rate limit
    send(res, 502, { error: 'transcript_failed', message: 'ดึงซับไม่ได้ (คลิปอาจปิดซับ ไม่มีซับอังกฤษ หรือ YouTube บล็อกชั่วคราว)', detail: e.constructor?.name });
  }
}

export async function meanings(req, res) {
  // JSON-only forces a CORS preflight, so other sites can't spend the key via a simple form/text POST
  if (!String(req.headers['content-type']).startsWith('application/json')) return send(res, 415, { error: 'json_only' });
  let words;
  try {
    words = (await readJson(req)).words;
  } catch {
    return send(res, 400, { error: 'bad_body' });
  }
  if (!Array.isArray(words) || !words.length || words.length > MAX_WORDS
      || !words.every(w => typeof w?.word === 'string' && typeof w?.sentence === 'string')) {
    return send(res, 400, { error: 'bad_words', message: `ส่งคำได้ 1-${MAX_WORDS} คำ` });
  }

  const list = words.map(w => `- ${w.word.slice(0, 40)} | ${w.sentence.slice(0, 300)}`).join('\n');
  try {
    const { text, truncated } = await fillMeanings(`word | sentence\n${list}`);
    let items;
    try {
      items = JSON.parse(text).items ?? [];
    } catch {
      return send(res, 502, { error: 'bad_reply', message: `AI ตอบไม่ครบ${truncated ? ' (ยาวเกินกำหนด)' : ''} ลองติ๊กน้อยลงแล้วลองใหม่` });
    }
    // pos 'other' (or anything unexpected) is dropped so the card just shows no tag
    send(res, 200, { meanings: Object.fromEntries(items.map(i => [String(i.word).toLowerCase(), {
      meaning: i.meaning,
      pos: POS.includes(i.pos) && i.pos !== 'other' ? i.pos : '',
      ...(['us', 'uk'].includes(i.region) && typeof i.other === 'string' && i.other ? { region: i.region, other: i.other } : {}),
    }])) });
  } catch (e) {
    if (e instanceof ProviderError) return send(res, e.http, { error: e.code, message: e.message });
    send(res, 502, { error: 'ai_error', message: 'เรียก AI ไม่สำเร็จ พิมพ์ความหมายเองได้' });
  }
}

export async function translations(req, res, translate = translateLines) {
  if (!String(req.headers['content-type']).startsWith('application/json')) return send(res, 415, { error: 'json_only' });
  let lines;
  try {
    lines = (await readJson(req)).lines;
  } catch {
    return send(res, 400, { error: 'bad_body' });
  }
  if (!Array.isArray(lines) || !lines.length || lines.length > MAX_LINES || !lines.every(l => typeof l === 'string' && l.length <= MAX_LINE)) {
    return send(res, 400, { error: 'bad_lines', message: `ส่งได้ 1-${MAX_LINES} บรรทัด บรรทัดละไม่เกิน ${MAX_LINE} ตัวอักษร` });
  }
  try {
    const { text } = await translate(lines);
    let th;
    try { th = JSON.parse(text).th; } catch {}
    if (!Array.isArray(th) || th.length !== lines.length || !th.every(t => typeof t === 'string')) {
      return send(res, 502, { error: 'bad_reply', message: 'AI แปลไม่ครบ ลองใหม่อีกครั้ง' });
    }
    send(res, 200, { th });
  } catch (e) {
    if (e instanceof ProviderError) return send(res, e.http, { error: e.code, message: e.message });
    send(res, 502, { error: 'ai_error', message: 'เรียก AI ไม่สำเร็จ ลองใหม่อีกครั้ง' });
  }
}

// level test: does the typed Thai answer mean the English word? {items:[{word, answer}]} -> {ok: {word: bool}}
export async function judge(req, res, ask = judgeAnswers) {
  if (!String(req.headers['content-type']).startsWith('application/json')) return send(res, 415, { error: 'json_only' });
  let items;
  try {
    items = (await readJson(req)).items;
  } catch {
    return send(res, 400, { error: 'bad_body' });
  }
  if (!Array.isArray(items) || !items.length || items.length > MAX_WORDS
      || !items.every(i => typeof i?.word === 'string' && i.word.length <= 40 && typeof i?.answer === 'string' && i.answer.length <= 100)) {
    return send(res, 400, { error: 'bad_items', message: `ส่งได้ 1-${MAX_WORDS} คำ` });
  }
  try {
    const { text } = await ask(items);
    let out;
    try { out = JSON.parse(text).items; } catch {}
    if (!Array.isArray(out)) return send(res, 502, { error: 'bad_reply', message: 'AI ตรวจคำตอบไม่ครบ' });
    const asked = new Set(items.map(i => i.word.toLowerCase()));
    send(res, 200, { ok: Object.fromEntries(out.filter(o => asked.has(String(o.word).toLowerCase()) && typeof o.ok === 'boolean').map(o => [String(o.word).toLowerCase(), o.ok])) });
  } catch (e) {
    if (e instanceof ProviderError) return send(res, e.http, { error: e.code, message: e.message });
    send(res, 502, { error: 'ai_error', message: 'เรียก AI ไม่สำเร็จ' });
  }
}

// the app's own address; a deployed server sets APP_ORIGIN (e.g. https://subbricks.example)
const ALLOWED_ORIGIN = process.env.APP_ORIGIN || 'http://localhost:5188';

// one entry for every /api/* route; `translate` is a test seam for the AI call
export function handle(req, res, translate) {
  const origin = req.headers.origin;
  if (origin && origin !== ALLOWED_ORIGIN && !origin.startsWith('chrome-extension://')) {
    return send(res, 403, { error: 'origin', message: 'ไม่อนุญาตให้เรียก API จากเว็บนี้' });
  }
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/transcript') return transcript(req, res);
  const method = (handler, m) => (req.method === m ? handler() : send(res, 405, { error: 'method' }));
  if (pathname === '/api/health') return method(() => send(res, 200, { ok: true }), 'GET');
  if (pathname === '/api/meanings') return method(() => meanings(req, res), 'POST');
  if (pathname === '/api/translations') return method(() => translations(req, res, translate), 'POST');
  if (pathname === '/api/judge') return method(() => judge(req, res), 'POST');
  send(res, 404, { error: 'not_found' });
}

export function apiPlugin() {
  const mount = server => {
    server.middlewares.use((req, res, next) => (req.url.startsWith('/api/') ? handle(req, res) : next()));
  };
  return { name: 'subbricks-api', configureServer: mount, configurePreviewServer: mount };
}
