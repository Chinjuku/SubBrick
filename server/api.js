// Dev-server endpoints (run inside `npm run dev` only). The Claude key stays here, never in the browser bundle.
import Anthropic from '@anthropic-ai/sdk';
import { fetchTranscript } from 'youtube-transcript';
import { parseVideoId, normalizeLines } from '../src/youtube.js';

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

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { word: { type: 'string' }, meaning: { type: 'string' } },
        required: ['word', 'meaning'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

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
  let client;
  try {
    client = new Anthropic();
  } catch {
    return send(res, 503, { error: 'no_key', message: 'ยังไม่ได้ตั้งค่า Claude API key (ดู .env.example) พิมพ์ความหมายเองได้' });
  }
  try {
    const msg = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 4000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: 'You give short Thai meanings (1-6 Thai words) for English words, matching the sense used in the given sentence from a video transcript. Return one item per input word, keeping the word exactly as given.',
      messages: [{ role: 'user', content: `word | sentence\n${list}` }],
    });
    if (msg.stop_reason === 'refusal') return send(res, 502, { error: 'refused', message: 'Claude ไม่ตอบคำขอนี้ พิมพ์ความหมายเองได้' });
    let items;
    try {
      items = JSON.parse(msg.content.find(b => b.type === 'text')?.text ?? '').items ?? [];
    } catch {
      return send(res, 502, { error: 'bad_reply', message: `Claude ตอบไม่ครบ (${msg.stop_reason}) ลองติ๊กน้อยลงแล้วลองใหม่` });
    }
    send(res, 200, { meanings: Object.fromEntries(items.map(i => [i.word.toLowerCase(), i.meaning])) });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      return send(res, 503, { error: 'no_key', message: 'Claude API key ใช้ไม่ได้ พิมพ์ความหมายเองได้' });
    }
    if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'rate_limited', message: 'เรียก Claude ถี่เกินไป ลองใหม่อีกครั้ง' });
    if (e instanceof Anthropic.APIError) return send(res, 502, { error: 'claude_error', message: `Claude ตอบกลับผิดพลาด (${e.status})` });
    // missing credentials surface as a non-HTTP SDK error before any request is sent
    send(res, 503, { error: 'no_key', message: 'เรียก Claude ไม่ได้ (ยังไม่ได้ตั้งค่า key?) พิมพ์ความหมายเองได้' });
  }
}

export function apiPlugin() {
  return {
    name: 'flashcards-api',
    configureServer(server) {
      server.middlewares.use('/api/transcript', (req, res) => transcript(req, res));
      server.middlewares.use('/api/meanings', (req, res) => {
        if (req.method !== 'POST') return send(res, 405, { error: 'method' });
        meanings(req, res);
      });
    },
  };
}
