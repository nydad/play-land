import { icon } from './icons.js';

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
export function button(label, click, cls='') {
  const n=el('button',cls,label);
  n.type='button';
  n.addEventListener('click',click);
  return n;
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
export const number = Intl.NumberFormat('ko-KR',{maximumFractionDigits:0}).format;
