// Tiny element builder; text always goes in via textContent (no innerHTML with user data)
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c);
  return el;
}

// replaceChildren prints `false`/`undefined` as text, so empty slots (a && b) must be dropped first
export const fill = (el, ...children) => el.replaceChildren(...children.flat().filter(c => c != null && c !== false));
