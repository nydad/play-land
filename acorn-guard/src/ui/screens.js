import { button, el } from './dom.js';
import { t, fmt, familyName, symbol } from './labels.js';
import { FAMILY_ORDER, RULESET } from '../content/index.js';
import { clock, records, renewalRecords, receivedRecord, runRecord, shareRecord } from './share.js';

const focusable = 'button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]';
export function makeScreens(overlay,game,api) {
  const panel=el('section','ag-panel'); panel.tabIndex=-1;
  panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); overlay.append(panel);
  overlay.hidden=true;
  let screen='', previousFocus=null, summary=null, paused=false, resultPhase='', incoming=receivedRecord(location.hash);
  function open(name,title,build,back=true) {
    if (!screen) previousFocus=document.activeElement;
    screen=name; game.inert=true; overlay.hidden=false; overlay.dataset.screen=name;
    panel.replaceChildren(); panel.className='ag-panel ag-'+name; panel.setAttribute('aria-label',title);
    if (name !== 'title') panel.append(el('h2','ag-heading',title));
    build(panel);
    if (back) panel.append(button(t('menu.back'),close,'ag-secondary'));
    panel.scrollTop=0;
    (panel.querySelector('[data-initial]') ?? panel.querySelector(focusable) ?? panel).focus({preventScroll:true});
  }
  function hide() {
    screen=''; overlay.hidden=true; panel.replaceChildren(); game.inert=false;
    if (previousFocus?.isConnected && !previousFocus.closest('[hidden],[inert]')) previousFocus.focus({preventScroll:true});
    previousFocus=null;
  }
  function close() {
    if (summary) title();
    else if (paused) pause();
    else if (resultPhase) result();
    else hide();
  }
  function title() {
    open('title',t('menu.title'),p => {
      const brand=el('h1','ag-brand'), logo=el('img','ag-logo-img'); logo.src='./logo.webp';logo.alt=t('menu.title');
      logo.onerror=() => brand.replaceChildren(el('span','ag-logo',t('menu.title')));brand.append(logo);p.append(brand);
      if (summary?.hasSave) {
        const resume=button(t('menu.continue'),() => api.menu('continue'),'ag-primary');
        if (summary.wave) resume.append(el('small','',t('hud.wave',{act:summary.act,wave:summary.wave})));
        resume.dataset.initial='';p.append(resume);
      }
      p.append(button(t('menu.start'),newRun,'ag-primary'),button(t('menu.records'),book,'ag-secondary'),
        button(t('menu.settings'),preferences,'ag-secondary'),button(t('menu.help'),guide,'ag-secondary'));
    },false);
  }
  function newRun() {
    if (!summary?.hasSave && !api.state()) { api.menu('newGame'); return; }
    open('replace',t('menu.start'),p=>{
      p.append(el('p','',t('menu.replace',{},t('menu.start')+'?')),
        button(t('menu.cancel'),close,'ag-primary'),button(t('menu.start'),() => api.menu('newGame')));
    },false);
  }
  function displayRecord(p,r) {
    if (r.v === 3) {
      p.append(el('p','ag-record',t('result.summary',{wave:r.w,acorns:r.b,level:fmt(r.level)})));
      if (r.mode === 'endless') p.append(el('small','',t('result.endless')));
    } else if (r.v === 1) p.append(el('p','',t('menu.records') + ' · ' + clock(r.t.reduce((a,b)=>a+b,0))));
  }
  function book() {
    open('records',t('menu.records'),p => {
      const rows=renewalRecords(); rows.forEach(r => displayRecord(p,r));
      // The old store's readEntry can quarantine a save. Read its record JSON only.
      const old=records();
      for (const row of Object.values(old)) {
        if (row.total != null) p.append(el('p','',t('menu.records')+' · '+clock(row.total)));
        else if (row.times.some(n => n!=null)) p.append(el('p','',row.times.filter(n=>n!=null).map(clock).join(' · ')));
        if (row.endless) p.append(el('p','',t('result.endless')+' · '+fmt(row.endless)));
      }
      if (p.childElementCount===1) p.append(el('p','','—'));
    });
  }
  function preferences() {
    open('settings',t('menu.settings'),p => {
      for (const key of ['sound','music','reduceMotion']) {
        const b=button('',() => { api.setting(key,!api.settings[key]); draw(); });
        function draw() {
          b.textContent=t('menu.'+key)+(api.settings[key]?' ✓':' —');
          b.setAttribute('aria-pressed',String(!!api.settings[key]));
        }
        draw();p.append(b);
      }
    });
  }
  function guide() {
    open('guide',t('menu.help'),p=>{
      p.append(el('p','',t('machine.lineHelp')),el('p','',[t('machine.free'),t('machine.preview'),
        t('machine.holdCost',{n:RULESET.machine.holdCost})].join(' · ')),
        el('p','',[t('tower.selectPlot'),t('tower.merge'),t('tower.feed')].join(' · ')));
      for (const f of FAMILY_ORDER) {
        const entry=el('details'),name=el('summary','ag-family-row',familyName(f));
        name.prepend(symbol(f));entry.append(name,el('p','',t('familyDescription.'+f)));
        for (const branch of Object.values(RULESET.families[f].branches))
          entry.append(el('p','',t(branch.nameKey)+' · '+t('branchDescription.'+branch.id)));
        p.append(entry);
      }
    });
  }
  function pause() {
    open('pause',t('menu.pause'),p=>p.append(
      button(t('menu.resume'),()=>api.menu('resume'),'ag-primary'),
      button(t('machine.odds'),api.odds),button(t('menu.help'),guide),button(t('menu.settings'),preferences),
      button(t('menu.records'),book),button(t('menu.start'),newRun),button(t('menu.title'),()=>api.menu('title'))),false);
  }
  function result() {
    const s=api.state(); if (!s) return;
    const lost=s.phase==='lost',record=runRecord(s,api.settings.nick);
    open('result',t(lost?'result.lost':'result.victory'),p=>{
      displayRecord(p,record);
      p.append(button(t(lost?'result.retry':'result.endless'),()=>api.command(lost?'retryWave':'enterEndless',{}),'ag-primary'),
        button(t('result.share'),()=>void shareRecord(record,api.toast)),button(t('machine.odds'),api.odds),
        button(t('menu.title'),()=>api.menu('title')));
    },false);
  }
  function sync(s) {
    const next=['lost','victory'].includes(s.phase) ? s.phase : '';
    if (resultPhase===next || summary) return;
    resultPhase=next;
    if (!paused) { if(next) result(); else hide(); }
  }
  function showTitle(value) {
    summary=value; paused=false; resultPhase='';
    if (incoming) {
      const r=incoming; incoming=null;
      open('received',t('menu.records'),p=>displayRecord(p,r)); return;
    }
    title();
  }
  function key(e) {
    if (!screen) {
      if (e.key==='Escape' && api.state()) { e.preventDefault(); api.menu('pause'); }
      return;
    }
    if (e.key==='Escape') {
      e.preventDefault();
      if (screen==='pause') api.menu('resume'); else if (!['title','result'].includes(screen)) close();
      return;
    }
    if (e.key!=='Tab') return;
    const controls=Array.from(panel.querySelectorAll(focusable)).filter(n=>n.getClientRects().length);
    if (!controls.length) { e.preventDefault();panel.focus();return; }
    const edge=e.shiftKey?controls[0]:controls.at(-1);
    if (document.activeElement===edge || !panel.contains(document.activeElement)) {
      e.preventDefault();(e.shiftKey?controls.at(-1):controls[0]).focus();
    }
  }
  document.addEventListener('keydown',key);
  return {open,close,showTitle,sync, get screen(){return screen;},
    enter(){summary=null;paused=false;resultPhase='';hide();},
    setPaused(on){paused=on;if(on) pause();else close();},
    destroy(){document.removeEventListener('keydown',key);hide();overlay.remove();}};
}
