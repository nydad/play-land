// 6.0.0 손과 눈, the HUD's side (data/v6/feel.js FEEL6; owner: FEEL; docs/V6.md section 12). ui/index.js (HANDS's file) asks here, in a new run only.
// hud: { enqueue, toast, haptic, pulse, told(key) (true once a run), state, sim, call (the button), cardWait, tray, screens, reduced, settings,
//   project(x, y, z) -> screen, world (the layer of pins), root }.
import { SKILL_CHAPTER } from '../data/constants.js';
import { FEEL_TEXT } from '../data/text.js';
import { awakenAt, v6Of } from '../data/v6/index.js';
import { tierAt } from '../data/abilities.js';
import { routes, sampleRoute } from '../sim/world.js';
import { art, el, flag, label, number, visible } from './dom.js';
import { edgeSpot, measureKeepOut } from './pointers.js';
import { LOST_LEAST, moments, newRun, newStage, worstRoad } from './result.js';
import { lossSwap } from './loss.js';

// The HUD an arrow keeps clear of (ui/world.js asks the same of its own pins), and the arrows that already stand.
const KEEP = '.ag-wallet,.ag-level,.ag-barn-pill,.ag-tools > button,.ag-skills > button,.ag-map-control,.ag-streak > *,.ag-wave-row > *,.ag-notice-slot > *,.ag-boss,.ag-pointer:not(.ag-feel-pin) > span';
const PILE = { cell: 9, least: 14, most: 2 };       // m a pile is gathered over, the acorns it takes to be pointed at, arrows at once
const CARD_WAIT = 1.1;                              // s the card's button steps back after a sweep's last word
const OVER = new Set(['boss', 'ambush', 'banner', 'intro', 'resist', 'toast', 'ability']);   // notices that warn or teach: nobody is left on the field to warn of
const QUIET = 1.7;                                  // s after the last fall of a count before the acorns are pointed at again
const LOOK = 0.25;                                  // s between two looks at the piles and at the HUD

export function makeBeats(hud) {
  // (The window's size is asked once a resize: reading it after the HUD has written its styles makes the browser lay the page out again, every frame.)
  const size = { w: globalThis.innerWidth ?? 0, h: globalThis.innerHeight ?? 0 };
  globalThis.addEventListener?.('resize', () => { size.w = innerWidth; size.h = innerHeight; });
  const pins = [], keepOut = [], taken = [], spot = { x: 0, y: 0 }, at = {};
  let clock = 0, lookAt = 0, sweepAt = -9, piles = [], hush = false, lost = null, map = null, lanes = null, tag = null, run = null, thud = -1, falls = [], fallen = 0, fellAt = -9, counted = false, swap = null, mark = null;
  function pin(i) {
    if (pins[i]) return pins[i];
    if (i && !pins[i - 1]) pin(i - 1);
    const n = el('div', 'ag-pointer ag-feel-pin');
    n.append(el('i'), el('span'));
    hud.world?.append(n);
    return pins[i] = n;
  }
  const hide = (from = 0) => { for (let i = from; i < pins.length; i++) visible(pins[i], false); };
  // What waits out on the field, heaped by place: the dearest heaps first.
  function gather(s) {
    const heaps = new Map();
    for (const q of s.coins) {
      if (q.state === 'magnet') continue;
      const key = Math.round(q.x / PILE.cell) + ',' + Math.round(q.z / PILE.cell), h = heaps.get(key) ?? { x: 0, z: 0, value: 0 };
      h.x += q.x * q.value; h.z += q.z * q.value; h.value += q.value; heaps.set(key, h);
    }
    piles = [...heaps.values()].filter(h => h.value >= PILE.least).sort((a, b) => b.value - a.value).slice(0, 4);
    for (const h of piles) { h.x /= h.value; h.z /= h.value; }
  }
  // (Two heaps the same way are one arrow: the dearer.)
  const sameWay = (a, b) => { const w = Math.atan2(a.dy, a.dx) - Math.atan2(b.dy, b.dx); return Math.cos(w) > 0.75; };
  // An arrow on the free edge toward (x, z), if that place is off the screen or under the HUD's sheet. Returns whether it stands.
  function point(i, kind, x, z, words) {
    const { w, h } = size, sheet = hud.tray && hud.sheet?.() || 0, box = { x0: 30, x1: w - 30, y0: 70, y1: h - Math.max(40, sheet + 26) };
    const p = hud.project(x, 0.5, z);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    if (!p.behind && p.x > 8 && p.x < w - 8 && p.y > 60 && p.y < h - Math.max(10, sheet)) return false;
    const k = p.behind ? -1 : 1, dx = (p.x - w / 2) * k, dy = (p.y - (box.y0 + box.y1) / 2) * k;
    if (taken.some(o => sameWay(o, { dx, dy })) || !edgeSpot(dx, dy, box, keepOut, taken, 20, spot, 36)) return false;
    const node = pin(i);
    visible(node, true);
    if (node._agKind !== kind) {
      node._agKind = kind;
      flag(node, 'acorns', kind === 'acorns'); flag(node, 'lost', kind !== 'acorns');
      node.lastChild.replaceChildren(...(kind === 'acorns' ? [art('acorn'), el('b')] : [el('b')]));
    }
    label(node.lastChild.lastChild, words);
    node.style.translate = Math.round(spot.x) + 'px ' + Math.round(spot.y) + 'px';
    node.firstChild.style.transform = 'rotate(' + Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 'deg)';
    taken.push({ x: spot.x, y: spot.y, dx, dy });
    return true;
  }
  // The tower the loss card said to change, while the retried wave waits and it still stands. Returns it when it is off the screen (an arrow then says where).
  function swapTag(s, sim) {
    const t = swap && s.phase === 'countdown' && sim.retryWaits ? s.towers.find(o => o.plotId === swap.plotId && o.type === swap.from) : null;
    if (!t) { if (mark) visible(mark, false); return null; }
    if (!mark) { mark = el('div', 'ag-field-tag ag-lost-road ag-swap-here'); mark.append(el('b')); label(mark.firstChild, FEEL_TEXT.swap); hud.world?.append(mark); }
    const p = hud.project(t.x, 2.6, t.z), seen = !p.behind && p.x > 0 && p.x < size.w && p.y > 120 && p.y < size.h - (hud.sheet?.() || 0);
    visible(mark, seen);
    if (seen) mark.style.translate = Math.round(Math.max(92, Math.min(size.w - 92, p.x))) + 'px ' + Math.round(p.y) + 'px';
    return seen ? null : t;
  }
  // '여기로 33마리 왔어요': beside the road the barn lost most on, while the retried wave waits.
  function lostTag(s, sim) {
    const on = lost && s.phase === 'countdown' && sim.retryWaits;
    const far = swapTag(s, sim);
    if (!on) { if (tag) visible(tag, false); if (sim.retryWaits) { taken.length = 0; hide(far && point(1, 'road', far.x, far.z, FEEL_TEXT.swapFar) ? 2 : 0); if (pins[0]) visible(pins[0], false); } return; }
    if (map !== sim.map) { map = sim.map; lanes = routes(map); }
    const route = lanes?.get(lost.id);
    if (!route) return;
    if (!tag) { tag = el('div', 'ag-field-tag ag-lost-road'); tag.append(el('b')); hud.world?.append(tag); }
    sampleRoute(route, Math.max(2, route.length - 11), at);
    const p = hud.project(at.x, 0.3, at.z), w = size.w, h = size.h - (hud.sheet?.() || 0), seen = !p.behind && p.x > 0 && p.x < w && p.y > 120 && p.y < h;
    visible(tag, seen);
    label(tag.firstChild, FEEL_TEXT.road(lost.n));
    if (seen) tag.style.translate = Math.round(Math.max(92, Math.min(w - 92, p.x))) + 'px ' + Math.round(p.y - 12) + 'px';
    taken.length = 0;
    const here = !seen && point(0, 'road', at.x, at.z, number(lost.n) + '마리'), there = far && point(1, 'road', far.x, far.z, FEEL_TEXT.swapFar);
    if (!here && pins[0]) visible(pins[0], false);
    hide(there ? 2 : 1);
  }
  const calm = () => { if (hush) { hush = false; flag(hud.root, 'ag-ending', false); } };
  return {
    reset() {
      calm();
      const s = hud.state?.(), same = run !== null && run === s?.run?.seed && s?.chapter === moments.now.stage;
      // A retry of a wave keeps the stage's moments and the road that was lost; the stage from its beginning keeps the road alone, for its feats are made
      // again; another stage or run starts clean.
      if (same && s.wave.latestIndex < 0) newStage(s.chapter);
      if (!same) { run = s?.run?.seed ?? null; lost = null; newRun(); newStage(s?.chapter ?? 0); }
      sweepAt = fellAt = -9; piles = []; thud = -1; falls = []; fallen = 0;
      hide(); if (tag) visible(tag, false);
    },
    // Every batch of events, after the HUD has taken it. ending: it holds the stage's clear or the victory.
    handle(events, live, ending) {
      const now = moments.now;
      let felled = 0;
      for (const e of events) switch (e.type) {
        case 'chapterStart': if (now.stage !== live.chapter) { newStage(live.chapter); lost = null; } break;
        case 'waveStart': lost = null; moments.now.roads.clear(); break;
        case 'leak': if (e.pathId) moments.now.roads.set(e.pathId, (moments.now.roads.get(e.pathId) ?? 0) + 1); break;
        case 'lost': lost = worstRoad(); if (lost?.n < LOST_LEAST) lost = null; swap = null; break;
        case 'kill': if (!e.boss && !e.decoy) felled++; break;
        case 'sweep': sweepAt = clock; break;
        case 'hordeSwept': sweepAt = clock; if (e.blow) now.blows++; break;
        case 'doorSaved': now.saved++; break;
        case 'formMade': { const f = hud.sim?.()?.formInfo?.(e.card); if (f?.name) now.forms.push(f.name); break; }
        case 'callPrize':
          hud.enqueue(FEEL_TEXT.dared, FEEL_TEXT.paid(number(e.coins), live.chapter >= SKILL_CHAPTER.honey && e.pot >= 1 ? Math.round(e.pot) : 0, Math.round(100 * e.log)), 'coin', 'toast', { duration: 2000, ttl: 1500 });
          hud.haptic(24); break;
        case 'stageEnd':
          // The leader's end has the whole screen: the sheet, the card's button and the warnings about him step aside until the clear word.
          if (e.how === 'felled') thud = 1.0;
          if (e.how !== 'plain') { hush = true; flag(hud.root, 'ag-ending', true); }
          break;
        case 'chapterClear': case 'victory': case 'lost': calm(); break;
      }
      // The stage's fullest sweep by the sim's own count (data/v6/waves.js HORDE.sweepWindow), when no view says the number (update).
      if (!felled) return;
      fellAt = clock;
      const span = v6Of(live)?.horde?.sweepWindow ?? 1.5;
      if (falls.length && falls[0].t > live.t) { falls = []; fallen = 0; }
      falls.push({ t: live.t, n: felled }); fallen += felled;
      while (falls[0].t < live.t - span) fallen -= falls.shift().n;
      if (!counted) moments.now.sweep = Math.max(moments.now.sweep, Math.min(fallen, hud.sim?.()?.sweepBest ?? fallen));
    },
    // Every frame the HUD steps. word: what the big ×N on the field says now (view/crowd.js; null without a view): the card keeps the biggest the player saw.
    update(live, sim, dt, word = null, loud = false) {
      clock += dt;
      counted = word !== null;
      if (word > moments.now.sweep) moments.now.sweep = word;
      flag(hud.root, 'ag-loud', loud);   // (the field's tags step back while the big count or a loud word is up: style)
      if (hush) hud.drop?.(n => OVER.has(n.kind) || n.id === 'crate');
      if (thud > 0 && (thud -= dt) <= 0) hud.haptic(70);
      const field = live.phase === 'wave' || live.phase === 'countdown';
      if (!field || sim.retryWaits) { if (!sim.retryWaits) hide(); lostTag(live, sim); return; }
      if (clock >= lookAt) { lookAt = clock + LOOK; gather(live); measureKeepOut((hud.root ?? document).querySelectorAll(KEEP), keepOut); }
      taken.length = 0;
      // (While a sweep's count is up, the edge is its own: the acorns can wait to be pointed at.)
      const counting = clock - sweepAt < QUIET || fallen >= 8 && clock - fellAt < QUIET;
      let n = 0;
      // Teeth in the door and the barn off the screen: that arrow first, whatever else is up.
      if (live.enemies.some(e => e.gnaw !== undefined && e.hp > 0) && point(n, 'door', live.barn.x, live.barn.z, FEEL_TEXT.door)) n++;
      if (!counting) for (let i = 0, shown = 0; i < piles.length && shown < PILE.most; i++) if (point(n, 'acorns', piles[i].x, piles[i].z, number(piles[i].value))) { n++; shown++; }
      hide(n);
      lostTag(live, sim);
    },
    // ui/screens.js: the loss card is being made; what it advises is marked on the field when the wave is played again.
    advise(leaks, s) { swap = lossSwap(leaks, s); },
    // Is this awakening the first of its family in the run (the full banner), or one more (the light at the tower says it)?
    wakes(e, live) {
      if (e.tier > 1) return false;
      const steps = awakenAt(v6Of(live));
      return !live.towers.some(t => t.id !== e.towerId && t.type === e.family && t.level === 5 && tierAt(t.starUps?.length ?? 0, steps) > 0);
    },
    // The call button's two lines, from the HUD's own words; may return others (sim.callPrize, sim.retryWaits).
    callWords(live, sim, words) {
      if (sim.retryWaits) flag(hud.call, 'dare', false);
      if (sim.retryWaits) return [FEEL_TEXT.ready, FEEL_TEXT.waits((sim.shopOpen || !!sim.checkpoints?.wave?.retried) && live.towers.length > 0)];
      // (손보는 시간: a late stage opens, and until its first wave a tower sells for all it took.)
      if (sim.shopOpen) return [FEEL_TEXT.ready, Math.ceil(live.wave.nextIn ?? live.phaseT) + '초 · ' + FEEL_TEXT.waits(live.towers.length > 0)];
      const p = sim.callPrize;
      flag(hud.call, 'dare', !!p);
      if (!p) return words;
      const w = live.wave, secs = w.nextIn == null ? 0 : Math.ceil(w.nextIn), h = live.hero;
      const pot = live.chapter >= SKILL_CHAPTER.honey ? Math.round(Math.min(h.honeyCd, p.pot)) : 0, log = h.ultReady ? 0 : Math.round(100 * p.log);
      return [FEEL_TEXT.dare(number(w.callBonus + p.coins)), FEEL_TEXT.prize(p.field, secs, pot, log)];
    },
    // Hold the waiting card's button back for now? (a sweep under way)
    holdsCard(live) { return hush || clock - sweepAt < CARD_WAIT; },
    // Seconds the stage's clear banner waits for the beat before it. (The sim itself keeps that beat: sim/feel.js clearWaits.)
    clearHold(e, live) { return 0; },
  };
}
