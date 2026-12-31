// 5.1.0 비법: one of three, every half minute or so (docs/V5-GROWTH.md §1.3, §7.6). The sim deals the hand and says when (s.grow.draft); this only decides
// the moment it may come up, holds the field still while it is up, and takes one tap. The rules of the moment are pure (makeGate, makeGuard), the drawing below.
import { h, pic, press, flag } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
import { heroArt } from './faces.js';
import { secretArt, kindOf } from './secret-art.js';
import { GROW, GIFTS } from './text.js';
import { nameOfFamily, FAMILIES } from './recipes.js';
import { SECRETS } from '../../data/v5/secrets.js';

// How long a hand waits at most for an open sheet or a leader's moment (s), how long the cards do not answer (ms), the pick's own beat (ms).
export const WAIT = 4, GUARD = 600, REDEAL = 350, BEAT = 230;
// When may the hand come up? A risk card goes first however long it takes; a sheet, the wide look or a moment of the third grade is given WAIT seconds in all.
export function makeGate(wait = WAIT) {
  let n = null, waited = 0;
  return {
    get waited() { return waited; },
    step(draft, { risk = false, busy = false } = {}, dt = 0) {
      if (!draft) { n = null; waited = 0; return false; }
      if (draft.n !== n) { n = draft.n; waited = 0; }
      if (risk) return false;
      if (busy && waited < wait) { waited += dt; return false; }
      return true;
    },
  };
}
// Which taps count? Only a finger that came down after the cards had been there for `guard`; one that lay on the glass before them never does.
export function makeGuard({ now = () => performance.now() } = {}) {
  let from = Infinity; const good = new Set();
  return {
    open(guard = GUARD) { from = now() + guard; good.clear(); },
    close() { from = Infinity; good.clear(); },
    get left() { return Math.max(0, from - now()); },
    down(id, at = now()) { good.delete(id); if (at >= from) good.add(id); },
    up(id) { good.delete(id); },
    // The click of a finger (`id`; a browser that does not name it: any finger that came down in time), or of the keyboard, which has only the wait.
    takes(finger = false, id = null, at = now()) { return !finger ? at >= from : id == null ? good.size > 0 : good.has(id); },
  };
}
export const lackWord = lack => !lack ? '' : GROW.lack[lack] ?? GROW.need(nameOfFamily(lack));
export function emblem(id, cls = '') { const n = h('span', 'v-emblem ' + cls); n.dataset.kind = kindOf(id); n.innerHTML = secretArt(id); n.setAttribute('aria-hidden', 'true'); return n; }
export const pips = (rank, cls = '') => h('i', 'v-ranks ' + cls, h('i', rank >= 1 ? 'on' : ''), h('i', rank >= 2 ? 'on' : ''));
// The leader in his ring: the share to the next level, his level at the rim.
export function heroRing(cls = '') {
  const face = h('span', 'v-hero-face'), level = h('b', 'v-hero-level'), node = h('span', 'v-hero-ring ' + cls, h('i', 'v-hero-arc'), face, level);
  let look = -1, was = NaN, at = -1;
  return { node, set(s) {
    const g = s.grow, stage = s.hero.stage ?? 0, xp = Math.round(100 * Math.max(0, Math.min(1, g?.xp ?? 0)));
    if (stage !== look) { look = stage; face.innerHTML = heroArt(stage); }
    if (xp !== at) { at = xp; node.style.setProperty('--xp', xp + '%'); }
    if (s.hero.level !== was) { was = s.hero.level; level.textContent = String(was ?? 1); }
  }, reset() { look = -1; was = NaN; at = -1; } };
}

export function makeDraft(root, { onPick, onReroll, onShown, onGone, slotRect = () => null, still = () => false, first = () => false }) {
  const node = h('div', 'v-draft'); node.hidden = true; node.dataset.widget = ''; root.append(node);
  const ring = heroRing('big'), title = h('h2'), note = h('p', 'v-sub'), held = h('div', 'v-held'), cards = h('div', 'v-secrets'), again = press(h('button', 'v-reroll', pic(glyph('swap')), h('b')), reroll);
  const panel = h('div', 'v-draft-in', h('header', 'v-draft-head', ring.node, h('div', '', title, note)), held, cards, again);
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.tabIndex = -1; node.append(panel);
  const guard = makeGuard(); let shown = null, busy = false, timer = 0, lit = 0, before = null;
  node.addEventListener('pointerdown', e => guard.down(e.pointerId, e.timeStamp), true);
  node.addEventListener('pointercancel', e => guard.up(e.pointerId));
  const takes = e => !busy && guard.takes(e.detail > 0, e.pointerId ?? null, e.timeStamp);

  function card(o, i) {
    const row = o.gift ? null : SECRETS[o.id], [name, line] = row ? [row.name, row.text[o.rank - 1]] : GIFTS[o.gift], lack = lackWord(o.lack), twice = o.rank === 2;
    const foot = h('span', 'v-secret-foot', row && pips(o.rank), twice && h('em', 'twice', GROW.twice),
      lack ? h('em', 'lack', pic(glyph('linkOff')), lack) : o.mate && h('em', 'mate', GROW.mate, o.mate in FAMILIES ? pic(towerArt(o.mate)) : emblem(o.mate, 'tiny'), h('span', '', o.mate in FAMILIES ? nameOfFamily(o.mate) : SECRETS[o.mate]?.name ?? '')));
    const b = press(h('button', 'v-secret' + (o.mate && !lack ? ' fits' : '') + (lack ? ' lacks' : '') + (twice ? ' twice' : ''), emblem(row ? o.id : o.gift), h('span', 'v-secret-in', h('b', 'v-name', name), h('span', 'v-secret-line', line), foot)), e => { if (takes(e)) take(i, b, o); });
    b.dataset.pick = i; b.dataset.kind = kindOf(row ? o.id : o.gift); b.style.setProperty('--i', i); b.setAttribute('aria-keyshortcuts', String(i + 1));
    b.setAttribute('aria-label', [name, line, twice && GROW.twice, lack || o.mate && GROW.mate].filter(Boolean).join('. ')); return b;
  }
  function draw(s) {
    const d = s.grow.draft, g = s.grow;
    ring.set(s);
    title.textContent = d.why === 'risk' ? GROW.more : GROW.pick; panel.setAttribute('aria-label', title.textContent);
    held.hidden = !g.held.length;
    held.replaceChildren(...Array.from({ length: g.slots }, (_, i) => { const x = g.held[i]; return x ? h('span', 'v-slot on', emblem(x.id, 'small'), pips(x.rank)) : h('span', 'v-slot'); }));
    cards.replaceChildren(...d.options.map(card));
    again.lastChild.textContent = GROW.reroll(g.rerolls); again.hidden = !(g.rerolls > 0); flag(again, 'more', g.rerolls > 1 && first()); // a second one is the pin's doing: it shines the first time
    again.setAttribute('aria-keyshortcuts', 'R');
  }
  // The cards take light when they begin to answer.
  function wake(wait) { guard.open(wait); flag(node, 'ready', false); clearTimeout(lit); lit = setTimeout(() => flag(node, 'ready', true), wait); }
  function open(s, line = '') {
    const d = s.grow.draft; if (!d) return;
    if (!shown) before = document.activeElement;
    clearTimeout(timer); busy = false; shown = { n: d.n, left: s.grow.rerolls }; node.classList.remove('leaving', 'redeal');
    note.textContent = line; note.hidden = !line; draw(s); node.hidden = false; cards.style.animation = 'none'; wake(GUARD); panel.focus({ preventScroll: true }); onShown?.(d);
  }
  function take(i, b, o) {
    if (onPick(i) === false) return;
    busy = true; guard.close();
    for (const c of cards.children) flag(c, c === b ? 'took' : 'left', true); flag(node, 'leaving', true);
    if (!still() && !o.gift) fly(b.querySelector('.v-emblem'), o.id);
    clearTimeout(timer); timer = setTimeout(close, still() ? 60 : BEAT);
  }
  // The picture goes from the card to its place under the leader's ring.
  function fly(from, id) {
    const to = slotRect(id), a = from.getBoundingClientRect(); if (!to || !a.width) return;
    const base = root.getBoundingClientRect(), n = emblem(id, 'flying'); n.style.cssText = `left:${a.left - base.left}px;top:${a.top - base.top}px;width:${a.width}px;height:${a.height}px`; root.append(n);
    const k = to.width / a.width, x = to.left + to.width / 2 - a.left - a.width / 2, y = to.top + to.height / 2 - a.top - a.height / 2;
    n.animate([{ transform: 'none' }, { transform: 'scale(1.18)', offset: .3 }, { transform: `translate(${x}px,${y}px) scale(${k})`, opacity: .9 }], { duration: 420, easing: 'cubic-bezier(.4,0,.3,1)' }).onfinish = () => n.remove();
  }
  function reroll(e) {
    if (e && !takes(e)) return;
    if (onReroll() === false) return;
    flag(node, 'redeal', true);
  }
  function close() {
    if (!shown) return;
    shown = null; busy = false; guard.close(); clearTimeout(timer); clearTimeout(lit); node.hidden = true; node.classList.remove('leaving', 'ready', 'redeal'); cards.replaceChildren(); onGone?.();
    if (before?.isConnected) before.focus?.({ preventScroll: true }); before = null;
  }
  return {
    node, open, close, get up() { return !!shown; }, get n() { return shown?.n ?? null; }, get busy() { return busy; },
    // The hand changed under the open cards: 다시 뽑기.
    refresh(s) { if (!shown || busy) return; const g = s.grow; if (g?.draft?.n !== shown.n) { close(); return; } if (g.rerolls !== shown.left) { shown.left = g.rerolls; draw(s); wake(REDEAL); } },
    key(e) {
      if (!shown) return;
      const items = [...node.querySelectorAll('button:not([hidden])')];
      if (e.code === 'Tab' || e.code.startsWith('Arrow')) {
        const back = e.code === 'Tab' ? e.shiftKey : ['ArrowUp', 'ArrowLeft'].includes(e.code), at = items.indexOf(document.activeElement);
        e.preventDefault(); items[at < 0 ? back ? items.length - 1 : 0 : (at + (back ? items.length - 1 : 1)) % items.length]?.focus(); return;
      }
      if (e.repeat || busy) return;
      if (/^(Digit|Numpad)[1-3]$/.test(e.code)) { e.preventDefault(); if (guard.takes()) cards.children[Number(e.code.slice(-1)) - 1]?.click(); }
      else if (e.code === 'KeyR' && !again.hidden) { e.preventDefault(); if (guard.takes()) again.click(); }
    },
  };
}
