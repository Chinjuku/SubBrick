// Caption text of the given elements, one entry per on-screen line (split at <br> and between elements).
export const lines = els => els.flatMap(el => {
  let s = '';
  const walk = n => { if (n.nodeType === 3) s += n.textContent; else if (n.nodeName === 'BR') s += '\n'; else n.childNodes.forEach(walk); };
  walk(el);
  return s.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
});
