// The one sheet of the v5 screens. On an empty site it is the build sheet (nine families, then the picked one's job, what it beats and loses to, its
// links here); on a tower it is the evolution sheet (two forms side by side, or the one finale with its recipe). Nothing is bought by a first tap.
import { h, pic, press, label, visible, flag, won, rebuild } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
import { T, ROMAN, BLOCK, rejectWord, is, THREAT } from './text.js';
import { FORMS, nameOfFamily, formName, resonances } from './recipes.js';
import { buildRows, evolveRows, linkedPlots, plotOf, siteKey, towerAt } from './model.js';
import { makeSpend } from './spend.js';

const TARGETS = { first: '앞선 놈부터', strong: '튼튼한 놈부터', close: '가까운 놈부터', last: '뒤처진 놈부터' };
const word = w => THREAT[w] ?? w;
const tags = (list, cls, name) => list.length ? h('p', 'v-tags ' + cls, pic(glyph(cls === 'good' ? 'up' : 'down')), h('span', '', h('small', 'v-sr', name), list.map(word).join(' · '))) : null;
const price = (n, short) => h('span', 'v-price' + (short ? ' short' : ''), pic(glyph('acorn')), h('b', '', won(n)));
export const steps = (level, cls = '') => { const n = h('span', 'v-steps ' + cls); for (let i = 1; i <= 3; i++) n.append(h('i', i <= level ? 'on' : '')); n.setAttribute('role', 'img'); n.setAttribute('aria-label', level + '단'); return n; };

export function makeSheet(root, { command, getSim, getState, onPreview, onClose, onReject, onDone }) {
  const node = h('section', 'v-sheet'); node.hidden = true; node.dataset.widget = ''; node.setAttribute('role', 'region');
  const head = h('header', 'v-sheet-head'), body = h('div', 'v-sheet-body'), foot = h('footer', 'v-sheet-foot');
  node.append(head, body, foot); root.append(node);
  let plotId = null, mode = '', sellAt = -1e9;
  const spend = makeSpend({ send: command, key: () => siteKey(getState(), plotId) });
  const closeBtn = () => { const b = press(h('button', 'v-x', pic(glyph('close'))), () => onClose()); b.setAttribute('aria-label', '닫기'); return b; };

  function buy(cmd) {
    const answer = spend.confirm(cmd);
    if (!answer) return;
    if (answer.ok === false) onReject(answer.reason);
    else { spend.clear(); onDone(cmd); }
  }
  // A linked neighbour: its sign, its stage, or an empty site.
  function linkChip(s, id) {
    const t = towerAt(s, id);
    if (!t) return h('span', 'v-link empty', pic(glyph('link')), T.build);
    return h('span', 'v-link', pic(towerArt(t.type, t.form)), (formName(t.form) ?? nameOfFamily(t.type)), h('i', '', ROMAN[t.level] ?? ''));
  }
  // ---- the build sheet
  function build(s, sim) {
    const rows = buildRows(s, sim, plotId), plot = plotOf(s, plotId), linked = linkedPlots(s, sim, plotId);
    if (!rows.some(r => r.family === spend.picked)) spend.clear();
    const cur = rows.find(r => r.family === spend.picked) ?? null;
    rebuild(head, 'b' + plotId + (plot?.high ? 'h' : ''), () => [h('h2', '', plot?.high ? '고지' : T.build), h('small', '', plot?.high ? '사거리 ×1.35. 이음이 적다' : ''), h('span', 'v-gap'), closeBtn()]);
    const key = JSON.stringify([rows.map(r => [r.family, r.cost, r.affordable, r.first, r.reso.length > 0, r.locked]), cur, linked.map(id => siteKey(s, id))]);
    if (rebuild(body, 'b' + plotId + key, () => {
      const grid = h('div', 'v-kinds');
      rows.forEach((r, i) => {
        const b = press(h('button', 'v-kind' + (r === cur ? ' on' : '') + (r.affordable ? '' : ' poor') + (r.reso.length ? ' reso' : ''), pic(towerArt(r.family)), h('b', '', r.name), h('small', '', won(r.cost))), () => tapKind(r.family));
        if (r.first) b.append(h('i', 'v-first')); if (r.reso.length) b.append(h('i', 'v-spark', pic(glyph('reso'))));
        b.setAttribute('aria-pressed', String(r === cur)); b.setAttribute('aria-keyshortcuts', String(i + 1)); b.dataset.family = r.family;
        b.setAttribute('aria-label', [r.name, '도토리 ' + won(r.cost), r.first && T.first, r.reso.length && T.reso].filter(Boolean).join(' · '));
        grid.append(b);
      });
      if (rows.some(r => r.first)) grid.append(h('p', 'v-legend', h('i', 'v-first'), T.first));
      const more = h('div', 'v-kind-more');
      if (!cur) more.append(h('p', 'v-job', T.siteHint), h('div', 'v-links', ...(linked.length ? linked.map(id => linkChip(s, id)) : [h('span', 'v-link none', T.noLinks)])));
      else {
        more.append(h('p', 'v-job', cur.job), h('div', 'v-tag-row', tags(cur.beats, 'good', T.beats), tags(cur.loses, 'bad', T.loses)));
        const list = h('div', 'v-links');
        for (const id of linked) {
          const t = towerAt(s, id), r = t && resonances(cur.family, t.type, null, t.form ?? null)[0], chip = linkChip(s, id);
          if (r) { chip.classList.add('reso'); chip.append(h('em', '', is(r.name) + ' ' + T.reso + '한다')); }
          list.append(chip);
        }
        if (!linked.length) list.append(h('span', 'v-link none', T.noLinks));
        more.append(list);
      }
      return [grid, more];
    })) node.dataset.mode = 'build';
    const short = cur && !cur.affordable;
    rebuild(foot, 'b' + (cur ? cur.family + cur.cost + cur.first + (short ? cur.short : '') : ''), () => {
      // The button keeps its place before anything is picked, so a card never jumps from under the finger.
      if (!cur) return [h('p', 'v-go idle', T.pickOne)];
      const b = press(h('button', 'v-go', h('span', '', short ? BLOCK.money(cur.short) : T.confirmBuild(cur.name)), cur.first && !short && h('em', '', T.first), price(cur.cost, short)), () => tapKind(cur.family, true));
      if (short) b.setAttribute('aria-disabled', 'true');
      return [b];
    });
    onPreview(plotId, cur?.family ?? null, null);
  }
  function tapKind(family) {
    if (spend.picked !== family) { spend.pick(family); refresh(getState(), getSim()); return; }
    buy({ type: 'build', plotId, family });
  }
  // ---- the tower sheet
  function statLine(r) {
    return h('div', 'v-stat', h('dt', '', r.name), h('dd', '', h('span', '', r.from), h('i', '', '→'), h('b', r.dir > 0 ? 'up' : r.dir < 0 ? 'down' : '', r.to)));
  }
  function partnerLine(r, s) {
    if (!r.partner) return null;
    const near = linkedPlots(s, getSim(), plotId).map(id => towerAt(s, id)).some(t => t?.type === r.partner), state = r.partnerReady ? 'met' : near ? 'raw' : 'none';
    return h('p', 'v-partner ' + state, pic(glyph(state === 'none' ? 'linkOff' : 'link')), pic(towerArt(r.partner)),
      h('span', '', h('b', '', T.partner + ' ' + nameOfFamily(r.partner)), h('small', '', state === 'met' ? T.near : state === 'raw' ? T.nearRaw : T.far)));
  }
  function formCard(r, family, s) {
    const on = spend.picked === r.id, finale = FORMS[r.id]?.stage === 2 ? Object.values(FORMS).find(f => f.from === r.id) : null;
    const b = press(h('button', 'v-form' + (on ? ' on' : '') + (r.ok ? '' : ' poor'),
      h('span', 'v-form-top', pic(towerArt(family, r.id), 'v-form-art'), h('span', '', h('b', 'v-name', r.name), finale && h('small', '', '끝은 ' + finale.name))),
      h('p', 'v-job', r.job || r.desc),
      h('dl', 'v-stats', ...r.stats.map(statLine)),
      tags(r.beats, 'good', T.beats), tags(r.loses, 'bad', T.loses),
      partnerLine(finale ? { ...r, partner: r.partner ?? finale.partner } : r, s)), () => tapForm(r));
    b.setAttribute('aria-pressed', String(on)); b.dataset.form = r.id; return b;
  }
  function finaleCard(r, family, s) {
    const n = h('div', 'v-form v-finale' + (r.ok ? '' : ' poor'),
      h('span', 'v-form-top', pic(towerArt(family, r.id), 'v-form-art'), h('span', '', h('b', 'v-name', r.name), h('small', 'v-only', T.finale + '. ' + (r.reason === 'unique' ? T.taken : T.only)))),
      h('p', 'v-job', r.desc || r.job),
      h('dl', 'v-stats', ...r.stats.map(statLine)));
    const need = r.reason === 'needsNeighbour';
    const recipe = h('div', 'v-recipe', h('p', need ? 'no' : 'yes', pic(glyph(need ? 'linkOff' : 'link')), h('span', '', '이어진 터에 다른 2단 초소')),
      h('p', 'v-reso ' + (r.partnerReady ? 'yes' : 'no'), pic(glyph('reso')), h('span', '', h('b', '', nameOfFamily(r.partner) + '이면 공명'.replace(/^이/, batch(r.partner))), h('small', '', r.resoText))));
    n.append(recipe); return n;
  }
  const batch = f => ((nameOfFamily(f).charCodeAt(nameOfFamily(f).length - 1) - 0xac00) % 28 ? '이' : '');
  function tower(s, sim, t) {
    const info = sim.towerInfo(t.id); if (!info) return;
    const rows = evolveRows(info, s.money), linked = linkedPlots(s, sim, plotId);
    if (rows.length === 1 && spend.picked !== rows[0].id) spend.pick(rows[0].id);
    else if (!rows.some(r => r.id === spend.picked)) spend.clear();
    const selling = performance.now() - sellAt < 2500, reso = info.resonance ?? null, boosted = s.hero.boost === t.id;
    const title = formName(t.form) ?? nameOfFamily(t.type);
    rebuild(head, 't' + t.id + t.level + title + info.sellValue + selling + info.targetMode, () => {
      const sell = press(h('button', 'v-small' + (selling ? ' sure' : ''), selling ? T.sellSure : T.sell, h('b', '', won(info.sellValue ?? 0))), () => {
        if (performance.now() - sellAt < 250) return;
        if (performance.now() - sellAt < 2500) { sellAt = -1e9; const a = spend.confirm({ type: 'sell', plotId }); if (a?.ok === false) onReject(a.reason); else if (a) onDone({ type: 'sell' }); }
        else { sellAt = performance.now(); refresh(getState(), getSim()); }
      });
      const modes = Object.keys(TARGETS), aim = info.targetMode in TARGETS && t.type !== 'trap' && t.type !== 'scarecrow' && t.type !== 'fountain'
        ? press(h('button', 'v-small', TARGETS[info.targetMode]), () => { command({ type: 'targetMode', plotId, mode: modes[(modes.indexOf(info.targetMode) + 1) % modes.length] }); refresh(getState(), getSim()); }) : null;
      return [h('h2', '', title), steps(t.level), h('span', 'v-gap'), aim, sell, closeBtn()];
    });
    const key = JSON.stringify([rows.map(r => ({ ...r, short: 0 })), spend.picked, linked.map(id => siteKey(s, id)), reso, info.desc, boosted]);
    if (rebuild(body, 't' + t.id + t.level + key, () => {
      const out = [];
      if (rows.length > 1) out.push(h('div', 'v-forms', ...rows.map(r => formCard(r, t.type, s))));
      else if (rows.length) out.push(finaleCard(rows[0], t.type, s));
      else {
        const f = FORMS[t.form];
        out.push(h('div', 'v-form v-finale full', h('span', 'v-form-top', pic(towerArt(t.type, t.form), 'v-form-art'), h('span', '', h('b', 'v-name', title), h('small', 'v-only', T.finale))),
          h('p', 'v-job', info.desc || info.role || ''),
          (reso?.text || f?.reso) && h('p', 'v-reso ' + (reso?.active ? 'yes' : 'no'), pic(glyph('reso')), h('span', '', h('b', '', reso?.active ? T.reso : T.resoRest + '. 짝은 ' + nameOfFamily(reso?.partner ?? f.partner)), h('small', '', reso?.text || f.reso)))));
      }
      if (rows.length !== 2 || !linked.length) out.push(h('div', 'v-links', ...(linked.length ? linked.map(id => linkChip(s, id)) : [h('span', 'v-link none', T.noLinks)])));
      return out;
    })) node.dataset.mode = rows.length > 1 ? 'forms' : 'finale';
    const cur = rows.find(r => r.id === spend.picked) ?? null;
    rebuild(foot, 't' + (cur ? cur.id + cur.cost + cur.reason + cur.short : rows.length ? 'pick' : ''), () => {
      if (!rows.length) return [];
      if (!cur) return [h('p', 'v-go idle', '하나를 고른다. 되돌릴 수 없다')];
      const why = cur.ok ? null : (BLOCK[cur.reason]?.(won(cur.short)) ?? rejectWord(cur.reason));
      const b = press(h('button', 'v-go', h('span', '', why ?? T.confirm(cur.name)), price(cur.cost, cur.reason === 'money')), () => tapForm(cur));
      if (why) b.setAttribute('aria-disabled', 'true');
      return [b];
    });
    onPreview(plotId, t.type, cur?.id ?? null);
  }
  function tapForm(r) {
    if (spend.picked !== r.id) { spend.pick(r.id); refresh(getState(), getSim()); return; }
    buy({ type: 'evolve', plotId, form: r.id });
  }
  function refresh(s, sim) {
    if (node.hidden || !s || !sim) return;
    const t = towerAt(s, plotId), now = t ? 'tower' : 'build';
    if (now !== mode) { mode = now; spend.clear(); }
    t ? tower(s, sim, t) : build(s, sim);
  }
  return {
    node, refresh,
    get open() { return !node.hidden; }, get plotId() { return plotId; }, get picked() { return spend.picked; },
    show(id, s, sim) { if (plotId !== id) spend.clear(); plotId = id; sellAt = -1e9; mode = ''; head._vKey = body._vKey = foot._vKey = ''; node.hidden = false; body.scrollTop = 0; refresh(s, sim); },
    hide() { if (node.hidden) return; node.hidden = true; spend.clear(); plotId = null; onPreview(null, null, null); },
    // The keyboard: 1-9 picks a family (again: builds), Q and E a form, Enter confirms.
    pickAt(i) { const b = node.querySelectorAll('.v-kind, button.v-form')[i]; b?.click(); },
    confirm() { foot.querySelector('.v-go')?.click(); },
  };
}
