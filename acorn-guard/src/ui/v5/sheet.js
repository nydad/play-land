// The one sheet of the v5 screens. On an empty site it is the build sheet (nine families, then the picked one's job, what it beats and loses to, its
// links here); on a tower it is the evolution sheet (two forms side by side, or the one finale with its recipe). Nothing is bought by a first tap.
import { h, pic, press, label, visible, flag, won, rebuild } from './dom.js';
import { glyph, towerArt } from './glyphs.js';
import { BRACES, braceStep, GROW, T, ROMAN, BLOCK, ROLL, shutOf, rejectWord, traitLine, THREAT } from './text.js';
import { FORMS, nameOfFamily, formName, resonances } from './recipes.js';
import { braceRow, buildRows, evolveRows, linkedPlots, plotOf, powerOf, siteKey, threatsNext, towerAt, waryOf } from './model.js';
import { makeSpend } from './spend.js';

const TARGETS = { first: '앞선 놈', strong: '튼튼한 놈', close: '가까운 놈', last: '뒤처진 놈' };
const word = w => THREAT[w] ?? w;
const tags = (list, cls, name) => list.length ? h('p', 'v-tags ' + cls, pic(glyph(cls === 'good' ? 'up' : 'down')), h('span', '', h('small', 'v-sr', name), list.map(word).join(' · '))) : null;
const price = (n, short) => h('span', 'v-price' + (short ? ' short' : ''), pic(glyph('acorn')), h('b', '', won(n)));
export const steps = (level, cls = '') => { const n = h('span', 'v-steps ' + cls); for (let i = 1; i <= 3; i++) n.append(h('i', i <= level ? 'on' : '')); n.setAttribute('role', 'img'); n.setAttribute('aria-label', level + '단'); return n; };

export function makeSheet(root, { command, getSim, getState, onPreview, onClose, onReject, onDone }) {
  const node = h('section', 'v-sheet'); node.hidden = true; node.dataset.widget = ''; node.setAttribute('role', 'region');
  const head = h('header', 'v-sheet-head'), body = h('div', 'v-sheet-body'), foot = h('footer', 'v-sheet-foot');
  node.append(head, body, foot); root.append(node);
  let plotId = null, mode = '', sellAt = -1e9, scrolls = false, shown = false, leaving = 0;
  const spend = makeSpend({ send: command, key: () => siteKey(getState(), plotId) });
  const closeBtn = () => { const b = press(h('button', 'v-x', pic(glyph('close'))), () => onClose()); b.setAttribute('aria-label', '닫기'); return b; };

  function buy(cmd) {
    const answer = spend.confirm(cmd);
    if (!answer) return;
    if (answer.ok === false) onReject(answer.reason);
    else { spend.clear(); onDone(cmd, answer); }
  }
  // A linked neighbour: its sign, its stage, or an empty site.
  function linkChip(s, id) {
    const t = towerAt(s, id);
    if (!t) return h('span', 'v-link empty', pic(glyph('link')), T.build);
    return h('span', 'v-link', pic(towerArt(t.type, t.form)), (formName(t.form) ?? nameOfFamily(t.type)), h('i', '', ROMAN[t.level] ?? ''));
  }
  // How strong the living links make a finale (A1): three pegs and the sim's sentence.
  const COUNT = ['', '하나', '둘', '셋'];
  function powerLine(pw) {
    if (!pw) return null;
    const pegs = h('i', 'v-pegs'); for (let i = 1; i <= 3; i++) pegs.append(h('i', i <= pw.lines ? 'on' : ''));
    return h('p', 'v-power' + (pw.asleep ? ' asleep' : ''), pegs, h('span', '', pw.text || (pw.asleep ? T.asleep : '이은 줄 ' + COUNT[Math.min(3, pw.lines)] + '. 힘 +' + pw.pct + '%')));
  }
  // ---- a site something still lies on: the rock, the log pile, a site the night took
  function shut(s, sim, plot) {
    const kind = plot.shut, row = ROLL[kind], state = s.set?.state ?? 'locked', ready = !!row && state === 'ready', act = 'roll';
    rebuild(head, 'x' + plotId + kind, () => [h('h2', '', row?.name ?? shutOf(kind).name), h('span', 'v-gap'), closeBtn()]);
    if (rebuild(body, 'x' + kind + state, () => row
      ? h('div', 'v-thing', pic(glyph(kind), 'v-thing-art'), h('div', '', h('p', 'v-job', row.text), h('ul', '', h('li', '', '빈자리에 초소를 세울 수 있다'), h('li', 'once', '한 번뿐이다'))))
      : h('p', 'v-job', shutOf(kind).text))) node.dataset.mode = 'thing';
    const sure = spend.picked === act;
    rebuild(foot, 'x' + kind + state + sure, () => {
      if (!row) return [];
      if (!ready) return [h('p', 'v-go idle', state === 'rolling' || state === 'gone' ? '이미 썼다' : row.wait)];
      return [press(h('button', 'v-go' + (sure ? ' sure' : ''), h('span', '', sure ? row.sure : row.act)), () => { if (spend.picked !== act) { spend.pick(act); refresh(getState(), getSim()); } else buy({ type: 'roll' }); })];
    });
    onPreview(plotId, null, null);
  }
  // ---- the build sheet
  function build(s, sim) {
    const rows = buildRows(s, sim, plotId), plot = plotOf(s, plotId), linked = linkedPlots(s, sim, plotId);
    if (!rows.some(r => r.family === spend.picked)) spend.clear();
    const cur = rows.find(r => r.family === spend.picked) ?? null, coming = threatsNext(s), all = rows.every(r => r.first);
    rebuild(head, 'b' + plotId + (plot?.high ? 'h' : '') + (plot?.trait ?? ''), () => [h('h2', '', plot?.high ? '고지' : T.build), h('small', plot?.trait ? 'v-trait ' + plot.trait : '', plot?.trait ? traitLine(plot.trait, nameOfFamily) : plot?.high ? '사거리 ×1.35. 줄이 적다' : ''), h('span', 'v-gap'), closeBtn()]);
    const key = JSON.stringify([rows.map(r => [r.family, r.cost, r.affordable, r.first, r.reso.length > 0, r.locked, r.favoured]), cur, linked.map(id => siteKey(s, id)), [...coming]]);
    if (rebuild(body, 'b' + plotId + key, () => {
      const grid = h('div', 'v-kinds');
      rows.forEach((r, i) => {
        const b = press(h('button', 'v-kind' + (r === cur ? ' on' : '') + (r.affordable ? '' : ' poor') + (r.reso.length ? ' reso' : '') + (r.favoured ? ' far' : ''), pic(towerArt(r.family)), h('b', '', r.name), h('small', '', won(r.cost))), () => tapKind(r.family));
        if (r.first && !all) b.append(h('i', 'v-first')); if (r.reso.length) b.append(h('i', 'v-spark', pic(glyph('reso'))));
        // What it beats, lit when the next wave brings it.
        const good = r.beats.map(w => [w, coming.has(w)]); if (good.length) b.append(h('i', 'v-beats', ...good.map(([w, on]) => pic(glyph(w === 'tank' ? 'boss' : w), on ? 'on' : ''))));
        b.setAttribute('aria-pressed', String(r === cur)); b.setAttribute('aria-keyshortcuts', String(i + 1)); b.dataset.family = r.family;
        b.setAttribute('aria-label', [r.name, '도토리 ' + won(r.cost), r.first && T.first, r.reso.length && T.reso, r.beats.some(w => coming.has(w)) && T.answers].filter(Boolean).join(' · '));
        grid.append(b);
      });
      const lit = rows.some(r => r.beats.some(w => coming.has(w)));
      grid.append(h('p', 'v-legend', lit && h('span', 'v-answers', pic(glyph('swarm')), T.answers), rows.some(r => r.first) && h('span', '', !all && h('i', 'v-first'), T.first)));
      const more = h('div', 'v-kind-more');
      if (!cur) more.append(h('p', 'v-job', T.siteHint), h('div', 'v-links', ...(linked.length ? linked.map(id => linkChip(s, id)) : [h('span', 'v-link none', T.noLinks)])));
      else {
        more.append(h('p', 'v-job', cur.job), h('div', 'v-tag-row', tags(cur.beats, 'good', T.beats), tags(cur.loses, 'bad', T.loses)));
        const list = h('div', 'v-links');
        for (const id of linked) {
          const t = towerAt(s, id), r = t && resonances(cur.family, t.type, null, t.form ?? null)[0], chip = linkChip(s, id);
          if (r) { chip.classList.add('reso'); chip.append(h('em', '', r.name + '의 ' + T.partner)); }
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
      h('span', '', h('b', '', T.partner + ' ' + nameOfFamily(r.partner), h('small', '', state === 'met' ? T.near : state === 'raw' ? T.nearRaw : T.far)), h('span', 'v-bonus', r.resoText)));
  }
  function formCard(r, family, s) {
    const on = spend.picked === r.id, finale = FORMS[r.id]?.stage === 2 ? Object.values(FORMS).find(f => f.from === r.id) : null;
    const b = press(h('button', 'v-form' + (on ? ' on' : '') + (r.ok ? '' : ' poor'),
      h('span', 'v-form-top', pic(towerArt(family, r.id), 'v-form-art'), h('span', '', h('b', 'v-name', r.name), h('small', '', r.job || r.desc))),
      h('dl', 'v-stats', ...r.stats.map(statLine)),
      tags(r.beats, 'good', T.beats), tags(r.loses, 'bad', T.loses),
      // Where the branch ends, before it is chosen: what the finale does, and what its partner adds.
      finale && h('p', 'v-end', h('b', '', h('small', '', '끝'), finale.name), h('span', '', finale.desc)),
      partnerLine(finale ? { ...r, partner: r.partner ?? finale.partner, resoText: finale.reso } : r, s)), () => tapForm(r));
    b.setAttribute('aria-pressed', String(on)); b.dataset.form = r.id; return b;
  }
  function finaleCard(r, family, s) {
    const n = h('div', 'v-form v-finale' + (r.ok ? '' : ' poor'),
      h('span', 'v-form-top', pic(towerArt(family, r.id), 'v-form-art'), h('span', '', h('b', 'v-name', r.name), h('small', 'v-only', T.finale + '. ' + (r.reason === 'unique' ? T.taken : T.only)))),
      h('p', 'v-job', r.desc || r.job),
      h('dl', 'v-stats', ...r.stats.map(statLine)));
    const need = r.reason === 'needsNeighbour', power = powerLine(need ? null : powerOf(s, getSim(), towerAt(s, plotId), getSim().towerInfo(towerAt(s, plotId).id), r.id));
    const recipe = h('div', 'v-recipe', h('p', need ? 'no' : 'yes', pic(glyph(need ? 'linkOff' : 'link')), h('span', '', T.need)), power,
      h('p', 'v-reso ' + (r.partnerReady ? 'yes' : 'no'), pic(glyph('reso')), h('span', '', h('b', '', T.partner + '은 ' + nameOfFamily(r.partner) + (r.partnerReady ? '. ' + T.near : '')), h('small', '', r.resoText))));
    n.append(recipe); return n;
  }
  function tower(s, sim, t) {
    const info = sim.towerInfo(t.id); if (!info) return;
    const rows = evolveRows(info, s.money), linked = linkedPlots(s, sim, plotId);
    const brace = braceRow(info, s.money);
    if (brace && !brace.full) { if (spend.picked !== 'brace' + brace.step) spend.pick('brace' + brace.step); }
    else if (rows.length === 1 && spend.picked !== rows[0].id) spend.pick(rows[0].id);
    else if (!rows.some(r => r.id === spend.picked)) spend.clear();
    const selling = performance.now() - sellAt < 2500, cut = t.level === 3 && info.sellValue <= .75 * (info.invested ?? 0), kept = !!s.night && s.stage5 === 4, power = powerOf(s, sim, t, info), wary = waryOf(s, t.type), reso = info.resonance ?? null, boosted = s.hero.boost === t.id;
    const title = formName(t.form) ?? nameOfFamily(t.type);
    rebuild(head, 't' + t.id + t.level + title + info.sellValue + selling + info.targetMode + (kept && t.buildT >= 4), () => {
      const sell = press(h('button', 'v-small' + (selling ? ' sure' : ''), h('span', '', h('span', '', selling ? T.sellSure : T.sell, ' ', h('b', '', won(info.sellValue ?? 0))), cut && h('small', '', T.sellCut))), () => {
        if (performance.now() - sellAt < 250) return;
        if (performance.now() - sellAt < 2500) { sellAt = -1e9; const a = spend.confirm({ type: 'sell', plotId }); if (a?.ok === false) onReject(a.reason); else if (a) onDone({ type: 'sell' }); }
        else { sellAt = performance.now(); refresh(getState(), getSim()); }
      });
      const modes = Object.keys(TARGETS), aim = info.targetMode in TARGETS && t.type !== 'trap' && t.type !== 'scarecrow' && t.type !== 'fountain'
        ? press(h('button', 'v-small', h('span', '', h('small', '', T.aim), TARGETS[info.targetMode]), pic(glyph('swap'))), () => { command({ type: 'targetMode', plotId, mode: modes[(modes.indexOf(info.targetMode) + 1) % modes.length] }); refresh(getState(), getSim()); }) : null;
      return [h('span', 'v-head-name', h('h2', '', title), steps(t.level)), h('span', 'v-gap'), aim, kept && t.buildT >= 4 ? h('small', '', T.noSell) : sell, closeBtn()];
    });
    const key = JSON.stringify([rows.map(r => ({ ...r, short: 0 })), spend.picked, linked.map(id => siteKey(s, id)), reso, info.desc, boosted, power, brace?.step, brace?.full, wary]);
    if (rebuild(body, 't' + t.id + t.level + key, () => {
      const out = [];
      if (wary > 0) out.push(h('p', 'v-wary', pic(glyph('down')), h('span', '', GROW.waryLong(wary))));
      if (rows.length > 1) out.push(h('div', 'v-forms', ...rows.map(r => formCard(r, t.type, s))));
      else if (rows.length) out.push(finaleCard(rows[0], t.type, s));
      else {
        const f = FORMS[t.form];
        out.push(h('div', 'v-form v-finale full', h('span', 'v-form-top', pic(towerArt(t.type, t.form), 'v-form-art'), h('span', '', h('b', 'v-name', title), h('small', 'v-only', T.finale))),
          h('p', 'v-job', info.desc || info.role || ''), powerLine(power),
          brace && h('ul', 'v-braces', ...BRACES.map(([name, gain, art], i) => h('li', brace.full || i < brace.step ? 'on' : i === brace.step ? 'next' : '', pic(glyph(art)), h('span', '', h('b', '', name), h('small', '', gain))))),
          (reso?.text || f?.reso) && h('p', 'v-reso ' + (reso?.active ? 'yes' : 'no'), pic(glyph('reso')), h('span', '', h('b', '', reso?.active ? T.reso : T.partner + '은 ' + nameOfFamily(reso?.partner ?? f.partner) + '. ' + T.far), h('small', '', reso?.text || f.reso)))));
      }
      if (rows.length !== 2 || !linked.length) out.push(h('div', 'v-links', ...(linked.length ? linked.map(id => linkChip(s, id)) : [h('span', 'v-link none', T.noLinks)])));
      return out;
    })) node.dataset.mode = rows.length > 1 ? 'forms' : 'finale';
    const cur = rows.find(r => r.id === spend.picked) ?? null;
    if (brace) {
      rebuild(foot, 'brace' + brace.step + brace.cost + brace.ok + brace.short + brace.full, () => {
        if (brace.full) return [h('p', 'v-go idle', GROW.braceFull)];
        const b = press(h('button', 'v-go', h('span', '', brace.ok ? GROW.brace : BLOCK[brace.reason]?.(won(brace.short)) ?? rejectWord(brace.reason)), brace.ok && h('em', '', braceStep(brace.step)[1]), price(brace.cost, brace.reason === 'money')), () => { if (brace.ok) buy({ type: 'brace', plotId }); });
        if (!brace.ok) b.setAttribute('aria-disabled', 'true'); return [b];
      });
      onPreview(plotId, t.type, null); return;
    }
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
    if (!shown || !s || !sim) return;
    const t = towerAt(s, plotId), plot = plotOf(s, plotId), now = t ? 'tower' : plot?.shut ? 'shut' : 'build';
    if (now !== mode) { mode = now; spend.clear(); }
    t ? tower(s, sim, t) : plot?.shut ? shut(s, sim, plot) : build(s, sim);
    // Only a list longer than its room keeps the finger for scrolling (v5.css touch-action); the rest of the sheet gives a drag to the stick.
    scrolls = body.scrollHeight > body.clientHeight + 2; flag(node, 'scrolls', scrolls);
  }
  return {
    node, refresh,
    get open() { return shown; }, get plotId() { return plotId; }, get scrolls() { return scrolls; }, get picked() { return spend.picked; },
    show(id, s, sim) { if (plotId !== id) spend.clear(); plotId = id; sellAt = -1e9; mode = ''; head._vKey = body._vKey = foot._vKey = ''; clearTimeout(leaving); node.classList.remove('leaving'); shown = true; node.hidden = false; body.scrollTop = 0; refresh(s, sim); },
    // It drops out of the way in 160 ms (E3): the tower must be seen when it changes.
    hide() { if (!shown) return; shown = false; node.classList.add('leaving'); clearTimeout(leaving); leaving = setTimeout(() => { node.hidden = true; node.classList.remove('leaving'); }, 160); spend.clear(); plotId = null; onPreview(null, null, null); },
    // The keyboard: 1-9 picks a family (again: builds), Q and E a form, Enter confirms.
    pickAt(i) { const b = node.querySelectorAll('.v-kind, button.v-form')[i]; b?.click(); },
    confirm() { foot.querySelector('.v-go')?.click(); },
  };
}
