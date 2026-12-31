// 5.2.0 공방 (docs/V5-GROWTH.md §2): the yard above, the four shelves below. What is made stands on its shelf in full light, the next one wears its price,
// the rest are shapes in the dark. One tap makes it: the thing comes up big, then goes where it belongs - on the leader, to the barn, or back to its shelf.
// The rules and the save are growth.js; here is the drawing and the moment. screens.js opens it and owns the way back.
import { h, pic, press, flag, label } from './dom.js';
import { glyph } from './glyphs.js';
import { itemArt, coneArt, wornArt, barnArt } from './shop-art.js';
import { SHOP, BARN_GOT } from './text.js';
import { BARN_STEPS, SHOP_ITEMS } from '../../data/v5/shop.js';
import { BUZZ } from '../haptics.js';

// How long the thing stands big before it goes (ms), how long it flies.
export const SHOW = 1050, FLY = 460;
const ICON = { wear: 'crown', book: 'book', tool: 'up', barn: 'barn' };
// The thing a shelf talks about when nobody has touched it: the next one, else the last.
export const talkOf = (shelf, picked = null) => shelf.items.find(i => i.id === picked) ?? shelf.items.find(i => i.state === 'next') ?? shelf.items.at(-1);
export const cones = (n, cls = '') => { const b = h('b', '', String(n)), box = h('span', 'v-cones ' + cls, pic(coneArt), b); box._n = b; box.setAttribute('role', 'img'); box.setAttribute('aria-label', SHOP.cone + ' ' + n); return box; };
// A number that rolls to its value; still: at once.
export function roll(node, from, to, ms = 700, still = false, wait = 0) {
  clearTimeout(node._late); cancelAnimationFrame(node._roll); if (still || from === to) { node.textContent = String(to); return; }
  node.textContent = String(from);
  node._late = setTimeout(() => { const t0 = performance.now(); const step = now => { const k = Math.min(1, (now - t0) / ms); node.textContent = String(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1 && node.isConnected) node._roll = requestAnimationFrame(step); }; step(t0); }, wait);
}

export function makeWorkshop({ growth, buzz = () => {}, sound = () => {}, still = () => false, onChange = () => {} }) {
  const purse = cones(growth.cones, 'purse'), picked = {};
  const home = h('span', 'v-yard-barn'), hero = h('span', 'v-yard-hero'), note = h('p', 'v-yard-note'), bar = h('span', 'v-yard-bar'), yard = h('section', 'v-yard', h('i', 'v-yard-glow'), home, hero, h('div', 'v-yard-foot', note, bar)), racks = h('div', 'v-racks');
  const node = h('div', 'v-workshop', yard, racks), rows = new Map(); let had = growth.cones, step = -1, worn = null, busy = null;

  function draw(quiet = false) {
    const list = growth.shelves(), made = growth.made.length, now = growth.barn, dressed = growth.worn;
    roll(purse._n, had, growth.cones, 520, quiet || still()); had = growth.cones; purse.setAttribute('aria-label', SHOP.cone + ' ' + had);
    if (step !== now) { if (step >= 0) bump(home); step = now; home.innerHTML = barnArt(now); }
    if (worn !== dressed.join()) { if (worn !== null) bump(hero); worn = dressed.join(); hero.innerHTML = wornArt(dressed); }
    const next = BARN_STEPS.find(at => at > made); note.textContent = next ? SHOP.grow(next - made) : SHOP.full;
    bar.replaceChildren(...Array.from({ length: BARN_STEPS.at(-1) }, (_, i) => h('i', (i < made ? 'on' : '') + (BARN_STEPS.includes(i + 1) ? ' mark' : ''))));
    for (const shelf of list) rack(shelf);
    onChange();
  }
  const bump = n => { n.classList.remove('v-bump'); void n.offsetWidth; n.classList.add('v-bump'); };
  function rack(shelf) {
    let r = rows.get(shelf.id);
    if (!r) { const things = h('div', 'v-things'), tell = h('div', 'v-tell-thing'), count = h('small'), box = h('section', 'v-rack', things, h('div', 'v-plank', pic(glyph(ICON[shelf.id])), h('h3', '', shelf.name), shelf.id === 'wear' && h('em', '', SHOP.two), count), tell); box.dataset.shelf = shelf.id; box.setAttribute('aria-label', shelf.name); r = { box, things, tell, count }; rows.set(shelf.id, r); racks.append(box); }
    const talk = talkOf(shelf, picked[shelf.id]), focus = r.things.contains(document.activeElement) ? document.activeElement.dataset.thing : null;
    label(r.count, shelf.items.filter(i => i.state === 'made').length + '/' + shelf.items.length);
    r.things.replaceChildren(...shelf.items.map(i => {
      const b = press(h('button', 'v-thing ' + i.state + (i.ok ? ' can' : '') + (i.worn ? ' worn' : '') + (i === talk ? ' sel' : ''), pic(itemArt(i.id)), i.state === 'next' && h('span', 'v-tagged', pic(coneArt), h('b', '', String(i.cost))), i.worn && pic(glyph('check'), 'v-worn')), () => { if (busy) return; picked[shelf.id] = i.id; rack(growth.shelves().find(s => s.id === shelf.id)); });
      b.dataset.thing = i.id; b.setAttribute('aria-pressed', String(i === talk)); b.setAttribute('aria-label', [i.name, i.worn ? SHOP.worn : i.state === 'made' ? SHOP.done : i.state === 'next' ? SHOP.cone + ' ' + i.cost : SHOP.later].join('. ')); return b;
    }));
    if (focus) r.things.querySelector('[data-thing="' + focus + '"]')?.focus({ preventScroll: true });
    r.tell.replaceChildren(h('div', 'v-tell-in', h('b', 'v-name', talk.name), h('p', '', talk.text)), act(talk)); flag(r.box, 'can', shelf.items.some(i => i.ok));
  }
  function act(i) {
    if (i.state === 'later') return h('span', 'v-shop-word', pic(glyph('lock')));
    if (i.state === 'made') { if (!i.wearable) return h('span', 'v-shop-word on', pic(glyph('check')), SHOP.done); const out = i.worn ? null : growth.yields; return press(h('button', 'v-btn v-wear' + (i.worn ? ' on' : ''), h('span', '', i.worn ? SHOP.off : SHOP.wear), out && h('small', '', SHOP.instead(SHOP_ITEMS[out].name))), () => dress(i)); }
    if (!i.ok) { const b = h('span', 'v-shop-short', h('span', 'v-shop-lack', pic(coneArt), h('b', '', String(growth.cones)), h('small', '', '/' + i.cost)), h('span', 'v-bar', h('i'))); b.setAttribute('role', 'img'); b.setAttribute('aria-label', SHOP.lack(i.short)); b.querySelector('.v-bar i').style.transform = 'scaleX(' + Math.max(.02, growth.cones / i.cost) + ')'; return b; }
    const b = press(h('button', 'v-btn main v-make', h('span', '', SHOP.make), h('small', '', pic(coneArt), String(i.cost))), () => make(i, b)); b.dataset.make = i.id; return b;
  }
  // Two at a time: a third takes one's place (growth.yields; its button says whose), so changing clothes is one tap too.
  function dress(i) {
    if (busy) return;
    const out = i.worn ? null : growth.yields; if (out) growth.wear(out, false);
    if (!growth.wear(i.id, !i.worn).ok) return;
    buzz(BUZZ.tap); sound(i.worn ? 'takeOff' : 'wear'); draw();
  }
  function make(i, from) {
    if (busy) return;
    const size = growth.barn, was = growth.worn.join(), spot = from.getBoundingClientRect();
    const got = growth.buy(i.id); if (!got.ok) { draw(); return; }
    delete picked[rowOf(i.id)]; buzz(BUZZ.finale); sound('made');
    const grew = growth.barn > size, dressed = growth.worn.join() !== was, shelf = rowOf(i.id);
    const base = node.closest('.v-over') ?? node, stage = h('div', 'v-made', h('i', 'v-rays'), h('i', 'v-ring-out'), h('div', 'v-made-in', pic(itemArt(i.id), 'v-made-art'), h('small', '', SHOP.made), h('b', 'v-name', i.name), h('p', '', i.text), got.off && h('p', 'v-made-off', SHOP.gaveWay(SHOP_ITEMS[got.off].name)), grew && h('p', 'v-made-grew', pic(glyph('barn')), BARN_GOT[growth.barn])), ...Array.from({ length: 14 }, (_, n) => { const s = h('i', 'v-chip'); s.style.setProperty('--a', n * 26 + 'deg'); s.style.setProperty('--d', (n % 4) * 40 + 'ms'); s.style.setProperty('--r', 120 + (n * 37) % 90 + 'px'); return s; }));
    stage.setAttribute('role', 'status'); const box = base.getBoundingClientRect(); stage.style.setProperty('--x', spot.left + spot.width / 2 - box.left + 'px'); stage.style.setProperty('--y', spot.top + spot.height / 2 - box.top + 'px'); base.append(stage);
    // It stands a beat, or until a tap, then goes home.
    let gone = false;
    const leave = () => {
      if (gone) return; gone = true; clearTimeout(busy); busy = null; draw();
      const target = dressed ? hero : shelf === 'barn' || grew ? home : rows.get(shelf)?.things.querySelector('[data-thing="' + i.id + '"]'), art = stage.querySelector('.v-made-art'), a = art.getBoundingClientRect(), b = target?.getBoundingClientRect();
      flag(stage, 'leaving', true);
      if (still() || !a.width || !b?.width) { stage.remove(); return; }
      const k = Math.min(1, (dressed || target === home ? b.width * .3 : b.width) / a.width);
      art.animate([{ transform: 'none' }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${k})` }], { duration: FLY, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }).onfinish = () => { stage.remove(); if (target) bump(target); if (grew) sound('barnUp'); };
      setTimeout(() => stage.remove(), FLY + 200);
    };
    busy = setTimeout(leave, still() ? 900 : SHOW + (grew ? 700 : 0)); const at = performance.now(); stage.addEventListener('pointerdown', () => { if (performance.now() - at > 380) leave(); });
  }
  const rowOf = id => growth.shelves().find(s => s.items.some(i => i.id === id)).id;
  draw(true);
  return { node, purse, draw, get busy() { return !!busy; } };
}
