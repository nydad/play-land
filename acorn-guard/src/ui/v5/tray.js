// The strip at the hero's feet: he stands at a site and its towers are there, one tap each. An empty site shows the nine families and a tap builds; a
// tower shows what it can grow into and a tap grows it. A wrong tap is taken back for a few seconds (무르기), so nothing asks twice.
// The sheet (sheet.js) is the long read behind '자세히'.
import { h, pic, press, visible, won, rebuild } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
import { braceStep, GROW, T, BLOCK, THREAT, rejectWord, traitLine } from './text.js';
import { FORMS, nameOfFamily, formName } from './recipes.js';
import { braceRow, buildRows, evolveRows, plotOf, powerOf, siteKey, threatsNext, towerAt, waryOf } from './model.js';
import { tapTime } from './spend.js';
import { steps } from './sheet.js';
import { V5_RULES } from '../../data/v5/tuning.js';

// A tap this soon after the strip changed under the finger is the rest of a double tap.
export const SETTLE = 450, FIRM = 900; // (a 덧대기 cannot be taken back: the finger that just grew the tower has to have left)
// What stands on a finished tower already.
export const bracePegs = n => { const box = h('span', 'v-pegs'); for (let i = 1; i <= 3; i++) box.append(h('i', i <= n ? 'on' : '')); if (n > 3) box.append(h('em', '', '+' + (n - 3))); return box; };
export function makeTray(root, { command, getSim, getState, onPreview, onDetail, onReject, onDone }) {
  const node = h('section', 'v-tray'), cards = h('div', 'v-tray-cards'), bar = h('div', 'v-tray-bar');
  node.hidden = true; node.dataset.widget = ''; node.setAttribute('role', 'region'); node.setAttribute('aria-label', '초소'); node.append(cards, bar); root.append(node);
  node.addEventListener('pointerdown', () => { held = false; }, true);
  let plotId = null, key = null, changedAt = -1e9, sellAt = -1e9, held = false, picked = null, shown = false;
  const fresh = () => tapTime() - changedAt < SETTLE;
  const look = id => { picked = id; onPreview(plotId, towerAt(getState(), plotId)?.type ?? id, towerAt(getState(), plotId) ? id : null); };
  // One tap, one spend: the strip has to have settled, and after a purchase it is another strip.
  function buy(cmd, block) {
    if (held || fresh()) return;
    if (block) { onReject(block); return; }
    const answer = command({ ...cmd, plotId });
    if (answer?.ok === false) onReject(answer.reason); else { onDone(cmd); refresh(getState(), getSim()); }
  }
  // The ring shows while the finger is on a card.
  function touchable(b, id) {
    b.addEventListener('pointerdown', () => look(id));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') look(id); });
    return b;
  }
  const more = () => press(h('button', 'v-tray-more', pic(glyph('up')), h('span', '', T.detail)), () => { if (!fresh()) onDetail(plotId); });
  function build(s, sim) {
    const plot = plotOf(s, plotId), rows = buildRows(s, sim, plotId), coming = threatsNext(s);
    const note = plot?.trait ? traitLine(plot.trait, nameOfFamily) : plot?.high ? '고지다. 사거리 ×1.35' : '';
    rebuild(cards, JSON.stringify(['b', plotId, rows.map(r => [r.family, r.cost, r.affordable, r.first, r.reso.length > 0, r.favoured]), [...coming]]), () => {
      const grid = h('div', 'v-kinds');
      rows.forEach((r, i) => {
        const on = r.beats.some(w => coming.has(w));
        const b = touchable(press(h('button', 'v-kind' + (r.affordable ? '' : ' poor') + (r.reso.length ? ' reso' : '') + (r.favoured ? ' far' : '') + (on ? ' answer' : ''), pic(towerArt(r.family)), h('b', '', r.name), h('small', '', won(r.cost))),
          () => buy({ type: 'build', family: r.family }, r.affordable ? null : 'money')), r.family);
        if (r.reso.length) b.append(h('i', 'v-spark', pic(glyph('reso'))));
        const good = r.beats.filter(w => coming.has(w)); if (good.length) b.append(h('i', 'v-beats', ...good.slice(0, 2).map(w => pic(glyph(w === 'tank' ? 'boss' : w), 'on'))));
        b.dataset.family = r.family; b.setAttribute('aria-keyshortcuts', String(i + 1));
        b.setAttribute('aria-label', [r.name, '도토리 ' + won(r.cost), r.job, r.reso.length && T.reso, on && T.answers].filter(Boolean).join(' · ')); grid.append(b);
      });
      grid.append(more()); return [grid];
    });
    rebuild(bar, 'b' + note, () => note ? [h('p', 'v-tray-note', note)] : []);
  }
  function growCard(r, t) {
    const finale = FORMS[r.id]?.stage === 3, blocked = !r.ok && r.reason !== 'money';
    const words = blocked ? r.reason === 'needsNeighbour' ? T.needLink : BLOCK[r.reason]?.() ?? rejectWord(r.reason) : finale ? r.desc || r.job : r.job || r.desc;
    const b = touchable(press(h('button', 'v-grow' + (r.ok ? '' : ' poor') + (blocked ? ' blocked' : '') + (finale ? ' finale' : ''),
      pic(towerArt(t.type, r.id), 'v-grow-art'),
      h('span', 'v-grow-text', h('b', '', r.name, r.partnerReady && pic(glyph('reso'), 'v-grow-reso')), h('small', '', words)),
      h('span', 'v-price' + (r.short > 0 ? ' short' : ''), pic(glyph('acorn')), h('b', '', won(r.cost)))),
      () => buy({ type: 'evolve', form: r.id }, r.ok ? null : r.reason)), r.id);
    b.dataset.form = r.id; b.setAttribute('aria-label', [r.name, words, '도토리 ' + won(r.cost), r.beats.length && T.beats + ' ' + r.beats.map(w => THREAT[w] ?? w).join(', ')].filter(Boolean).join(' · ')); return b;
  }
  // A finished tower goes on: three things to put on it, one tap each (docs/V5-GROWTH.md §1.5).
  function braceCard(r, t) {
    const [name, gain, art] = braceStep(r.step), poor = !r.ok;
    const b = press(h('button', 'v-grow finale brace' + (poor ? ' poor' : ''), h('span', 'v-grow-art v-brace-art', pic(glyph(art))),
      h('span', 'v-grow-text', h('b', '', GROW.brace, bracePegs(r.step)), h('small', '', gain)),
      h('span', 'v-price' + (r.short > 0 ? ' short' : ''), pic(glyph('acorn')), h('b', '', won(r.cost)))),
      () => { if (tapTime() - changedAt >= FIRM) buy({ type: 'brace' }, r.ok ? null : r.reason); });
    b.dataset.brace = r.step; b.setAttribute('aria-label', [GROW.brace, name, gain, '도토리 ' + won(r.cost)].join(' · ')); return b;
  }
  function tower(s, sim, t) {
    const info = sim.towerInfo(t.id); if (!info) return;
    const rows = evolveRows(info, s.money), undo = V5_RULES.undo - (t.buildT ?? 99), back = undo > 0 && (t.level === 1 || !!t.back), now = performance.now();
    const selling = now - sellAt < 2500, kept = !!s.night && s.stage5 === 4 && !back, boosted = s.hero.boost === t.id, power = t.level === 3 ? powerOf(s, sim, t, info) : null;
    const brace = braceRow(info, s.money), wary = waryOf(s, t.type);
    rebuild(cards, JSON.stringify(['t', t.id, t.level, t.form, rows.map(r => [r.id, r.cost, r.ok, r.reason, r.partnerReady]), brace && [brace.step, brace.cost, brace.ok, brace.full]]), () => brace && !brace.full ? [h('div', 'v-grows', braceCard(brace, t))] : rows.length ? [h('div', 'v-grows' + (rows.length > 1 ? ' two' : ''), ...rows.map(r => growCard(r, t)))] : []);
    rebuild(bar, JSON.stringify(['t', t.id, t.level, t.form, back, back ? Math.ceil(undo) : 0, selling, info.sellValue, boosted, t.asleep, power?.pct, kept, brace?.full, wary]), () => [
      h('span', 'v-tray-name', h('b', '', formName(t.form) ?? nameOfFamily(t.type)), steps(t.level), brace?.full && bracePegs(brace.step), boosted && h('small', 'v-peek-boost', '×1.3'), t.asleep ? h('small', 'v-peek-off', '쉰다') : wary > 0 ? h('small', 'v-peek-off', GROW.waryCut(wary)) : power?.pct > 0 && h('small', 'v-peek-boost', '+' + power.pct + '%')),
      h('span', 'v-gap'),
      back ? press(h('button', 'v-small undo', h('span', '', T.undo + ' ', h('b', '', Math.ceil(undo) + '초'))), () => { if (!fresh()) buy({ type: t.level === 1 ? 'sell' : 'undoEvolve' }); })
        : kept ? h('small', '', T.noSell)
        : press(h('button', 'v-small' + (selling ? ' sure' : ''), h('span', '', selling ? T.sellSure : T.sell, ' ', h('b', '', won(info.sellValue ?? 0)))), () => {
          if (fresh() || performance.now() - sellAt < 250) return;
          if (performance.now() - sellAt < 2500) { sellAt = -1e9; buy({ type: 'sell' }); } else { sellAt = performance.now(); refresh(getState(), getSim()); }
        }),
      press(h('button', 'v-small', h('span', '', T.detail)), () => { if (!fresh()) onDetail(plotId); })]);
  }
  function refresh(s, sim) {
    if (!shown || !s || !sim) return;
    const t = towerAt(s, plotId), k = siteKey(s, plotId) + '/' + plotId;
    if (k !== key) { key = k; changedAt = performance.now(); sellAt = -1e9; picked = null; onPreview(plotId, t?.type ?? null, null); node.dataset.mode = t ? 'tower' : 'build'; }
    t ? tower(s, sim, t) : build(s, sim);
  }
  return {
    node, refresh, get open() { return shown; }, get plotId() { return plotId; }, get picked() { return picked; },
    show(id, s, sim) { if (shown && plotId === id) return; plotId = id; shown = true; key = null; visible(node, true); refresh(s, sim); },
    hide() { if (!shown) return; shown = false; plotId = null; key = null; picked = null; visible(node, false); onPreview(null, null, null); },
    // Something lay over it a moment ago: the finger settles again.
    rest() { changedAt = performance.now(); },
    // A drag that began on the strip is the stick's: the card under it is not bought.
    drop() { held = true; look(null); },
    pickAt(i) { held = false; cards.querySelectorAll('.v-kind, .v-grow')[i]?.click(); },
  };
}
