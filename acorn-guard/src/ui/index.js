import {CHAPTERS} from '../data/chapters.js';
import {WAVE} from '../data/constants.js';
import {ENEMIES} from '../data/enemies.js';
import {ENEMY_INTRO,STORY,TIPS} from '../data/text.js';
import {WAVES} from '../data/waves.js';
import {icon} from './icons.js';
import {art,label,flag,visible,number,bar} from './dom.js';
import {makeInput} from './input.js';
import {makeLuckHud, modifiers} from './luck.js';
import {feverCues,jackpotFundsPurchase} from '../view/reward-cues.js';
import {makeWaveHints} from './wave-hints.js';
import {makeMap,makeWorld} from './world.js';
import {makeTray} from './tray.js';
import {makeScreens,currentEndless,eliteIntro} from './screens.js';
import {loadSettings,saveSetting,makeMvpBook} from './share.js';

const rejects={money:'도토리가 모자라요',limit:'이 초소의 자리가 다 찼어요',notOnPad:'터의 발판 위에 서 주세요',
  locked:'아직 잠겨 있어요',phase:'지금은 잠깐 기다려요',occupied:'이미 초소가 있어요',empty:'먼저 초소를 세워요',
  notLv3:'3단계에서 갈래를 골라요',hasBranch:'이미 갈래를 골랐어요',noCall:'다음 무리를 조금만 기다려요',
  notReady:'솔방울을 모으고 있어요',staleOffer:'새 카드에서 골라 주세요',badIndex:'펼쳐진 카드를 골라 주세요',
  noReroll:'이번 장의 다시 뽑기를 다 썼어요',noCheckpoint:'다시 시작할 기록이 없어요',badArg:'다시 골라 주세요'};
const shouts={50:'숲이 들썩여요!',100:'대단한 수비대예요!',200:'온 숲이 응원해요!'};
const abilities={roar:'포효해요',charge:'돌진해요',burrow:'땅속에 숨어요',surface:'올라와요',dig:'땅을 파요',swoop:'내려와요',summon:'친구를 불러요',shell:'껍데기가 깨져요',takeoff:'날아올라요',slam:'내려쳐요',enrage:'빨라져요'};
const phaseAbilities=new Set(['shell','takeoff','enrage']);
const noticePriority={toast:1,intro:1,banner:2,ability:2,modifier:3,lucky:3,fever:4,jackpot:4,reel:4,bite:5};
const counters={
  hidden:['숨은 적',[['lantern','반딧불 등']]],
  flying:['하늘',[['sling','새총'],['hive','벌집'],['shroom','번개'],['mirror','햇살'],['lantern','부엉이 둥지']]],
  armored:['단단함',[['cannon','대포'],['hive','벌집'],['shroom','번개'],['mirror','햇살']]],
};
let generalTip=0;
const lessons=WAVES.flat().map(w=>w.tip || TIPS[generalTip++ % TIPS.length]);
const SKELETON=`
<div class="ag-safe" aria-hidden="true"></div>
<div class="ag-game" hidden>
  <div class="ag-world" aria-hidden="true"></div>
  <div class="ag-gold-edge" aria-hidden="true"></div>
  <div class="ag-edge" aria-hidden="true"></div>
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
    </div>
  </header>
  <div class="ag-bottom"><button type="button" class="ag-ult" aria-label="솔방울 폭격">${icon('ult')}<b></b></button><section class="ag-tray"></section></div>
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
      <span class="ag-preview" hidden><b></b><span class="ag-forecast-art"></span></span>
      <span class="ag-lesson" hidden></span>
    </button>
    <button type="button" class="ag-call" hidden><b></b><small></small></button>
  </div>
</div>`;

export function createUI(root,{onCommand,onOverview,onSettings,onMenu,getSim,worldToScreen,getEndlessSave,onCrateResult,onBuildPreview,
  mvp=makeMvpBook()}) {
  root.innerHTML=SKELETON;
  const find=cls=>root.querySelector('.ag-'+cls);
  const game=find('game'),wallet=find('wallet'),moneyNum=wallet.lastElementChild,level=find('level'),barn=find('barn-pill');
  const xpBar=level.querySelector('i'),levelText=level.querySelector('b'),hpBar=barn.querySelector('i'),barnText=barn.querySelector('b'),hpText=barn.querySelector('small');
  const audio=find('audio'),map=find('map'),call=find('call'),preview=find('preview'),boss=find('boss'),ult=find('ult'),combo=find('combo');
  const eventBox=find('events'),edge=find('edge'),trayNode=find('tray');
  const waveHints=makeWaveHints(find('context'),preview,find('lesson'));
  const eventArt=eventBox.firstChild,eventTitle=eventBox.querySelector('b'),eventDesc=eventBox.querySelector('small');
  const bossTitle=boss.querySelector('b'),bossCount=boss.querySelector('em'),bossBar=boss.querySelector('i');
  const bossHp=find('boss-hp'),bossHpName=bossHp.querySelector('small'),bossHpBar=bossHp.querySelector('i');
  const drawMap=makeMap(map.querySelector('canvas')),world=makeWorld(find('world'),trayNode,find('safe'),worldToScreen);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const luck=makeLuckHud(root,reduced,onCrateResult,finishNotice);
  const settings=loadSettings();
  const comboCount=combo.firstElementChild,multi=combo.lastElementChild;
  let s=null,simRef=null,generation=null,overview=false,showingTitle=false,paused=false,slow=0,lastPad=null;
  let moneyShown=NaN,lastMoney=NaN,lastBump=-10000,lastHaptic=-10000,lastPct=-1,lastReady=null,previewKey='';
  let storedWarning=false,lastBoss='',noticeTimer,multiTimer,currentNotice=null,forecastCounters='';
  let nextAbilityToast=0,cheerShown=false,openingTipShown=false,bossIntroLeft=0;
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
  const tray=makeTray(trayNode,state,command,reject,onBuildPreview);
  const screens=makeScreens(find('overlay'),game,{state,settings,command,menu,setting,mvp,getEndlessSave,clear:()=>{input.clear();tray.close();},toast});
  const input=makeInput(find('joy'),()=>showingTitle || paused || !state() || screens.blocked(),key=>shortcut(key),e=>screens.key(e),source=>tray.cancelSell(source));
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
    if(code.startsWith('Digit')) {tray.buildAt(Number(code.slice(5))-1);return;}
    switch(code) {
      case 'KeyQ':tray.branch('A');break;
      case 'KeyE':tray.branch('B');break;
      case 'KeyT':tray.cycle();break;
      case 'KeyX':tray.holdSell('keyboard');break;
      case 'KeyN':case 'Enter':waveCall();break;
      case 'Space':command({type:'ult'});break;
      case 'Tab':toggleOverview();break;
      case 'Escape':case 'KeyP':menu({action:'pause'});break;
    }
  }
  find('pause').onclick=()=>menu({action:'pause'});
  audio.onclick=()=>setting('sound',!settings.sound);
  call.onclick=waveCall;map.onclick=toggleOverview;ult.onclick=()=>command({type:'ult'});
  function setPaused(on) {
    if(showingTitle || (on && state()?.phase==='victory')) return;
    if(on) tray.cancelSell();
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
    if(overview) toggleOverview();
    if(simRef!==getSim()) {cheerShown=false;openingTipShown=false;}
    generation=live?.gen;simRef=getSim();slow=0;lastPad=null;nextAbilityToast=0;
    if(live) mvp.reset(live,reason,getSim().checkpoints);
    lastMoney=moneyShown=NaN;previewKey='';lastBoss='';lastReady=null;lastPct=-1;
    flag(edge,'low',false);edge.getAnimations?.().forEach(a=>a.cancel());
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
  function enqueue(title,desc,id,kind='banner',{overModal=false,duration=1600,roll=null}={}) {
    const now=performance.now();
    if(!roll && (currentNotice?.title===title || notices.some(n=>n.title===title && now<n.expires))) return;
    notices.push({title,desc,id,kind,priority:noticePriority[kind],overModal,duration,roll,expires:now+3000});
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
      case 'sell':mvp.sale(e.plotId);break;
      case 'checkpoint':if(live.mode==='story') mvp.checkpoint(getSim().checkpoints);break;
      case 'chapterStart':
        clearNotices();nextAbilityToast=0;screens.chapterStart(live);break;
      case 'chapterClear':mvp.finishChapter(e.chapter,e.stats.mvp);clearNotices();screens.chapterClear(e);break;
      case 'victory':mvp.finishChapter(live.chapter,live.stats.chapterStats.mvp);clearNotices();break;
      case 'waveStart':
        if(e.globalIndex===1 && live.mode==='story') break;
        if(events.some(other=>other.type==='waveMod' && other.wave===e.globalIndex)) break;
        enqueue('웨이브 '+(live.mode==='endless' && live.wave.latest===e.globalIndex?currentEndless(live):e.index+1)+' 시작!',e.called?'다음 무리가 일찍 왔어요':'','barn');break;
      case 'waveMod': {
        const [title,id,desc]=modifiers[e.kind];
        enqueue(title,desc,id,'modifier');break;
      }
      case 'waveClear':if(!ending) enqueue('웨이브를 막았어요 · 도토리 +'+e.bonus,'',null,'toast');break;
      case 'newEnemy':if(!ENEMIES[e.enemy]?.boss) enemyNotice(e.enemy);break;
      case 'newElite':enemyNotice('elite');break;
      case 'bossAbility': {
        const b=live.bosses.find(b=>b.id===e.id);
        const id=b?.type || live.enemies.find(n=>n.id===e.id)?.type || CHAPTERS[live.chapter-1].boss;
        if(e.ability==='intro') {
          suspendNotice(performance.now());bossIntroLeft=3;slow=0;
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
          enqueue('피버!','초소가 빨라져요 · 도토리 두 배','fever','fever');
        }
        luck.sync(live.fever);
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
        if(settings.flash) edge.animate?.([{opacity:reduced.matches ? 0.2 : 0.7},{opacity:0}],{duration:450});
        break;
      }
      case 'lost':clearNotices();screens.recordLoss(e.reason);break;
      case 'combo':if(shouts[e.count]) enqueue(e.count+' 연속!',shouts[e.count],'star');break;
      case 'multiKill':multiPop(e.count);break;
      case 'ultReady':toast('솔방울 폭격을 쓸 수 있어요');break;
      case 'explode':if(e.power>=.6) haptic(18);break;
      case 'reject':
        // A pad exit or frozen phase already releases a hold in the simulation.
        if(e.cmd!=='holdSell') reject(e.reason);
        break;
      case 'phase':
        if(!openingTipShown && e.prev==='chapterIntro' && live.chapter===1 && e.phase==='wave') {
          openingTipShown=true;
          enqueue('여기 서서 초소를 세워요',lessons[0],'sling','toast',{duration:3000});
        }
        break;
      case 'perkOffer':input.clear();break;
    }
    // Enter frozen phases even when the same batch also includes a wave or a reset.
    if(!showingTitle) screens.sync(live);
  }
  function forecast(live) {
    const w=live.wave;
    const mod=modifiers[w.nextMod];
    const on=w.next!=null && (live.phase==='build'||live.phase==='countdown'||w.canCall||w.nextIn!=null||!!mod);
    visible(preview,on);
    if(!on) {previewKey='';forecastCounters='';return;}
    const key=live.chapter+'/'+w.next+'/'+w.nextMod+'/'+live.unlocked.join(',');
    if(key===previewKey) return;previewKey=key;
    const ids=new Set(), traits=new Set();
    for(const route of w.preview) {
      for(const id of route.enemies) ids.add(id);
      for(const trait of route.traits) traits.add(trait);
      if(route.air) traits.add('flying');
    }
    const details=[];
    for(const [trait,[name,options]] of Object.entries(counters)) {
      if(!traits.has(trait)) continue;
      const names=options.filter(([family])=>live.unlocked.includes(family)).map(([,text])=>text);
      details.push(names.length ? name+' · '+names.join('·') : name);
    }
    label(preview.firstChild,mod?'다음 · '+mod[0]:'다음 웨이브');
    preview.title=[preview.firstChild.textContent,...Array.from(ids,id=>ENEMIES[id]?.name)].join(' · ');
    const faces=preview.children[1];
    faces.replaceChildren();
    if(mod) faces.append(art(mod[1]));
    for(const id of ids) {
      const img=art(id);img.title=ENEMIES[id]?.name || '';img.setAttribute('aria-label',img.title);img.setAttribute('role','img');faces.append(img);
    }
    forecastCounters=details.join(' / ');
  }
  function hud(live,sim) {
    const h=live.hero,w=live.wave;
    const waveLabel=live.mode==='endless'?'끝없는 숲 · '+currentEndless(live):
      w.latestIndex<0?'첫 웨이브 전':'웨이브 '+(w.latestIndex+1)+'/'+w.total;
    label(barnText,live.mode==='endless'?waveLabel:live.chapter+'장 · '+waveLabel);
    label(hpText,Math.ceil(live.barn.hp)+'/'+live.barn.maxHp);bar(hpBar,live.barn.hp/live.barn.maxHp);
    flag(barn,'low',live.barn.hp<30);flag(edge,'low',live.barn.hp<30);
    label(levelText,'Lv.'+h.level);bar(xpBar,h.xp/h.xpNext);
    const xpTitle='경험치 '+h.xp+' / '+h.xpNext;
    if(level.title!==xpTitle) level.title=xpTitle;
    visible(call,(w.canCall || live.phase==='build') && w.next!=null);
    const secs=w.nextIn!=null && w.nextIn<=WAVE.autoNext ? (Math.ceil(10*w.nextIn)/10).toFixed(1) : Math.ceil(w.nextIn ?? live.phaseT);
    label(call.firstElementChild,live.phase==='build'?'준비 끝!':'지금 불러요');
    label(call.lastElementChild,(w.nextIn!=null || live.phase==='build'?secs+'초 · ':'')+'+'+w.callBonus);
    forecast(live);
    const tip=live.mode==='story' && (live.phase==='build' || w.nextIn!=null) ? lessons[w.next-1] : '';
    const lines=sim.todo().filter(line=>!bossIntroLeft || line!==bossRule.textContent);
    waveHints.update(w.next,[tip,...lines,forecastCounters]);
    visible(boss,live.bosses.length>0 && bossIntroLeft>0);
    visible(bossHp,live.bosses.length>0 && !bossIntroLeft);
    if(live.bosses.length) {
      let b=live.bosses[0];
      for(const other of live.bosses) if(other.maxHp>b.maxHp) b=other;
      if(lastBoss!==b.type) {lastBoss=b.type;boss.firstChild.innerHTML=icon(b.type);label(bossTitle,ENEMIES[b.type].name);}
      label(bossHpName,ENEMIES[b.type].name+(live.bosses.length>1?' ×'+live.bosses.length:''));
      bar(bossHpBar,b.hp/b.maxHp);
      visible(bossCount,live.bosses.length>1);label(bossCount,'×'+live.bosses.length);bar(bossBar,b.hp/b.maxHp);
      const bossLabel=ENEMIES[b.type].name+' · '+number(b.hp)+'/'+number(b.maxHp);
      if(boss.title!==bossLabel) boss.title=bossHp.title=bossLabel;
    }
    if(!cheerShown && live.towers.some(t=>t.cheered && t.type!=='tree' && (t.type!=='lantern' || t.branchId==='owl'))) {
      cheerShown=true;
      enqueue('수비대장 곁의 초소는 더 빨리 쏴요','','hero','toast',{duration:3000});
    }
    const n=live.stats.combo;visible(combo,n>1 || !multi.hidden);label(comboCount,n+' 연속');
    luck.sync(live.fever);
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
    if(screens.blocked()) return;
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
  return {move:input.move,update,handle,showTitle,updateTitle:screens.updateTitle,hideTitle,setPaused,toast,storageFailed,setLogo:screens.setLogo};
}
