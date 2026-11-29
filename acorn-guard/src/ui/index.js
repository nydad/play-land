import { RULESET } from '../content/index.js';
import { el, art, button, label } from './dom.js';
import { t, fmt, enemyName, failure } from './labels.js';
import { createSupply } from './supply.js';
import { createDefense } from './defense.js';
import { createAct } from './act.js';
import { makeScreens } from './screens.js';
import { loadSettings, saveSetting } from './share.js';

export function createUI(root,options) {
  const settings=loadSettings();
  settings.reduceMotion ??= matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state=null, onTitle=true, paused=false, folded=false, overview=false, toastTimer;
  let pending=[],painted=null;
  const game=el('main','ag-game'), head=el('header','ag-head'), hud=el('div','ag-hud');
  const field=el('div','ag-field'), dock=el('div','ag-dock'), tools=el('div','ag-field-tools');
  const hand=el('div','ag-hand-area'), supplyRoot=el('div','ag-supply'), actRoot=el('section','ag-act');
  const overlay=el('div','ag-overlay'), notice=el('div','ag-notice');
  notice.setAttribute('role','status'); notice.hidden=true;
  root.replaceChildren(game,overlay,notice); game.append(head,field,dock); head.append(hud);
  field.setAttribute('aria-label',t('hud.overview')); field.append(tools);
  dock.append(hand,supplyRoot,actRoot);
  const command=(type,payload={})=>options.onCommand({type,payload});
  const toast=message=>{
    if (!message) return;
    clearTimeout(toastTimer);notice.hidden=false;notice.textContent=message;
    toastTimer=setTimeout(()=>{notice.hidden=true;},3200);
  };
  const menu=action=>options.onMenu({action});
  const screens=makeScreens(overlay,game,{ state:()=>state,settings,command,menu,toast,
    odds:()=>supply.showOdds(),setting(key,value) {saveSetting(settings,key,value);options.onSettings({...settings});} });
  const api={field,state:()=>state,command,query:options.query,toast,open:screens.open,close:screens.close,
    canPlay:()=>!onTitle&&!paused&&!document.hidden, quick:()=>!!settings.reduceMotion,
    sound:(cue,arg)=>{if (!onTitle && !paused && !document.hidden) options.sound?.[cue]?.(arg);},
    selection:value=>options.onSelection?.(value),pathPreview:p=>options.onPathPreview?.(p),
    pick:options.pick,worldToScreen:options.worldToScreen};
  const supply=createSupply(supplyRoot,api), defense=createDefense(hand,api), act=createAct(actRoot,api);
  const barn=el('span','ag-balance'),barnText=el('b'),walletText=el('b');
  const wallet=button('',()=>screens.open('wallet',t('hud.wallet',{n:fmt(state.wallet.acorns)}),p=>{
    p.append(el('p','',t('hud.interest',{n:state.interest.projected})),el('p','',t('machine.cost',{n:fmt(state.machine.price)})),
      el('p','',t('machine.holdCost',{n:fmt(state.machine.holdPrice)})));
  }),'ag-balance');
  barn.append(art('barn'),barnText);wallet.append(art('acorn'),walletText);
  const wave=el('strong','ag-wave');
  const speed=button('',()=>command('setSpeed',{value:state.run.speed===1?2:1}));
  const pause=button('Ⅱ',()=>menu('pause')); pause.setAttribute('aria-label',t('hud.pause'));
  hud.append(barn,wallet,wave,speed,pause);
  const forecast=button('',forecastBook,'ag-forecast'); head.append(forecast);
  const map=button('⌖',()=>{overview=!overview;options.onOverview(overview);map.setAttribute('aria-pressed',String(overview));});
  map.setAttribute('aria-label',t('hud.overview'));map.title=t('hud.overview');
  const log=button(t('hero.log'),()=>defense.log(),'ag-skill'),rally=button(t('hero.rally'),()=>command('rally'),'ag-skill');
  const start=button(t('wave.start'),()=>command('startWave'),'ag-primary ag-start');
  const fold=button('',()=>{folded=!folded;layout();});
  tools.append(map,log,rally,start,fold);
  let waveKey='', layoutKey='',defKey='',forecastKey='';
  function forecastBook() {
    screens.open('forecast',t('wave.forecast'),p=>{
      const waves=[state.wave.preview,...(state.wave.forecast ?? [])].filter(Boolean);
      for (const f of waves) {
        p.append(el('h3','',t('hud.wave',{act:Math.ceil(f.number/RULESET.endless.wavesPerAct),wave:f.number})));
        for (const g of f.groups) {
          const row=el('p','ag-enemy-line');row.append(art(g.type),el('span','',t('wave.count',{name:enemyName(g.type),n:g.count})+
            ' · '+t('tier.'+g.tier)+' · '+t('enemyDescription.'+g.type)));p.append(row);
        }
        if (f.judgement) p.append(el('strong','',t('wave.trial',{wave:f.number})));
        if (f.bossType) p.append(el('strong','',t('wave.boss',{boss:enemyName(f.bossType)})));
      }
    });
  }
  function renderForecast() {
    const w=state.wave, trial=w.judgement, incoming=(w.forecast ?? []).filter(f=>f?.judgement || f?.bossType);
    const key=[state.run.id,w.number,trial?.stopped,trial?.missed].join('/');
    if (key===forecastKey) return;
    forecastKey=key;forecast.replaceChildren();
    const f=incoming[0], current=w.preview;
    for (const g of current.groups) forecast.append(art(g.type));
    const lines=[];
    if (w.bossType) lines.push(t('wave.boss',{boss:enemyName(w.bossType)}));
    if (trial) lines.push(t('wave.progress',trial));
    if (f?.judgement) lines.push(t('wave.trial',{wave:f.number}));
    if (f?.bossType) lines.unshift(t('hud.wave',{act:Math.ceil(f.number/RULESET.endless.wavesPerAct),wave:f.number})+' · '+t('wave.boss',{boss:enemyName(f.bossType)}));
    if (!lines.length) lines.push(current.groups.map(g=>t('wave.count',{name:enemyName(g.type),n:g.count})).join(' · '));
    forecast.append(el('span','',lines.join(' · ')),el('b','','›'));
    forecast.setAttribute('aria-label',t('wave.forecast')+' · '+lines.join(' · '));
  }
  function layout() {
    if (!state) return;
    const choosing=['actPath','actReel'].includes(state.phase), active=['wave','prep'].includes(state.phase);
    hand.hidden=!active;supplyRoot.hidden=!active || folded;fold.hidden=state.phase!=='wave';
    start.hidden=state.phase!=='prep';log.hidden=rally.hidden=state.phase!=='wave';map.hidden=choosing;
    label(fold,t(folded?'machine.unfold':'machine.fold'));fold.setAttribute('aria-expanded',String(!folded));
    speed.disabled=!active && !choosing;tools.hidden=!active;
    game.dataset.phase=state.phase; game.dataset.folded=String(folded);
    reportRect();
  }
  function cooldown(b,readyAt,skill,base) {
    const remaining=Math.max(0,readyAt-state.run.combatTick);
    const seconds=Math.ceil(remaining/RULESET.combat.ticksPerSecond);
    if (b.dataset.seconds!==String(seconds)) {
      b.dataset.seconds=seconds;b.disabled=remaining>0;
      label(b,base + (seconds?' '+seconds:''));
      b.setAttribute('aria-label',base+' · '+(seconds?t('hero.cooldown',{n:seconds}):t('hero.ready')));
    }
    const progress=Math.round(100*(1-remaining/RULESET.combat[skill].cooldownTicks));
    if (b.dataset.progress!==String(progress)) {b.dataset.progress=progress;b.style.setProperty('--ready',progress+'%');}
  }
  function reportRect() {
    if (onTitle || !field.isConnected) return;
    const {left,top,width,height}=field.getBoundingClientRect();
    options.onFieldRect({left,top,width,height});
  }
  const resize=new ResizeObserver(reportRect);resize.observe(field);resize.observe(dock);
  function update(s,realDt=0) {
    state=s; if (!s || onTitle) return;
    if (pending.length) {const events=pending;pending=[];applyEvents(events);}
    if (painted===s) {act.project();return;}
    painted=s;
    const k=s.run.id+'/'+s.run.epoch+'/'+s.wave.number;
    if (k!==waveKey) {waveKey=k;folded=false;layoutKey='';}
    if (layoutKey!==s.phase) {layoutKey=s.phase;layout();}
    label(barnText,s.barn.acorns+'/'+s.barn.maxAcorns);
    label(walletText,fmt(s.wallet.acorns)); barn.title=t('hud.barn',{n:s.barn.acorns});
    wallet.title=t('hud.wallet',{n:fmt(s.wallet.acorns)})+' · '+t('hud.interest',{n:s.interest.projected});
    barn.setAttribute('aria-label',barn.title);wallet.setAttribute('aria-label',wallet.title);
    label(wave,t('hud.wave',{act:s.wave.act,wave:s.wave.number}));label(speed,s.run.speed+'×');
    speed.setAttribute('aria-label',t('hud.speed',{n:s.run.speed}));
    renderForecast();
    if (s.phase==='wave') {
      cooldown(log,s.hero.logReadyAt,'logRoll',t('hero.log'));cooldown(rally,s.hero.rallyReadyAt,'rally',t('hero.rally'));
    }
    supply.update(s);
    const d=[s.run.seq,s.wave.number,s.run.epoch,s.phase,s.run.id].join('/');
    if (d!==defKey || defense.inspected!=null) {defKey=d;defense.update(s);}
    act.update(s);screens.sync(s);
  }
  function applyEvents(events) {
    for (const e of events) {
      if (e.type==='reset') {defense.clear();act.reset();waveKey=defKey=forecastKey='';overview=false; options.onOverview(false);}
      if (e.type==='phaseChanged') {
        defense.clear();
        if (['nudge','pity','forecast','plots'].includes(screens.screen)) screens.close();
      }
      if (e.type==='judgementAnnounced') {
        const boss=state.wave.forecast?.find(f=>f?.number===e.payload.wave)?.bossType;
        toast([t('wave.trial',{wave:e.payload.wave}),boss && t('wave.boss',{boss:enemyName(boss)})].filter(Boolean).join(' · '));
      }
      if (e.type==='judgementResolved') toast(t(e.payload.passed?'wave.trialPassed':'wave.trialFailed'));
      if (e.type==='starOffered') toast(t('tower.star')+' · ★'+fmt(e.payload.star));
    }
    supply.handle(events);
  }
  options.onSettings({...settings});
  return {update,handle(events){pending.push(...events);},toast,
    enter(){onTitle=false;paused=false;painted=null;game.hidden=false;screens.enter();reportRect();},
    showTitle(summary){onTitle=true;paused=false;defense.clear();supply.cancel();act.reset();state=painted=null;pending=[];game.hidden=true;screens.showTitle(summary);},
    setPaused(on){paused=on;painted=null;defense.clear();if(on)supply.cancel();screens.setPaused(on);},
    destroy(){resize.disconnect();clearTimeout(toastTimer);act.destroy();defense.destroy();supply.destroy();screens.destroy();root.replaceChildren();}};
}
