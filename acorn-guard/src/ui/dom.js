import { icon } from './icons.js';
import { compact } from '../data/units.js';

export function el(tag,cls,text) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(text != null) node.textContent=text;
  return node;
}
export function art(name) {
  const wrap=el('span','ag-art');
  wrap.innerHTML=icon(name);
  return wrap;
}
export function cachedArt() {
  const nodes=Object.create(null);
  return name=>nodes[name]??=art(name);
}
export function button(label, click, cls='') {
  const n=el('button',cls,label);
  n.type='button';
  n.addEventListener('click',click);
  return n;
}
// 3.3.0 crisp presses (style.css `.ag-pressed`): when a finger or the mouse lets go of an enabled button, it springs once (a squash past its size
// and back). One listener on the root for every button, no per-button state; the class comes off when the animation ends.
export function pressFeedback(root) {
  root.addEventListener('pointerup', e => {
    const b = e.target instanceof Element ? e.target.closest('button') : null;
    if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    b.classList.remove('ag-pressed');
    requestAnimationFrame(() => b.classList.add('ag-pressed'));
  });
  root.addEventListener('animationend', e => { if (e.animationName === 'ag-press') e.target.classList.remove('ag-pressed'); });
}
export function label(node, text) {
  if(node._agText !== text) {
    node._agText=text;
    node.textContent=text;
  }
}
export function visible(node,on) { if (node.hidden === !!on) node.hidden=!on; }
export function flag(node,cls,on) {
  if(node.classList.contains(cls) !== !!on) node.classList.toggle(cls,!!on);
}
export function bar(node, fraction) {
  const v=Math.round(Math.max(0,Math.min(1,fraction || 0))*100);
  if(node._agFill !== v) {
    node._agFill=v;
    node.style.transform='scaleX('+v/100+')';
  }
}
export function meter() {
  const n=el('span','ag-meter');
  n.append(el('i'));
  return n;
}
export const decimal = digits=>Intl.NumberFormat('ko-KR',{maximumFractionDigits:digits}).format;
export const number = decimal(0);
// The key that does the same as a button, in brackets; nothing on a screen without one.
export const keyHint = key=>globalThis.matchMedia?.('(hover:none)').matches ? '' : '('+key+')';
// A count of health or damage: 10,000 and more in Korean units ('1.2만', '15억'), less as the sheet writes it ('9,999'). Acorn amounts use `number`.
export const big = value=>compact(value,number);
// A line of joined phrases ('1분 예상 피해 25.4 · 덫 3개까지 · 퐁 0.6초') never breaks before ' · ' or a number, nor inside
// brackets: no line starts with a lone dot or splits '퐁 0.6초' or '(밟을 때)' (v2.1 review, the leaf trap's cards at
// 320 px). Other spaces wrap as before.
export const keepTogether = text => String(text ?? '').replace(/\([^)]*\)/g, m => m.replace(/ /g, '\u00a0'))
  .replace(/ (?=· |[\d+])/g, '\u00a0');
