// What the v5 screens pin to the field: a tower's stage and whether it can grow, the thieves (a pin that never leaves the screen while one runs), the
// linked neighbours of the open sheet, and the name card of an evolution. The ground links themselves are drawn by the view (view-hooks.md).
import { h, pic, visible, flag, label } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
import { T, ROMAN, is } from './text.js';
import { FORMS, formName, nameOfFamily, resonances } from './recipes.js';
import { linkedPlots, plotOf, towerAt } from './model.js';

function pool(layer, make) {
  const nodes = []; let used = 0;
  return { start() { used = 0; }, take() { const n = nodes[used] ?? (nodes[used] = layer.appendChild(make())); used++; visible(n, true); return n; }, end() { for (let i = used; i < nodes.length; i++) visible(nodes[i], false); }, clear() { used = 0; this.end(); } };
}
const put = (n, x, y) => { const t = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'; if (n._t !== t) { n._t = t; n.style.transform = t; } };
export function makeWorldLayer(root, project) {
  const layer = h('div', 'v-world'); layer.setAttribute('aria-hidden', 'true'); root.prepend(layer);
  const tags = pool(layer, () => h('span', 'v-tag', h('i'), h('b'))), links = pool(layer, () => h('span', 'v-near', h('i'), h('b')));
  const pins = pool(layer, () => h('span', 'v-pin', h('i', 'v-pin-arrow'), h('span', '', pic(glyph('sack')))));
  let marks = [], near = [], growable = new Set(), readyAt = 0;
  function mark(s, sim, sheet) {
    marks = [];
    const now = performance.now();
    if (now >= readyAt) {
      readyAt = now + 500; growable = new Set();
      for (const t of s.towers) if (t.level < 3 && sim.towerInfo(t.id)?.evolve?.some(e => e.ok)) growable.add(t.id);
    }
    for (const t of s.towers) if (t.plotId !== sheet.plotId) marks.push({ x: t.x, z: t.z, level: t.level, grow: growable.has(t.id), reso: !!t.reso, boost: s.hero.boost === t.id });
    near = [];
    if (sheet.open) {
      const own = towerAt(s, sheet.plotId), family = own?.type ?? sheet.picked, form = own ? own.form ?? sheet.picked : null;
      for (const id of linkedPlots(s, sim, sheet.plotId)) {
        const p = plotOf(s, id), t = towerAt(s, id); if (!p) continue;
        const r = t && FORMS[family] === undefined && family ? resonances(family, t.type, form && FORMS[form] ? form : null, t.form ?? null)[0] : null;
        near.push({ x: p.x, z: p.z, text: r ? r.name + ' ' + T.reso : t ? T.links : T.build, reso: !!r, empty: !t });
      }
    }
  }
  function frame(s, w, hgt, box) {
    tags.start(); links.start(); pins.start();
    for (const m of marks) {
      if (near.some(q => q.x === m.x && q.z === m.z)) continue;
      const at = project(m.x, 0, m.z + 1.15); if (!at || at.behind || at.x < -40 || at.x > w + 40 || at.y < 40 || at.y > hgt + 30) continue;
      const n = tags.take(); put(n, at.x, at.y);
      label(n.lastChild, m.grow ? T.evolve : ROMAN[m.level] ?? ''); flag(n, 'grow', m.grow); flag(n, 'reso', m.reso); flag(n, 'boost', m.boost); flag(n, 'finale', m.level === 3);
    }
    for (const q of near) {
      const at = project(q.x, 0, q.z + 1.15); if (!at || at.behind) continue;
      // Off the visible part of the field only a resonance is worth a word at the edge.
      if (!q.reso && (at.x < 0 || at.x > w || at.y < box.top || at.y > box.bottom)) continue;
      const n = links.take(); put(n, Math.max(34, Math.min(w - 34, at.x)), Math.max(box.top, Math.min(box.bottom - 22, at.y)));
      label(n.lastChild, q.text); flag(n, 'reso', q.reso); flag(n, 'empty', q.empty);
    }
    // A thief runs home: its pin rides over it, or waits on the screen's edge with an arrow. At most five, the closest to its burrow first.
    let thieves = 0;
    for (const e of s.enemies) {
      if (!e.home || !(e.hp > 0) || thieves >= 5) continue;
      const at = project(e.x, (e.y ?? 0) + (e.size ?? .6) * 1.7, e.z); if (!at || !Number.isFinite(at.x)) continue;
      thieves++;
      const n = pins.take(), flip = at.behind ? -1 : 1, cx = w / 2, cy = (box.top + box.bottom) / 2;
      const out = at.behind || at.x < 14 || at.x > w - 14 || at.y < box.top || at.y > box.bottom;
      if (out) {
        const dx = (at.x - cx) * flip, dy = (at.y - cy) * flip, k = Math.min((cx - 26) / Math.max(1, Math.abs(dx)), ((box.bottom - box.top) / 2 - 24) / Math.max(1, Math.abs(dy)));
        put(n, cx + dx * k, cy + dy * k); n.firstChild.style.rotate = Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 'deg';
      } else put(n, at.x, at.y);
      flag(n, 'edge', out);
    }
    tags.end(); links.end(); pins.end();
    return thieves;
  }
  // ---- the name card of an evolution
  const card = h('div', 'v-card'); card.hidden = true; root.append(card); let cardLeft = 0;
  function nameCard(e, reso) {
    const f = FORMS[e.form], finale = e.level === 3;
    card.className = 'v-card' + (finale ? ' finale' : '');
    card.replaceChildren(h('span', 'v-card-line'), pic(towerArt(e.family, e.form), 'v-card-art'), h('small', '', finale ? T.finale : nameOfFamily(e.family) + ' 2단'), h('b', 'v-name', f?.name ?? formName(e.form) ?? ''),
      finale ? h('p', '', reso ? T.reso + '. ' + (f?.reso ?? '') : '짝 ' + is(nameOfFamily(f?.partner ?? '')) + ' 곁에 서면 공명한다') : null, h('span', 'v-card-line'));
    card.hidden = false; card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    cardLeft = finale ? 2.6 : 1.5;
  }
  return {
    mark, frame, nameCard,
    tick(dt) { if (cardLeft > 0 && (cardLeft -= dt) <= 0) card.hidden = true; },
    reset() { marks = []; near = []; readyAt = 0; cardLeft = 0; card.hidden = true; tags.clear(); links.clear(); pins.clear(); },
  };
}
