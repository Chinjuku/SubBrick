// Usage: node scripts/make-variants.mjs path/to/varcon.txt
import { readFileSync, writeFileSync } from 'node:fs';

const common = new Set(readFileSync('src/data/common10000.txt', 'utf8').split(/\r?\n/).map((w) => w.trim().toLowerCase()));
const pairs = new Map(); // word -> {region, other}
const bad = new Set(); // words with conflicting or ambiguous mappings
// Words whose US form is also everyday UK English (or a different word), plus fragments from VarCon's
// ae/oe ligature lines: tagging them would mislabel. Forms shorter than 4 letters are skipped too.
const SKIP = new Set('check checked checking checks tire tires story stories prize prizes learned among dependent flier meter meters eric ferd niger noter perv sake mats'.split(' '));

for (const raw of readFileSync(process.argv[2], 'utf8').split(/\r?\n/)) {
  if (!raw || raw.startsWith('#')) continue;
  const parts = raw.split('|')[0].split(' / ').map((p) => {
    const [tags, word] = p.split(': ');
    return { tags: tags.trim().split(/\s+/), word: word.trim() };
  });
  // a word spelled the same in A and B on a multi-part line is shared (license, practice, program): drop it
  if (parts.length > 1) for (const p of parts) if (p.tags.includes('A') && p.tags.includes('B')) bad.add(p.word);
  const us = parts.find((p) => p.tags.includes('A') && !p.tags.includes('B'));
  const uk = parts.find((p) => p.tags.includes('B') && !p.tags.includes('A'));
  if (!us || !uk) continue;
  const a = us.word, b = uk.word;
  if (a !== a.toLowerCase() || b !== b.toLowerCase() || /\s/.test(a + b)) continue;
  if (!common.has(a) && !common.has(b)) continue;
  if (SKIP.has(a) || SKIP.has(b) || a.length < 4 || b.length < 4) continue;
  for (const [w, region, other] of [[a, 'us', b], [b, 'uk', a]]) {
    const old = pairs.get(w);
    if (old && (old.region !== region || old.other !== other)) bad.add(w);
    pairs.set(w, { region, other });
  }
}
for (const w of bad) { const o = pairs.get(w); pairs.delete(w); if (o) pairs.delete(o.other); }
for (const [w, { other }] of pairs) if (pairs.get(other)?.other !== w) pairs.delete(w); // keep only symmetric pairs
const out = Object.fromEntries([...pairs].sort(([x], [y]) => (x < y ? -1 : 1)));
writeFileSync('src/data/us-uk-spelling.json', JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length / 2, 'pairs,', Object.keys(out).length, 'entries');
