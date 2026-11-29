import { createMachine } from './slot/machine.js';
import { SYMBOLS } from './slot/symbols.js';
import { RULESET, FAMILY_ORDER } from '../content/index.js';
import { button, el, label } from './dom.js';
import { t, fmt, familyName, symbol, failure } from './labels.js';

function summary(ev) {
  const parts = [];
  for (const f of FAMILY_ORDER) {
    const count = ev.lines.filter(line => line.family === f).length;
    if (count) parts.push(t('machine.lines',{family:familyName(f),count}));
    if (ev.guaranteed.includes(f)) parts.push(t('machine.guaranteed',{family:familyName(f)}));
    if (ev.seedDelta[f]) parts.push(familyName(f) + ' ' + t('symbol.seed') + ' ×' + ev.seedDelta[f]);
  }
  return parts.join(' · ');
}

export function oddsTable(panel, odds, cell = [0,0]) {
  const selectors = el('div','ag-cell-picker'), table = el('table','ag-table');
  const held = odds.heldReel == null ? t('odds.unheld') : t('odds.held',{n:odds.heldReel+1});
  panel.append(el('p','',t('odds.beforeNudge') + ' · ' + held),selectors,table);
  const pickers = [];
  function redraw() {
    const [r,j] = cell;
    pickers.forEach((b,i) => b.setAttribute('aria-pressed',String(i === j * 3 + r)));
    table.replaceChildren();
    const head = table.createTHead().insertRow();
    for (const key of ['odds.family','odds.cell','odds.line','odds.card']) head.append(el('th','',t(key)));
    const body = table.createTBody();
    for (const f of FAMILY_ORDER) {
      const tr = body.insertRow(); tr.append(el('th','',familyName(f)));
      for (const n of [odds.cellCounts[r][j][f],odds.atLeastOneLine[f],odds.atLeastOneCard[f]])
        tr.insertCell().textContent = n + '/' + odds.denominator;
    }
  }
  for (let j=0;j<3;j++) for (let r=0;r<3;r++) {
    const b = button((r+1) + '·' + (j+1),() => { cell = [r,j]; redraw(); });
    pickers.push(b); selectors.append(b);
  }
  redraw();
  const breakdown = el('details');
  breakdown.append(el('summary','',t('odds.histogram')));
  odds.lineHistogram.forEach((n,i) => breakdown.append(el('p','',t('odds.lines',{n:i})+' · '+n+'/'+odds.denominator)));
  panel.append(breakdown);
}

export function createSupply(root, api) {
  const mount = el('div','ag-machine-mount'), rail = el('div','ag-supply-tools');
  const cost = button('',() => {
    const b=m();
    if (b.offer) api.open('supplyDetails',t('machine.title'),panel => {
      if (b.result) panel.append(el('p','',summary(b.result)));
      panel.append(el('p','',t('machine.cost',{n:fmt(b.price)})),el('p','',t('machine.holdCost',{n:fmt(b.holdPrice)})));
    });
    else api.toast(t('machine.holdCost',{n:fmt(b.holdPrice)}));
  },'ag-cost'), live = el('span','ag-sr');
  live.setAttribute('role','status'); live.setAttribute('aria-atomic','true');
  const claim = button(t('machine.claim'),() => {
    if (!sameGesture()) return;
    const offerId = Number(claim.dataset.offer);
    if (offerId) api.command('claim',{offerId});
  },'ag-claim');
  const nudge = button(t('machine.nudge'),() => nudgeBook());
  const pity = button(t('machine.pityTitle'),() => pityBook());
  const odds = button(t('machine.odds'),() => showOdds());
  rail.append(cost,nudge,pity,odds);
  root.append(mount,rail,live);
  let version = 0, gridKey = '', statusKey = '', selected = FAMILY_ORDER[0];
  let animating = false, timer = 0, disposed = false;
  const m = () => api.state()?.machine;
  const gestureKey = () => {
    const s=api.state();
    return s ? [s.run.id,s.run.epoch,s.wave.number,s.machine.offer?.id].join('/') : '';
  };
  let pressed=null;
  const input=new AbortController(), capture={capture:true,signal:input.signal};
  mount.addEventListener('pointerdown',()=>{pressed=gestureKey();},capture);
  mount.addEventListener('pointercancel',()=>{pressed=null;},capture);
  mount.addEventListener('keydown',()=>{pressed=gestureKey();},capture);
  mount.addEventListener('click',e=>{if(!e.detail)pressed=null;},capture);
  function sameGesture() {
    if (pressed===null || pressed===gestureKey()) return true;
    api.toast(failure('staleOffer'));return false;
  }
  const playable = () => api.canPlay() && ['prep','wave'].includes(api.state()?.phase);
  const command = (type,payload) => { if (playable()) api.command(type,payload); };
  const labels = Object.fromEntries(['title','spin','skip','hold','locked','tickets','acorns','pity','empty','up','down'].map(k => [k,t('machine.'+k)]));
  Object.assign(labels,{ settled:'', harvest:t('machine.festival'),
    reel:i => t('machine.reel',{n:i+1}), row:i => t('machine.row',{n:i+1}),
    cell:(row,reel,name) => t('machine.cell',{row:row+1,reel:reel+1,name}),
    symbols:Object.fromEntries(Object.keys(SYMBOLS).map(id => [id,familyName(id) || t('symbol.'+id)])) });
  const machine = createMachine(mount,{ labels, sound:{
    reelStart:() => api.sound('reelStart'), reelStop:i => api.sound('reelStop',i), nudge:() => api.sound('nudge'),
  }, onSpin:() => {if(sameGesture()) command('spin',{});}, onReelTap:reel => {
    const board = m();
    if (!playable() || !board?.offer || !sameGesture()) return;
    if (board.offer.state !== 'claimed') { api.toast(failure('offerOpen')); return; }
    command('hold',{offerId:board.offer.id,reel,on:board.heldReel !== reel});
  }, onReelSwipe:(reel,dir) => { if (playable() && sameGesture()) nudgeBook(reel,dir); },
  onCellTap:(row,reel) => {
    if (!playable()) return;
    const family = m().grid[reel][row];
    if (family) { selected = family; pityBook(family); }
  }, onRowTap:() => api.toast(t('machine.lineHelp')) });
  machine.setRowTabs(false);
  mount.querySelector('.fm-foot').append(claim);
  function pityBook(family) {
    api.open('pity',t('machine.pityTitle'), panel => {
      if (family) {
        const def = RULESET.families[family];
        panel.append(el('strong','',familyName(family)),el('p','',t('familyDescription.'+family)),
          el('p','',t('tower.strength')+' · '+def.strong.map(tag => t('tag.'+tag)).filter(Boolean).join(' · ')));
      }
      for (const f of FAMILY_ORDER) {
        const active = m().weights.some(row => row[f] > 0);
        const row = button(t('machine.pity',{family:familyName(f),value:m().pity[f],max:RULESET.machine.pityThreshold}),() => {
          selected = f; statusKey = ''; update(api.state()); api.close();
        },'ag-family-row');
        row.prepend(symbol(f)); if (!active) row.append(el('small','',t('machine.inactive')));
        row.setAttribute('aria-pressed',String(f === selected)); panel.append(row);
      }
    });
  }
  function showOdds() {
    const data = api.query.odds();
    if (data) api.open('odds',t('machine.odds'),panel => oddsTable(panel,data));
  }
  function nudgeBook(reel,dir) {
    const current = m(), offerId = current?.offer?.id;
    if (!offerId || current.offer.state !== 'open') return;
    const render = (panel,r,d) => {
      const args = {offerId,reel:r,dir:d}, preview = api.query.previewNudge(args);
      if (!preview?.ok) { panel.append(el('p','',failure(preview?.reason))); return; }
      const grid = el('div','ag-preview-grid');
      for (let j=0;j<3;j++) for (let i=0;i<3;i++) grid.append(symbol(preview.grid[i][j]));
      panel.append(grid,el('p','',summary(preview.evaluation)),button(t('machine.nudge') + ' ' + (r+1) + (d===1?' ↓':' ↑'),() => {
        api.close(); command('nudge',args);
      },'ag-primary'));
    };
    api.open('nudge',t('machine.nudge'),panel => {
      const bar = el('div','ag-options'), detail = el('div','ag-detail');
      for (let r=0;r<3;r++) for (const d of [-1,1]) bar.append(button((r+1)+(d===1?' ↓':' ↑'),() => {
        detail.replaceChildren(); render(detail,r,d);
      }));
      panel.append(bar,detail); render(detail,reel ?? 0,dir ?? -1);
    });
  }
  function mark(ev, quiet, currentVersion) {
    if (!ev) return;
    const lines = ev.lines, cells = lines.flatMap(l => l.cells);
    function union() { machine.highlight(cells.length ? cells : ev.nearCells,cells.length ? 'pick' : 'near'); }
    if (quiet) { union(); return; }
    live.textContent = t('machine.summary',{cards:lines.length + ev.guaranteed.length,
      seeds:Object.values(ev.seedDelta).reduce((a,b)=>a+b,0)});
    if (ev.celebration >= 2) api.sound('big',ev.celebration);
    else if (lines.length) api.sound('line',lines.length);
    else if (ev.nearCells.length) api.sound('near');
    if (api.quick()) { union(); return; }
    machine.celebrate(ev.celebration);
    function next(i) {
      if (version !== currentVersion || disposed) return;
      if (i === lines.length) { union(); return; }
      machine.highlight(lines[i].cells,'line');
      timer = setTimeout(() => next(i+1),api.quick() ? 0 : 200);
    }
    next(0);
  }
  function cancel() {
    version++; clearTimeout(timer); animating = false; gridKey = ''; statusKey = ''; live.textContent = '';
    if (m()?.grid) machine.setGrid(m().grid);
  }
  const identity = (s,m) => [s.run.id,s.run.epoch,s.wave.number,m.stripRevision,m.offer?.id,m.stops.join('/')].join(':');
  function reveal(e) {
    const s = api.state(), board = s.machine, p = e.payload;
    if (board.offer?.id !== p.offerId || e.epoch !== s.run.epoch || e.runId !== s.run.id) return;
    const v = ++version; clearTimeout(timer); animating = true; statusKey = '';
    gridKey = identity(s,board);
    const spin = e.type === 'spinOpened';
    if (spin) for (let i=0;i<3;i++) machine.setHold(i,i === p.heldReel);
    machine.setPeek(p.top,p.bottom);
    const motion = spin ? machine.spin({result:p.grid,stopAt:s.phase === 'wave' ? [.06,.12,.18] : [.64,.84,1.04],quick:api.quick()})
      : machine.nudge(p.reel,p.dir,p.newColumn);
    if (!spin && api.quick()) machine.setGrid(p.grid);
    motion.then(() => {
      if (disposed || version !== v) return;
      animating = false; statusKey = '';
      if (api.state()?.run.epoch !== e.epoch || m()?.offer?.id !== p.offerId) return;
      mark(p.evaluation,document.hidden || !api.canPlay(),v);
      update(api.state());
    });
  }
  function handle(events) {
    for (const e of events) {
      if (e.type === 'reset' || e.type === 'wavePrepared') cancel();
      if (e.type === 'spinOpened' || e.type === 'boardNudged') reveal(e);
    }
  }
  function update(s) {
    const b = s.machine, key = identity(s,b);
    if (gridKey !== key) {
      cancel(); gridKey = key; machine.setPeek(b.peek.top,b.peek.bottom);
      if (b.offer) mark(b.result,true,version);
    }
    const open = b.offer?.state === 'open', playing = playable();
    const k = [key,b.offer?.state,b.heldReel,!!b.revealLeft,b.nudgeUsed,b.price,s.wallet.acorns,
      selected,b.pity[selected],s.phase,playing,animating].join(':');
    if (statusKey === k) return;
    statusKey = k;
    const caption = t('machine.pity',{family:familyName(selected),value:b.pity[selected],max:RULESET.machine.pityThreshold});
    machine.setPity({value:b.pity[selected],max:RULESET.machine.pityThreshold,label:caption});
    machine.setCounter({tickets:null,acorns:BigInt(s.wallet.acorns)});
    machine.setEnabled(playing && !open && !b.revealLeft && BigInt(s.wallet.acorns) >= BigInt(b.price));
    if (!animating) for (let i=0;i<3;i++) machine.setHold(i,b.holds[i]);
    claim.dataset.offer = b.offer?.id ?? '';
    claim.hidden = !(open && !animating); claim.disabled = !playing || !!b.revealLeft;
    mount.classList.toggle('ag-open-offer',!claim.hidden);
    mount.classList.toggle('ag-holdable',b.offer?.state === 'claimed' || animating);
    nudge.hidden = !open; nudge.disabled = !playing || b.nudgeUsed || !!b.revealLeft || animating;
    label(cost,open && b.result && !animating ? t('machine.summary',{cards:b.result.lines.length+b.result.guaranteed.length,
      seeds:Object.values(b.result.seedDelta).reduce((a,b)=>a+b,0)}) :
      b.price === '0' ? t('machine.free') : t('machine.cost',{n:fmt(b.price)}));
    cost.title = t('machine.holdCost',{n:fmt(b.holdPrice)});
    label(pity,t('machine.pityTitle'));
    if (open && !animating) claim.title = summary(b.result);
  }
  return {handle,update,cancel,showOdds,destroy() { disposed=true; input.abort(); cancel(); machine.destroy(); }};
}
