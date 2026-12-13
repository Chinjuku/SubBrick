// "Save sample": only the subtitle subtree, with tag names and class/style/data-* kept, so it can become a test fixture.
const keep = name => name === 'class' || name === 'style' || name.startsWith('data-');

export function sanitize(node, doc) {
  if (node.nodeType === 3) return doc.createTextNode(node.textContent);
  if (node.nodeType !== 1 || ['SCRIPT', 'STYLE'].includes(node.tagName)) return null;
  const el = doc.createElement(node.tagName.toLowerCase());
  for (const a of node.attributes) if (keep(a.name)) el.setAttribute(a.name, a.value);
  for (const c of node.childNodes) { const k = sanitize(c, doc); if (k) el.append(k); }
  return el;
}

export function sampleFile({ site, url, title, html, now = new Date() }) {
  const u = new URL(url);
  const stamp = now.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const meta = { site, path: u.origin + u.pathname, title, capturedAt: now.toISOString() };
  return { name: `subbricks-sample-${site}-${stamp}.html`, text: `<!-- ${JSON.stringify(meta).replace(/--/g, '- -')} -->\n${html}\n` };
}
