import './machine.css';
import { bar, el, label, number } from '../dom.js';
import { icon } from '../icons.js';
import { SYMBOLS } from './symbols.js';

const defaults = {
  title: '숲 보급기', spin: '돌려요', skip: '바로 봐요', hold: '잡기', locked: '잠김',
  tickets: '보급표', acorns: '도토리', pity: '새싹 눈금', empty: '빈 패', settled: '나무패가 멈췄어요.',
  harvest: '온 숲이 모였어요', up: '위로 밀어요', down: '아래로 밀어요',
  reel: i => `${i + 1}번째 나무 축`, row: i => `${i + 1}번째 줄을 골라요`,
  cell: (row, reel, name) => `${row + 1}번째 줄 ${reel + 1}번째 패, ${name}`,
  symbols: Object.fromEntries(Object.entries(SYMBOLS).map(([id, symbol]) => [id, symbol.name])),
};
const three = fn => Array.from({ length: 3 }, (_, i) => fn(i));
const column = values => three(row => Object.hasOwn(SYMBOLS, values?.[row]) ? values[row] : null);
const gridOf = values => three(reel => column(values?.[reel]));
const stopSeconds = [.55, .8, 1.05];
const rest = 'translateY(var(--fm-rest))';
const step = count => `translateY(calc(var(--fm-rest) + ${count} * var(--fm-step)))`;
const svgNS = 'http://www.w3.org/2000/svg';
let instance = 0;

const turnMark = '<svg viewBox="0 0 36 23" aria-hidden="true"><path d="M5 18Q9 2 22 6q5 1 7 5l2-5 2 13-13-2 5-3Q15 5 5 18Z" fill="#75421f" stroke="#75421f" stroke-linejoin="round" stroke-width="2"/></svg>';
const pegMark = '<svg viewBox="0 0 20 20" aria-hidden="true"><g stroke="#533728" stroke-width="1.8" stroke-linejoin="round"><path d="m3 13 11-11 3 3L6 16z" fill="#e6ae73"/><path d="m4 18 2-8L15 4l2 3-7 8z" fill="#f1cd93"/><circle cx="10" cy="10" r="2" fill="#86cfee"/></g></svg>';
const ticketMark = '<svg viewBox="0 0 28 22" aria-hidden="true"><g stroke="#664728" stroke-width="1.7" stroke-linejoin="round"><path d="m2 5 23-3 1 5q-4 2 1 4v6L4 20l-1-5q4-2-1-4z" fill="#f4d298"/><path d="M8 15q-1-8 10-9-1 8-10 9z" fill="#88ad65"/></g></svg>';
const operatorArt = `<svg viewBox="0 0 64 58" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="#563628" stroke-width="2">
    <path d="M29 52Q8 59 3 42-2 27 9 23q12-4 15 5l-2 11q-9-7-11-1-1 7 11 5z" fill="#cb6936"/>
    <path d="M4 40Q0 29 9 25q8-4 12 2-10-1-10 6 0 4 4 5-6 4-11 2z" fill="#fff0ce" stroke="none"/>
    <path d="M26 31q15-7 20 5l2 12-6 5-21-1q-5-13 5-21z" fill="#c77440"/>
    <path d="m22 44 6-10 6 1-1 7 7-2 4 10-9 4-13-3z" fill="#528ca1"/>
    <path d="M18 53q3-7 12-4l2 4q-4 4-14 0zm17 1q1-6 10-6l5 4q-5 5-15 2z" fill="#a86138"/>
  </g>
  <g transform="translate(14 -2) rotate(7 20 22)">${icon('hero').replace('<svg ', '<svg width="40" height="40" ')}</g>
  <g stroke="#593c2c" stroke-width="1.8"><path d="m20 12 23-6 2 4-24 6z" fill="#925c39"/><path d="m25 8 4-2 3 3-2 4-5 1-2-2zm10-3 5-2 3 3-2 4-5 1-2-2z" fill="#8fcddb"/>
    <path d="m37 38 8-3 5-3q5 0 4 5l-7 4-7 3z" fill="#e19151"/></g></svg>`;

// End grain, bark seams and two small shelves of fungi, cut on the same die
// at every size. The frame stretches while the carvings around the reels stay still.
const barkArt = `<svg class="fm-bark" viewBox="0 0 344 300" preserveAspectRatio="none" aria-hidden="true">
  <path d="M2 16Q42-2 87 5t99-2q87-7 156 9l-1 8q-49-14-102-9t-112 1Q40 6 3 26z" fill="#e8b378"/>
  <path d="M8 18q27-10 62-9m162-2q44-2 87 5" fill="none" stroke="#f5cd90" stroke-width="2.6" stroke-linecap="round"/>
  <g stroke="#685034" stroke-width="1.8" stroke-linejoin="round">
    <path d="M3 27q8-7 15-6l6-7 7 2 7-6 8 2 8-2 5 3-7 5-8 0-4 7-9-1-3 7-8-2-5 7-5-3-7 3z" fill="#91a65e"/>
    <path d="m8 23 11-4 5-5 7 1 7-5 8 1 8-2 4 3-11 3-6 5-10-1-5 6-7-1-8 5z" fill="#b8c77b" stroke="none"/>
    <path d="M295 9q13-4 22 0l11-2 10 4 5 5-2 13-6-3-4 4-5-7-9 0-5-7-9 1z" fill="#899e59"/>
    <path d="m310 9 8-1 9-3 6 6 8 1-3 7-9-1-6-4-6 1z" fill="#b3bf72" stroke="none"/>
    <path d="m18 41-7-5 5-2-2-7 7 3 3-8 4 7 6-4-1 7 6 1-7 6 1 4-9-1-5 5z" fill="#e78b43"/>
    <path d="m20 46 6-12" fill="none" stroke="#aa673c"/>
  </g>
  <path d="m2 296 9-39 8-18-2 26 7-8-4 30 3 11zm316 4-8-28 8 6-1-27 8 27 3-12 12 32z" fill="#875337"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 270 14 211 9 163 21 122 14 77M20 294l11-47-3-39 8-22M44 299l10-19m217 19 15-23m40 20-9-46 6-41-11-56 7-40M335 203l-8-39 11-58" stroke="#75442f" stroke-width="5"/>
    <path d="m5 241 11-32-2-22m9-70 5-28m-4 193 11-33m262 41 6-19-3-14m24-31 7 34" stroke="#e2a66d" stroke-width="3"/>
    <path d="M5 173q18-6 14-25-5-17-9-2-3 12 3 13m320 23q-16-17-8-33 7-12 8 1 1 8-2 9M90 288q33-6 65 0m-14 6q43-5 75-1" stroke="#865038" stroke-width="2.5"/>
  </g>
  <g stroke="#65422e" stroke-width="2" stroke-linejoin="round">
    <path d="m8 199 2-11 4-2 1 14z" fill="#f1cd93"/><path d="M1 189q5-18 15-12l6 8q-5 7-21 4z" fill="#d96a40"/><path d="m6 184 3-3m5 0 2 1" stroke="#fff0ce"/>
    <path d="m329 213-1-8 4-3 3 11z" fill="#f1cd93"/><path d="M321 203q4-14 12-10l8 9q-8 6-20 1z" fill="#e68c43"/>
  </g></svg>`;

function artSpan(cls, markup) {
  const node = el('span', cls);
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = markup;
  return node;
}

function makeButton(cls, text) {
  const node = el('button', cls, text);
  node.type = 'button';
  return node;
}

function svgNode(tag) { return document.createElementNS(svgNS, tag); }

/** All coordinates are [reel, row] except onCellTap(row, reel).
 * The owner supplies each complete result, including held columns. setEnabled
 * gates the spin command. A cell tap falls back to onReelTap when onCellTap
 * is absent. Clamps always call onReelTap. sound.line(n) receives the number
 * of distinct cells in the caller's highlighted line or row.
 * Replacing a motion or destroying the view also settles its pending promise.
 */
export function createMachine(rootEl, options = {}) {
  const labels = { ...defaults, ...options.labels, symbols: { ...defaults.symbols, ...options.labels?.symbols } };
  const sound = options.sound ?? {};
  const prefix = 'fm-art-' + (++instance) + '-';
  const machine = el('section', 'fm-machine');
  machine.setAttribute('aria-label', labels.title);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const listen = (node, type, fn, capture = false) =>
    node.addEventListener(type, fn, { capture, signal: listeners.signal });
  let grid = gridOf();
  let above = column(), below = column();
  let enabled = true, destroyed = false, motion = null, nudgeDirections = null;
  const held = [false, false, false];

  // Local fragment references share one drawing per symbol across all strips.
  const bank = svgNode('svg');
  bank.classList.add('fm-defs');
  bank.setAttribute('aria-hidden', 'true');
  const defs = svgNode('defs');
  for (const [id, definition] of Object.entries(SYMBOLS)) {
    const sym = svgNode('symbol');
    sym.id = prefix + id;
    sym.setAttribute('viewBox', '0 0 40 40');
    sym.innerHTML = definition.svg.replaceAll('class="ag-icon"', '');
    defs.append(sym);
  }
  bank.append(defs);
  machine.innerHTML = barkArt;
  machine.append(bank);
  const status = el('div', 'fm-status');
  const counter = (markup, name) => {
    const chip = el('span', 'fm-chip');
    const count = el('b');
    chip.append(artSpan('', markup), el('span', '', name), count);
    status.append(chip);
    chip.hidden = true;
    return { chip, count };
  };
  const tickets = counter(ticketMark, labels.tickets), acorns = counter(icon('acorn'), labels.acorns);
  const pity = el('div', 'fm-pity');
  const sprout = artSpan('fm-sprout', SYMBOLS.seed.svg);
  const pityText = el('span');
  const gauge = el('span', 'fm-gauge');
  const fill = el('i');
  gauge.append(fill);
  gauge.setAttribute('role', 'progressbar');
  gauge.setAttribute('aria-valuemin', '0');
  pity.append(sprout, pityText, gauge);
  pity.hidden = true;
  status.append(pity);

  const alcove = el('div', 'fm-alcove');
  const board = el('div', 'fm-board');
  const canopy = el('div', 'fm-canopy');
  canopy.setAttribute('aria-hidden', 'true');
  alcove.append(canopy, board);
  const holdShelf = el('div', 'fm-holds');
  const arrows = [-1, 1].map(dir => {
    const shelf = el('div', 'fm-arrows');
    shelf.hidden = true;
    return { dir, shelf, buttons: three(i => {
      const b = makeButton('fm-arrow');
      b.dataset.reel = i;
      b.dataset.dir = dir;
      b.setAttribute('aria-label', labels.reel(i) + ' · ' + (dir === 1 ? labels.down : labels.up));
      shelf.append(b);
      return b;
    }) };
  });
  const tabs = el('div', 'fm-tabs');
  tabs.hidden = true;
  const rowButtons = three(row => {
    const tab = makeButton('fm-tab');
    tab.setAttribute('aria-label', labels.row(row));
    tab.dataset.row = row;
    tabs.append(tab);
    return tab;
  });
  const reels = three(reel => {
    const shell = el('div', 'fm-reel');
    shell.dataset.reel = reel;
    const strip = el('div', 'fm-strip');
    strip.setAttribute('aria-hidden', 'true');
    // Four spare steps above the first visible cell permit a seamless three-step
    // loop. The adjacent cells double as peek windows and one-step nudge buffers.
    const cards = Array.from({ length: 9 }, () => {
      const card = el('div', 'fm-card');
      const svg = svgNode('svg'), use = svgNode('use');
      svg.setAttribute('viewBox', '0 0 40 40');
      svg.append(use);
      card.append(svg);
      strip.append(card);
      return { card, use, id: undefined };
    });
    const hits = el('div', 'fm-hits');
    const cells = three(row => {
      const hit = makeButton('fm-hit');
      hit.dataset.cell = row;
      hits.append(hit);
      return hit;
    });
    const hold = makeButton('fm-hold');
    const holdText = el('span', '', labels.hold);
    hold.dataset.reel = reel;
    hold.append(artSpan('', pegMark), holdText);
    hold.setAttribute('aria-pressed', 'false');
    hold.setAttribute('aria-label', labels.reel(reel) + ' · ' + labels.hold);
    holdShelf.append(hold);
    shell.append(strip, hits);
    board.append(shell);
    return { shell, strip, cards, cells, hold, holdText, animation: null };
  });
  holdShelf.hidden = !options.onReelTap;

  const rope = svgNode('svg');
  rope.classList.add('fm-rope');
  rope.setAttribute('viewBox', '0 0 300 300');
  rope.setAttribute('preserveAspectRatio', 'none');
  rope.setAttribute('aria-hidden', 'true');
  const links = Array.from({ length: 8 }, (_, i) => {
    const g = svgNode('g');
    g.style.setProperty('--fm-delay', i * 45 + 'ms');
    for (const cls of ['edge', 'cord', 'twist']) {
      const line = svgNode('line');
      line.classList.add('fm-' + cls);
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      g.append(line);
    }
    rope.append(g);
    return g;
  });
  board.append(rope);
  alcove.append(tabs);

  const foot = el('div', 'fm-foot');
  const operator = artSpan('fm-operator', operatorArt);
  // Rating safety (docs/renewal/DECISIONS.md): no lever or crank next to the machine; the squirrel
  // starts it with the big round button.
  const plaque = el('strong', 'fm-plaque', labels.title);
  const spinButton = makeButton('fm-spin');
  const spinText = el('span', '', labels.spin);
  spinButton.append(artSpan('', turnMark), spinText);
  foot.append(operator, plaque, spinButton);

  const festival = el('div', 'fm-festival');
  festival.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 14; i++) {
    const particle = el('i', i % 3 === 0 ? 'fm-spark' : 'fm-leaf');
    particle.style.cssText = `--x:${8 + (i * 29) % 85}%;--dx:${(i % 5 - 2) * 17}px;--dy:${-35 - i % 4 * 14}px;--turn:${i % 2 ? 55 : -75}deg;--fm-delay:${i % 4 * 55}ms;--leaf:${['#e87938','#f4bd49','#a7c65f'][i % 3]}`;
    festival.append(particle);
  }
  festival.append(artSpan('fm-cheer fm-left', SYMBOLS.wild.svg), artSpan('fm-cheer fm-right', SYMBOLS.wild.svg), el('b', 'fm-banner', labels.harvest));
  const live = el('div', 'fm-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-atomic', 'true');
  machine.append(status, arrows[0].shelf, alcove, arrows[1].shelf, holdShelf, foot, festival, live);
  rootEl.append(machine);

  function paint(tile, id) {
    if (tile.id === id) return;
    tile.id = id;
    if (id) tile.use.setAttribute('href', '#' + prefix + id);
    else tile.use.removeAttribute('href');
    tile.card.classList.toggle('fm-blank', !id);
  }
  function render(reel) {
    const { cards, cells } = reels[reel];
    const col = grid[reel];
    paint(cards[3], above[reel]);
    paint(cards[7], below[reel]);
    cells.forEach((cell, row) => {
      paint(cards[4 + row], col[row]);
      cell.setAttribute('aria-label', labels.cell(row, reel, labels.symbols[col[row]] ?? labels.empty));
    });
  }
  function refreshButton() {
    const skipping = motion?.kind === 'spin';
    spinButton.disabled = !skipping && (!enabled || !!motion);
    label(spinText, skipping ? labels.skip : labels.spin);
  }
  function land(task, reel, audible) {
    const r = reels[reel];
    r.animation?.cancel();
    r.animation = null;
    grid[reel] = task.result[reel];
    r.shell.classList.remove('fm-rolling');
    render(reel);
    if (task.open.delete(reel) && audible && task.kind === 'spin') sound.reelStop?.(reel);
  }
  function finish(audible = false, announce = false) {
    const task = motion;
    if (!task) return;
    task.timers.forEach(clearTimeout);
    const remaining = [...task.open];
    for (const reel of remaining) land(task, reel, false);
    for (const r of reels) {
      r.animation?.cancel();
      r.animation = null;
    }
    machine.classList.remove('fm-turning');
    machine.setAttribute('aria-busy', 'false');
    motion = null;
    refreshButton();
    if (announce && task.kind === 'spin') {
      live.textContent = typeof labels.settled === 'function' ? labels.settled(grid.map(col => [...col])) : labels.settled;
    }
    task.resolve();
    if (audible && task.kind === 'spin') for (const reel of remaining) sound.reelStop?.(reel);
  }
  function begin(kind, result, moving) {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    motion = { kind, result, open: new Set(moving), timers: [], promise, resolve };
    live.textContent = '';
    highlight([], null);
    celebrate(0);
    machine.setAttribute('aria-busy', 'true');
    refreshButton();
    return motion;
  }
  function later(task, ms, fn) {
    task.timers.push(setTimeout(() => { if (task === motion) fn(); }, ms));
  }
  function spin({ result, stopAt = stopSeconds, quick = false }) {
    if (destroyed) return Promise.resolve();
    finish();
    const moving = [0, 1, 2].filter(i => !held[i]);
    const task = begin('spin', gridOf(result), moving);
    reels.forEach((_, i) => { if (held[i]) land(task, i, false); });
    if (moving.length) sound.reelStart?.();
    if (motion !== task) return task.promise;
    if (!moving.length || quick || reduced.matches || document.hidden) {
      finish(true, true);
      return task.promise;
    }
    machine.classList.add('fm-turning');
    let last = 0, settled = 0;
    for (const i of moving) {
      const r = reels[i];
      r.cards.forEach((tile, j) => {
        const row = (j + 2) % 3;
        paint(tile, grid[i][row] ?? task.result[i][row]);
      });
      r.shell.classList.add('fm-rolling');
      r.animation = r.strip.animate([{ transform: rest }, { transform: step(3) }], { duration: 230, iterations: Infinity });
      const seconds = stopAt?.[i];
      last = Math.max(last, Number.isFinite(seconds) ? seconds * 1000 : stopSeconds[i] * 1000);
      later(task, last, () => {
        land(task, i, true);
        if (motion !== task) return;
        r.animation = r.strip.animate([
          { transform: 'translateY(calc(var(--fm-rest) - 2px))' },
          { transform: 'translateY(calc(var(--fm-rest) + 2px))', offset: .48 },
          { transform: rest },
        ], { duration: 70, easing: 'ease-out' });
        r.animation.onfinish = () => {
          if (motion === task && ++settled === moving.length) finish(false, true);
        };
      });
    }
    return task.promise;
  }
  function nudge(reel, dir, newColumn) {
    if (destroyed || !reels[reel] || ![1, -1].includes(dir)) return Promise.resolve();
    finish();
    const result = grid.slice();
    result[reel] = column(newColumn);
    const task = begin('nudge', result, [reel]);
    sound.nudge?.();
    if (motion !== task) return task.promise;
    if (reduced.matches || document.hidden) finish();
    else {
      const r = reels[reel], cards = r.cards;
      paint(cards[dir === 1 ? 3 : 7], result[reel][dir === 1 ? 0 : 2]);
      paint(cards[dir === 1 ? 2 : 8], dir === 1 ? above[reel] : below[reel]);
      r.animation = r.strip.animate([{ transform: rest }, { transform: step(dir) }], {
        duration: 170, easing: 'cubic-bezier(.22,.72,.3,1)', fill: 'forwards',
      });
      r.animation.onfinish = () => { if (motion === task) finish(); };
    }
    return task.promise;
  }
  function highlight(cells, kind) {
    const marked = new Set();
    if (['line', 'row', 'big', 'near', 'pick'].includes(kind)) {
      for (const [reel, row] of cells) if (reels[reel]?.cells[row]) marked.add(reel * 3 + row);
    }
    reels.forEach(({ cells: hits }, reel) => hits.forEach((hit, row) => {
      if (marked.has(reel * 3 + row)) hit.dataset.mark = kind;
      else delete hit.dataset.mark;
    }));
    const points = [...marked];
    links.forEach((link, i) => {
      const show = (kind === 'line' || kind === 'row') && i + 1 < points.length;
      link.style.display = show ? '' : 'none';
      if (!show) return;
      for (const line of link.children) for (let j = 0; j < 2; j++) {
        line.setAttribute('x' + (j + 1), Math.floor(points[i + j] / 3) * 100 + 14);
        line.setAttribute('y' + (j + 1), points[i + j] % 3 * 100 + 20);
      }
    });
    if (marked.size && (kind === 'line' || kind === 'row')) sound.line?.(marked.size);
    if (marked.size && kind === 'near') sound.near?.();
  }
  function celebrate(level) {
    // A fresh animation can be replayed without forcing layout or rebuilding FX.
    for (const animation of festival.getAnimations({ subtree: true })) animation.cancel();
    for (const animation of board.getAnimations()) animation.cancel();
    machine.dataset.festival = [1, 2, 3].includes(level) ? level : 0;
    if (level === 3) sound.big?.();
    if (level && !reduced.matches) {
      const count = [0, 4, 8, 14][level];
      for (const particle of [...festival.children].slice(0, count)) {
        particle.animate([
          { opacity: 0, transform: 'translate(0, 6px) scale(.6)' },
          { opacity: 1, offset: .2 },
          { opacity: 1, offset: .7 },
          { opacity: 0, transform: 'translate(var(--dx), var(--dy)) rotate(var(--turn))' },
        ], { duration: 660, delay: parseInt(particle.style.getPropertyValue('--fm-delay')), easing: 'ease-out' });
      }
      if (level === 3) {
        for (const actor of festival.querySelectorAll('.fm-cheer')) actor.animate([
          { opacity: 0, transform: 'translateY(10px) rotate(-10deg)' },
          { opacity: 1, transform: 'translateY(-34px) rotate(6deg)', offset: .45 },
          { opacity: 0, transform: 'translateY(4px) rotate(12deg)' },
        ], { duration: 780, easing: 'ease-in-out' });
        board.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], 220);
      }
    }
  }

  let gesture = null, consumeClick = false, tappedSpin = null;
  function reelAt(node) { return node.closest('[data-reel]')?.dataset.reel; }
  function requestNudge(i, dir) {
    if (!nudgeDirections || nudgeDirections[i]?.includes(dir)) options.onReelSwipe?.(i, dir);
  }
  listen(machine, 'pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    consumeClick = false;
    tappedSpin = motion?.kind === 'spin' ? motion : null;
    const i = reelAt(e.target);
    if (i == null) return;
    gesture = { pointer: e.pointerId, reel: +i, x: e.clientX, y: e.clientY };
    e.target.setPointerCapture(e.pointerId);
  });
  listen(machine, 'pointerup', e => {
    if (!gesture || gesture.pointer !== e.pointerId) return;
    const dy = e.clientY - gesture.y, dx = e.clientX - gesture.x;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 16) {
      consumeClick = true;
      if (!motion && !tappedSpin && Math.abs(dy) > Math.abs(dx)) requestNudge(gesture.reel, Math.sign(dy));
    }
    gesture = null;
  });
  listen(machine, 'pointercancel', () => { gesture = null; tappedSpin = null; consumeClick = true; });
  listen(machine, 'click', e => {
    if (e.detail && consumeClick) { consumeClick = false; return; }
    if (e.detail && tappedSpin) {
      if (tappedSpin === motion) finish(true, true);
      tappedSpin = null;
      return;
    }
    if (motion) { if (motion.kind === 'spin') finish(true, true); return; }
    if (spinButton.contains(e.target)) { if (enabled) options.onSpin?.(); return; }
    const tab = e.target.closest('[data-row]');
    if (tab) { options.onRowTap?.(+tab.dataset.row); return; }
    const i = reelAt(e.target);
    if (i == null) return;
    const arrow = e.target.closest('[data-dir]');
    if (arrow) { requestNudge(+i, +arrow.dataset.dir); return; }
    const hit = e.target.closest('[data-cell]');
    if (hit && options.onCellTap) options.onCellTap(+hit.dataset.cell, +i);
    else options.onReelTap?.(+i);
  });
  listen(machine, 'keydown', e => {
    const i = reelAt(e.target);
    if (i == null || !['ArrowDown', 'ArrowUp'].includes(e.key) || !options.onReelSwipe || motion) return;
    e.preventDefault();
    requestNudge(+i, e.key === 'ArrowDown' ? 1 : -1);
  });
  listen(reduced, 'change', () => {
    if (reduced.matches) {
      finish(true, true);
      for (const animation of machine.getAnimations({ subtree: true })) animation.cancel();
    }
  });
  listen(document, 'visibilitychange', () => { if (document.hidden) finish(false, true); });
  reels.forEach((_, i) => render(i));
  highlight([], null);

  return {
    setGrid(next) { finish(); grid = gridOf(next); reels.forEach((_, i) => render(i)); highlight([], null); celebrate(0); },
    setPeek(top, bottom) {
      above = column(top); below = column(bottom);
      machine.classList.toggle('fm-peeking', [...above, ...below].some(Boolean));
      reels.forEach((_, i) => { if (!motion?.open.has(i)) render(i); });
    },
    spin, nudge, highlight, celebrate,
    skip() {
      if (motion?.kind !== 'spin') return false;
      finish(true, true);
      return true;
    },
    setHold(reel, value) {
      const r = reels[reel];
      if (!r) return;
      held[reel] = !!value;
      const text = value ? labels.locked : labels.hold;
      r.shell.classList.toggle('fm-held', held[reel]);
      r.hold.setAttribute('aria-pressed', String(held[reel]));
      r.hold.setAttribute('aria-label', labels.reel(reel) + ' · ' + text);
      label(r.holdText, text);
    },
    setEnabled(value) { enabled = !!value; refreshButton(); },
    setCounter({ tickets: t, acorns: a } = {}) {
      for (const [item, value] of [[tickets, t], [acorns, a]]) {
        item.chip.hidden = value == null;
        if (value != null) label(item.count, number(value));
      }
    },
    setPity({ value = 0, max = 0, label: caption = labels.pity } = {}) {
      pity.hidden = !(max > 0);
      if (pity.hidden) return;
      const current = Math.min(max, Math.max(0, value));
      label(pityText, caption);
      gauge.setAttribute('aria-label', caption);
      gauge.setAttribute('aria-valuenow', current);
      gauge.setAttribute('aria-valuemax', max);
      bar(fill, current / max);
      pity.dataset.growth = current === 0 ? 'soil' : current < max / 2 ? 'bud' : 'leaves';
    },
    setRowTabs(show) {
      if (!show && tabs.contains(document.activeElement)) reels[0].cells[rowButtons.indexOf(document.activeElement)]?.focus();
      tabs.hidden = !show;
    },
    // Optional control shelves. Each column lists the directions supplied by
    // the caller, e.g. [[-1], [], [1]]. null folds them and restores free swipes.
    setNudgeDirections(allowed) {
      nudgeDirections = allowed == null ? null : three(i => [...(allowed[i] ?? [])]);
      for (const { dir, shelf, buttons } of arrows) {
        buttons.forEach((b, i) => {
          const available = !!nudgeDirections?.[i].includes(dir);
          if (!available && document.activeElement === b) reels[i].cells[1].focus();
          b.hidden = !available;
        });
        shelf.hidden = buttons.every(b => b.hidden);
      }
    },
    destroy() {
      destroyed = true;
      finish();
      listeners.abort();
      for (const animation of machine.getAnimations({ subtree: true })) animation.cancel();
      machine.remove();
    },
  };
}
