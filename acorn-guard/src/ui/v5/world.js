// What the v5 screens pin to the field: a tower's stage and whether it can grow, the thieves (a pin that never leaves the screen while one runs), the
// linked neighbours of the open sheet, the sites a first run should take, last try's towers after a loss, and the thing to roll. The ground links themselves are drawn by the view (view-hooks.md).
import { h, pic, visible, flag, label, rebuild } from './dom.js';
import { animalArt, glyph, towerArt } from './glyphs.js';
import { T, ROMAN, ROLL, TRAITS, enemyWord } from './text.js';
import { FORMS, resonances } from './recipes.js';
import { linkedPlots, plotOf, towerAt } from './model.js';

// How long a word over a place stands (ms), by its rank, and how many at once.
const BURST_MS = { 2: 950, 3: 1350 }, BURSTS = 2;

function pool(layer, make) {
  const nodes = []; let used = 0;
  return { start() { used = 0; }, take() { const n = nodes[used] ?? (nodes[used] = layer.appendChild(make())); used++; visible(n, true); return n; }, end() { for (let i = used; i < nodes.length; i++) visible(nodes[i], false); }, clear() { used = 0; this.end(); } };
}
const put = (n, x, y) => { const t = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'; if (n._t !== t) { n._t = t; n.style.transform = t; } };
export function makeWorldLayer(root, project) {
  const layer = h('div', 'v-world'); layer.setAttribute('aria-hidden', 'true'); root.prepend(layer);
  const tags = pool(layer, () => h('span', 'v-tag', h('i'), h('b'))), links = pool(layer, () => h('span', 'v-near', h('i'), h('b')));
  const pins = pool(layer, () => h('span', 'v-pin', h('i', 'v-pin-arrow'), h('span', '', pic(glyph('sack')), h('b'))));
  // A leader off the screen: his face on the edge, on the way to him.
  const heads = pool(layer, () => h('span', 'v-pin v-head', h('i', 'v-pin-arrow'), h('span')));
  const spots = pool(layer, () => h('span', 'v-spot', h('i'))), ghosts = pool(layer, () => h('span', 'v-ghost'));
  // A leader's aim: a badge over each tower it has picked (it waits on the edge for one off the screen), the place to stand while the mound shakes, and
  // the way to a leader that lies open. Site traits wear their name until something stands there.
  const warns = pool(layer, () => h('span', 'v-pin v-warn', h('i', 'v-pin-arrow'), h('span', '', pic(glyph('aim'))))), opens = pool(layer, () => h('span', 'v-pin v-open', h('i', 'v-pin-arrow'), h('span', '', h('b', '', T.open)))), grounds = pool(layer, () => h('span', 'v-ground'));
  // 5.1.0 a word over the place where it happened (싹쓸이, a finale's first shot), and the way the crowd comes from.
  const bursts = [], words = pool(layer, () => h('span', 'v-burst', h('span', '', h('small'), h('b')))), crowds = pool(layer, () => h('span', 'v-pin v-crowd', h('i', 'v-pin-arrow'), h('span', '', h('span'), h('b'))));
  // The same word for a place off the screen: a small badge on the edge, on the way to it.
  const swept = pool(layer, () => h('span', 'v-pin v-swept', h('i', 'v-pin-arrow'), h('span', '', h('b'))));
  const AWAY = 40, gone = (at, w, hgt) => !at || at.behind || !Number.isFinite(at.x) || at.x < -AWAY || at.x > w + AWAY || at.y < -AWAY || at.y > hgt + AWAY;
  let crowd = null;
  const tells = new Map();
  let traits = [];
  let marks = [], near = [], growable = new Set(), readyAt = 0, lit = [], past = [], thing = null;
  // Every place an animal can go home to, for a thief's last metres.
  let holes = [];
  const homeGap = e => { let d = Infinity; for (const [x, z] of holes) d = Math.min(d, Math.hypot(x - e.x, z - e.z)); return d; };
  // sites: the plots to light (ids); last: [{plotId, type, form}] of the try that was lost.
  function mark(s, sim, sheet, { sites = [], last = [] } = {}) {
    marks = []; holes = (sim.map?.paths ?? []).filter(p => !s.openPaths || s.openPaths.includes(p.id)).map(p => p.points[0]);
    lit = sites.map(id => plotOf(s, id)).filter(p => p && p.towerId == null && p.id !== sheet.plotId);
    past = last.map(g => ({ ...g, plot: plotOf(s, g.plotId) })).filter(g => g.plot && g.plot.towerId == null && g.plotId !== sheet.plotId);
    thing = !sheet.open && ROLL[s.set?.kind] && s.set.state === 'ready' ? { x: s.set.x, z: s.set.z, text: ROLL[s.set.kind].act } : null;
    traits = s.plots.filter(p => TRAITS[p.trait] && p.towerId == null && !p.shut && p.id !== sheet.plotId && (s.phase === 'build' || Math.hypot(p.x - s.hero.x, p.z - s.hero.z) < 9));
    const now = performance.now();
    if (now >= readyAt) {
      readyAt = now + 500; growable = new Set();
      for (const t of s.towers) if (t.level < 3 && sim.towerInfo(t.id)?.evolve?.some(e => e.ok)) growable.add(t.id);
    }
    for (const t of s.towers) if (t.plotId !== sheet.plotId) marks.push({ x: t.x, z: t.z, level: t.level, grow: growable.has(t.id), reso: !!t.reso, asleep: !!t.asleep, boost: s.hero.boost === t.id, d: Math.hypot(t.x - s.hero.x, t.z - s.hero.z) });
    // The word on the two nearest the hero, a brass dot on the rest (E11).
    marks.filter(m => m.grow).sort((a, b) => a.d - b.d).forEach((m, i) => { m.word = i < 2; });
    near = [];
    if (sheet.open) {
      const own = towerAt(s, sheet.plotId), family = own?.type ?? sheet.picked, form = own ? own.form ?? sheet.picked : null;
      for (const id of linkedPlots(s, sim, sheet.plotId)) {
        const p = plotOf(s, id), t = towerAt(s, id); if (!p) continue;
        const r = t && FORMS[family] === undefined && family ? resonances(family, t.type, form && FORMS[form] ? form : null, t.form ?? null)[0] : null;
        near.push({ x: p.x, z: p.z, text: r ? own?.form === r.form || t.form === r.form ? r.name + ' ' + T.reso : T.partnerOf(r.name) : t ? '이어진 터' : T.build, reso: !!r, empty: !t });
      }
    }
  }
  // quiet: tower signs above this line step back while a moment's words stand there, and a word over a place stands below it.
  // reeling: the banner is saying that a leader lies open, so the edge need not say it too.
  function frame(s, w, hgt, box, quiet = 0, reeling = false) {
    words.start(); swept.start(); crowds.start(); tags.start(); warns.start(); opens.start(); grounds.start(); links.start(); pins.start(); heads.start(); spots.start(); ghosts.start();
    const inside = at => at && !at.behind && at.x > -40 && at.x < w + 40 && at.y > 40 && at.y < hgt + 30;
    // Under the HUD's own things a sign only makes both unreadable: it stays away (half: its half width).
    const under = (x, y, half, tall = 20) => (box.kept ?? []).some(([l, t, r, b]) => x + half > l && x - half < r && y + tall > t && y < b);
    for (const p of lit) { const at = project(p.x, 0, p.z); if (inside(at)) put(spots.take(), at.x, at.y); }
    for (const p of traits) { const at = project(p.x, p.high ? .9 : 0, p.z + 1.25); if (!inside(at) || under(at.x, at.y, 28)) continue; const n = grounds.take(); put(n, at.x, at.y); rebuild(n, p.trait, () => h('b', p.trait, pic(glyph(p.trait)), TRAITS[p.trait].name)); }
    for (const g of past) { const at = project(g.plot.x, .9, g.plot.z); if (!inside(at)) continue; const n = ghosts.take(); put(n, at.x, at.y); rebuild(n, g.type + '/' + g.form, () => pic(towerArt(g.type, g.form))); }
    if (thing) { const at = project(thing.x, 0, thing.z + 1.3); if (inside(at)) { const n = tags.take(); put(n, at.x, at.y); label(n.lastChild, thing.text); n.className = 'v-tag grow'; } }
    for (const m of marks) {
      if (near.some(q => q.x === m.x && q.z === m.z)) continue;
      const at = project(m.x, 0, m.z + 1.15); if (!at || at.behind || at.x < -40 || at.x > w + 40 || at.y < 40 || at.y > hgt + 30 || under(at.x, at.y, m.word ? 22 : 12)) continue;
      const n = tags.take(); put(n, at.x, at.y);
      flag(n, 'under', at.y < quiet); label(n.lastChild, m.word ? T.evolve : ROMAN[m.level] ?? ''); flag(n, 'grow', !!m.word); flag(n, 'dot', m.grow && !m.word); flag(n, 'asleep', m.asleep); flag(n, 'reso', m.reso); flag(n, 'boost', m.boost); flag(n, 'finale', m.level === 3);
    }
    for (const q of near) {
      const at = project(q.x, 0, q.z + 1.15); if (!at || at.behind) continue;
      // Off the visible part of the field only a resonance is worth a word at the edge.
      if (!q.reso && (at.x < 0 || at.x > w || at.y < box.top || at.y > box.bottom)) continue;
      const half = Math.max(34, 12 + 6.5 * q.text.length), x = Math.max(half, Math.min(w - half, at.x)), y = Math.max(box.top, Math.min(box.bottom - 22, at.y));
      if (under(x, y, half - 8)) continue;
      const n = links.take(); put(n, x, y);
      label(n.lastChild, q.text); flag(n, 'reso', q.reso); flag(n, 'empty', q.empty);
    }
    // The edge of the visible field, on the line from its middle to (at): where a badge waits for something off the screen.
    // The run of kills counts at the right edge: a badge that would lie on it slides under it.
    const clear = (x, y) => box.streak && x > w - 116 && y > (box.streakTop ?? 0) - 18 && y < box.streak + 20 ? box.streak + 20 : y;
    const edge = (n, at, inset = 26) => {
      const flip = at.behind ? -1 : 1, cx = w / 2, cy = (box.top + box.bottom) / 2, dx = (at.x - cx) * flip, dy = (at.y - cy) * flip, k = Math.min((cx - inset) / Math.max(1, Math.abs(dx)), ((box.bottom - box.top) / 2 - 24) / Math.max(1, Math.abs(dy)));
      put(n, cx + dx * k, clear(cx + dx * k, cy + dy * k)); n.firstChild.style.rotate = Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 'deg';
    };
    const off = at => at.behind || at.x < 14 || at.x > w - 14 || at.y < box.top || at.y > box.bottom;
    for (const [id, q] of tells) {
      if (s.t >= q.until) { tells.delete(id); continue; }
      for (const tid of q.towers) {
        const t = s.towers.find(o => o.id === tid), at = t && project(t.x, 2.7, t.z); if (!at || !Number.isFinite(at.x)) continue;
        const n = warns.take(), out = off(at); out ? edge(n, at) : put(n, at.x, at.y); flag(n, 'edge', out);
      }
      if (q.stand) { const at = project(q.stand.x, 0, q.stand.z + 1.6); if (at && Number.isFinite(at.x)) { if (off(at)) { const n = opens.take(); edge(n, at, 46); flag(n, 'edge', true); label(n.lastChild.firstChild, T.stand); } else { const n = tags.take(); put(n, at.x, at.y); label(n.lastChild, T.stand); n.className = 'v-tag grow'; } } }
    }
    if (!reeling) for (const e of s.enemies) if (e.boss && e.openT > 0 && e.hp > 0) { const at = project(e.x, 1.2, e.z); if (at && Number.isFinite(at.x) && off(at)) { const n = opens.take(); edge(n, at, 46); flag(n, 'edge', true); label(n.lastChild.firstChild, T.open); } }
    for (const e of s.enemies) if (e.boss && !(e.openT > 0) && e.hp > 0 && !(e.hidden && !e.revealed)) { const at = project(e.x, 1.2, e.z); if (at && Number.isFinite(at.x) && off(at)) { const n = heads.take(); edge(n, at, 30); flag(n, 'edge', true); rebuild(n.lastChild, e.type, () => pic(animalArt(e.type))); } }
    // A thief runs home: its pin rides over it, or waits on the screen's edge with an arrow. At most twelve.
    // Those that wait at one spot of the edge are one pin with their number.
    let thieves = 0; const rims = [];
    for (const e of s.enemies) {
      if (!e.home || !(e.hp > 0) || thieves >= 12) continue;
      const at = project(e.x, (e.y ?? 0) + (e.size ?? .6) * 1.7, e.z); if (!at || !Number.isFinite(at.x)) continue;
      const gap = homeGap(e), out = at.behind || at.x < 14 || at.x > w - 14 || at.y < box.top || at.y > box.bottom;
      // On the field the sack on its back says it (view/enemies.js); the pin comes for the last six metres, and for one off the screen.
      if (!out && gap >= 6) continue;
      thieves++;
      const flip = at.behind ? -1 : 1, cx = w / 2, cy = (box.top + box.bottom) / 2;
      if (out) {
        const dx = (at.x - cx) * flip, dy = (at.y - cy) * flip, k = Math.min((cx - 26) / Math.max(1, Math.abs(dx)), ((box.bottom - box.top) / 2 - 24) / Math.max(1, Math.abs(dy)));
        const x = cx + dx * k, y = clear(x, cy + dy * k), same = rims.find(r => Math.hypot(r.x - x, r.y - y) < 46);
        if (same) { same.count++; same.last ||= gap < 6; label(same.n.lastChild.lastChild, String(same.count)); flag(same.n, 'last', same.last); continue; }
        const n = pins.take(); rims.push({ n, x, y, count: 1, last: gap < 6 }); label(n.lastChild.lastChild, '');
        put(n, x, y); n.firstChild.style.rotate = Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 'deg'; flag(n, 'edge', true); flag(n, 'last', gap < 6);
        continue;
      }
      const n = pins.take(); put(n, at.x, at.y); label(n.lastChild.lastChild, ''); flag(n, 'edge', false); flag(n, 'last', gap < 6);
    }
    const now = performance.now();
    for (let i = bursts.length; i--;) if (now >= bursts[i].until) bursts.splice(i, 1);
    for (const b of bursts) {
      const at = project(b.x, 1.4, b.z); if (!at || !Number.isFinite(at.x)) continue;
      if (gone(at, w, hgt)) { const n = swept.take(); edge(n, at, 52); flag(n, 'edge', true); label(n.lastChild.firstChild, b.title); continue; }
      const n = words.take(), half = Math.min(w / 2, 24 + b.title.length * (b.rank === 3 ? 17 : 13)), y = Math.max(box.top + 48, quiet && quiet + (b.over ? 84 : 64), Math.min(box.words ?? box.bottom - 12, at.y));
      // Low on the screen the look button stands at the right edge: the word stops short of it.
      // High on it the streak's number does.
      const right = Math.max(half, w - half - (y > (box.words ?? box.bottom) - 80 ? 56 : y - 52 < (box.streak ?? 0) ? 86 : 0)); put(n, Math.max(half, Math.min(right, at.x)), y);
      if (n._b !== b) { n._b = b; n.dataset.rank = b.rank; label(n.firstChild.firstChild, b.over ?? ''); label(n.firstChild.lastChild, b.title); const a = n.firstChild; a.style.setProperty('--ms', b.until - b.at + 'ms'); a.style.animation = 'none'; void a.offsetWidth; a.style.animation = ''; }
    }
    if (crowd && now >= crowd.until) crowd = null;
    if (crowd) {
      const at = project(crowd.x, .4, crowd.z);
      if (at && Number.isFinite(at.x)) {
        const n = crowds.take(), out = at.behind || at.x < 54 || at.x > w - 54 || at.y < box.top + 20 || at.y > box.bottom - 10; out ? edge(n, at, 62) : put(n, at.x, at.y - 26); flag(n, 'edge', out);
        // The arrow stands outside the pill, whichever way it points.
        if (out) { const a = parseFloat(n.firstChild.style.rotate) * Math.PI / 180, r = Math.round(Math.min(48 / Math.max(.01, Math.abs(Math.cos(a))), 18 / Math.max(.01, Math.abs(Math.sin(a))))); if (n._r !== r) { n._r = r; n.style.setProperty('--r', r + 'px'); } }
        rebuild(n.lastChild.firstChild, crowd.enemy, () => pic(animalArt(crowd.enemy))); label(n.lastChild.lastChild, crowd.text);
      }
    }
    words.end(); swept.end(); crowds.end(); tags.end(); warns.end(); opens.end(); grounds.end(); links.end(); pins.end(); heads.end(); spots.end(); ghosts.end();
    return thieves;
  }
  // bossTell / bossOpen: which towers are aimed at, until when (the sim's own time).
  function tell(e, s) { if (e.towers?.length || e.move === 'tunnel') tells.set(e.id, { until: s.t + Math.max(.2, e.t ?? 1), towers: e.towers ?? [], stand: e.move === 'tunnel' ? { x: e.x, z: e.z } : null }); else tells.delete(e.id); }
  // rank 2 or 3 (its size); over: the small line above the word: a finale's first shot, which takes the place of the words before it.
  function burst({ x, z, title, over = '', rank = 2 }) { const at = performance.now(); if (!Number.isFinite(x) || !Number.isFinite(z)) return; if (over) bursts.length = 0; bursts.push({ x, z, title, over, rank, at, until: at + BURST_MS[rank] }); if (bursts.length > BURSTS) bursts.shift(); }
  // rushComing: whose crowd and how many (the banner has said the word), at the mouth it comes from, for as long as the warning runs and a little of the crowd itself.
  function rush(e, sim) { const p = (sim.map?.paths ?? []).find(p => p.id === e.path)?.points[0]; crowd = p ? { x: p[0], z: p[1], enemy: e.enemy, text: String(e.count), until: performance.now() + 1000 * ((e.in ?? 4) + 1.5) } : null; }
  // Is a word being said over a place? The three cards wait for it (index.js deal).
  const speaking = () => { const now = performance.now(); return bursts.some(b => now < b.until - 150); };
  const onScreen = (x, z) => !gone(project(x, 1.4, z), layer.clientWidth, layer.clientHeight);
  return { burst, onScreen, speaking, rush, mark, frame, tell, untell(id) { tells.delete(id); }, reset() { tells.clear(); bursts.length = 0; crowd = null; words.clear(); swept.clear(); crowds.clear(); traits = []; marks = []; near = []; lit = []; past = []; thing = null; readyAt = 0; for (const p of [tags, warns, opens, grounds, links, pins, heads, spots, ghosts]) p.clear(); } };
}
