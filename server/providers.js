// AI providers for "fill meanings". One is picked from .env; each returns the raw JSON text of {items:[{word,meaning}]}.
// Failures throw ProviderError so api.js can map them to one JSON response shape.
import Anthropic from '@anthropic-ai/sdk';

export class ProviderError extends Error {
  constructor(http, code, message) { super(message); this.http = http; this.code = code; }
}

export const POS = ['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'pron.', 'interj.', 'other'];
const INSTRUCTION = 'You give short Thai meanings (1-6 Thai words) for English words, matching the sense used in the given sentence from a video transcript, plus the part of speech as used in that sentence. Return one item per input word, keeping the word exactly as given.';

const item = { type: 'object', properties: { word: { type: 'string' }, meaning: { type: 'string' }, pos: { type: 'string', enum: POS } }, required: ['word', 'meaning', 'pos'] };
const schema = extra => ({ type: 'object', properties: { items: { type: 'array', items: { ...item, ...extra } } }, required: ['items'], ...extra });

export const GEMINI_MODEL_DEFAULT = 'gemini-3.5-flash-lite'; // cheapest current model per ai.google.dev/gemini-api/docs/models

// AI_PROVIDER=claude|gemini forces one; otherwise Gemini only when it is the only key set, else Claude (which also accepts `ant auth login`).
export function pickProvider(env = process.env) {
  const forced = env.AI_PROVIDER?.toLowerCase();
  if (forced === 'gemini' || forced === 'claude') return forced;
  return env.GEMINI_API_KEY && !env.ANTHROPIC_API_KEY ? 'gemini' : 'claude';
}

async function claude(prompt) {
  let client;
  try { client = new Anthropic(); } catch { throw new ProviderError(503, 'no_key', 'ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY (ดู .env.example) พิมพ์ความหมายเองได้'); }
  try {
    const msg = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 4000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: schema({ additionalProperties: false }) } },
      system: INSTRUCTION,
      messages: [{ role: 'user', content: prompt }],
    });
    if (msg.stop_reason === 'refusal') throw new ProviderError(502, 'refused', 'Claude ไม่ตอบคำขอนี้ พิมพ์ความหมายเองได้');
    return { text: msg.content.find(b => b.type === 'text')?.text ?? '', truncated: msg.stop_reason === 'max_tokens' };
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new ProviderError(503, 'no_key', 'Claude API key ใช้ไม่ได้ พิมพ์ความหมายเองได้');
    if (e instanceof Anthropic.RateLimitError) throw new ProviderError(429, 'rate_limited', 'เรียก Claude ถี่เกินไป ลองใหม่อีกครั้ง');
    if (e instanceof Anthropic.APIError) throw new ProviderError(502, 'ai_error', `Claude ตอบกลับผิดพลาด (${e.status})`);
    // missing credentials surface as a non-HTTP SDK error before any request is sent
    throw new ProviderError(503, 'no_key', 'เรียก Claude ไม่ได้ (ยังไม่ได้ตั้งค่า key?) พิมพ์ความหมายเองได้');
  }
}

async function gemini(prompt, env = process.env, retryMs = 1500) {
  const key = env.GEMINI_API_KEY;
  if (!key) throw new ProviderError(503, 'no_key', 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY (ดู .env.example) พิมพ์ความหมายเองได้');
  const model = env.GEMINI_MODEL || GEMINI_MODEL_DEFAULT;
  let res;
  for (let attempt = 1; ; attempt++) {
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, // key in header, never in the URL
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${INSTRUCTION}\n\n${prompt}` }] }],
          generationConfig: { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: schema({}) } } },
        }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch {
      throw new ProviderError(502, 'ai_error', 'เรียก Gemini ไม่ได้ (เน็ตหรือหมดเวลา)');
    }
    // Gemini sometimes answers 500/503 when busy; a short retry usually clears it
    if ((res.status === 500 || res.status === 503) && attempt < 4) { await new Promise(r => setTimeout(r, retryMs * attempt)); continue; }
    break;
  }
  if (res.status === 429) throw new ProviderError(429, 'rate_limited', 'เรียก Gemini ถี่เกินไป ลองใหม่อีกครั้ง');
  if (res.status === 401 || res.status === 403 || res.status === 400) {
    const detail = await res.json().catch(() => ({}));
    if (/api key|permission|unauthenticated/i.test(JSON.stringify(detail))) throw new ProviderError(503, 'no_key', 'Gemini API key ใช้ไม่ได้ พิมพ์ความหมายเองได้');
    throw new ProviderError(502, 'ai_error', `Gemini ตอบกลับผิดพลาด (${res.status})`);
  }
  if (!res.ok) throw new ProviderError(502, 'ai_error', `Gemini ตอบกลับผิดพลาด (${res.status})`);
  const data = await res.json().catch(() => ({}));
  if (data.promptFeedback?.blockReason) throw new ProviderError(502, 'refused', 'Gemini ไม่ตอบคำขอนี้ พิมพ์ความหมายเองได้');
  const cand = data.candidates?.[0];
  return { text: (cand?.content?.parts ?? []).map(p => p.text ?? '').join(''), truncated: cand?.finishReason === 'MAX_TOKENS' };
}

export const fillMeanings = (prompt, env = process.env, retryMs) => (pickProvider(env) === 'gemini' ? gemini(prompt, env, retryMs) : claude(prompt));
