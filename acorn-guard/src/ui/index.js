import {CHAPTERS,HERO_SKILLS,newChapterSkills} from '../data/chapters.js';
import * as K from '../data/constants.js';
import {ENEMIES} from '../data/enemies.js';
import {ENEMY_ANSWER,ENEMY_INTRO,STORY,TIPS} from '../data/text.js';
import {WAVES} from '../data/waves.js';
import {TOWERS} from '../data/towers.js';
import {icon} from './icons.js';
import {art,el,label,flag,visible,number,bar} from './dom.js';
import {makeInput} from './input.js';
import {makeLuckHud, modifiers} from './luck.js';
import {feverCues,jackpotFundsPurchase} from '../view/reward-cues.js';
import {makeWaveHints} from './wave-hints.js';
import {makeMap,makeWorld} from './world.js';
import {makeTray} from './tray.js';
import {makeScreens,currentEndless,eliteIntro} from './screens.js';
import {loadSettings,saveSetting,makeMvpBook} from './share.js';
import {previewThreats,countersFor,THREAT_ICONS,THREAT_LONG} from './counters.js';
import {burrowName,burrowSides,openRoads} from './roads.js';

const {WAVE,COIN}=K;
const rejects={money:'도토리가 모자라요',limit:'이 초소의 자리가 다 찼어요',notOnPad:'조금 더 가까이 가 주세요',
  locked:'아직 잠겨 있어요',phase:'지금은 잠깐 기다려요',occupied:'이미 초소가 있어요',empty:'먼저 초소를 세워요',
  notLv3:'3단계에서 갈래를 골라요',hasBranch:'이미 갈래를 골랐어요',noCall:'다음 웨이브를 조금만 기다려요',
  notReady:'솔방울을 모으고 있어요',staleOffer:'새 카드에서 골라 주세요',badIndex:'펼쳐진 카드를 골라 주세요',
  pickTrait:'특성을 먼저 골라요',noOffer:'고를 특성이 없어요',
  noReroll:'이번 스테이지 다시 뽑기를 다 썼어요',noCheckpoint:'다시 시작할 기록이 없어요',badArg:'다시 골라 주세요'};
const honeyRejects={phase:'꿀단지는 적이 올 때 써요',cooldown:'꿀단지를 다시 채우고 있어요',notReady:'꿀단지를 다시 채우고 있어요'};
const skillRejects={phase:'웨이브 중에만 써요',cooldown:'아직 준비 중이에요',noRoad:'길 옆에서 써요'};
const shouts={50:'숲이 들썩여요!',100:'대단한 수비대예요!',200:'온 숲이 응원해요!'};
const abilities={roar:'포효해요',charge:'돌진해요',burrow:'땅속에 숨어요',surface:'올라와요',dig:'땅을 파요',swoop:'내려와요',summon:'친구를 불러요',shell:'껍데기가 깨져요',takeoff:'날아올라요',slam:'내려쳐요',enrage:'빨라져요'};
const phaseAbilities=new Set(['shell','takeoff','enrage']);
const noticePriority={toast:1,intro:1,banner:2,ability:2,modifier:3,lucky:3,resist:4,fever:4,jackpot:4,reel:4,evolve:4,bite:5};
// Controller evolutions at hero levels 5, 10, 15 and 20 (CONTRACT §20.17).
const evolutions={1:['대장이 자랐어요! · 끈끈한 솔방울','맞은 적이 25% 느려져요'],2:['대장이 자랐어요! · 두 갈래 솔방울','솔방울 하나가 두 적을 맞혀요'],
  3:['대장이 자랐어요! · 멈칫 솔방울','정예와 보스가 잠깐 멈칫해요'],4:['대장이 자랐어요! · 큰 꿀단지','꿀단지가 더 넓고 오래가요']};
const shortNames={sling:'새총',cannon:'대포',tree:'나무',lantern:'반딧불 등',fountain:'분수',hive:'벌집',shroom:'번개 버섯',mirror:'햇살 거울'};
const honeyCooldown=K.HONEY?.cooldown ?? K.HONEY?.cd ?? K.HERO?.honeyCd ?? 10;
// Burrow chips of the next-wave strip read left to right, like the map.
const sideRank=side=>['왼쪽','위쪽','가운데','아래쪽','오른쪽'].indexOf(side);
let generalTip=0;
const lessons=WAVES.flat().map(w=>w.tip || TIPS[generalTip++ % TIPS.length]);
// Match the 40-unit, ink-outlined stickers in icons.js.
function skillIcon(drawing) {
  return `<svg class="ag-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false" stroke="#3a291f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${drawing}</svg>`;
}
const rallyIcon=skillIcon(`<path d="M4 22l5-3q7 4 13-4l6-9 6 15q-10-1-16 5-8 7-14-1z" fill="#ffd15c"/>
  <ellipse cx="31" cy="13" rx="3.5" ry="9" transform="rotate(-25 31 13)" fill="#bf7950"/>
  <path d="m14 23 4 8 3-4 4 1-4-9z" fill="#dd7650"/><path d="m3 21 3 6" stroke-width="3"/>`);
const logIcon=skillIcon(`<path d="M7 17 23 7c8-4 18 10 10 16L17 33z" fill="#bb7951"/>
  <path d="m16 17 11-7m-6 13 10-6" stroke="#76472f"/>
  <ellipse cx="12" cy="25" rx="8" ry="10" transform="rotate(-30 12 25)" fill="#edc58c"/>
  <path d="M13 30c-5 1-9-8-5-10 4-3 10 6 6 7-2 1-4-3-3-4" fill="none" stroke="#996039"/>`);
const SKELETON=`
<div class="ag-safe" aria-hidden="true"></div>
<div class="ag-game" hidden>
  <div class="ag-world" aria-hidden="true"></div>
  <div class="ag-gold-edge" aria-hidden="true"></div>
  <div class="ag-edge" aria-hidden="true"></div>
  <div class="ag-danger" aria-hidden="true"></div>
  <header class="ag-hud" aria-label="수비 상황">
    <div class="ag-wallet" aria-label="가진 도토리">${icon('acorn')}<b></b></div>
    <div class="ag-level">${icon('hero')}<b></b><span class="ag-meter" aria-label="경험치"><i></i></span></div>
    <div class="ag-barn-pill">${icon('barn')}<div><b></b><span class="ag-hp-line"><span class="ag-meter"><i></i></span><small></small></span><span class="ag-boss-hp" hidden><small></small><span class="ag-meter"><i></i></span></span></div></div>
    <div class="ag-tools"><button type="button" class="ag-audio"></button><button type="button" class="ag-pause" aria-label="잠깐 쉬어요">${icon('pause')}</button></div>
    <button type="button" class="ag-map" aria-label="숲 전체 보기" aria-pressed="false"><canvas aria-hidden="true"></canvas><span aria-hidden="true">지도</span></button>
    <div class="ag-streak">
      <div class="ag-combo" hidden><b></b><span class="ag-multi" hidden></span></div>
      <div class="ag-fever" role="progressbar" aria-label="피버 게이지" aria-valuemin="0" aria-valuemax="100">
        <span class="ag-fever-ring">${icon('fever')}</span><span><b>피버</b><span class="ag-meter"><i></i></span></span>
      </div>
      <div class="ag-push" role="img" hidden>${icon('rush')}<b></b></div>
    </div>
  </header>
  <div class="ag-bottom">
    <div class="ag-skills" role="group" aria-label="대장 기술">
      <button type="button" class="ag-skill ag-honey" aria-label="끈끈이 꿀단지" aria-keyshortcuts="F" hidden>${icon('honey')}<b></b></button>
      <button type="button" class="ag-skill ag-rally" aria-label="응원 나팔" aria-keyshortcuts="C" title="응원 나팔 (C) · 모든 초소를 깨우고 더 빨리 쏘게 해요" hidden>${rallyIcon}<b>나팔</b><small hidden></small></button>
      <button type="button" class="ag-skill ag-log" aria-label="통나무 굴리기" aria-keyshortcuts="V" title="통나무 굴리기 (V) · 길 옆에서 굴려 적을 밀어요" hidden>${logIcon}<b>통나무</b><small hidden></small></button>
      <button type="button" class="ag-ult" aria-label="솔방울 폭격" aria-keyshortcuts="Space" hidden>${icon('ult')}<b></b></button>
    </div>
    <div class="ag-pad-area"><section class="ag-tray"></section></div>
  </div>
  <div class="ag-joy" aria-hidden="true" hidden><i></i></div>
</div>
<div class="ag-overlay" hidden></div>
<div class="ag-band">
  <div class="ag-notice-slot">
    <div class="ag-boss" hidden><span class="ag-boss-art"></span><b></b><em></em><span class="ag-meter"><i></i></span><strong class="ag-boss-rule" role="status" hidden></strong></div>
    <div class="ag-reel" role="status" hidden><div class="ag-reel-window" aria-hidden="true"><span class="ag-reel-strip"></span></div><b></b></div>
    <div class="ag-events" role="status" hidden><span></span><div><b></b><small></small></div></div>
  </div>
  <div class="ag-wave-row">
    <button type="button" class="ag-context" aria-expanded="false" hidden>
      <span class="ag-preview" hidden><b></b><span class="ag-forecast-threats"></span><span class="ag-forecast-art"></span></span>
      <span class="ag-lesson" hidden></span>
    </button>
    <button type="button" class="ag-call" hidden><b></b><small></small></button>
  </div>
</div>`;

export function createUI(root,{onCommand,onOverview,onSettings,onMenu,getSim,worldToScreen,getEndlessSave,onCrateResult,onBuildPreview,rouletteSfx,onRollReveal,
  mvp=makeMvpBook()}) {
  root.innerHTML=SKELETON;
  const find=cls=>root.querySelector('.ag-'+cls);
  const game=find('game'),wallet=find('wallet'),moneyNum=wallet.lastElementChild,level=find('level'),barn=find('barn-pill');
  const xpBar=level.querySelector('i'),levelText=level.querySelector('b'),hpBar=barn.querySelector('i'),barnText=barn.querySelector('b'),hpText=barn.querySelector('small');
  const audio=find('audio'),map=find('map'),call=find('call'),preview=find('preview'),boss=find('boss'),ult=find('ult'),combo=find('combo');
  const eventBox=find('events'),edge=find('edge'),danger=find('danger'),trayNode=find('tray'),honey=find('honey');
  const hpMeter=hpBar.parentElement,rally=find('rally'),log=find('log');
  const skillButtons={honey,rally,ult,logRoll:log};
  const waveHints=makeWaveHints(find('context'),preview,find('lesson'));
  const eventArt=eventBox.firstChild,eventTitle=eventBox.querySelector('b'),eventDesc=eventBox.querySelector('small');
  const bossTitle=boss.querySelector('b'),bossCount=boss.querySelector('em'),bossBar=boss.querySelector('i');
  const bossHp=find('boss-hp'),bossHpName=bossHp.querySelector('small'),bossHpBar=bossHp.querySelector('i');
  const drawMap=makeMap(map.querySelector('canvas')),world=makeWorld(find('world'),trayNode,find('safe'),worldToScreen);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const luck=makeLuckHud(root,reduced,onCrateResult,finishNotice);
  const settings=loadSettings();
  const comboCount=combo.firstElementChild,multi=combo.lastElementChild,push=find('push'),pushText=push.lastElementChild;
  let s=null,simRef=null,generation=null,overview=false,showingTitle=false,paused=false,slow=0,lastPad=null;
  let moneyShown=NaN,lastMoney=NaN,lastBump=-10000,lastHaptic=-10000,lastPct=-1,lastReady=null,previewKey='';
  let storedWarning=false,lastBoss='',noticeTimer,multiTimer,currentNotice=null,forecastCounters=[];
  let nextAbilityToast=0,cheerShown=false,openingTipShown=false,rushShown=false,bossIntroLeft=0,introBoss=null;
  let honeyMax=honeyCooldown,lastHoneyCd=0,retryGift=0,unlockPop=null,feverTipShown=false,pushStep=0;
  const bossRule=find('boss-rule');
  const notices=[];
  const state=()=>getSim()?.state || s;
  function toast(message) {
    if(message) enqueue(message,'',null,'toast',{overModal:true});
  }
  function storageFailed() {
    if(!storedWarning) {storedWarning=true;toast('이 기기에 저장이 안 돼요');}
  }
  function syncSettings() {
    audio.innerHTML=icon(settings.sound?'sound':'mute');
    audio.setAttribute('aria-label',settings.sound?'소리 끄기':'소리 켜기');
    audio.setAttribute('aria-pressed',String(settings.sound));
    flag(root,'ag-no-shake',!settings.shake);flag(root,'ag-no-flash',!settings.flash);
    onSettings({...settings});
  }
  function setting(key,value) {
    if(!saveSetting(settings,key,value)) storageFailed();
    syncSettings();
  }
  function feedback(n,kind) {
    if(!n.animate) return;
    const frames=[];
    const danger=kind==='danger';
    if((settings.shake || !danger) && !reduced.matches) {
      if(danger) frames.push({translate:'0px'},{translate:'-4px'},{translate:'4px'},{translate:'0px'});
      else frames.push({transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'});
    }
    if(frames.length) n.animate(frames,{duration:260});
    if(settings.flash) n.animate([{backgroundColor:danger?'#ed785f':'#80dc96'},{}],{duration:400});
  }
  function reject(reason) {
    if(reason==='money') feedback(wallet,'danger');
    toast(rejects[reason] || '다시 해 봐요');
  }
  // A leak is the one moment the barn must read as hurt: a red vignette and a pulsing hp bar.
  function barnHit(bite) {
    const calm=reduced.matches;
    const peak=settings.flash ? (calm ? 0.32 : Math.min(0.95,0.5+0.1*(bite || 1))) : 0.22;
    danger.getAnimations?.().forEach(a=>a.cancel());
    danger.animate?.([{opacity:peak},{opacity:peak*0.6,offset:0.35},{opacity:0}],{duration:calm?380:720,easing:'ease-out'});
    hpMeter.getAnimations?.().forEach(a=>a.cancel());
    hpMeter.animate?.(calm ? [{outline:'2px solid #e2412e'},{outline:'2px solid transparent'}] :
      [{transform:'scaleY(1)'},{transform:'scaleY(2.1)',boxShadow:'0 0 0 2px #ff8a6c'},{transform:'scaleY(1)'}],{duration:calm?300:520});
  }
  function useHoney() {
    const live=state();
    if(!Number.isFinite(live?.hero?.honeyCd)) return;
    // D11: a boss within reach is the pool's first choice; otherwise the sim picks the densest group.
    const h=live.hero,reach=K.HONEY?.reach ?? 6;
    let boss=null,best=Infinity;
    for(const e of live.enemies) {
      if(!e.boss || (e.hidden && !e.revealed)) continue;
      const d=(e.x-h.x)**2+(e.z-h.z)**2;
      if(d<=(reach+(e.size || 1))**2 && d<best) {boss=e;best=d;}
    }
    command(boss?{type:'honey',targetId:boss.id}:{type:'honey'});
  }
  function command(cmd) {
    if(paused || showingTitle) return;
    if(cmd.type==='sell') mvp.track(state());
    return onCommand(cmd);
  }
  function menu(m) {
    if(m.action==='pause' && state()?.phase==='victory') return;
    if(m.action==='pause') setPaused(true);
    if(m.action==='resume') setPaused(false);
    onMenu(m);
  }
  const tray=makeTray(trayNode,state,command,reject,onBuildPreview,text=>enqueue(text,'','target','toast',{duration:2200}),
    {sfx:rouletteSfx,reducedMotion:reduced,onReveal:onRollReveal,haptic:ms=>haptic(ms),stageHost:root});
  const screens=makeScreens(find('overlay'),game,{state,settings,command,menu,setting,mvp,getEndlessSave,clear:()=>{input.clear();tray.close();},toast});
  const input=makeInput(find('joy'),find('bottom'),()=>showingTitle || paused || !state() || screens.blocked() || tray.rouletteActive(),key=>shortcut(key),e=>{
      // The roulette takes the keys while it is up: 1/2 pick a trait, anything else shows the result or closes it.
      if(!tray.rouletteActive() || screens.blocked()) {screens.key(e);return;}
      if(e.repeat) return;
      if(e.code==='Digit1' || e.code==='Digit2') tray.pickTraitAt(Number(e.code.slice(5))-1);
      else if(['Space','Enter','KeyU','Escape'].includes(e.code)) {e.preventDefault();tray.skipRoulette();}
    },source=>tray.cancelSell(source));
  function toggleOverview() {
    overview=!overview;onOverview(overview);
    map.setAttribute('aria-pressed',String(overview));map.setAttribute('aria-label',overview?'대장에게 돌아가기':'숲 전체 보기');
    label(map.lastElementChild,overview?'돌아가기':'지도');
  }
  function waveCall() {
    const live=state();
    if(live?.phase==='build') command({type:'ready'});
    else if(live?.wave.canCall) command({type:'callWave'});
  }
  function shortcut(code) {
    if(code.startsWith('Digit')) {
      const index=Number(code.slice(5))-1;
      if(index>1 || !tray.pickTraitAt(index)) tray.buildAt(index);
      return;
    }
    switch(code) {
      case 'KeyQ':tray.branch('A');break;
      case 'KeyE':tray.branch('B');break;
      case 'KeyT':tray.cycle();break;
      case 'KeyU':tray.buyUpgrade();break;
      case 'KeyX':tray.holdSell('keyboard');break;
      case 'KeyN':case 'Enter':waveCall();break;
      case 'Space':command({type:'ult'});break;
      case 'KeyF':useHoney();break;
      case 'KeyC':command({type:'rally'});break;
      case 'KeyV':command({type:'logRoll'});break;
      case 'Tab':toggleOverview();break;
      case 'Escape':case 'KeyP':menu({action:'pause'});break;
    }
  }
  find('pause').onclick=()=>menu({action:'pause'});
  audio.onclick=()=>setting('sound',!settings.sound);
  call.onclick=waveCall;map.onclick=toggleOverview;ult.onclick=()=>command({type:'ult'});honey.onclick=useHoney;
  rally.onclick=()=>command({type:'rally'});log.onclick=()=>command({type:'logRoll'});
  function setPaused(on) {
    if(showingTitle || (on && state()?.phase==='victory')) return;
    if(on) {tray.cancelSell();tray.dismissRoulette();}
    paused=!!on;
    screens.setPaused(paused);
    if(paused) input.clear();
    else slow=0;
  }
  function clearNotices() {
    notices.length=0;
    hideNotice();luck.reset();waveHints.reset();
    bossIntroLeft=0;visible(bossRule,false);
    clearTimeout(multiTimer);visible(multi,false);visible(combo,false);
  }
  function reset(live,reason) {
    clearNotices();input.clear();tray.close();world.reset();screens.reset();
    unlockPop=null;pushStep=Math.floor((((live && live.wave && live.wave.pressure) || 1)-1)*10+1e-6);
    if(live) for(const [id,button] of Object.entries(skillButtons)) visible(button,live.skills.includes(id));
    if(reason==='load' && live?.mode==='story' && live.run.practice && live.t===0 && live.wave.latestIndex===-1)
      unlockPop=newChapterSkills(live.chapter)[0];
    if(overview) toggleOverview();
    if(simRef!==getSim()) {cheerShown=false;openingTipShown=false;rushShown=false;}
    generation=live?.gen;simRef=getSim();slow=0;lastPad=null;nextAbilityToast=0;
    if(live) mvp.reset(live,reason,getSim().checkpoints);
    lastMoney=moneyShown=NaN;previewKey='';lastBoss='';lastReady=null;lastPct=-1;retryGift=0;
    honeyMax=Math.max(honeyCooldown,live?.hero?.honeyCd || 0);lastHoneyCd=live?.hero?.honeyCd ?? 0;
    flag(edge,'low',false);edge.getAnimations?.().forEach(a=>a.cancel());danger.getAnimations?.().forEach(a=>a.cancel());
    // Pause belongs to the integration loop: if it paused us (blur/hidden) before this reset drained, keep the panel up.
    if(paused) screens.setPaused(true);
  }
  function showTitle(data) {
    showingTitle=true;paused=false;s=null;simRef=null;input.clear();tray.close();world.reset();clearNotices();
    if(overview) toggleOverview();
    visible(game,false);screens.showTitle(data);
  }
  function hideTitle() {
    showingTitle=false;screens.hideTitle();visible(game,true);slow=0;input.clear();
  }
  // ttl: how long a notice may wait for its turn (lucky and jackpot captions crowd the strip).
  function enqueue(title,desc,id,kind='banner',{overModal=false,duration=1600,roll=null,ttl=3000,priority=noticePriority[kind]}={}) {
    const now=performance.now();
    if(!roll && (currentNotice?.title===title || notices.some(n=>n.title===title && now<n.expires))) return;
    notices.push({title,desc,id,kind,priority,overModal,duration,roll,expires:now+ttl});
    notices.sort((a,b)=>b.priority-a.priority);
    // Batch events from the same tick before choosing the next caption.
    if(notices.length===1) queueMicrotask(notifications);
  }
  function noticeAllowed(n) {
    if(screens.blocked()) return n.overModal && screens.screen!=='intro';
    return !bossIntroLeft;
  }
  function hideNotice() {
    clearTimeout(noticeTimer);
    if(currentNotice?.roll) luck.cancelReel();
    currentNotice=null;
    visible(eventBox,false);
  }
  function suspendNotice(now) {
    const n=currentNotice;
    if(n && !n.roll && now<n.expires && now<n.ends) {
      n.duration=n.ends-now;
      notices.push(n);
      notices.sort((a,b)=>b.priority-a.priority);
    }
    hideNotice();
  }
  function finishNotice() {
    hideNotice();
    notifications();
  }
  function notifications() {
    if(!currentNotice && !notices.length) return;
    const now=performance.now();
    for(let i=notices.length-1;i>=0;i--) if(now>=notices[i].expires) notices.splice(i,1);
    const next=notices.find(noticeAllowed);
    if(currentNotice) {
      if(noticeAllowed(currentNotice) && (!next || currentNotice.priority>=next.priority)) return;
      suspendNotice(now);
    }
    if(!next) return;
    const [n]=notices.splice(notices.indexOf(next),1);
    currentNotice=n;
    if(n.roll) {
      if(!luck.roll(n.roll)) finishNotice();
      return;
    }
    eventBox.dataset.kind=n.kind;
    eventArt.innerHTML=n.id?icon(n.id):'';
    visible(eventArt,!!n.id);
    label(eventTitle,n.title);label(eventDesc,n.desc);visible(eventDesc,!!n.desc);
    visible(eventBox,true);
    n.ends=now+n.duration;
    noticeTimer=setTimeout(finishNotice,n.duration);
  }
  // Korean particles after a word: 은/는, 이/가 depend on whether its last syllable has a final consonant.
  function batchim(word) {
    const last=word.charCodeAt(word.length-1);
    return last>=0xac00 && last<=0xd7a3 && (last-0xac00)%28!==0;
  }
  function resistLine(e) {
    const tower=TOWERS[e.family]?.name ?? '', answer=ENEMY_ANSWER[e.enemy] ?? '';
    return [(ENEMIES[e.enemy]?.name ?? '')+'에게 '+tower+(batchim(tower)?'은':'는')+' 거의 안 들어요',
      answer ? answer+(batchim(answer)?'이':'가')+' 좋아요' : ''];
  }
  function enemyNotice(id) {
    const message=id==='elite'?eliteIntro():ENEMY_INTRO[id] || ENEMIES[id]?.name;
    if(message) enqueue(message,'',id,'intro');
  }
  function multiPop(count) {
    clearTimeout(multiTimer);
    label(multi,'×'+count+'!');visible(multi,true);visible(combo,true);
    label(comboCount,state().stats.combo+' 연속');
    if(!reduced.matches) multi.animate?.([{scale:1.25},{scale:1}],{duration:180});
    multiTimer=setTimeout(()=>{visible(multi,false);visible(combo,(state()?.stats.combo ?? 0)>1);},650);
  }
  function haptic(ms) {
    const now=performance.now();
    if(!settings.vibrate || now-lastHaptic<100 || document.hidden) return;
    lastHaptic=now;
    try {navigator.vibrate?.(reduced.matches ? Math.ceil(ms/2) : ms);} catch {}
  }
  function handle(events) {
    if(!events?.length) return;
    const live=state();if(!live) return;
    s=live;
    const feverStarts=feverCues(events,live);
    const ending=events.some(e=>e.type==='chapterClear' || e.type==='victory');
    for(const e of events) switch(e.type) {
      case 'reset': reset(live,e.reason);break;
      case 'traitChosen':slow=0;break;
      case 'pressure': {
        // The forest's push: say so each time it climbs another tenth, and when it settles again.
        const step=Math.floor((e.value-1)*10+1e-6);
        if(step>pushStep) enqueue('숲의 기세 +'+Math.round((e.value-1)*100)+'%','잘 막을수록 적이 더 튼튼해져요 · 도토리도 더 줘요','rush','toast',{duration:3200});
        else if(step<pushStep && e.value<=1.001) enqueue('숲의 기세가 가라앉았어요','','rush','toast',{duration:2200});
        pushStep=step;
        break;
      }
      case 'sell':mvp.sale(e.plotId);break;
      case 'checkpoint':if(live.mode==='story') mvp.checkpoint(getSim().checkpoints);break;
      case 'chapterStart':
        clearNotices();nextAbilityToast=0;screens.chapterStart(live);
        unlockPop=live.mode==='story' ? newChapterSkills(e.chapter)[0] : null;
        slow=0;break;
      case 'chapterClear':mvp.finishChapter(e.chapter,e.stats.mvp);clearNotices();screens.chapterClear(e);break;
      case 'victory':mvp.finishChapter(live.chapter,live.stats.chapterStats.mvp);clearNotices();break;
      case 'waveStart':
        if(e.globalIndex===1 && live.mode==='story') break;
        if(events.some(other=>other.type==='waveMod' && other.wave===e.globalIndex)) break;
        enqueue(live.mode==='story' && e.chapter===live.chapter && e.index+1===live.wave.total ? '마지막 웨이브 시작!' :
          '웨이브 '+(live.mode==='endless' && live.wave.latest===e.globalIndex?currentEndless(live):e.index+1)+' 시작!',
          e.called?'웨이브를 일찍 불렀어요':'','barn');break;
      case 'waveMod': {
        const [title,id,desc]=modifiers[e.kind];
        enqueue(title,desc,id,'modifier');break;
      }
      case 'waveClear':if(!ending) enqueue('웨이브 클리어! 도토리 +'+e.bonus,'',null,'toast');break;
      case 'retryGift':retryGift=e.amount;break;
      case 'newEnemy':if(!ENEMIES[e.enemy]?.boss) enemyNotice(e.enemy);break;
      // Third round: once per tower family and animal, say when a tower barely hurts it and what does.
      // It waits up to 10 s for its turn so lucky and jackpot captions cannot crowd it out.
      case 'resist':{const [title,desc]=resistLine(e);enqueue(title,desc,e.enemy,'resist',{duration:2800,ttl:10000});break;}
      case 'newElite':enemyNotice('elite');break;
      case 'bossAbility': {
        const b=live.bosses.find(b=>b.id===e.id);
        const id=b?.type || live.enemies.find(n=>n.id===e.id)?.type || CHAPTERS[live.chapter-1]?.boss;
        if(e.ability==='intro') {
          suspendNotice(performance.now());bossIntroLeft=3;introBoss=e.id;slow=0;
          label(bossRule,id==='bear'?STORY.bearRule:STORY.bossRule);
          visible(bossRule,true);
        } else if(abilities[e.ability] && (phaseAbilities.has(e.ability) || performance.now()>=nextAbilityToast)) {
          nextAbilityToast=performance.now()+6000;
          enqueue(abilities[e.ability],'',id,'ability');
        }
        haptic(38);break;
      }
      case 'toad':enqueue('황금 두꺼비가 왔어요!','도망가기 전에 찾아봐요','toad');break;
      case 'crateDrop':enqueue('보급 바구니가 내려와요!','대장이 가서 열어 봐요','crate');break;
      case 'jackpot':
        if(jackpotFundsPurchase(live,e.amount)) {
          luck.jackpot();
          enqueue('대박! +'+number(e.amount),'',e.tier==='toad'?'toad':'gold','jackpot');
        }
        break;
      case 'crateRoll':enqueue('','','','reel',{roll:e});break;
      case 'fever':
        if(e.on) luck.startFever(e.dur);
        if(feverStarts.get(e)==='first') {
          // v1.2 fever no longer doubles coins (§20.8): it only speeds up towers and the hero.
          enqueue('피버!',(K.FEVER?.coins ?? 1)>1?'초소가 빨라져요 · 도토리 두 배':'초소도 대장도 빨라져요','fever','fever');
        }
        luck.sync(live.fever);
    // The fever pill says nothing by itself: explain it once, the first time it is a third full.
    if(!feverTipShown && !live.fever.t && live.fever.gauge>=0.33) {
      feverTipShown=true;
      enqueue('피버 게이지가 차고 있어요','적을 잡으면 차요 · 가득 차면 '+(K.FEVER?.duration ?? 6)+'초 동안 초소와 대장이 빨라져요','fever','toast',{duration:4600});
    }
        break;
      case 'luckyUpgrade':enqueue('행운 별!', '초소에 별 '+e.stars+'개', 'star','lucky');break;
      case 'leak':case 'bossLeak': {
        const enemy=ENEMIES[e.enemy];
        if(e.type==='leak' || e.enemy==='bear') screens.recordLeak(e.enemy);
        // A boss bite also emits an ordinary leak. Give the impact one caption and one pulse.
        if(e.type==='leak' && enemy?.boss) break;
        if(e.type==='bossLeak' && enemy?.bite>0) {
          const bite=enemy.bite;
          enqueue('곳간이 크게 털렸어요 −'+bite,'',e.enemy,'bite',{overModal:true});
        }
        haptic(45);feedback(barn,'danger');
        barnHit(e.type==='bossLeak' ? Math.max(4,enemy?.bite ?? 4) : (e.bite ?? enemy?.bite ?? 1));
        break;
      }
      case 'rush':
        if(!rushShown) {
          rushShown=true;
          enqueue('곳간 냄새를 맡으면 달려요!','곳간 앞에도 초소를 세워요','rush','toast',{duration:2600});
        }
        break;
      case 'honeyReady':
        if(!reduced.matches && settings.flash) honey.animate?.([{scale:1},{scale:1.16},{scale:1}],{duration:320});
        break;
      case 'heroEvolve': {
        const [title,desc]=evolutions[e.stage] || ['대장이 자랐어요!',''];
        enqueue(title,desc,'evolve','evolve',{overModal:true,duration:2600});
        haptic(30);break;
      }
      case 'lost':clearNotices();screens.recordLoss(e.reason);break;
      case 'combo':if(shouts[e.count]) enqueue(e.count+' 연속!',shouts[e.count],'star');break;
      case 'multiKill':multiPop(e.count);break;
      case 'ultReady':toast('솔방울 폭격을 쓸 수 있어요');break;
      case 'explode':if(e.power>=.6) haptic(18);break;
      case 'reject':
        // A pad exit or frozen phase already releases a hold in the simulation.
        if(e.reason==='locked' && Object.hasOwn(skillButtons,e.cmd))
          enqueue('아직 쓸 수 없어요','',null,'toast',{priority:4,duration:1200,ttl:6000});
        else if(e.cmd==='honey') toast(honeyRejects[e.reason] || honeyRejects.cooldown);
        else if(e.cmd==='rally' || e.cmd==='logRoll')
          enqueue(skillRejects[e.reason] || '다시 해 봐요','',null,'toast',{priority:2,duration:1200,ttl:6000});
        else if(e.cmd!=='holdSell') reject(e.reason);
        break;
      case 'phase':
        if(!openingTipShown && e.prev==='chapterIntro' && live.chapter===1 && live.mode==='story' && e.phase==='wave') {
          openingTipShown=true;
          enqueue('반짝이는 빈 터로 가서 초소를 세워요',lessons[0],'sling','toast',{duration:3200});
        }
        break;
      case 'perkOffer':input.clear();break;
    }
    // Enter frozen phases even when the same batch also includes a wave or a reset.
    if(!showingTitle) screens.sync(live);
    for(const e of events) if(e.type==='upgradeRoll') {
      if(!showingTitle && !paused && !screens.blocked()) void tray.playUpgradeRoll(e,getSim());
      else if(e.deferred) onRollReveal?.(e);
    }
  }
  function forecast(live) {
    const w=live.wave;
    const mod=modifiers[w.nextMod];
    const on=w.next!=null && (live.phase==='build'||live.phase==='countdown'||w.canCall||w.nextIn!=null||!!mod);
    visible(preview,on);
    if(!on) {previewKey='';forecastCounters=[];return;}
    const routes=w.preview.map(r=>[r.pathId,r.enemies,r.traits,r.threats,r.tags,r.champions ?? r.elites ?? r.elite]
      .map(v=>Array.isArray(v)?v.join('+'):String(v ?? '')).join(':')).join('|');
    // Champions are planned at preview (D6): wave.nextChampions holds the [group, spawn] slots and
    // every preview row counts its own crowns.
    const planned=Array.isArray(w.nextChampions) ? w.nextChampions.length :
      w.preview.reduce((n,r)=>n+(Number.isFinite(r.champions)?r.champions:0),0);
    const champs=Math.max(0,Math.min(9,planned|0));
    // Once two burrows are open the strip lists the animals burrow by burrow ("왼쪽 굴 … 오른쪽 굴 …").
    const sides=burrowSides(openRoads(live),live.chapter);
    const key=live.chapter+'/'+w.next+'/'+w.nextMod+'/'+champs+'/'+live.unlocked.join(',')+'/'+[...sides.keys()].join(',')+'/'+routes;
    if(key===previewKey) return;previewKey=key;
    const ids=new Set();
    for(const route of w.preview) for(const id of route.enemies) ids.add(id);
    // Each threat of the next wave with the unlocked towers that counter it (§20, forecast).
    const threats=previewThreats(w);
    const lines=[],spoken=[];
    const chips=preview.querySelector('.ag-forecast-threats');
    chips.replaceChildren();
    for(const threat of threats) {
      const answers=countersFor(threat,live.unlocked);
      const chip=document.createElement('span');
      chip.className='ag-threat'+(answers.length?'':' open');
      chip.append(art(THREAT_ICONS[threat]));
      for(const family of answers.slice(0,2)) chip.append(art(family));
      const words=THREAT_LONG[threat]+(answers.length?' · '+answers.map(f=>shortNames[f]).join('·'):'');
      chip.title=words;chip.setAttribute('role','img');chip.setAttribute('aria-label',words);
      chips.append(chip);
      lines.push(answers.length ? THREAT_LONG[threat]+' → '+answers.slice(0,3).map(f=>shortNames[f]).join('·') : '조심 · '+THREAT_LONG[threat]);
      spoken.push(words);
    }
    visible(chips,threats.length>0);
    label(preview.firstChild,mod?'다음 · '+mod[0]:'다음 웨이브');
    const crowns=champs ? '왕관 쓴 정예 '+champs+'마리' : '';
    const faces=preview.querySelector('.ag-forecast-art');
    faces.replaceChildren();
    if(mod) faces.append(art(mod[1]));
    const face=(id,words=ENEMIES[id]?.name || '')=>{
      const img=art(id);img.title=words;img.setAttribute('aria-label',words);img.setAttribute('role','img');
      return img;
    };
    const split=sides.size>1,order=[...sides.keys()];
    const rows=split ? [...w.preview].sort((a,b)=>sideRank(sides.get(a.pathId))-sideRank(sides.get(b.pathId)) ||
      order.indexOf(a.pathId)-order.indexOf(b.pathId)) : [];
    const crowned=rows.map(r=>Number.isFinite(r.champions) ? Math.max(0,Math.min(champs,r.champions|0)) : 0);
    // Champions are rolled with the preview (D6), so the forecast can show their crowns: with its
    // burrow when the preview row counts them, at the head of the strip otherwise.
    for(let i=crowned.reduce((a,b)=>a+b,0);i<champs;i++) faces.append(face('elite',crowns));
    const from=[];
    rows.forEach((route,i)=>{
      const group=el('span','ag-from'),name=burrowName(sides.get(route.pathId));
      if(name) group.append(el('small','',name));
      for(let k=0;k<crowned[i];k++) group.append(face('elite',crowns));
      for(const id of route.enemies) group.append(face(id));
      faces.append(group);
      from.push([name,route.enemies.map(id=>ENEMIES[id]?.name).filter(Boolean).join('·')].filter(Boolean).join(' '));
    });
    if(!split) for(const id of ids) faces.append(face(id));
    flag(preview,'split',split);
    preview.title=[preview.firstChild.textContent,...(split?from:Array.from(ids,id=>ENEMIES[id]?.name)),crowns,...spoken].filter(Boolean).join(' · ');
    forecastCounters=lines;
  }
  function skillHud(button,name,cd,max,phaseOk,active=0) {
    if(button.hidden) return;
    const ready=cd<=0,seconds=Math.ceil(cd),effect=Math.ceil(active);
    const pct=ready?100:Math.round(100*Math.max(0,Math.min(1,1-cd/max)));
    const key=pct+'|'+seconds+'|'+effect+'|'+phaseOk;
    if(key===button._agSkill) return;
    button._agSkill=key;
    button.style.setProperty('--charge',pct+'%');
    const timer=button.lastElementChild;
    if(button===honey) label(timer,ready?'꿀단지':seconds+'초');
    else {
      visible(timer,!ready || effect>0);
      label(timer,effect?'응원 '+effect+'초':seconds+'초');
    }
    const status=ready?(phaseOk?'준비됐어요':skillRejects.phase):'다시 쓰기까지 '+seconds+'초';
    button.setAttribute('aria-label',name+' · '+(effect?'응원 '+effect+'초 남았어요 · ':'')+status);
    flag(button,'active',effect>0);flag(button,'ready',ready && phaseOk);
    button.setAttribute('aria-disabled',String(!ready || !phaseOk));
  }
  function hud(live,sim) {
    const h=live.hero,w=live.wave;
    // "3스테이지 · 2/6": the stage and how many of its waves have started.
    label(barnText,live.mode==='endless'?'끝없는 숲 · '+currentEndless(live):
      live.chapter+'스테이지 · '+(w.latestIndex+1)+'/'+w.total);
    // Bites may be fractional (ants 0.5, champions ×1.5): round down so every leak reads as a loss,
    // but a barn that still stands never shows 0.
    const hp=live.barn.hp,shownHp=hp>=1?Math.floor(hp+1e-9):hp>0?1:0;
    label(hpText,shownHp+'/'+live.barn.maxHp);bar(hpBar,hp/live.barn.maxHp);
    flag(barn,'low',live.barn.hp<30);flag(edge,'low',live.barn.hp<30);
    label(levelText,'Lv.'+h.level);bar(xpBar,h.xp/h.xpNext);
    const xpTitle='경험치 '+h.xp+' / '+h.xpNext;
    if(level.title!==xpTitle) level.title=xpTitle;
    visible(call,(w.canCall || live.phase==='build') && w.next!=null);
    const secs=w.nextIn!=null && w.nextIn<=WAVE.autoNext ? (Math.ceil(10*w.nextIn)/10).toFixed(1) : Math.ceil(w.nextIn ?? live.phaseT);
    label(call.firstElementChild,live.phase==='build'?'준비 끝!':'지금 불러요');
    // An overlap (animals still on the road) pays more: say so, with how many are left.
    label(call.lastElementChild,(w.nextIn!=null || live.phase==='build'?secs+'초 · ':'')+'+'+w.callBonus+
      (w.callField ? ' · 남은 적 '+w.callField+' 겹치기 ×'+COIN.overlapMul : ''));
    forecast(live);
    const tip=live.mode==='story' && (live.phase==='build' || w.nextIn!=null) ? lessons[w.next-1] : '';
    const lines=sim.todo().filter(line=>!bossIntroLeft || line!==bossRule.textContent);
    waveHints.update(w.next,[tip,...lines,...forecastCounters]);
    const phaseOk=live.phase==='wave' || live.phase==='countdown';
    // Older honey state can omit the full cooldown. A jump after use gives the new ring length.
    if(Number.isFinite(h.honeyCdMax) && h.honeyCdMax>0) honeyMax=h.honeyCdMax;
    else if(h.honeyCd>lastHoneyCd+.05) honeyMax=h.honeyCd;
    lastHoneyCd=h.honeyCd;
    for(const [id,button] of Object.entries(skillButtons)) visible(button,live.skills.includes(id));
    skillHud(honey,'끈끈이 꿀단지',h.honeyCd,honeyMax,phaseOk);
    skillHud(rally,'응원 나팔',h.rallyCd,h.rallyCdMax,phaseOk,h.rallyT);
    skillHud(log,'통나무 굴리기',h.logCd,h.logCdMax,phaseOk);
    if(unlockPop) {
      const button=skillButtons[unlockPop];
      if(!reduced.matches) button.animate?.([{transform:'scale(.65)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:320});
      enqueue(HERO_SKILLS[unlockPop].name+' 기술이 열렸어요','','hero','toast',{priority:3,duration:1500,ttl:6000});
      unlockPop=null;
    }
    visible(boss,live.bosses.length>0 && bossIntroLeft>0);
    visible(bossHp,live.bosses.length>0 && !bossIntroLeft);
    if(live.bosses.length) {
      const all=live.bosses,nameOf=b=>ENEMIES[b.type]?.name ?? '보스';
      let big=all[0],hp=0,maxHp=0;
      for(const b of all) {if(b.maxHp>big.maxHp) big=b;hp+=b.hp;maxHp+=b.maxHp;}
      // A finale may bring two or three different bosses. The banner is for the one that has just arrived;
      // the pill's bar is that boss alone, or all of them together ("보스 3마리").
      const shown=(bossIntroLeft>0 && all.find(b=>b.id===introBoss)) || big;
      const twins=all.filter(b=>b.type===shown.type).length,same=all.every(b=>b.type===big.type);
      if(lastBoss!==shown.type) {lastBoss=shown.type;boss.firstChild.innerHTML=icon(shown.type);label(bossTitle,nameOf(shown));}
      visible(bossCount,twins>1);label(bossCount,'×'+twins);bar(bossBar,shown.hp/shown.maxHp);
      label(bossHpName,same ? nameOf(big)+(all.length>1?' ×'+all.length:'') : '보스 '+all.length+'마리');
      bar(bossHpBar,same ? big.hp/big.maxHp : hp/maxHp);
      const bossLabel=all.map(b=>nameOf(b)+' · '+number(b.hp)+'/'+number(b.maxHp)).join(' / ');
      if(boss.title!==bossLabel) boss.title=bossHp.title=bossLabel;
    }
    if(!cheerShown && live.towers.some(t=>t.cheered && t.type!=='tree' && (t.type!=='lantern' || t.branchId==='owl'))) {
      cheerShown=true;
      enqueue('수비대장 곁의 초소는 더 빨리 쏴요','','hero','toast',{duration:3000});
    }
    const n=live.stats.combo;visible(combo,n>1 || !multi.hidden);label(comboCount,n+' 연속');
    luck.sync(live.fever);
    // The forest's push, for as long as it is on: "기세 +24%" under the fever pill.
    const pressure=Number.isFinite(w.pressure) ? w.pressure : 1;
    visible(push,pressure>1.04);
    if(pressure>1.04) {
      const gain=Math.round((pressure-1)*100),words='숲의 기세 +'+gain+'% · 적이 더 튼튼해지고 도토리도 더 줘요';
      label(pushText,'기세 +'+gain+'%');flag(push,'high',pressure>=1.5);
      if(push.title!==words) {push.title=words;push.setAttribute('aria-label',words);}
    }
    const pct=Math.floor(Math.min(1,h.ult)*100);
    if(pct!==lastPct || h.ultReady!==lastReady) {
      lastPct=pct;lastReady=h.ultReady;
      ult.style.setProperty('--charge',pct+'%');label(ult.lastChild,h.ultReady?'폭격!':pct+'%');
      ult.setAttribute('aria-label','솔방울 폭격 · '+(h.ultReady?'준비됐어요':pct+'%'));
      flag(ult,'ready',h.ultReady);ult.setAttribute('aria-disabled',String(!h.ultReady));
    }
  }
  function update(live,dt) {
    const sim=getSim();if(!live || !sim) return;
    s=live;
    if(generation!==live.gen || simRef!==sim) reset(live);
    if(showingTitle) return;
    visible(game,true);screens.sync(live,dt);
    notifications();
    // A card screen or a result screen outranks the roulette: its pending trait stays in the tray.
    if(screens.blocked()) {tray.dismissRoulette();return;}
    // A first-wave retry can reopen the briefing after the gift event. Show it once back in play.
    if(retryGift) {
      enqueue('보급 도토리 +'+number(retryGift),'','acorn','toast',{priority:2,ttl:10000});
      retryGift=0;
    }
    if(bossIntroLeft) {
      bossIntroLeft=live.bosses.length?Math.max(0,bossIntroLeft-dt):0;
      visible(bossRule,bossIntroLeft>0);
      if(!bossIntroLeft) slow=0;
    }
    if(live.money!==lastMoney) {
      if(live.money>lastMoney && performance.now()-lastBump>160) {feedback(wallet,'gain');lastBump=performance.now();}
      if(!Number.isFinite(moneyShown)) moneyShown=live.money;
      lastMoney=live.money;
    }
    if(moneyNum._agValue!==live.money || moneyShown!==live.money) {
      moneyShown+= (live.money-moneyShown)*Math.min(1,dt*14);
      if(Math.abs(live.money-moneyShown)<.6) moneyShown=live.money;
      const n=Math.round(moneyShown);
      if(moneyNum._agValue!==n) {moneyNum._agValue=n;label(moneyNum,number(n));}
    }
    slow-=dt;
    if(slow<=0 || lastPad!==live.hero.padPlotId) {
      slow=.12;lastPad=live.hero.padPlotId;hud(live,sim);tray.refresh(live,sim);mvp.track(live);
      world.refresh(live,sim,sim.recommendPlotId());drawMap(live);
    }
    world.position();
  }
  syncSettings();
  return {move:input.move,update,handle,showTitle,updateTitle:screens.updateTitle,hideTitle,setPaused,toast,storageFailed,setLogo:screens.setLogo,
    // 1 normally; the upgrade roulette slows the world while it spins and holds it while a trait is chosen.
    timeScale:()=>showingTitle || paused ? 1 : tray.rouletteTime()};
}
