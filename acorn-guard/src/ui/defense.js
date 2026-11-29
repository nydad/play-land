import { RULESET } from '../content/index.js';
import { el, button, label } from './dom.js';
import { t, fmt, familyName, symbol, choiceName } from './labels.js';

function hp(milli) {
  const scale = BigInt(RULESET.combat.milliHpPerHp), n = BigInt(milli);
  const rest = String(n % scale).padStart(String(scale).length - 1,'0').replace(/0+$/,'');
  return fmt(n / scale) + (rest ? '.' + rest : '');
}
function statsLine(s) {
  return t('tower.range') + ' ' + s.rangeU / RULESET.combat.unitsPerMeter + ' m · ' +
    t('tower.damage') + ' ' + hp(s.damageM) + ' · ' + t('tower.period') + ' ' + (s.periodTicks / RULESET.combat.ticksPerSecond).toFixed(2) + ' s';
}

export function createDefense(root, api) {
  const hand = el('div','ag-hand'), panel = el('section','ag-inspector'), targets = el('div','ag-targets');
  const boardButton = button('⌖',() => browse(), 'ag-plots');
  boardButton.setAttribute('aria-label',t('tower.plot')); hand.setAttribute('aria-label',t('hud.hand'));
  const tray = el('div','ag-tray'); tray.append(boardButton,hand); root.append(panel,targets,tray);
  let source = null, towerId = null, revision = null, pointer = null, hover = null;
  let rolling = false, handKey = '', panelKey = '', targetKey = '', suppressClick = false;
  const field = api.field, listeners = new AbortController();
  const listen = (node,event,cb) => node.addEventListener(event,cb,{signal:listeners.signal});
  const tower = id => api.state().towers.find(x => x.id === id);
  const sourceItem = () => !source ? null : source.kind === 'card' ? api.state().hand.find(c => c.id === source.id) : tower(source.id);
  const canAct = () => api.canPlay() && ['prep','wave'].includes(api.state()?.phase);
  function candidates() {
    if (!source) return [];
    const item = sourceItem(); if (!item) return [];
    const empty = source.kind === 'card' ? api.query.legalPlacements(source.id) : [];
    return api.state().path.plots.filter(p => empty.includes(p.id) ||
      (p.towerId != null && tower(p.towerId)?.family === item.family && (source.kind === 'card' || p.towerId !== source.id)));
  }
  function preview(plotId) {
    if (source) {
      const plots = candidates(), p = plots.find(p => p.id === plotId);
      const geometry = p ? api.query.range(source,p) : null;
      api.selection({plotIds:plots.map(p => p.id),point:geometry?.point ?? null,
        radiusU:geometry?.radiusU ?? 0,intervals:geometry?.intervals ?? []});
    } else if (towerId != null) {
      const info = api.query.towerInfo(towerId);
      api.selection(info ? {plotIds:[info.plotId],point:info.point,radiusU:info.stats.rangeU,intervals:info.intervals} : null);
    } else api.selection(null);
  }
  function clear() {
    if (pointer && field.hasPointerCapture?.(pointer.id)) field.releasePointerCapture(pointer.id);
    source = towerId = hover = revision = pointer = null; rolling = false; panelKey = targetKey = '';
    api.selection(null); panel.hidden = targets.hidden = true;
    for (const b of hand.children) b.setAttribute('aria-pressed','false');
  }
  function select(kind,id) {
    if (!canAct()) return;
    source = {kind,id}; revision = api.state().path.revision; rolling = false;
    towerId = kind === 'tower' ? id : null; panelKey = targetKey = '';
    preview(null); update(api.state());
  }
  function inspect(id) {
    clear(); towerId = id; revision = api.state().path.revision;
    preview(null); update(api.state());
  }
  function send(p) {
    if (!canAct() || !source || !p || p.pathRevision !== revision || api.state().path.revision !== revision) return;
    const plot = api.state().path.plots.find(x => x.id === p.plotId);
    if (!plot) return;
    if (plot.towerId != null) {
      if (source.kind === 'tower' && source.id === plot.towerId) { inspect(plot.towerId); return; }
      api.command('merge',{source:{...source},targetTowerId:plot.towerId});
    } else if (source.kind === 'card') api.command('place',{cardId:source.id,plotId:plot.id,pathRevision:revision});
    else return;
    clear();
  }
  function browse() {
    api.open('plots',t('tower.plot'),p => {
      for (const [i,plot] of api.state().path.plots.entries()) {
        const tw = tower(plot.towerId);
        if (!tw) continue;
        p.append(button(familyName(tw.family) + ' · ' + t('tower.level',{n:fmt(tw.level)}) + ' · ' + (i+1),() => {
          api.close(); inspect(tw.id);
        }));
      }
      if (!api.state().towers.length) p.append(el('p','',t('tower.selectPlot')));
    });
  }
  function refreshTargets(s) {
    const list = candidates();
    const key = [source?.kind,source?.id,...list.map(p => p.id + '/' + p.towerId)].join(':');
    if (key === targetKey) return;
    targetKey = key; targets.replaceChildren(); targets.hidden = !source;
    if (!source) return;
    targets.append(button('×',() => { clear(); update(s); }));
    for (const p of list) {
      const tw = tower(p.towerId), pick = {plotId:p.id,pathRevision:revision};
      const name = tw ? familyName(tw.family) : t('tower.plot');
      const b = button(name + ' ' + (s.path.plots.indexOf(p)+1),() => send(pick));
      b.onfocus = () => preview(p.id); targets.append(b);
    }
  }
  function drawPanel(s) {
    const tw = tower(towerId);
    panel.hidden = !tw || !!source;
    if (panel.hidden) return;
    const key = [tw.id,tw.level,tw.stars,tw.branch,tw.targetMode,tw.starOffer?.key,s.seeds[tw.family],
      tw.stats.rangeU,tw.stats.damageM].join(':');
    if (key === panelKey) return;
    panelKey = key; panel.replaceChildren();
    const info = api.query.towerInfo(tw.id), heading = el('div','ag-inspector-head');
    heading.append(symbol(tw.family),el('strong','',familyName(tw.family)),button('×',clear));
    heading.lastChild.setAttribute('aria-label',t('menu.close')); panel.append(heading);
    const nextLevel = (BigInt(tw.stars) + 1n) * BigInt(RULESET.stars.levelsPerStar);
    const line = [t('tower.level',{n:fmt(tw.level)}),'★' + fmt(tw.stars),'→ ★ ' + t('tower.level',{n:fmt(nextLevel)})];
    if (tw.branch) line.push(t(RULESET.families[tw.family].branches[tw.branch].nameKey));
    panel.append(el('p','',line.join(' · ')),el('p','',statsLine(info.stats)));
    if (info.versus && info.versus.tank.damageM !== info.versus.other.damageM)
      panel.append(el('p','',t('tag.tank')+' · '+t('tower.damage')+' '+hp(info.versus.tank.damageM)+
        ' / '+t('tier.0')+' '+hp(info.versus.other.damageM)));
    const controls = el('div','ag-options'), mode = el('select');
    mode.setAttribute('aria-label',t('tower.target'));
    for (const id of ['first','last','strong','close']) {
      const o = el('option','',t('target.'+id)); o.value=id; mode.append(o);
    }
    mode.value = tw.targetMode; mode.onchange = () => api.command('setTarget',{towerId:tw.id,mode:mode.value});
    const feed = button(t('tower.feed') + ' (' + fmt(s.seeds[tw.family]) + ')',() => api.command('feed',{towerId:tw.id,levels:'1'}));
    feed.disabled = BigInt(s.seeds[tw.family]) < BigInt(RULESET.stars.seedsPerLevel);
    controls.append(feed,mode,button(t('tower.merge'),() => select('tower',tw.id))); panel.append(controls);
    if (info.starOffer) {
      const {key:choiceKey,choices,star} = info.starOffer;
      panel.append(el('strong','','★' + fmt(star) + ' · ' + t('tower.star')));
      for (const id of choices) {
        const b = button(choiceName(tw.family,id),() => api.command('chooseStar',{towerId:tw.id,choiceKey,cardId:id}));
        const def = RULESET.stars.traits[id], next = info.choicePreview?.find(x => x.cardId === id);
        b.append(el('small','',t(def?.descriptionKey ?? 'branchDescription.'+id)));
        if (next) b.append(el('small','','→ ' + statsLine(next.stats)));
        panel.append(b);
      }
    }
  }
  function update(s) {
    if (!s) return;
    if ((revision != null && revision !== s.path.revision) || (source && !sourceItem()) || (towerId != null && !tower(towerId))) clear();
    const key = s.hand.map(c => c.id + '/' + c.level).join(',');
    if (key !== handKey || (!key && !hand.childNodes.length)) {
      handKey = key; hand.replaceChildren();
      for (const c of s.hand) {
        const b = button('',() => { if (!suppressClick) select('card',c.id); },'ag-card');
        b.dataset.card = c.id;
        b.append(symbol(c.family),el('span','',familyName(c.family)),el('small','',t('tower.level',{n:fmt(c.level)})));
        hand.append(b);
      }
      if (!s.hand.length) hand.append(el('span','ag-empty-hand',t('tower.emptyHand')));
    }
    for (const b of hand.querySelectorAll('button')) b.setAttribute('aria-pressed',String(source?.kind === 'card' && Number(b.dataset.card) === source.id));
    if (source || !targets.hidden) refreshTargets(s);
    drawPanel(s);
  }
  function hit(event) { return api.pick(event.clientX,event.clientY); }
  function down(e) {
    if (!canAct() || !e.isPrimary || e.button !== 0) return;
    const card = e.target.closest('[data-card]');
    if (!card && e.target.closest('button,select,input')) return;
    const pick = card ? null : hit(e);
    const touched = pick?.kind === 'plot' ? api.state().path.plots.find(p => p.id === pick.plotId)?.towerId : null;
    pointer = {id:e.pointerId,x:e.clientX,y:e.clientY,pick,touched,card:card ? Number(card.dataset.card) : null,
      pathRevision:api.state().path.revision,drag:false};
    (card ?? field).setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!pointer || e.pointerId !== pointer.id || !canAct()) return;
    if (!pointer.drag && Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y) >= 8) {
      if (pointer.card != null) select('card',pointer.card);
      else if (pointer.touched != null && !rolling) select('tower',pointer.touched);
      else return;
      pointer.drag = true;
    }
    if (pointer.drag) {
      const p = hit(e), id = p?.plotId ?? null;
      if (hover !== id) { hover = id; preview(id); }
    }
  }
  function up(e) {
    if (pointer?.id !== e.pointerId) return;
    const start = pointer; pointer = null;
    if (!canAct() || start.pathRevision !== api.state().path.revision) { clear(); return; }
    if (start.drag) {
      suppressClick = true; setTimeout(() => { suppressClick = false; },0);
      const p = hit(e);
      if (p?.kind === 'plot') send(p); else clear();
      return;
    }
    if (start.card != null) return;
    const p = start.pick, end = hit(e);
    if (p?.kind !== end?.kind || p?.plotId !== end?.plotId) return;
    if (rolling && p?.kind === 'road') { api.command('logRoll',{pathRevision:p.pathRevision,u:p.u}); clear(); }
    else if (source && p?.kind === 'plot') send(p);
    else if (start.touched != null) inspect(start.touched);
    else clear();
  }
  for (const node of [field,hand]) {
    listen(node,'pointerdown',down); listen(node,'pointermove',move); listen(node,'pointerup',up);
    listen(node,'pointercancel',clear);
  }
  panel.hidden = targets.hidden = true;
  return {update,clear,get inspected(){return towerId;},log() { clear(); rolling = true; revision=api.state().path.revision; api.toast(t('hero.logTarget')); },
    destroy() { listeners.abort(); clear(); }};
}
