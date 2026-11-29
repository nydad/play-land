import { RULESET, FAMILY_ORDER } from '../content/index.js';
import { button, el } from './dom.js';
import { t, familyName, symbol } from './labels.js';
import { oddsTable } from './supply.js';

const svg = tag => document.createElementNS('http://www.w3.org/2000/svg',tag);
export function createAct(root,api) {
  const ink = svg('svg'); ink.classList.add('ag-path-preview'); ink.setAttribute('aria-hidden','true');
  api.field.append(ink);
  let phase = '', shape = 'inner', preview = null, chosen = null, activeReel = 0, projected = null;
  function reset() {
    if (preview) api.pathPreview(null);
    preview = projected = chosen = null; phase = ''; shape='inner'; activeReel=0;
    ink.replaceChildren(); root.replaceChildren(); root.hidden=true;
  }
  function renderPath() {
    const board = api.state().board;
    preview = api.query.path(shape); api.pathPreview(preview.path);
    root.replaceChildren(el('h2','',t('act.path')));
    const revision = board.revision, choices = el('div','ag-path-choices');
    for (const id of ['inner','outer']) {
      const p = id === shape ? preview : api.query.path(id);
      const b = button(t('act.'+id),() => { shape=id; renderPath(); });
      b.append(el('small','',t('act.plots',{n:p.addedPlots.length}) + ' · ' +
        t('act.length',{n:(p.path.lengthU-board.lengthU)/RULESET.combat.unitsPerMeter})));
      b.setAttribute('aria-pressed',String(id === shape)); choices.append(b);
    }
    const confirm = button(t('act.confirm'),() => api.command('choosePath',{shape,pathRevision:revision}),'ag-primary');
    root.append(choices,confirm);
    ink.replaceChildren();
    const line=svg('polyline'); ink.append(line);
    for (const plot of preview.addedPlots) ink.append(svg('circle'));
    project();
  }
  function project() {
    if (!preview) return;
    const rect = api.field.getBoundingClientRect(), unit=RULESET.path.tileU/RULESET.combat.unitsPerMeter;
    const at = p => {
      const s=api.worldToScreen(p.x*unit,.16,p.z*unit);
      return [s.x-rect.left,s.y-rect.top];
    };
    const base = api.state().board, start = base.tiles[base.tiles.length-1];
    ink.firstChild.setAttribute('points',[start,...preview.addedTiles].map(p=>at(p).join(',')).join(' '));
    preview.addedPlots.forEach((p,i) => {
      const [x,y]=at(p), circle=ink.children[i+1];
      circle.setAttribute('cx',x); circle.setAttribute('cy',y); circle.setAttribute('r',5);
    });
  }
  function edit() {
    root.replaceChildren(el('h2','',t('machine.workshop')));
    const tabs = el('div','ag-options'), families = el('div','ag-workshop-grid');
    chosen.forEach((_,i) => {
      const b=button(t('machine.reel',{n:i+1}),() => {activeReel=i;edit();});
      b.setAttribute('aria-pressed',String(i===activeReel)); tabs.append(b);
    });
    for (const f of FAMILY_ORDER) {
      const list=chosen[activeReel], exists=list.includes(f);
      const b=button(familyName(f),() => {
        chosen[activeReel] = FAMILY_ORDER.filter(id=>id === f ? !exists : list.includes(id));
        projected=null; edit();
      });
      b.prepend(symbol(f)); b.setAttribute('aria-pressed',String(exists));
      b.disabled = exists && list.length <= RULESET.machine.minActive;
      families.append(b);
    }
    const buttons=el('div','ag-options');
    buttons.append(button(t('machine.odds'),() => {
      projected ??= api.query.editOdds(chosen);
      const current=api.query.odds();
      api.open('editOdds',t('machine.odds'),panel => {
        for (const f of FAMILY_ORDER) panel.append(el('p','',familyName(f) + ' · ' +
          current.atLeastOneCard[f]+'/'+current.denominator+' → '+projected.atLeastOneCard[f]+'/'+projected.denominator));
        oddsTable(panel,projected);
      });
    }),button(t('act.next'),() => api.command('editReel',{active:chosen.map(row=>[...row])}),'ag-primary'));
    root.append(tabs,families,buttons);
  }
  function update(s) {
    if (s.phase === phase) { if (preview) project(); return; }
    reset(); phase=s.phase;
    if (!['actPath','actReel'].includes(phase)) return;
    root.hidden=false;
    if (phase === 'actPath') renderPath();
    else { chosen=s.machine.weights.map(w=>FAMILY_ORDER.filter(f=>w[f]>0)); edit(); }
  }
  root.hidden=true;
  return {update,project,reset,destroy() {reset();ink.remove();}};
}
