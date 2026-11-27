import {CHAPTERS} from '../data/chapters.js';
import {ENEMIES} from '../data/enemies.js';
import {ENEMY_INTRO,STORY} from '../data/text.js';
import {icon} from './icons.js';
import {art,el,label,flag,visible,number,bar} from './dom.js';
import {makeInput} from './input.js';
import {makeMap,makeWorld} from './world.js';
import {makeTray} from './tray.js';
import {makeScreens} from './screens.js';
import {loadSettings,saveSetting,remember,makeMvpBook} from './share.js';

const rejects={money:'도토리가 모자라요',limit:'도토리 나무는 5그루까지예요',notOnPad:'터의 발판 위에 서 주세요',
  locked:'아직 잠겨 있어요',phase:'지금은 잠깐 기다려요',occupied:'이미 초소가 있어요',empty:'먼저 초소를 세워요',
  notLv3:'3단계에서 갈래를 골라요',hasBranch:'이미 갈래를 골랐어요',noCall:'다음 무리를 조금만 기다려요',
  notReady:'솔방울을 모으고 있어요',staleOffer:'새 카드에서 골라 주세요',badIndex:'펼쳐진 카드를 골라 주세요',
  noReroll:'이번 장의 다시 뽑기를 다 썼어요',noCheckpoint:'다시 시작할 기록이 없어요',notLower:'더 쉬운 난이도를 골라요',badArg:'다시 골라 주세요'};
const shouts={10:'잘하고 있어요!',25:'굉장해요!',50:'숲이 들썩여요!',100:'대단한 수비대예요!',200:'온 숲이 응원해요!'};
const abilities={roar:'큰 포효가 들려요!',charge:'돌진해 와요!',burrow:'땅속으로 숨었어요',surface:'땅 위로 나왔어요!',dig:'초소가 들썩여요!',swoop:'도토리를 노려요!',summon:'친구들을 불렀어요!',shell:'껍데기가 깨졌어요!',takeoff:'날개를 폈어요!',slam:'땅을 내려쳐요!',enrage:'더 빨라졌어요!'};
const counters={hidden:'숨은 적 · 반딧불 등',flying:'하늘 · 새총·벌집·번개·거울',armored:'단단함 · 대포·번개·벌·햇살'};
const SKELETON=`
<div class="ag-safe" aria-hidden="true"></div>
<div class="ag-game" hidden>
  <div class="ag-world" aria-hidden="true"></div>
  <div class="ag-edge" aria-hidden="true"></div>
  <header class="ag-hud" aria-label="수비 상황">
    <div class="ag-wallet" aria-label="가진 도토리">${icon('acorn')}<b></b></div>
    <div class="ag-level">${icon('hero')}<b></b><span class="ag-meter" aria-label="경험치"><i></i></span></div>
    <div class="ag-barn-pill">${icon('barn')}<div><b></b><span class="ag-hp-line"><span class="ag-meter"><i></i></span><small></small></span></div></div>
    <div class="ag-tools"><button type="button" class="ag-audio"></button><button type="button" class="ag-pause" aria-label="잠깐 쉬어요">${icon('pause')}</button></div>
    <button type="button" class="ag-map" aria-label="숲 전체 보기" aria-pressed="false"><canvas aria-hidden="true"></canvas><span aria-hidden="true">지도</span></button>
    <div class="ag-wave-stack">
      <button type="button" class="ag-call" hidden></button>
      <div class="ag-preview" hidden><b></b><span class="ag-forecast-art"></span><small></small></div>
      <div class="ag-boss" hidden><span class="ag-boss-art"></span><b></b><em></em><span class="ag-meter"><i></i></span></div>
    </div>
    <div class="ag-todo"><span hidden></span><span hidden></span></div>
    <div class="ag-combo" hidden></div>
  </header>
  <div class="ag-events" hidden><span></span><div><b></b><small></small></div></div>
  <div class="ag-enemy-intro" hidden><span></span><b></b></div>
  <div class="ag-bottom"><button type="button" class="ag-ult" aria-label="솔방울 폭격">${icon('ult')}<b></b></button><section class="ag-tray"></section></div>
  <div class="ag-joy" aria-hidden="true" hidden><i></i></div>
</div>
<div class="ag-overlay" hidden></div>
<div class="ag-toast" role="status" aria-live="polite" aria-atomic="true"></div>`;

export function createUI(root,{onCommand,onOverview,onSettings,onMenu,getSim,worldToScreen,canSaveRun=()=>true}) {
  root.innerHTML=SKELETON;
  const find=cls=>root.querySelector('.ag-'+cls);
  const game=find('game'),wallet=find('wallet'),moneyNum=wallet.lastElementChild,level=find('level'),barn=find('barn-pill');
  const xpBar=level.querySelector('i'),levelText=level.querySelector('b'),hpBar=barn.querySelector('i'),barnText=barn.querySelector('b'),hpText=barn.querySelector('small');
  const audio=find('audio'),map=find('map'),call=find('call'),preview=find('preview'),boss=find('boss'),ult=find('ult'),combo=find('combo');
  const eventBox=find('events'),enemyIntro=find('enemy-intro'),todo=find('todo'),edge=find('edge'),trayNode=find('tray'),toastBox=find('toast');
  const eventArt=eventBox.firstChild,eventTitle=eventBox.querySelector('b'),eventDesc=eventBox.querySelector('small');
  const bossTitle=boss.querySelector('b'),bossCount=boss.querySelector('em'),bossBar=boss.querySelector('i');
  const drawMap=makeMap(map.querySelector('canvas')),world=makeWorld(find('world'),trayNode,find('safe'),worldToScreen);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const settings=loadSettings();
  const mvp=makeMvpBook(storageFailed);
  let s=null,simRef=null,generation=null,overview=false,showingTitle=false,paused=false,slow=0,lastPad=null;
  let moneyShown=NaN,lastMoney=NaN,lastBump=-10000,lastHaptic=-10000,lastPct=-1,lastReady=null,previewKey='';
  let eventTime=0,introTime=0,storedWarning=false,lastRecorded='',lastBoss='',toastTimer;
  const notices=[],intros=[];
  const state=()=>getSim()?.state || s;
  function toast(message) {
    if(!message) return;
    clearTimeout(toastTimer);
    toastBox.textContent=message;
    flag(toastBox,'shown',true);
    toastTimer=setTimeout(()=>{flag(toastBox,'shown',false);toastBox.textContent='';},2500);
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
    onCommand(cmd);
  }
  function menu(m) {
    if(m.action==='pause') setPaused(true);
    if(m.action==='resume') setPaused(false);
    onMenu(m);
  }
  const tray=makeTray(trayNode,state,command,reject);
  const screens=makeScreens(find('overlay'),game,{state,settings,command,menu,setting,mvp,clear:()=>{input.clear();tray.close();},toast});
  const input=makeInput(find('joy'),()=>showingTitle || paused || !state() || screens.blocked(),key=>shortcut(key),e=>screens.key(e),()=>tray.cancelSell());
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
    if(showingTitle) return;
    paused=!!on;
    screens.setPaused(paused);
    if(paused) input.clear();
    else slow=0;
  }
  function clearNotices() {
    notices.length=intros.length=0;eventTime=introTime=0;
    visible(eventBox,false);visible(enemyIntro,false);
    clearTimeout(toastTimer);toastBox.textContent='';flag(toastBox,'shown',false);
  }
  function reset(live,reason) {
    clearNotices();input.clear();tray.close();world.reset();screens.reset();
    if(overview) toggleOverview();
    generation=live?.gen;simRef=getSim();slow=0;lastPad=null;
    if(live) mvp.reset(live,reason);
    lastMoney=moneyShown=NaN;previewKey='';lastBoss='';lastRecorded='';lastReady=null;lastPct=-1;
    flag(edge,'low',false);edge.getAnimations?.().forEach(a=>a.cancel());
    // Pause belongs to the integration loop: if it paused us (blur/hidden) before this reset drained, keep the panel up.
    if(paused) screens.setPaused(true);
  }
  function showTitle(data) {
    showingTitle=true;paused=false;input.clear();tray.close();world.reset();clearNotices();
    if(overview) toggleOverview();
    visible(game,false);screens.showTitle(data);
  }
  function hideTitle() {
    showingTitle=false;screens.hideTitle();visible(game,true);slow=0;input.clear();
  }
  function banner(title,desc,id,priority=1) {
    const item={title,desc,id,priority};
    if(notices.some(n=>n.title===title)) return;
    if(priority>=3 && eventTime>0) eventTime=0;
    notices.push(item);notices.sort((a,b)=>b.priority-a.priority);
    if(notices.length>6) notices.length=6;
  }
  function notifications(dt) {
    eventTime-=dt;introTime-=dt;
    if(eventTime<=0) {
      const n=notices.shift();
      visible(eventBox,!!n);
      if(n) {
        eventArt.innerHTML=icon(n.id);label(eventTitle,n.title);label(eventDesc,n.desc);visible(eventDesc,!!n.desc);
        eventTime=n.priority>=3?3:1.75;
      }
    }
    if(introTime<=0) {
      const id=intros.shift();
      visible(enemyIntro,!!id);
      if(id) {
        enemyIntro.firstChild.innerHTML=icon(id);
        label(enemyIntro.lastChild,ENEMY_INTRO[id] || ENEMIES[id]?.name || '새 친구가 왔어요');
        introTime=3;
      }
    }
  }
  function haptic(ms) {
    const now=performance.now();
    if(!settings.vibrate || now-lastHaptic<100 || document.hidden) return;
    lastHaptic=now;
    try {navigator.vibrate?.(reduced.matches ? Math.ceil(ms/2) : ms);} catch {}
  }
  function saveBest(live,key) {
    if(lastRecorded===key || !canSaveRun(live)) return;
    lastRecorded=key;
    if(!remember(live)) storageFailed();
  }
  function handle(events) {
    if(!events?.length) return;
    const live=state();if(!live) return;
    s=live;
    for(const e of events) switch(e.type) {
      case 'reset': reset(live,e.reason);break;
      case 'sell':mvp.sale(e.plotId);break;
      case 'chapterStart':screens.chapterStart(live);break;
      case 'chapterClear':screens.chapterClear(e);saveBest(live,'chapter'+e.chapter);break;
      case 'victory':saveBest(live,'victory');break;
      case 'lost':if(live.mode==='endless') saveBest(live,'lost'+live.endless.wave);break;
      case 'waveStart':
        if(canSaveRun(live)) mvp.checkpoint(live,e);
        if(live.mode==='endless') saveBest(live,'wave'+live.endless.wave);
        banner('웨이브 '+(live.mode==='endless'?live.endless.wave:e.index+1)+' 시작!',e.called?'다음 무리가 일찍 왔어요':'','barn');break;
      case 'waveClear':toast('웨이브를 막았어요 · 도토리 +'+e.bonus);break;
      case 'newEnemy':intros.push(e.enemy);break;
      case 'bossAbility': {
        const b=live.bosses.find(b=>b.id===e.id);
        const id=b?.type || live.enemies.find(n=>n.id===e.id)?.type || CHAPTERS[live.chapter-1].boss;
        if(e.ability==='intro') banner(ENEMIES[id].name,STORY.bossRule,id,4);
        else if(abilities[e.ability]) banner(abilities[e.ability],ENEMIES[id].name,id,2);
        haptic(38);break;
      }
      case 'stun':case 'disable':banner('초소를 깨워 주세요!','가까이 가면 다시 힘을 내요','warn',2);break;
      case 'toad':banner('황금 두꺼비가 왔어요!','도망가기 전에 찾아봐요','toad',2);break;
      case 'crateDrop':banner('보급 바구니가 내려와요!','대장이 가서 열어 봐요','crate',2);break;
      case 'crateOpen':toast(e.reward==='money'?'도토리 +'+e.amount:e.reward==='ult'?'솔방울 게이지가 찼어요':'초소들이 더 빨라졌어요');break;
      case 'leak':case 'bossLeak':
        haptic(45);feedback(barn,'danger');
        if(settings.flash) edge.animate?.([{opacity:reduced.matches ? 0.2 : 0.7},{opacity:0}],{duration:450});
        break;
      case 'combo':banner(e.count+' 연속!',shouts[e.count] || '잘했어요!','star',2);break;
      case 'ultReady':toast('솔방울 폭격을 쓸 수 있어요');break;
      case 'explode':if(e.power>=.6) haptic(18);break;
      case 'reject':reject(e.reason);break;
      case 'phase':
        if(e.prev==='chapterIntro' && live.chapter===1 && e.phase==='wave') toast('여기 서서 초소를 세워요');
        break;
      case 'perkOffer':input.clear();break;
    }
    // Enter frozen phases even when the same batch also includes a wave or a reset.
    if(!showingTitle) screens.sync(live);
  }
  function forecast(live) {
    const w=live.wave;
    const on=w.next!=null && (live.phase==='build'||live.phase==='countdown'||w.nextIn!=null);
    visible(preview,on);
    if(!on) {previewKey='';return;}
    const key=live.chapter+'/'+w.next;
    if(key===previewKey) return;previewKey=key;
    const ids=new Set(), hints=new Set();
    for(const route of w.preview) {
      for(const id of route.enemies) ids.add(id);
      for(const trait of route.traits) if(counters[trait]) hints.add(counters[trait]);
      if(route.air) hints.add(counters.flying);
    }
    label(preview.firstChild,'다음 웨이브');
    const faces=preview.children[1];
    faces.replaceChildren();
    for(const id of ids) {
      const img=art(id);img.title=ENEMIES[id]?.name || '';img.setAttribute('aria-label',img.title);img.setAttribute('role','img');faces.append(img);
    }
    label(preview.lastChild,Array.from(hints).join(' / '));visible(preview.lastChild,hints.size>0);
  }
  function hud(live,sim) {
    const h=live.hero,w=live.wave;
    const waveLabel=live.mode==='endless'?'끝없는 숲 · '+live.endless.wave:
      w.latestIndex<0?'첫 웨이브 전':'웨이브 '+(w.latestIndex+1)+'/'+w.total;
    label(barnText,live.mode==='endless'?waveLabel:live.chapter+'장 · '+waveLabel);
    label(hpText,Math.ceil(live.barn.hp)+'/'+live.barn.maxHp);bar(hpBar,live.barn.hp/live.barn.maxHp);
    flag(barn,'low',live.barn.hp<30);flag(edge,'low',live.barn.hp<30);
    label(levelText,'Lv.'+h.level);bar(xpBar,h.xp/h.xpNext);
    const xpTitle='경험치 '+h.xp+' / '+h.xpNext;
    if(level.title!==xpTitle) level.title=xpTitle;
    visible(call,(w.canCall || live.phase==='build') && w.next!=null);
    const secs=Math.ceil(w.nextIn ?? live.phaseT);
    label(call,live.phase==='build'?'준비 끝! · '+secs+'초 +'+w.callBonus:
      (w.nextIn!=null?'다음 웨이브 '+secs+'초 · ':'')+'지금 불러요 +'+w.callBonus);
    forecast(live);
    visible(boss,live.bosses.length>0);
    if(live.bosses.length) {
      let b=live.bosses[0];
      for(const other of live.bosses) if(other.maxHp>b.maxHp) b=other;
      if(lastBoss!==b.type) {lastBoss=b.type;boss.firstChild.innerHTML=icon(b.type);label(bossTitle,ENEMIES[b.type].name);}
      visible(bossCount,live.bosses.length>1);label(bossCount,'×'+live.bosses.length);bar(bossBar,b.hp/b.maxHp);
      const bossLabel=ENEMIES[b.type].name+' · '+number(b.hp)+'/'+number(b.maxHp);
      if(boss.title!==bossLabel) boss.title=bossLabel;
    }
    const lines=sim.todo();
    for(let i=0;i<2;i++) {visible(todo.children[i],!!lines[i]);if(lines[i]) label(todo.children[i],lines[i]);}
    const n=live.stats.combo;visible(combo,n>1);if(n>1) label(combo,n+' 연속');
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
    visible(game,true);screens.sync(live);
    if(screens.blocked()) return;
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
    world.position();notifications(dt);
  }
  syncSettings();
  return {move:input.move,update,handle,showTitle,hideTitle,setPaused,toast,setLogo:screens.setLogo};
}
