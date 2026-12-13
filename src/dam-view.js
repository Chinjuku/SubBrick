import { POSES, toSvg, react as _react } from './dam.js';

const CSS = `.dam-bob{animation:dam-bob 1.2s steps(2) infinite}
@keyframes dam-bob{0%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@media (prefers-reduced-motion:reduce){.dam-bob{animation:none}}
.dam-wrap{display:flex;align-items:flex-start;gap:12px}`;

export function mountDam(el, { scale = 2 } = {}) {
  if (!document.getElementById('dam-style')) {
    const st = document.createElement('style');
    st.id = 'dam-style';
    st.textContent = CSS;
    document.head.append(st);
  }
  el.textContent = '';
  const wrap = Object.assign(document.createElement('div'), { className: 'dam-wrap' });
  const sprite = Object.assign(document.createElement('div'), { className: 'dam-bob' });
  const bubble = Object.assign(document.createElement('div'), { className: 'bubble' });
  const live = document.createElement('span');
  live.setAttribute('aria-live', 'polite');
  const link = document.createElement('a');
  bubble.append(live, link);
  wrap.append(sprite, bubble);
  el.append(wrap);

  let resting = 'idle', timer;
  const draw = pose => { sprite.innerHTML = toSvg(POSES[pose] || POSES.idle, scale); };
  draw('idle');

  return {
    say({ pose = 'idle', text = '', href } = {}) {
      clearTimeout(timer);
      resting = pose;
      draw(pose);
      live.textContent = text;
      link.hidden = !href;
      if (href) { link.href = href; link.textContent = 'ไปเลย'; }
      bubble.hidden = !text;
    },
    react(event) {
      clearTimeout(timer);
      draw(_react(event));
      timer = setTimeout(() => draw(resting), 1200);
    },
  };
}
