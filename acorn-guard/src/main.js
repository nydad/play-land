import { createSim } from './core/index.js';
import { coverageIntervals, extendPath } from './core/board.js';
import { deriveStats } from './core/combat.js';
import { buildStrips, enumerateOdds } from './core/machine.js';
import { RULESET } from './content/index.js';
import { createView } from './view/index.js';
import { createUI } from './ui/index.js';
import { t, failure } from './ui/labels.js';
import { rememberRun } from './ui/share.js';
import { createAudio } from './audio/index.js';
import { browserRunSave } from './game/run-save.js';

const randomID = () => Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
let failed=false;
function crash(error) {
  if (failed) return;
  failed=true;console.error(error?.stack ?? error);
  const dialog=document.getElementById('crash');
  document.getElementById('crash-title').textContent=t('menu.crash',{},t('error.badArg'));
  const reload=document.getElementById('reload');reload.textContent=t('menu.reload',{},t('menu.start'));
  reload.onclick=()=>location.reload();dialog.showModal();
}
window.addEventListener('error',e=>{if(e.error) crash(e.error);});
window.addEventListener('unhandledrejection',e=>crash(e.reason));

async function boot() {
  const params=new URLSearchParams(location.search), canvas=document.getElementById('game');
  const seedParam=params.get('seed'), forcedSeed=seedParam!==null && /^\d+$/.test(seedParam) && Number(seedParam)<=0xffffffff ? Number(seedParam) : null;
  let practice=['nosave','test','bot','seed'].some(k=>params.has(k));
  let view,sim,state,settings,fieldRect,previewPath,overview=false,paused=false,onTitle=true;
  let queue=Promise.resolve(), jobs=0, switching=false, last=performance.now(), cached=null;
  let renderedTick=0, renderedEpoch=0;
  const session=randomID();let actionSerial=0;
  const audio=createAudio();
  const saves=browserRunSave({disabled:practice,onStatus:code=>ui.toast(t('save.'+({version:'incompatible',unavailable:'failed'}[code] ?? code)))});
  function enqueue(fn) {
    jobs++;
    const done=queue.then(fn);
    queue=done.catch(crash).finally(()=>{jobs--;last=performance.now();});
    return done;
  }
  function selectRange(source,plot) {
    const target=state.towers.find(x=>x.id===plot.towerId);
    const from=(source.kind==='card'?state.hand:state.towers).find(x=>x.id===source.id);
    if (!from) return null;
    if (target) {
      const info=sim.towerInfo(target.id);
      return {point:info.point,radiusU:info.stats.rangeU,intervals:info.intervals};
    }
    const point={xU:plot.x*RULESET.path.tileU,zU:plot.z*RULESET.path.tileU};
    const candidate={family:from.family,level:from.level,branch:null,traits:[],plotId:plot.id,point};
    const radiusU=deriveStats(candidate,state,RULESET).rangeU;
    return {point,radiusU,intervals:coverageIntervals(state.board,point,radiusU)};
  }
  function proposedOdds(active) {
    const m=state.machine,weights=active.map(row=>Object.fromEntries(RULESET.familyOrder.map(f=>
      [f,row.includes(f)?RULESET.machine.activeWeight:0])));
    return enumerateOdds({weights,strips:buildStrips(weights),pity:m.pity,stops:[0,0,0],heldReel:null,spinCount:0},RULESET);
  }
  function pathPreview(p) {
    if (previewPath===p) return;
    previewPath=p;if (!view || !state) return;
    view.init(p ?? state.board);view.setOverview(p ? true : overview);
    if (fieldRect) view.setFieldRect(fieldRect);
  }
  const query={range:selectRange,editOdds:proposedOdds,
    path(shape){ const path=structuredClone(state.board);return {...extendPath(path,shape),path}; },
    previewNudge:p=>sim.previewNudge(p),odds:()=>sim.odds(),
    legalPlacements:id=>sim.legalPlacements(id),towerInfo:id=>sim.towerInfo(id)};
  function quality() {return params.has('fixed') && settings.quality==='auto'?'high':settings.quality;}
  function soundSettings() {audio.setSettings({sound:settings.sound,music:settings.music && !paused && !onTitle});}
  const ui=createUI(document.getElementById('ui'),{onCommand:({type,payload})=>command(type,payload),onMenu:m=>menu(m.action),query,
    onSettings:s=>{settings=s;view?.setSettings({...s,quality:quality(),reducedMotion:s.reduceMotion});soundSettings();},
    onOverview:on=>{overview=on;view?.setOverview(on);},onSelection:s=>view?.setSelection(s),onPathPreview:pathPreview,
    onFieldRect:r=>{fieldRect=r;view?.setFieldRect(r);},pick:(x,y)=>view?.pick(x,y),
    worldToScreen:(x,y,z)=>view?.worldToScreen(x,y,z) ?? {x:0,y:0,onScreen:false},
    sound:Object.fromEntries(['reelStart','reelStop','nudge','big','line','near'].map(cue=>[cue,arg=>audio.ui(cue,arg)]))});
  canvas.setAttribute('aria-label',t('menu.title'));document.title=t('menu.title');
  function initView() {
    if (!view) {
      view=createView(canvas,{mobile:matchMedia('(pointer: coarse)').matches || innerWidth<=600,
        quality:quality(),reducedMotion:settings.reduceMotion,noFx:params.has('nofx')});
      view.setSettings({...settings,quality:quality(),reducedMotion:settings.reduceMotion});
    }
    view.resize(canvas.clientWidth,canvas.clientHeight);
    view.init(state.board);if(fieldRect)view.setFieldRect(fieldRect);
  }
  async function persist() {
    if (!sim || practice) return;
    await saves.idle();
    const envelope=sim.save();cached=envelope;
    if (!saves.readOnly) return saves.commit(envelope,saves.disk);
  }
  function publish(events) {
    state=sim.observe();
    view.handle(events);
    if (!paused && !document.hidden) audio.handle(events,state);
    ui.handle(events);ui.update(state,0);
    if (!practice && !saves.readOnly && events.some(e=>['waveCleared','lost','victory'].includes(e.type))) rememberRun(state,settings.nick);
  }
  async function deliver(events) {
    if (events.some(e=>e.type==='checkpoint')) await persist();
    publish(events);
  }
  async function enter(next) {
    sim=next;state=sim.observe();paused=onTitle=false;previewPath=null;overview=false;
    renderedTick=state.run.combatTick;renderedEpoch=state.run.epoch;
    initView();ui.enter();soundSettings();await deliver(sim.drainEvents());
    last=performance.now();if (document.hidden) pause(true);
  }
  function command(type,payload={}) {
    if (!sim || paused || onTitle || document.hidden) return Promise.resolve({ok:false,reason:'phase'});
    const active=sim, epoch=state.run.epoch;
    return enqueue(async()=>{
      await saves.idle();
      if (active!==sim || paused || onTitle || document.hidden || state.run.epoch!==epoch) return {ok:false,reason:'phase'};
      const result=sim.cmd({runId:state.run.id,actionId:session+'/'+(++actionSerial),
        expectedRevision:sim.state.run.revision,type,payload});
      if (result.ok) {
        if (type==='choosePath' && previewPath) pathPreview(null);
        await deliver(sim.drainEvents());
      } else {ui.toast(failure(result.reason));audio.ui('error');}
      return result;
    });
  }
  function fresh(seed=forcedSeed ?? crypto.getRandomValues(new Uint32Array(1))[0]) {
    return enter(createSim({seed,runId:randomID()}));
  }
  function showTitle() {
    const w=cached?.snapshot?.wave;
    ui.showTitle({hasSave:!!cached,wave:w?.number,act:w?.act});
  }
  function pause(on) {
    if (!sim || onTitle || paused===on) return;
    paused=on;last=performance.now();
    if (on) {
      audio.hush();
      void enqueue(async()=>{await persist();});
    }
    soundSettings();ui.setPaused(on);
  }
  function menu(action) {
    if (action==='resume' || action==='pause') {pause(action==='pause');return;}
    if (switching) return;
    function switchTo(fn) {
      switching=true;
      return enqueue(fn).finally(()=>{switching=false;});
    }
    if (action==='newGame') return switchTo(()=>fresh());
    if (action==='continue' && cached) return switchTo(()=>enter(createSim({save:cached})));
    if (action==='title') {
      paused=true;audio.hush();soundSettings();
      return switchTo(async()=>{
        await persist();await saves.release();ui.showTitle({hasSave:!!cached,wave:state.wave.number,act:state.wave.act});
        sim=state=null;previewPath=null;onTitle=true;paused=false;soundSettings();
      });
    }
  }
  function frame(now) {
    if (failed) return;
    try {
      const dt=Math.max(0,(now-last)/1000);last=now;
      if (sim && !onTitle && !jobs && !saves.busy && !document.hidden) {
        if (!paused) {
          if (sim.step(dt)) {
            const events=sim.drainEvents();
            if (events.some(e=>e.type==='checkpoint')) {
              void enqueue(()=>deliver(events));requestAnimationFrame(frame);return;
            }
            publish(events);
          }
        }
        const combatDt=state.run.epoch===renderedEpoch ? (state.run.combatTick-renderedTick)/RULESET.combat.ticksPerSecond : 0;
        renderedTick=state.run.combatTick;renderedEpoch=state.run.epoch;
        const observation=previewPath ? {...state,path:previewPath,board:previewPath} : state;
        view.update(observation,combatDt,dt);
        ui.update(state,dt);if(!paused)audio.update(state,dt);
        view.render();
      }
      requestAnimationFrame(frame);
    } catch (error) {crash(error);}
  }
  for (const event of ['pointerdown','keydown','click']) window.addEventListener(event,()=>void audio.unlock(),{capture:true,once:true});
  document.addEventListener('click',e=>{
    if(e.target.closest?.('.ag-overlay button,.ag-hud button')) audio.ui('click');
  },true);
  window.addEventListener('resize',()=>view?.resize(canvas.clientWidth,canvas.clientHeight));
  window.addEventListener('blur',()=>pause(true));
  document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)pause(true);});
  window.addEventListener('pagehide',()=>{
    pause(true);void enqueue(async()=>{await persist();await saves.flush();await saves.release();});
  });
  window.addEventListener('pageshow',()=>{last=performance.now();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause(true);});
  canvas.addEventListener('webglcontextrestored',()=>{if(state) {initView();last=performance.now();}});
  function testMode() {
    if (practice) return;
    practice=true;saves.disable();
  }
  const dock={state:()=>state,cmd:command,newGame:seed=>enqueue(()=>fresh(seed)),
    legalActions:()=>sim?.legalActions(),odds:()=>sim?.odds(),towerInfo:id=>sim?.towerInfo(id),
    stepTicks:n=>enqueue(async()=>{if(!sim || paused || document.hidden)return 0;
      const count=sim.stepTicks(n);await deliver(sim.drainEvents());return count;}),
    get view(){return view;},get ui(){return ui;},save:()=>sim?.save(),pause};
  Object.defineProperty(window,'acornDock',{get(){testMode();return dock;}});
  cached=await saves.read();showTitle();
  if (params.has('test') || params.has('bot')) await enqueue(()=>fresh());
  requestAnimationFrame(frame);
}
void boot().catch(crash);
if ('serviceWorker' in navigator && location.protocol==='https:' && !globalThis.Capacitor?.isNativePlatform?.())
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
