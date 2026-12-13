// API endpoints, mounted on both the dev server (`npm run dev`) and the preview server (`npm start`). AI keys stay here, never in the browser bundle.
import { fetchTranscript } from 'youtube-transcript';
import { parseVideoId, normalizeLines } from '../src/youtube.js';
import { fillMeanings, ProviderError, POS } from './providers.js';

const MAX_WORDS = 50;
const MAX_BODY = 20_000;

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
    send(res, 200, { meanings: Object.fromEntries(items.map(i => [String(i.word).toLowerCase(), { meaning: i.meaning, pos: POS.includes(i.pos) && i.pos !== 'other' ? i.pos : '' }])) });
  } catch (e) {
    if (e instanceof ProviderError) return send(res, e.http, { error: e.code, message: e.message });
    send(res, 502, { error: 'ai_error', message: 'เรียก AI ไม่สำเร็จ พิมพ์ความหมายเองได้' });
  }
}

export function apiPlugin() {
  const mount = server => {
    server.middlewares.use('/api/transcript', (req, res) => transcript(req, res));
    server.middlewares.use('/api/meanings', (req, res) => {
      if (req.method !== 'POST') return send(res, 405, { error: 'method' });
      meanings(req, res);
    });
  };
  return { name: 'subbricks-api', configureServer: mount, configurePreviewServer: mount };
}
