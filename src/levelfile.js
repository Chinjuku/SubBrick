// Level test result as a file: kept by the learner, imported back later to restore the result (own format, not the full backup).
import { cleanLevel } from './store.js';

const KIND = 'level-test';
const KINDS = ['typed', 'unknown', 'skip'];

// level: {vocab, levels}; answers: the test's answers (optional, kept so the file is a record of the run)
export function levelExport(level, answers = [], day = '') {
  const clean = cleanLevel(level);
  if (!clean) throw new Error('ยังไม่มีผลทดสอบให้ส่งออก');
  return JSON.stringify({
    app: 'subbricks', kind: KIND, version: 1, exportedAt: day, level: clean,
    answers: answers.filter(a => a && typeof a.word === 'string' && KINDS.includes(a.kind)).map(a => ({
      word: a.word, band: a.band ?? null, fake: !!a.fake, kind: a.kind,
      ...(typeof a.answer === 'string' && { answer: a.answer.slice(0, 100) }),
      ...(typeof a.ok === 'boolean' && { ok: a.ok }),
    })),
  }, null, 2);
}

// -> { level, answers, exportedAt }; throws a Thai message for anything that is not a level-test file
export function parseLevelFile(text) {
  if (String(text).length > 1_000_000) throw new Error('ไฟล์ใหญ่เกินไป');
  let b;
  try { b = JSON.parse(text); } catch { throw new Error('ไฟล์นี้ไม่ใช่ JSON'); }
  if (b?.app !== 'subbricks' || b.kind !== KIND) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์ผลทดสอบระดับของ SubBricks');
  const level = cleanLevel(b.level);
  if (!level || level.vocab < 0 || level.vocab > 10_000) throw new Error('ผลทดสอบในไฟล์ไม่ถูกต้อง');
  const answers = Array.isArray(b.answers) ? b.answers.filter(a => a && typeof a.word === 'string' && KINDS.includes(a.kind)) : [];
  return { level, answers, exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : '' };
}

export function downloadText(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
