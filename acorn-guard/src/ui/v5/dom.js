// Small DOM helpers of the v5 screens on top of ui/dom.js: h() builds a node from a tag with classes and its children.
import { label, visible, flag } from '../dom.js';
export { label, visible, flag };
export function h(tag, cls = '', ...kids) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (tag === 'button') node.type = 'button';
  for (const k of kids) if (k != null && k !== false) node.append(k);
  return node;
}
// Trusted drawings only (glyphs.js, icons.js, form-icons.js).
export function pic(markup, cls = '') { const n = h('span', 'v-pic' + (cls ? ' ' + cls : '')); n.innerHTML = markup; n.setAttribute('aria-hidden', 'true'); return n; }
export function press(node, fn) { node.addEventListener('click', fn); return node; }
export const won = n => Math.round(n).toLocaleString('ko-KR');
// A key that changes only when what a node shows changes: rebuild(node, key, make) skips the work otherwise.
export function rebuild(node, key, make) {
  if (node._vKey === key) return false;
  node._vKey = key; node.replaceChildren(...[make()].flat().filter(k => k != null && k !== false)); return true;
}
