import * as K from '../data/constants.js';
import {ENEMIES,PLATED,tierName} from '../data/enemies.js';
import {VISITORS} from '../data/visitors.js';
import {BEAR_HOWL,BOSS_PHASE,CRUNCH,EAGLE_TEXT,EAGLE_WIND,GEAR_EXIT,MANTIS_TEXT,OTTER_TEXT,STAG_TEXT,enemyName,ENEMY_INTRO,EVENT_TEXT,GUEST_BREACH,GUEST_RULES,LEADER_RULES,SURPRISE,TIPS,TOAD_TEXT,VISITOR_HINTS,toadNotice,toadStale} from '../data/text.js';
import {AFFIXES,OMENS,TWIST_NEXT,TWIST_NONE,omenOfStage,omenRule,twistPhase,twistTitle,twistWords} from '../data/omens.js';
import {WAVES} from '../data/waves.js';
import {TOWERS} from '../data/towers.js';
import {icon} from './icons.js';
import {art,el,label,flag,visible,number,bar,pressFeedback} from './dom.js';
import {makeInput} from './input.js';
import {makeBossHud,stunBoss,stunLine,LEADER_ROWS} from './boss-hud.js';
import {DisableBook} from '../view/disable-looks.js';
import {makeLuckHud, makeSlot, makeBuffChips, feverFill, feverNotice, feverSoon, modifiers} from './luck.js';
import {makeStarReels} from './stars.js';
import {makeClock} from './clock.js';
import {feverCues,jackpotCue,multiShows,multiBig} from '../view/reward-cues.js';
import {makeWaveHints} from './wave-hints.js';
import {makeNoticeQueue,leaderLines,shortIntro,TWIST_NOTICE,REPLAY_NOTICE,REPLAY_LINE,REPLAY_LINE6,GUEST_INTRO_NOTICE,GUEST_RULE_NOTICE,TOAD_RULE_NOTICE} from './notices.js';
import {makeMap,makeWorld} from './world.js';
import {makeTray,traySite,trayShift} from './tray.js';
import {makeScreens,stageProgress,currentEndless,eliteIntro,cardWaitLine} from './screens.js';
import {byRoad,matchup,road,roadNames,SCOUT_TIP} from './briefing.js';
import {batchim,compact} from '../data/units.js';
import {wayRow,forecastLoad,loadClass,FOLD_LOADS,forestTag,forestChip,forestBanner,foldBriefs,forestPending,forestHolding,FOREST_HOLD,FOREST_RESTORED} from './forecast.js';
import {loadSettings,saveSetting,makeMvpBook,PACES,records} from './share.js';
import {previewThreats,countersFor,THREAT_ICONS,THREAT_LONG} from './counters.js';
import {ROAD_SIDES} from '../data/road-cues.js';
import {evolveNotice,gearNotice,gearBoth} from './hero-looks.js';
import {makeRecordWatch,storedBest,marksOf,leaderMarkNotice,milestoneNotice,RECORD_NOTICE,MILESTONE_NOTICE} from './endless.js';
import {zoneChips,zoneBand,overlapBand,refundNotice,festivalNotice,yearNotice,yearNoticeDue,YEAR_NOTICE_KEY,ZONE_NOTICE,FESTIVAL_NOTICE,REFUND_NOTICE,YEAR_NOTICE} from './endless.js';
import {builtZoneAt} from '../data/forest-year.js';
import {campaignOf,rulesOf,strengthOf} from '../data/campaigns.js';
import {BARS} from '../data/bars.js';
import {slotOnStage} from '../data/spring/layout.js';
import {leavesGear} from '../data/bars.js';
import {v6Of,waveTipOf} from '../data/v6/index.js';
import {hordeName,leaderRule,wildHush,wildSays} from './wild.js';
import {spentSoon} from '../view/danger.js';
import {HORDE_TEXT,LEADER6,MOUSE6} from '../data/text.js';
// dust
import {DUST_TEXT} from '../data/text.js';
// hands
import {HANDS_TEXT} from '../data/text.js';
// combine
import {COMBINE_TEXT} from '../data/text.js';
// feel
import {FEEL_TEXT} from '../data/text.js';
import {makeBeats} from './beats.js';
import {wholeBite} from './loss.js';
import {biteSize} from '../view/danger.js';
import {CROWD_FX} from '../view/crowd-look.js';

// 6.0.0 a count this big is the field's running count's to say (view/crowd.js), not the combo pill's.
const CROWD_COUNT=CROWD_FX.show;
// 6.0.0 whether the game still says where and what to build: 4.0.0's runs always, a new run until its second tower stands (sim.guided).
const advised=sim=>sim.guided!==false;

// 6.0.0 how long the field keeps a leader's bite in sight before a stage's clear banner, in seconds; a notice pushed aside with less than NOTICE_LEFT ms
// to go does not come back (a new run only: 4.0.0's came back for a blink).
const BITE_SEEN=1.5,NOTICE_LEFT=900;

const {WAVE,COIN}=K;
const rejects={money:'도토리가 모자라요',notOnPad:'터나 초소 바로 옆에 서 주세요',
  locked:'아직 잠겨 있어요',phase:'지금은 잠깐 기다려요',occupied:'이미 초소가 있어요',empty:'먼저 초소를 세워요',
  notLv3:'3단계에서 갈래를 골라요',hasBranch:'이미 갈래를 골랐어요',noCall:'다음 무리를 조금만 기다려요',
  notReady:'불 통나무의 힘을 모으고 있어요',staleOffer:'새 카드에서 골라 주세요',badIndex:'펼쳐진 카드를 골라 주세요',
  noReroll:'이번 스테이지에서는 이미 다시 뽑았어요',noCheckpoint:'다시 시작할 기록이 없어요',badArg:'다시 골라 주세요',
  maxed:'더 키울 수 없어요',noPick:'고를 카드가 없어요'};
// Hero skills answer in their own words (v2.1: the rally horn and the log roll join the honey pot).
// 3.2.3: the log joined the bombardment (불 통나무, the Space button) and the horn sounds by itself; the old commands answer in words.
const skillRejects={
  honey:{phase:'꿀단지는 적이 올 때 써요',cooldown:'꿀단지를 다시 채우고 있어요',noTarget:HANDS_TEXT.far},
  ult:{phase:'불 통나무는 적이 올 때 써요',notReady:'불 통나무의 힘을 모으고 있어요',noTarget:'불 통나무를 던질 적이 가까이 없어요 · '+K.LOGROLL.throwReach+'m 안으로 다가가요',busy:'불 통나무가 구르고 있어요'},
  rally:{auto:'응원 나팔은 저절로 울려요'},
  logRoll:{retired:'통나무는 불 통나무로 합쳐졌어요'}};
const shouts={50:'숲이 들썩여요!',100:'대단한 수비대예요!',200:'온 숲이 응원해요!'};
// 3.4.0: the forest notices outrank the strip's everyday lines (a wave clear, a toast) and may wait out a busy moment, like the 눈보라 rule (notices.js).
const FOREST_NOTICE=Object.freeze({overModal:true,priority:5,duration:3600,ttl:12000});
// 3.7.0: a notice told once a device keeps its localStorage key; where storage is blocked it is told again on a later load rather than never.
const storedFlag=key=>{try {return localStorage.getItem(key)==='1';} catch {return false;}};
const storeFlag=key=>{try {localStorage.setItem(key,'1');} catch { /* blocked: told again next time */ }};
// 6.0.0 길막: how the hold works, told once a device.
const HOLD_KEY='ag.v6.hold';
// Their list version: the ids told, one JSON list under a key ([] when storage is blocked or the value unreadable).
const storedList=key=>{try {const list=JSON.parse(localStorage.getItem(key) ?? '[]');return Array.isArray(list) ? list : [];} catch {return [];}};
const storeList=(key,list)=>{try {localStorage.setItem(key,JSON.stringify(list));} catch { /* blocked: told once a page load */ }};
// 3.7.0 the hero's gear (the sim's gearGain): each piece's toast shows once a device, its id kept in GEAR_SEEN_KEY (M2's boots join the list), and
// once a page load where storage is blocked (gearToldHere). The sim tells the gear again on the first tick after a load past its wave: no toast then.
const GEAR_SEEN_KEY='acorn-guard-gear-seen-v1',gearToldHere=new Set();
// 3.8.0 봄숲: the unseen gear told in this batch of events (one sim step; emptied after it): a load past both the feather's and the boots' waves
// tells them in one line (hero-looks.js gearBoth), which takes the single toast's place in the queue.
const gearBatch=[];
const gearNew=id=>{if(!gearBatch.length) queueMicrotask(()=>{gearBatch.length=0;});gearBatch.push(id);return gearBatch;};
const gearFirst=id=>{
  if(gearToldHere.has(id)) return false;
  gearToldHere.add(id);
  const seen=storedList(GEAR_SEEN_KEY);
  if(seen.includes(id)) return false;
  storeList(GEAR_SEEN_KEY,[...seen,id]);return true;
};
// 3.6.0 the burning log button with a full gauge: its word and what a screen reader says, by whether a press would throw now (hud).
const ULT_STATE=Object.freeze({aim:['불!','던질 수 있어요'],far:['멀어요','던질 적이 멀어요'],busy:['굴러요','통나무가 구르고 있어요'],wait:['준비','적이 오면 쓸 수 있어요']});
// 3.4.0: the hold's toast says why the call bar waits. A plain toast (priority 1, ttl 8 s) lost the strip to the boss's and the fever's captions
// for the whole hold at k24 (screenshots), so it gets the twist's rank and may wait for most of a hold.
const FOREST_HOLD_NOTICE=Object.freeze({priority:5,duration:3200,ttl:20000});
const abilities={roar:'포효해요',charge:'돌진해요',burrow:'땅속에 숨어요',surface:'올라와요',dig:'땅을 파요',swoop:'내려와요',summon:'친구를 불러요',shell:'껍데기가 깨져요',takeoff:'날아올라요',slam:'내려쳐요',enrage:'빨라져요'};
const phaseAbilities=new Set(['shell','takeoff','enrage']);
// Controller evolutions at hero levels 5, 10, 15, 20, 25 and 29 (CONTRACT §20.17; 3.2.0 the last two).
const improvements={aura:['응원 반경','m'],slow:['던지기 둔화','%'],targets:['던지기 대상','마리'],
  flinch:['정예·보스 멈칫','초'],honey:['꿀단지 반경','m'],log:['불 통나무 너비','m'],fire:['불길 지속','초']};
const shortNames={sling:'새총',cannon:'대포',trap:'낙엽 덫',fountain:'분수',hive:'벌집',shroom:'번개 버섯',mirror:'햇살 거울',dandelion:'민들레',scarecrow:'허수아비'};
// A tower without a short name (a new family) is called by its data name.
const towerName=f=>shortNames[f] ?? TOWERS[f]?.name ?? f;
// The crow king's and the king beetle's later roars are a screech and a shock, not a roar.
const roarWords={crowking:'울어요',kingbeetle:'충격파를 보내요'};
const honeyCooldown=K.HONEY?.cooldown ?? K.HONEY?.cd ?? K.HERO?.honeyCd ?? 10;
let generalTip=0;
const lessons=WAVES.flat().map(w=>w.tip || TIPS[generalTip++ % TIPS.length]);
// 3.8.0 봄숲: 2부's waves carry their own tips (the stand-ins none), after 1부's so its tips stay where they were.
const springLessons=rulesOf({mode:'story',run:{campaign:'spring'}}).data.WAVES.flat().map(w=>w.tip || TIPS[generalTip++ % TIPS.length]);
const SKELETON=`
<div class="ag-safe" aria-hidden="true"></div>
<div class="ag-game" hidden>
  <div class="ag-world" aria-hidden="true"></div>
  <div class="ag-gold-edge" aria-hidden="true"></div>
  <div class="ag-gold-flash" aria-hidden="true"></div>
  <div class="ag-edge" aria-hidden="true"></div>
  <div class="ag-danger" aria-hidden="true"></div>
  <header class="ag-hud" aria-label="수비 상황">
    <div class="ag-wallet" role="group" aria-label="도토리">${icon('acorn')}<b></b></div>
    <div class="ag-owed" hidden title="이 웨이브에서 이미 쓴 도토리를, 모으는 도토리의 절반씩 먼저 다시 채워요"></div>
    <div class="ag-level">${icon('hero')}<b></b><span class="ag-meter" aria-label="경험치"><i></i></span></div>
    <div class="ag-barn-pill">${icon('barn')}<div><b></b><span class="ag-hp-line"><span class="ag-meter"><i></i></span><small></small></span><span class="ag-boss-hp" hidden><small role="status"></small><span class="ag-meter"><i></i></span><span class="ag-boss-num" aria-hidden="true"></span></span></div></div>
    <div class="ag-tools"><button type="button" class="ag-speed" aria-keyshortcuts="G" hidden></button><button type="button" class="ag-guide-btn" aria-label="초소 설명" aria-keyshortcuts="H">${icon('guide')}<small>초소</small></button><button type="button" class="ag-audio"></button><button type="button" class="ag-pause" aria-label="잠깐 쉬어요">${icon('pause')}</button></div>
    <div class="ag-map-control" data-widget>
      <button type="button" id="ag-map" class="ag-map" aria-pressed="false"><canvas aria-hidden="true"></canvas></button>
      <label for="ag-map">전체 보기</label>
    </div>
    <div class="ag-streak">
      <div class="ag-omens" hidden><button type="button" class="ag-chip ag-omen" hidden></button><button type="button" class="ag-chip ag-omen ag-twist" hidden></button></div>
      <div class="ag-combo" hidden><b></b><span class="ag-multi" hidden></span></div>
      <div class="ag-fever" role="progressbar" aria-label="피버 게이지" aria-valuemin="0" aria-valuemax="100">
        <span class="ag-fever-ring">${icon('fever')}</span><span><b>피버</b><small>${feverFill}</small><span class="ag-meter"><i></i></span></span>
      </div>
      <div class="ag-buffs" role="group" aria-label="보급 슬롯 버프" data-widget hidden></div>
    </div>
  </header>
  <div class="ag-bottom">
    <div class="ag-skills" role="group" aria-label="대장 기술">
      <div class="ag-rally" role="progressbar" aria-label="응원 나팔" aria-valuemin="0" aria-valuemax="100" hidden>
        <span class="ag-rally-ring">${icon('rally')}</span><span><b>응원 나팔</b><small></small><span class="ag-meter"><i></i></span></span>
      </div>
      <button type="button" class="ag-skill ag-honey" aria-label="끈끈이 꿀단지" aria-keyshortcuts="F" hidden>${icon('honey')}<b></b></button>
      <button type="button" class="ag-ult" aria-label="불 통나무" aria-keyshortcuts="Space" hidden>${icon('fireLog')}<b></b></button>
      <button type="button" class="ag-card-wait" hidden></button>
    </div>
    <section class="ag-tray"></section>
  </div>
  <div class="ag-joy" aria-hidden="true" hidden><i></i></div>
</div>
<div class="ag-overlay" hidden></div>
<div class="ag-band">
  <div class="ag-boss" hidden><span class="ag-boss-art"></span><b></b><em></em><span class="ag-meter"><i></i></span><strong class="ag-boss-rule" role="alert"></strong><small class="ag-boss-roar" hidden></small></div>
  <div class="ag-notice-slot">
    <div class="ag-leaders" role="group" aria-label="대장" hidden>${'<div class="ag-leader" hidden><span class="ag-leader-art"></span><b></b><em role="status"></em><span class="ag-meter"><i></i></span><span class="ag-leader-hp" aria-hidden="true"></span></div>'.repeat(LEADER_ROWS)}</div>
    <div class="ag-events" role="status" hidden><span></span><div><b></b><small></small></div></div>
  </div>
  <div class="ag-wave-row">
    <button type="button" class="ag-context" aria-expanded="false" hidden>
      <span class="ag-preview" hidden><b></b><span class="ag-forest-chip" hidden></span><span class="ag-forecast-mod"></span><span class="ag-forecast-threats"></span><span class="ag-forecast-art"></span></span>
      <span class="ag-lesson" hidden></span>
    </button>
    <button type="button" class="ag-call" hidden><b></b><small></small></button>
  </div>
</div>`;

export function createUI(root,{onCommand,onOverview,onSettings,onMenu,getSim,worldToScreen,getEndlessSave,onCrateResult,onSlotLand,onBuildPreview,onTrayShift,onRecommend,
  mvp=makeMvpBook()}) {
  root.innerHTML=SKELETON;
  pressFeedback(root);
  const find=cls=>root.querySelector('.ag-'+cls);
  const game=find('game'),wallet=find('wallet'),moneyNum=wallet.querySelector('b'),owedNote=find('owed'),level=find('level'),barn=find('barn-pill');
  const xpBar=level.querySelector('i'),levelText=level.querySelector('b'),hpBar=barn.querySelector('i'),barnText=barn.querySelector('b'),hpText=barn.querySelector('small');
  const cardWait=find('card-wait');
  cardWait.addEventListener('click',()=>command({type:'openPerks'}));
  const audio=find('audio'),map=find('map'),call=find('call'),preview=find('preview'),boss=find('boss'),ult=find('ult'),combo=find('combo');
  const buffRow=find('buffs'),omenRow=find('omens'),omenChip=find('omen'),twistChip=find('twist');
  const eventBox=find('events'),edge=find('edge'),danger=find('danger'),trayNode=find('tray'),honey=find('honey');
  const rally=find('rally'),rallyText=rally.querySelector('small'),rallyFill=rally.querySelector('i'),hpMeter=hpBar.parentElement,speed=find('speed'),skills=find('skills'),bottom=find('bottom');
  const context=find('context'),waveHints=makeWaveHints(context,preview,find('lesson'));
  const forestChipNode=find('forest-chip'),forecastArt=preview.querySelector('.ag-forecast-art');
  const eventArt=eventBox.firstChild,eventTitle=eventBox.querySelector('b'),eventDesc=eventBox.querySelector('small');
  const leaderList=find('leaders'),bossHud=makeBossHud(boss,find('boss-hp'),leaderList);
  // v3.1.2: which look each stopped tower wears (the bubble and the minimap use it), fed by the same events as the view's.
  const disableBook=new DisableBook();
  const drawMap=makeMap(map.querySelector('canvas'),disableBook),world=makeWorld(find('world'),trayNode,find('safe'),worldToScreen,disableBook);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let mergeT=0;   // combine: when the sites' tags come back
  // v2.1 review: on an upright phone the hero skills sit in a row above the open build sheet (style.css). The sheet
  // opening, closing or changing height used to move them at once while it slid: they snapped between the corner
  // and the row and dropped behind the rising sheet for most of its slide (a blink). Now the pad takes its new
  // place at once and each button glides there from where it was, on the sheet's own curve (.ag-tray), so it stays
  // above the sheet's edge all the way.
  const SHEET_GLIDE={duration:190,easing:'cubic-bezier(.2,.9,.3,1.1)'};
  const upright=matchMedia('(max-width: 600px) and (min-height: 501px), (max-width: 600px) and (orientation: portrait)');
  const smallMap=matchMedia('(pointer:coarse), (max-width:600px), (max-height:500px)');
  let sheetH=0;
  // 6.0.0 the sheet opens as he walks past a tower in a fight and the row glides up: a thumb already on its way to the pot still gets the pot. A press that
  // starts within AIM ms of the move, where a button just was, is that button's (the sheet under it takes no press so soon either: tray.js SETTLE).
  const AIM=600,moved={spots:[],to:null};   // spots: [button, where it was, when it left]
  window.addEventListener('pointerdown',e=>{
    moved.to=null;
    if(game.inert || game.hidden || !v6Of(state())) return;
    const now=performance.now(),spot=moved.spots.find(([b,r,at])=>now-at<=AIM && !b.hidden && e.clientX>=r.left && e.clientX<=r.right && e.clientY>=r.top && e.clientY<=r.bottom);
    if(spot && !e.target.closest?.('.ag-skills')) moved.to=spot[0];
  },true);
  window.addEventListener('click',e=>{
    const b=moved.to;moved.to=null;
    if(!b || !e.detail || game.inert) return;
    e.preventDefault();e.stopPropagation();b.click();
  },true);
  function moveSkills(change) {
    if(game.hidden || game.inert || reduced.matches || !upright.matches) {change();return;}
    const buttons=[...skills.children].filter(b=>!b.hidden),from=buttons.map(b=>b.getBoundingClientRect());
    for(const b of buttons) b._agGlide?.cancel();
    // (The sheet settles in two or three steps: every place a button has left counts until its own time is up.)
    if(v6Of(state())) {const now=performance.now();moved.spots=[...moved.spots.filter(([,,at])=>now-at<=AIM),...buttons.map((b,i)=>[b,from[i],now])];}
    change();
    requestAnimationFrame(()=>{
      if(game.hidden || game.inert || reduced.matches) return;
      const positions=buttons.map(b=>b.getBoundingClientRect());
      buttons.forEach((b,i)=>{
        const dx=Math.round(from[i].left-positions[i].left),dy=Math.round(from[i].top-positions[i].top);
        if(!b.hidden && (dx || dy)) b._agGlide=b.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],SHEET_GLIDE);
      });
    });
  }
  // 3.2.0 flow: on a short landscape screen the tray is a side panel at the left (style.css), and the camera carries the hero to the middle
  // of the free ground between it and the skill pad. The shift is measured when the panel opens or closes or the window changes (layout
  // metrics that ignore the slide's transform), never per frame.
  const sideTray=matchMedia('(max-height:500px) and (orientation:landscape)');
  // The last measured window (0x0 while the panel is shut): two numbers, so a refresh that finds nothing new allocates nothing.
  let sideW=0,sideH=0;
  function syncSide() {
    const on=sideTray.matches && trayNode.classList.contains('open');
    const w=on ? innerWidth : 0,h=on ? innerHeight : 0;
    if(w===sideW && h===sideH) return;
    sideW=w;sideH=h;
    let px=0;
    if(on) {
      const right=bottom.offsetLeft+trayNode.offsetLeft+trayNode.offsetWidth,left=bottom.offsetLeft+skills.offsetLeft;
      px=trayShift(right,left,innerWidth);
    }
    onTrayShift?.(px);
  }
  // --sheet-h: the sheet's height, for the row above it and (3.2.2) for the tapped forecast's cap above that row: it is set on the UI's root
  // so the band, which stands beside the bottom group, reads it as well.
  function setSheet(h) {
    if(h!==sheetH) {sheetH=h;root.style.setProperty('--sheet-h',h+'px');}
  }
  new ResizeObserver(([entry])=>{
    const h=Math.ceil(entry.borderBoxSize?.[0]?.blockSize ?? trayNode.getBoundingClientRect().height);
    if(h!==sheetH) moveSkills(()=>setSheet(h));
  }).observe(trayNode);
  const luck=makeLuckHud(root,reduced);
  // 3.0.9 supply slot machine: its own queue on the field, so no notice, boss banner or card ever cuts or drops one (luck.js).
  const covered=()=>game.inert || game.hidden || document.hidden || ['lost','victory'].includes(state()?.phase);
  // 3.6.0 진짜 보급 슬롯: on a phone held upright it is the compact card (style.css .ag-slot.compact), placed under the band (placeSlot); each reel's
  // stop clicks (reelStop), a 777's sevens lock with a brighter click (reelLock); a 777 plays its show (luck.js SHOW: its fanfare, its own gold
  // flash, faint with reduced motion and none with the flash setting off; the coins a phone's count, by the renderer's test of a phone: main.js
  // `mobile`). The field's tier burst waits for the landing too (onSlotLand: view.slotLanded), as the fever's gauge, edge and notice do
  // (slot.holds), so the reels tell the prize first.
  const handheld=matchMedia('(pointer: coarse), (max-width: 600px), (max-height: 600px)');
  // 6.0.0 a tower that wakes has the field to itself: the supply slot waits two seconds.
  let wakeAt=-1e9;
  const slot=makeSlot({reduced,covered,wait:()=>performance.now()-wakeAt<2000,compact:upright,phone:handheld,noFlash:()=>root.classList.contains('ag-no-flash'),
    totals:()=>state()?.buffs,onSpin:()=>onCrateResult?.('starSpin'),onStop:(i,roll)=>onCrateResult?.(roll.tier==='jackpot' ? 'reelLock' : 'reelStop'),onOpen:()=>placeSlot(true),
    onLand:roll=>{
      onCrateResult?.(roll.tier==='jackpot' ? 'slotJackpot' : roll.tier==='big' ? 'rain' : roll.result==='ult' ? 'ult' : roll.result==='fever' ? 'fever' : roll.result==='acorns' ? 'shower' : 'xp');
      onSlotLand?.(roll.tier);
      if (roll.tier==='jackpot') haptic(60);
      else if (roll.tier==='big' && !reduced.matches) {luck.jackpot();haptic(36);} else haptic(20);
    }});
  const starReels=makeStarReels({reduced,covered,
    project:worldToScreen,onSpin:()=>onCrateResult?.('starSpin'),
    onLand:e=>{
      getSim()?.acknowledgeStar(e.receipt);
      onCrateResult?.(e.jackpot ? 'starJackpot' : 'starUp');
      if (e.jackpot && !reduced.matches) {luck.jackpot();haptic(48);}
    }});
  game.append(starReels.node,starReels.mark,slot.show,slot.node);
  // The HUD states style.css reads are classes set here, once per update. They replace :has() rules whose argument named
  // [hidden]: the browser re-tests such a subject on every hidden flip anywhere in the HUD, and at stage 20 that restyled
  // the whole HUD (about 250 elements) roughly a hundred times in ten seconds, a seventh of the phone's main thread.
  const band=find('band'),waveRow=find('wave-row'),noticeSlot=find('notice-slot'),tools=find('tools'),hudBar=find('hud');
  const allHidden=row=>{for(const c of row.children) if(!c.hidden) return false;return true;};
  // 3.6.0 review: the compact card (an upright phone) stands at least 140 px down, and below the band when the band reaches further (leader rows
  // over a notice end near y 190): measured when the card comes up and when the band's shape changes while it shows, never per frame.
  let bandShape=-1;
  // opening: the card is about to come up (makeSlot onOpen, still hidden); otherwise only a card on screen is moved.
  function placeSlot(opening=false) {
    if(!upright.matches || (!opening && slot.node.hidden)) return;
    const below=Math.ceil(band.getBoundingClientRect().bottom-game.getBoundingClientRect().top+6);
    slot.node.style.setProperty('--slot-below',below+'px');
  }
  function shapeOfBand() {
    let rows=0;
    for(let i=0;i<leaderList.children.length;i++) if(!leaderList.children[i].hidden) rows++;
    return (eventBox.hidden?0:1)+(leaderList.hidden?0:2)+(boss.hidden?0:4)+8*rows;
  }
  function relate() {
    flag(root,'ag-boss-visible',!boss.hidden);
    flag(game,'ag-reel-visible',starReels.bigShown());
    flag(band,'ag-has-event',!eventBox.hidden);
    // 6.0.0 a new run: a tower's waking is the field's to show, and a notice never squeezes the forecast (style.css, the landscape block).
    flag(band,'ag-six',!!v6Of(s));flag(band,'ag-awaking',!eventBox.hidden && eventBox.dataset.tag==='awaken');
    flag(band,'ag-has-leaders',!leaderList.hidden && !game.inert && !game.hidden);
    flag(band,'ag-tray-up',trayNode.classList.contains('open'));
    flag(game,'ag-tray-open',trayNode.classList.contains('open'));
    flag(band,'ag-hint-open',context.getAttribute('aria-expanded')==='true');
    // 3.2.2: while a wave runs the collapsed forecast is its title and the call bar only (style.css).
    flag(band,'ag-fighting',s?.phase==='wave');
    flag(waveRow,'ag-has-call',!call.hidden);
    flag(waveRow,'ag-idle',allHidden(waveRow));
    // 6.0.0 the row holds only the hint line, which steps back for a notice: the row goes with it.
    flag(waveRow,'ag-hint-only',call.hidden && preview.hidden);
    flag(noticeSlot,'ag-idle',allHidden(noticeSlot));
    const shape=shapeOfBand();
    if(shape!==bandShape) {bandShape=shape;placeSlot();}
  }
  context.addEventListener('click',relate);
  const chips=makeBuffChips(buffRow,{toast:text=>toast(text),reduced});
  // 3.6.0 새 기록: the endless forest's previous best, read from the record book once per run (a new run or a load; a retry keeps it), told once
  // when the run passes it (ui/endless.js makeRecordWatch); the result screen reads it for its 새 기록 tag.
  const record=makeRecordWatch();
  const settings=loadSettings();
  const comboCount=combo.firstElementChild,multi=combo.lastElementChild;
  let s=null,simRef=null,generation=null,overview=false,showingTitle=false,paused=false,lastPad=null;
  // The HUD refreshes every .12 s; the sheet, the world layer and the minimap take other frames of that beat (clock.js).
  const clock=makeClock({tray:.03,world:.06,map:.09},['boss']);
  let recommended=null,bossPhase=null,todoLines=[];
  let moneyShown=NaN,lastMoney=NaN,lastBump=-10000,lastHaptic=-10000,lastPct=-1,lastReady=null,lastAim=null,previewKey='';
  // forestLead (3.4.0): the forest chip's detail while the chip shows, which leads the hint line (forecast()).
  let storedWarning=false,multiTimer,forecastCounters=[],forestLead='';
  let nextAbilityToast=0,cheerShown=false;
  let honeyMax=honeyCooldown,lastHoneyCd=0,rallyMax=0,supply=0;
  let learnedStage=0,learnedUntil=0;
  const skillButtons={honey,rally,ult};
  const gimmicksSaid=new Set();
  // 3.1.8: the surprises told once to this player in this session (an affix's first appearance, the first wanted elite, the rush and the opening
  // tip); not saved. Each notice has a key of its own (an affix's is its id).
  const surprisesSaid=new Set();
  // True the first time a key is asked in a set, and remembers it: `told(surprisesSaid,'roar')` guards a notice that is said once.
  const told=(set,key)=>!set.has(key) && !!set.add(key);
  let omenShown='',twistShown='',omenMode=null,omenChapter=0;
  const bossRule=find('boss-rule');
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
    // Admin mode only: everyone else plays at 1× and has no speed button.
    visible(speed,settings.admin);
    flag(tools,'ag-has-speed',!!settings.admin);flag(hudBar,'ag-has-speed',!!settings.admin);
    label(speed,settings.pace+'×');
    speed.setAttribute('aria-label','빠르기 '+settings.pace+'배 · 눌러서 바꿔요');
    flag(speed,'fast',settings.pace>1);
    flag(root,'ag-no-shake',!settings.shake);flag(root,'ag-no-flash',!settings.flash);
    onSettings({...settings});
  }
  function setting(key,value) {
    if(!saveSetting(settings,key,value)) storageFailed();
    syncSettings();
  }
  function feedback(n,kind) {
    // The lean look (a phone presenting at 30 Hz, view/renderer.js) leaves out the wallet's gain bounce and flash: two
    // animations created every 160 ms while acorns come in, and a colour animation restyles the wallet every frame.
    if(!n.animate || (kind==='gain' && document.documentElement?.classList.contains('ag-lean'))) return;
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
    // hands: with its rules on the sim chooses (sim/hands.js potTarget): a staggering leader, a dense crowd, the leader.
    if(v6Of(live)?.hands?.pot) {command({type:'honey'});return;}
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
  // hands: the pot's button nods once as its ring fills (20 and more in reach); the first crowd of small ones that comes past him is told what standing in its way does.
  let potFull=false,heldOnce=false,handsAt=0;
  function handsUpdate(live,sim) {
    const aim=sim.potAim(),full=!!aim && aim.n>=20;
    if(full && !potFull) pulse(honey);
    potFull=full;
    if(heldOnce || live.phase!=='wave' || live.t<handsAt) return;
    handsAt=live.t+0.3;
    // (After his first tower: building is the first thing to learn.)
    if(!live.towers.length || sim.hold?.n) return;
    let near=0;
    for(const e of live.enemies) if((e.type==='ant' || e.type==='mouse') && (e.x-live.hero.x)**2+(e.z-live.hero.z)**2<144 && ++near>=12) break;
    if(near<12) return;
    heldOnce=true;
    if(storedFlag(HOLD_KEY)) return;
    storeFlag(HOLD_KEY);
    enqueue(HANDS_TEXT.hold,'','ant','toast',{duration:3200,ttl:6000,priority:3});
  }
  function cyclePace() {
    if(!settings.admin) return;
    setting('pace',PACES[(PACES.indexOf(settings.pace)+1)%PACES.length]);
    toast('빠르기 '+settings.pace+'배');
  }
  function command(cmd) {
    // The admin acorns are asked for from the settings sheet, which is opened over a paused game.
    if((paused && cmd.type!=='adminMoney') || showingTitle) return;
    if(cmd.type==='sell' || (cmd.type==='select' && state()?.hero.swapTowerId)) mvp.track(state());
    return onCommand(cmd);
  }
  // The HUD's 초소 설명 button (H): pauses the run, shows the guide, and closing it resumes. From the pause menu it
  // goes back to the menu instead (the player had paused already). Never over a briefing, a card pick or a result.
  const guideBlocked=new Set(['chapterIntro','perk','lost','victory','chapterClear']);
  function openTowerGuide() {
    const live=state();
    if(showingTitle || !live || screens.screen==='towers') return;
    if(paused) {if(screens.screen==='pause') screens.towerGuide('pause');return;}
    if(screens.blocked() || guideBlocked.has(live.phase)) return;
    menu({action:'pause'});
    if(paused) screens.towerGuide('run');
  }
  function menu(m) {
    if(m.action==='pause' && state()?.phase==='victory') return;
    if(m.action==='pause') setPaused(true);
    if(m.action==='resume') setPaused(false);
    onMenu(m);
  }
  const tray=makeTray(trayNode,state,command,onBuildPreview,text=>enqueue(text,'','target','toast',{duration:2200}),starReels,()=>getSim());
  const screens=makeScreens(find('overlay'),game,{state,settings,command,menu,setting,mvp,getEndlessSave,finishStars:(panel,fold)=>starReels.finishOn(panel,fold),adviseSwap:(leaks,s)=>beats.advise(leaks,s),clear:()=>{input.clear();tray.close();},toast,
    checkpoints:()=>getSim()?.checkpoints,formInfo:card=>getSim()?.formInfo?.(card) ?? null,formGoal:()=>getSim()?.formGoal ?? null,endlessRecord:()=>record});
  // feel: the HUD's side of docs/V6.md section 12 (ui/beats.js). Asked in a new run only.
  const beats=makeBeats({enqueue:(...args)=>enqueue(...args),toast,haptic,pulse,told:key=>told(surprisesSaid,key),state,sim:getSim,call,cardWait,tray,screens,reduced,settings,
    project:worldToScreen,world:find('world'),root,drop:fn=>notices.drop(fn),sheet:()=>trayNode.classList.contains('open') && !sideW ? sheetH : 0});
  const input=makeInput(find('joy'),()=>showingTitle || paused || !state() || screens.blocked(),key=>shortcut(key),e=>screens.key(e),source=>tray.cancelSell(source),
    {node:trayNode,on:()=>!!getSim()?.v6});   // feel: a press that moves on a new run's sheet walks
  function setOverview(on) {
    overview=on;onOverview(on);
    map.setAttribute('aria-pressed',String(overview));
    label(map.labels[0],overview?'대장 보기':'전체 보기');
  }
  const toggleOverview=()=>setOverview(!overview);
  function waveCall() {
    const live=state();
    if(live?.phase==='build') command({type:'ready'});
    else if(live?.wave.canCall) command({type:'callWave'});
    else if(forestHolding(live,getSim())) enqueue(FOREST_HOLD.toast,'','forest','toast',FOREST_HOLD_NOTICE);
  }
  function shortcut(code) {
    if(code.startsWith('Digit')) {tray.selectAt(Number(code.slice(5))-1);return;}
    switch(code) {
      case 'KeyQ':tray.branch('A');break;
      case 'KeyE':tray.branch('B');break;
      case 'KeyT':tray.cycle();break;
      case 'KeyU':tray.buyUpgrade();break;
      case 'KeyX':tray.holdSell('keyboard');break;
      case 'KeyN':case 'Enter':waveCall();break;
      case 'Space':command({type:'ult'});break;
      case 'KeyF':useHoney();break;
      case 'KeyG':cyclePace();break;
      case 'KeyH':openTowerGuide();break;
      case 'Tab':toggleOverview();break;
      case 'Escape':case 'KeyP':menu({action:'pause'});break;
    }
  }
  find('pause').onclick=()=>menu({action:'pause'});
  audio.onclick=()=>setting('sound',!settings.sound);
  speed.onclick=cyclePace;find('guide-btn').onclick=openTowerGuide;
  call.onclick=waveCall;map.onclick=toggleOverview;ult.onclick=()=>command({type:'ult'});honey.onclick=useHoney;
  function setPaused(on) {
    if(showingTitle || (on && state()?.phase==='victory')) return;
    if(on) tray.cancelSell();
    paused=!!on;
    screens.setPaused(paused);
    if(paused) input.clear();
    else clock.force('hud');
  }
  function clearNotices(keepLevels=false) {
    notices.clear(keepLevels,()=>{luck.reset();waveHints.reset();});
    bossHud.reset();
    clearTimeout(multiTimer);visible(multi,false);visible(combo,false);
  }
  function reset(live,reason) {
    clearNotices();starReels.reset();slot.reset();chips.reset();input.clear();tray.close();syncSide();world.reset();screens.reset();
    setOverview(false);
    if(simRef!==getSim()) {cheerShown=false;surprisesSaid.clear();record.start(live?.mode==='endless' ? storedBest(live,records()) : null,live?.run?.endlessBest);}
    // A retry or a load starts the fight again: its gimmicks are told again.
    gimmicksSaid.clear();disableBook.clear();
    generation=live?.gen;simRef=getSim();lastPad=null;nextAbilityToast=0;
    clock.reset();bossPhase=null;recommended=null;beats.reset();potFull=heldOnce=false;handsAt=0;
    if(live) mvp.reset(live,reason,getSim().checkpoints);
    lastMoney=moneyShown=NaN;previewKey='';lastReady=null;lastAim=null;lastPct=-1;rallyMax=supply=0;
    honey._agSkill=rally._agKey='';
    learnedStage=live?.wave.latestIndex<0 ? live.chapter : 0; learnedUntil=0;
    honeyMax=Math.max(honeyCooldown,live?.hero?.honeyCd || 0);lastHoneyCd=live?.hero?.honeyCd ?? 0;
    flag(edge,'low',false);edge.getAnimations?.().forEach(a=>a.cancel());danger.getAnimations?.().forEach(a=>a.cancel());
    // Pause belongs to the integration loop: if it paused us (blur/hidden) before this reset drained, keep the panel up.
    if(paused) screens.setPaused(true);
  }
  function showTitle(data) {
    showingTitle=true;paused=false;s=null;simRef=null;supply=0;input.clear();tray.close();syncSide();world.reset();clearNotices();starReels.reset();slot.reset();chips.reset();
    setOverview(false);
    owedNote._agValue=undefined;owedNote.hidden=true;root.classList.remove('ag-owing');
    visible(game,false);screens.showTitle(data);
  }
  function hideTitle(run) {
    showingTitle=false;screens.hideTitle(run);visible(game,true);clock.force('hud');input.clear();
  }
  // ttl: how long a notice may wait for its turn (lucky and jackpot captions crowd the strip); priority: defaults to the kind's (ui/notices.js).
  const enqueue=(...args)=>notices.enqueue(...args);
  // 3.8.0 봄숲 (M2-build §3.c.2): at a stage-4 clear seen here the boots' toast waits for the share beat (view/index.js BOOTS_BEAT: the pickup's
  // wait and the flight, 2.4 s at most) inside the 3.0 s celebration, so it says he put them on once he has. A load (no celebration) tells it at once.
  // 3.9.0 솔숲: and the feather's at the stage-8 clear (the same beat).
  const BOOTS_TOAST=gearNotice('boots')[0],FEATHER_TOAST=gearNotice('feather')[0],BOOTS_TOAST_LEFT=0.6;
  function noticeAllowed(n) {
    if(!boss.hidden) return false;
    if((n.title===BOOTS_TOAST || n.title===FEATHER_TOAST) && screens.celebrating>BOOTS_TOAST_LEFT) return false;
    // 3.6.0 review: a fever a slot roll wins waits for its reels (the '피버!' line told a 777 before it landed).
    if(n.kind==='fever' && slot.holds('fever')) return false;
    // 6.0.0 one thing at a time: while the slot machine or a jackpot star's card plays on the field, the band keeps its everyday lines back (a
    // warning, a bite and a leader's line still come).
    if(n.priority<6 && (!slot.node.hidden || starReels.bigShown())) return false;
    // 6.0.0 a menu the player opened himself keeps the field's talk out (what he did there himself is still answered).
    if(screens.blocked() && v6Of(state()) && n.kind!=='toast' && ['pause','guide','towers','settings','brief'].includes(screens.screen)) return false;
    if(screens.blocked()) return (n.overModal || n.kind==='boss') && screens.screen!=='intro';
    return true;
  }
  // 3.4.0 review: the hold's toast ('남은 동물을 모두 돌려보내면 숲이 바뀌어요') often waits behind the boss bar; once the hold is over (the forest
  // has changed, or a retry left it) it is stale, so it never plays after the change it asks for.
  const holdToast=n=>n.id==='forest' && n.kind==='toast';
  const crateNotice=n=>n.id==='crate';
  const notices=makeNoticeQueue({allowed:noticeAllowed,least:()=>v6Of(state()) ? NOTICE_LEFT : 0,
    stale:n=>(n.kind==='fever' && !state()?.fever.t) || (holdToast(n) && !forestHolding(state(),getSim())),
    hide() {visible(eventBox,false);relate();},
    show(n) {
      eventBox.dataset.kind=n.kind;eventBox.dataset.tag=n.tag;
      eventArt.innerHTML=n.id?icon(n.id):'';
      visible(eventArt,!!n.id);
      label(eventTitle,n.title);label(eventDesc,n.desc);visible(eventDesc,!!n.desc);
      visible(eventBox,true);relate();
    }});
  // v2.1: an animal is named with this chapter's colour tier ("붉은 족제비"); tierOf keeps chapter 1 plain.
  // 3.8.0: by the stage's strength (2부 stage 2 wears 1부 stage 3's colours).
  const nameOf=id=>ENEMIES[id] ? tierName(id,state() ? strengthOf(state()) : 1) : '';
  function resistLine(e) {
    const tower=TOWERS[e.family]?.name ?? '', answer=v6Of(state()) ? '' : matchup(e.enemy,state().unlocked).good;
    return [nameOf(e.enemy)+'에게는 '+tower+' 공격이 약해요',
      answer ? answer+(batchim(answer)?'이':'가')+' 좋아요' : ''];
  }
  function enemyNotice(id,who) {
    let message=id==='elite'?eliteIntro():(id==='mouse' && v6Of(state()) ? MOUSE6.intro : ENEMY_INTRO[id]) || ENEMIES[id]?.name;
    // A species first met in a later chapter (an endless run, a practice board) already wears its tier.
    const plain=ENEMIES[id]?.name, named=id!=='elite' && nameOf(id);
    if(message && plain && named && named!==plain && message.startsWith(plain)) message=named+message.slice(plain.length);
    // v3.1.6: the first armoured body names itself with the armour word in front ("갑옷 검은 들쥐 · 도토리 투구와 …").
    if(id==='plated' && message && ENEMIES[who]) message=tierName(who,state() ? strengthOf(state()) : 1,true)+message.slice(message.indexOf(' · '));
    // 6.0.0 a new run hears one short thing; the friend book keeps the rest.
    if(message && v6Of(state())) message=shortIntro(message,id in VISITORS.species ? 44 : 26);
    // 3.5.0 review: a guest's first sighting is its one introduction (it comes as a squad in a crowded wave): ui/notices.js GUEST_INTRO_NOTICE.
    // 3.7.0: so is 솔숲's swallow, gone a few seconds after it comes: its name under '새 친구!' over the rest of its line, with a guest's rank.
    // 3.8.0: and the 수달 (봄숲 act 1's friend, 버섯 개울's guest), whose squads swim in fast.
    if(message && (id==='swallow' || id==='otter')) {
      const at=message.indexOf(' · ');
      enqueue('새 친구! '+(at<0 ? message : message.slice(0,at)),at<0 ? '' : message.slice(at+3),id,'intro',GUEST_INTRO_NOTICE);
      return;
    }
    if(message) enqueue(message,'',id,'intro',id in VISITORS.species ? GUEST_INTRO_NOTICE : undefined);
  }
  // 3.4.3: a story wave that met a board richer than the stage expects says how much tougher its animals are (sim/waves.js adaptOf).
  const adaptNote=e=>e?.adapt>=1.05 ? '도토리가 넉넉해 동물이 '+e.adapt.toFixed(1)+'배 단단해요' : '';
  // "북쪽·동쪽 길에서 와요" for the roads of a wave; nothing while only one road is open.
  function wayLine(paths,live) {
    const open=live.openPaths ?? [];
    if(!paths?.length || open.length<2) return '';
    return (open.length>2 && open.every(id=>paths.includes(id)) ? '모든 길' : roadNames(paths)+' 길')+'에서 와요!';
  }
  // v2.1 mid-chapter crunch: what it is and where it comes from. A pack names its crowned animals and their road,
  // a pincer its roads.
  function crunchLine(e,live) {
    const kind=CRUNCH[e.crunch];
    if(e.crunch==='pack' && e.packs?.length) {
      const p=e.packs[0];
      return [kind.title(),kind.line(tierName(p.enemy,strengthOf(live))+' '+p.count+'마리',(ROAD_SIDES[p.path] ?? p.path)+' 길')];
    }
    const paths=e.paths ?? [],open=live.openPaths ?? [];
    return [kind.title(open.length>2 && open.every(id=>paths.includes(id)) ? '모든' : roadNames(paths)),kind.line()];
  }
  // 3.6.0 겨울 황금 두꺼비 review: a toad caught or gone home takes back its spawn line and the first leap's toast (data/text.js toadStale), waiting or
  // showing, unless another slick toad is still out. A notice pushed aside comes back for the rest of its time (notices.js suspend): the leap's
  // toast, pushed aside 0.07 s later by the catch, came back after it and sent the player after a toad already caught.
  function toadGone(e) {
    if(!state()?.enemies.some(o=>o.slick===true && o.hp>0 && o.id!==e.id)) notices.drop(n=>n.id==='toad' && toadStale(n.title));
  }
  // 3.8.0 a felled finale that leaves its gear (data/bars.js leavesGear): the stage-4 수달 대장.
  const exitOf=(live,e)=>leavesGear(rulesOf(live).data.CHAPTERS[live.chapter-1],e);
  // A boss ability's toast holds the next ordinary ability toast back for ABILITY_GAP ms.
  const ABILITY_GAP=6000;
  // 3.6.0: it says what the leader does now, so its fall takes it (leader: notices.js leaderLines).
  function bossToast(title,desc,id) {
    nextAbilityToast=performance.now()+ABILITY_GAP;
    enqueue(title,desc,id,'boss',{duration:2800,ttl:8000,leader:id});
  }
  // A boss gimmick is told once per fight (the boss's id), until a retry starts the fight again.
  function firstTime(id,what) {
    return told(gimmicksSaid,id+':'+what);
  }
  // 3.6.0 only a real sweep pops (reward-cues.js multiShows, the caller); ×30 and up is gold (.ag-multi-big).
  function multiPop(count) {
    clearTimeout(multiTimer);
    label(multi,'×'+count+'!');flag(multi,'ag-multi-big',multiBig(count));visible(multi,true);visible(combo,true);
    label(comboCount,state().stats.combo+' 연속');
    if(!reduced.matches) multi.animate?.([{scale:1.25},{scale:1}],{duration:180});
    multiTimer=setTimeout(()=>{visible(multi,false);visible(combo,(state()?.stats.combo ?? 0)>1);},650);
  }
  // A leader's bite of the barn: one caption. 6.0.0: whole points in a new run. (held: kept over the stage's clear, until the banner.)
  function biteNotice(e,held=false) {
    const bite=e.bite ?? 1,points=v6Of(state()) ? wholeBite(bite) : bite;
    enqueue(HORDE_TEXT.bite[biteSize(bite)]+points,'',e.enemy,'bite',{overModal:true,...(held && {duration:1000*BITE_SEEN})});
  }
  function pulse(node) {
    if(!reduced.matches && settings.flash) node.animate?.([{scale:1},{scale:1.16},{scale:1}],{duration:320});
  }
  // (navigator.vibrate replaces the running one. small: the blasts of a busy field, one in a while, so a moment worth feeling is never the one dropped.)
  let lastMs=0;
  function haptic(ms,small=false) {
    const now=performance.now();
    // Before the first touch the browser refuses to vibrate (a bot run, a skill the bot used).
    if(!settings.vibrate || (small ? now-lastHaptic<700 : now-lastHaptic<100 && ms<=lastMs) || document.hidden || navigator.userActivation?.hasBeenActive===false) return;
    lastHaptic=now;lastMs=ms;
    try {navigator.vibrate?.(reduced.matches ? Math.ceil(ms/2) : ms);} catch {}
  }
  function handle(events) {
    if(!events?.length) return;
    const live=state();if(!live) return;
    s=live;
    // 6.0.0 a new run's band: what a player has read once is not told again at every turn (docs/V6.md 8).
    const six=!!v6Of(live),again=key=>six && !told(surprisesSaid,key);
    const feverStarts=feverCues(events,live);
    const ending=events.some(e=>e.type==='chapterClear' || e.type==='victory');
    let strongestBite=null,feverSeen=false;
    if(six) for(const e of events) wildSays(e,live,{enqueue,haptic,told:key=>told(surprisesSaid,key)});// wild
    for(const e of events) switch(e.type) {
      case 'reset':
        strongestBite=null;reset(live,e.reason);
        // 3.7.0 숲의 한 해: a save that loads past the first zone is told the wheel once a device (endless.js yearNoticeDue).
        if(yearNoticeDue(live,e.reason) && !storedFlag(YEAR_NOTICE_KEY)) {storeFlag(YEAR_NOTICE_KEY);const [title,line]=yearNotice();enqueue(title,line,'forest','banner',YEAR_NOTICE);}
        // 3.2.2: 이어가기 or a retry in the middle of a wave starts that wave over, with the acorns it started with: a wallet smaller than the one
        // at quit time is explained, not found out.
        if(e.replay) enqueue(v6Of(live) ? REPLAY_LINE6 : REPLAY_LINE,'',null,'toast',REPLAY_NOTICE);
        break;
      case 'sell':mvp.sale(e.plotId);break;
      case 'checkpoint':if(live.mode==='story') mvp.checkpoint(getSim().checkpoints);break;
      case 'chapterStart':
        learnedStage=e.chapter; learnedUntil=0; setOverview(false);
        clearNotices(true);nextAbilityToast=0;screens.chapterStart(live);break;
      case 'chapterClear': {
        // 6.0.0 a leader that bit the barn in the same moment: the bite keeps its line and the field for a breath, and the banner comes after it.
        const bitten=six && events.find(o=>o.type==='bossLeak' && o.bite>0);
        mvp.finishChapter(e.chapter,e.stats.mvp);clearNotices(true);
        if(bitten) biteNotice(bitten,true);
        screens.chapterClear(e,Math.max(bitten ? BITE_SEEN : 0,six ? beats.clearHold(e,live) : 0));break;
      }
      case 'victory':mvp.finishChapter(live.chapter,live.stats.chapterStats.mvp);clearNotices(true);break;
      case 'waveStart': {
        // 3.6.0: the first endless wave past the previous best says so, once per run, ahead of the wave's own line (RECORD_NOTICE outranks it).
        if(live.mode==='endless') {const line=record.pass(live.endless.wave);if(line) {enqueue(line[0],line[1],'star','jackpot',RECORD_NOTICE);haptic(40);}}
        if(e.globalIndex===1 && live.mode==='story') break;
        if(events.some(other=>other.type==='waveMod' && other.wave===e.globalIndex)) break;
        // v2.1: the notice says where the wave comes from ("웨이브 3 · 북쪽·동쪽 길에서 와요!").
        const waveNo=live.mode==='endless' && live.wave.latest===e.globalIndex?currentEndless(live):e.index+1;
        if(CRUNCH[e.crunch]) {const [title,desc]=crunchLine(e,live);enqueue('웨이브 '+waveNo+' · '+title,desc,e.crunch==='pack'?'elite':'warn','modifier');break;}
        const way=wayLine(e.paths,live);
        // v3.1.6: a wave with armoured variants says so ("갑옷 변종 6마리가 섞여 와요").
        // 3.4.3: and a story wave that met a board richer than the stage expects says how much tougher its animals are (adaptNote).
        const note=[e.called && '다음 무리가 일찍 왔어요',e.plated && PLATED.prefix+' 변종 '+e.plated+'마리가 섞여 와요',
          adaptNote(e)].filter(Boolean).join(' · ');
        enqueue('웨이브 '+waveNo+(way?' · '+way:' 시작!'),note,'barn');break;
      }
      case 'waveMod': {
        const [title,id,desc]=modifiers[e.kind];
        const start=events.find(other=>other.type==='waveStart' && other.globalIndex===e.wave);
        const way=wayLine(start?.paths,live);
        // 3.4.3: a modifier wave's notice replaces the wave's own, so it carries the acorn note as well.
        const tough=adaptNote(start);
        enqueue(title,(e.lane && ROAD_SIDES[e.lane] ? ROAD_SIDES[e.lane]+' 길로 몰려와요! 그 길 초소를 키워요' : desc+(way?' · '+way:''))+(tough?' · '+tough:''),id,'modifier');break;
      }
      case 'waveClear':
        // 6.0.0: the waves overlap, so a wave's last animal often falls while the next wave is at the door: 'clear' is only said of a field that is.
        if(!ending) enqueue(six && live.wave.running.length && fieldCount(live)>3 ? FEEL_TEXT.waveOver(e.globalIndex-live.wave.latest+live.wave.latestIndex+1,e.bonus) : '웨이브 클리어! · 도토리 +'+e.bonus,'',null,'toast');
        break;
      // 3.6.0 review: a run whose first toad is already slick (a practice board or a resumed save from stage 9) is told its rule once, by the toad's
      // own notice below (TOAD_RULE_NOTICE), not by the encyclopedia line as well in the same tick.
      case 'newEnemy':if(!ENEMIES[e.enemy]?.boss && !(e.enemy==='toad' && events.some(o=>o.type==='toad' && (six || o.slick))) && !(six && e.enemy==='mouse')) enemyNotice(e.enemy);break;
      // 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the first time a run meets a guest's rule (sim/guests.js tell: once per
      // species per sim), its line; the 청개구리's names the family it took the colour of.
      case 'guestRule': {
        const rule=GUEST_RULES[e.enemy];
        if(!rule) break;
        const [title,desc]=typeof rule==='function' ? rule(TOWERS[e.family]?.name ?? '초소') : rule;
        enqueue(title,desc,e.enemy,'resist',GUEST_RULE_NOTICE);
        break;
      }
      // Third round: once per tower family and animal, say when a tower barely hurts it and what does.
      // Keep the first explanation until the player can actually see it.
      // (6.0.0 a new run: once an animal, whichever tower it was, and never which tower to build.)
      case 'resist':{if(again('resist:'+e.enemy)) break;const [title,desc]=resistLine(e);enqueue(title,desc,e.enemy,'resist',{duration:2200,ttl:Infinity});break;}
      case 'newElite':enemyNotice('elite');break;
      case 'newPlated':enemyNotice('plated',e.enemy);break;
      case 'bossAbility': {
        const b=live.bosses.find(b=>b.id===e.id);
        const id=b?.type || live.enemies.find(n=>n.id===e.id)?.type || rulesOf(live).data.CHAPTERS[live.chapter-1].boss;
        if(e.ability==='intro') {
          bossHud.start(e.id);clock.lap('boss');clock.force('hud');
          // v3.2.0 대장의 함성: said the first time a leader comes in a run (surprisesSaid is cleared with the run, and not saved).
          // 6.0.0 a new run's first leader says how it bites (by the health it has left); the roar waits for the second.
          // (A leader of the new things says its own rule as it uses it.)
          if(leaderRule(id)) {} else if(six && told(surprisesSaid,'bossBite')) enqueue(LEADER6.bite[0],LEADER6.bite[1],id,'boss',{duration:3400,ttl:12000});
          else if(told(surprisesSaid,'roar')) enqueue(six ? LEADER6.roar[0] : LEADER_RULES.roarToast,six ? LEADER6.roar[1] : '',id,'boss',{duration:2800,ttl:9000});
          // 4.0.0 풍차 언덕: the 큰뿔 사슴's visit (stage 14: its row's `visit`) says it goes home at its first break, once a run.
          if(id==='stag' && live.mode==='story' && rulesOf(live).data.CHAPTERS[live.chapter-1]?.visit && told(surprisesSaid,'stagVisit')) bossToast(...STAG_TEXT.visit,id);
        } else if(e.ability==='brace') {
          // v3.2.0 마지막 질주: said the first time a leader braces in a run; the bar and the dash's marks say it every time.
          // 3.6.0: its fall takes the line (said again at the next brace when it was dropped unseen: the kill case).
          // (A leader of the new things may be off its road, hunting: its own rule is on its card.)
          if(!leaderRule(id) && told(surprisesSaid,'lastStand')) enqueue(LEADER_RULES.standToast(live.chapter),'',id,'boss',{duration:2800,ttl:8000,leader:id,once:'lastStand'});
        } else if((e.ability==='roar' || e.ability==='acid' || e.ability==='thorns') && stunBoss(id) && firstTime(e.id,'roar')) {
          // v2.1: the crow king's screech and the king beetle's shock stop the towers near them. v3.1.2: so does the bear's roar. v3.1.7: the ant king's acid and the hedgehog king's thorns.
          bossToast(...stunLine(id,live.chapter),id);
        } else if(e.ability==='wind' && firstTime(e.id,'wind')) {
          // 3.7.0 the eagle's first gust in a fight: what it does and the seed net's answer (data/text.js EAGLE_WIND). Still silent: no haptic below.
          bossToast(...EAGLE_WIND(ENEMIES.eagle.ability),id);
        } else if(BOSS_PHASE[e.ability] && ENEMIES[id]?.ability && firstTime(e.id,e.ability)) {
          // v3.1.7: the ant king's call, the fox's look-alikes, the owl's dark and night hunt, the hedgehog king's thorn rain.
          bossToast(...BOSS_PHASE[e.ability](ENEMIES[id].ability),id);
        } else if(e.ability==='enrage' && id==='bear') {
          // v3.1.2: below 30% health the bear speeds up and calls an ant swarm every 8 seconds (the view glows red). 4.0.0: 2부's 봄곰 by its name.
          const bear=enemyName('bear',live,'곰'),is=bear+(batchim(bear)?'이':'가');
          bossToast(is+' 화났어요!','개미 떼가 몰려와요 · '+is+' 빨라졌어요',id);
        } else if(e.ability==='howl') {
          // 4.0.0 봄 잔치: the 봄곰's howl at its first 2부 break (sim/enemies.js howl), once a fight.
          bossToast(...BEAR_HOWL(BARS.bear.story.howl),id);
        } else if(e.ability==='horns' && told(surprisesSaid,'stagCharge')) {
          // 4.0.0 풍차 언덕: the 큰뿔 사슴's first charge warning of a run, and its answer (the log; '콰당!' is the view's).
          bossToast(...STAG_TEXT.charge,id);
        } else if(e.ability==='slip' && firstTime(e.id,'slip')) {
          bossToast(...STAG_TEXT.slip(ENEMIES.stag.ability),id);
        } else if(e.ability==='splash' && firstTime(e.id,'splash')) {
          // 3.8.0 the 수달 대장 tried to dive while wet (the view floats '첨벙!'): the first time in a fight, why it could not.
          bossToast(OTTER_TEXT.splash,OTTER_TEXT.splashLine,id);
        } else if(id==='mantis' && typeof MANTIS_TEXT[e.ability]==='function' && firstTime(e.id,e.ability)) {
          // 3.9.0 꽃밭: the 꽃사마귀 여왕's first stop, landing mark and honey hold in a fight, each said once with its answer.
          bossToast(...MANTIS_TEXT[e.ability](ENEMIES.mantis.ability),id);
        } else if(abilities[e.ability] && (phaseAbilities.has(e.ability) || (!six && performance.now()>=nextAbilityToast))) {
          nextAbilityToast=performance.now()+ABILITY_GAP;
          enqueue(e.ability==='roar' && roarWords[id] || abilities[e.ability],'',id,'ability',{leader:id});
        }
        // 3.7.0 the eagle's wind is silent by design (its mint marks and bossCue tell it): no haptic either.
        if(e.ability!=='wind') haptic(38);
        break;
      }
      // 6.0.0 the stagger (sim/stagger.js): its bar shines while it lasts, and the first one of a run says the rule.
      case 'bossStagger':
        bossHud.daze(e.id,live.t+e.time);clock.force('hud');haptic(30);
        if(told(surprisesSaid,'stagger')) enqueue(LEADER6.stagger[0],LEADER6.stagger[1],live.bosses.find(b=>b.id===e.id)?.type ?? 'warn','boss',{duration:2600,ttl:5000});
        break;
      // 3.7.0 the bars (sim/phase.js): a break that paid (its acorn rain and the towers' wake) buzzes, and the first of a run says what it gave; one
      // that paid nothing stays quiet (the view's white 퐁 says it broke).
      case 'phaseBreak':if(live.mode==='endless' && e.pay) {haptic(25);if(told(surprisesSaid,'barBreak')) enqueue('대장 막대가 깨졌어요!','도토리 비가 와요 · 멈춘 초소도 깨어나요',e.enemy,'boss',{duration:2800,ttl:6000});}
        // 3.8.0 2부: a finale's first break in the run says what comes next (a visit's one break sends it home: bossRetreat).
        // 4.0.0: the 큰뿔 사슴's own words; the 봄곰's first break is told by its howl.
        else if(live.mode==='story' && e.pay) {haptic(25);if(!e.visit && e.enemy!=='bear' && told(surprisesSaid,'storyBreak:'+e.enemy)) enqueue(...(e.enemy==='eagle' ? EAGLE_TEXT : e.enemy==='stag' ? STAG_TEXT : OTTER_TEXT).firstBreak,e.enemy,'boss',{duration:2800,ttl:6000});}
        break;
      // 3.8.0 2부 act 1: the visiting 수달 대장 broke its bar and swam home; its row says so and it says it comes back.
      case 'bossRetreat':bossHud.end(e.id,'retreat');enqueue(OTTER_TEXT.retreat(ENEMIES[e.enemy]?.name ?? ''),'',e.enemy,'boss',{duration:2800,ttl:6000});break;
      case 'spawn':
        disableBook.see(e);
        // 3.1.8: the first crowned elite of each affix, and the first wanted one, are named once.
        if(e.affix && AFFIXES[e.affix] && told(surprisesSaid,e.affix)) {
          const [title,desc]=SURPRISE.affixNotice(AFFIXES[e.affix]);
          enqueue(title,desc,AFFIXES[e.affix].icon,'intro',{duration:2800,ttl:6000});
        } else if(e.wanted && told(surprisesSaid,'wanted')) {
          enqueue(SURPRISE.wantedFirst[0],SURPRISE.wantedFirst[1],'wanted','intro',{duration:2800,ttl:6000});
        }
        break;
      // 3.1.8 매복: the quietest road's burrow is named AMBUSH.warn seconds before the burst (the view pulses it red).
      case 'ambushWarn': {
        const [title,desc]=SURPRISE.ambush(ROAD_SIDES[e.pathId] ?? e.pathId,nameOf(e.enemy),e.count,Math.round(e.in));
        enqueue(title,desc,'ambush','ambush',{duration:4000,ttl:2500});haptic(60);break;
      }
      case 'wantedKill':{const [title,desc]=SURPRISE.wantedKill(number(e.amount));enqueue(title,desc,'wanted','jackpot',{duration:2600,ttl:5000});haptic(40);break;}
      case 'wantedLost':enqueue(SURPRISE.wantedLost[0],SURPRISE.wantedLost[1],'wanted','toast',{duration:2000,ttl:3000});break;
      // 3.2.0: the first ember patch of a run is named once, like an affix's first sighting (the patch is the player's own fire).
      case 'ability':
        // (6.0.0: in a new run the waking itself said it.)
        if(e.id==='ember' && !six && told(surprisesSaid,'ember')) {
          enqueue(SURPRISE.ember[0],SURPRISE.ember[1],'mortar','intro',{duration:2800,ttl:6000});
        }
        break;
      // 3.5.0 a 지렁이's split (e.worm) is told by its guest rule, not as an elite's litter.
      case 'split':if(!e.worm && told(surprisesSaid,'splitLitter')) enqueue(SURPRISE.split[0],SURPRISE.split[1],AFFIXES.split.icon,'toast',{duration:2000,ttl:3000});break;
      case 'stun':disableBook.note(e,live.bosses);break;
      case 'disable': {
        const look=disableBook.note(e,live.bosses), type=disableBook.typeOf(e.by,live.bosses);
        if(type && firstTime(e.by,'burial')) enqueue(look.title || '초소가 묻혔어요!',
          look.name+' 초소 곁에 '+(six ? '가서 ' : K.HERO.wakeTime+'초 서서 ')+(look.accent==='ice'?'깨요':'파내요')+(live.chapter>=K.SKILL_CHAPTER.rally?' · 응원 나팔은 모두 깨워요':''),
          type,'boss',{duration:2600,ttl:2600});
        break;
      }
      // v2.1: at half health the mole king sends moles down another road. Said once per fight.
      case 'flank':
        if(firstTime(e.by,'flank')) enqueue(road(e.pathId).name+'로 '+nameOf(e.enemy)+' '+e.count+'마리!',
          '두더지 왕이 보냈어요 · 땅속으로 숨어서 와요','moleking','boss',{duration:2800,ttl:8000});
        break;
      // 3.6.0 겨울 황금 두꺼비: the old line promised a hunt the towers did; a slick toad (stage 9, forest wave 25) is the leader's to catch, and
      // the first one of a run says the rule in its place. The catch is always shown (a jackpot notice, the gold edge); the first leap and the
      // escape are toasts.
      case 'toad': {
        const first=e.slick && told(surprisesSaid,'slickToad'), [title,desc]=toadNotice(e,first);
        enqueue(title,again('toad') && !first ? '' : desc,'toad',first?'intro':undefined,first?TOAD_RULE_NOTICE:undefined);break;
      }
      case 'status':if(e.toad && e.status==='leap' && told(surprisesSaid,'toadLeap')) enqueue(TOAD_TEXT.leap,'','toad','toast',{duration:2000,ttl:3000});break;
      case 'toadCatch': {
        const [title,desc]=TOAD_TEXT.caught(number(e.amount),e.king);
        toadGone(e);luck.jackpot();enqueue(title,desc,'toad','jackpot',{duration:2600,ttl:5000});haptic(40);break;
      }
      case 'toadEscape':toadGone(e);enqueue(e.plain ? TOAD_TEXT.home : TOAD_TEXT.escape,'','toad','toast',{duration:2200,ttl:6000});break;
      // 3.8.0 봄숲 아기 다람쥐 (sim/events.js): the edge pin, the minimap blink and its ground ring say where; once it is home or gone, its call is
      // stale and leaves the queue.
      case 'eventStart':enqueue(...EVENT_TEXT.start,'squirrel','jackpot',{duration:2600,ttl:6000});haptic(30);break;
      case 'eventSaved':notices.drop(n=>n.title===EVENT_TEXT.start[0]);enqueue(...EVENT_TEXT[e.reward==='card' ? 'card' : 'pouch'],'squirrel','jackpot',{duration:2400,ttl:5000});haptic(40);break;
      case 'eventLost':notices.drop(n=>n.title===EVENT_TEXT.start[0]);if(!e.quiet) enqueue(EVENT_TEXT.lost,'','squirrel','toast',{duration:2000,ttl:5000});break;
      // 3.0.9: a crate is an event: the light pillar, the minimap ping and the edge arrow (world.js) say where; the notice says it is there.
      case 'crateDrop': {
        const known=again('crate'),within=Math.round(e.ttl ?? K.CRATE.ttl)+'초 안에';
        enqueue('보급이 떨어졌어요!',known ? within+' 주워요' : '반짝이는 빛기둥으로 달려가요 · '+within,'crate','jackpot',{duration:known ? 1600 : 2600,ttl:7000});haptic(30);break;
      }
      case 'crateExpire':enqueue('보급이 사라졌어요','다음 보급을 기다려요','crate','toast',{duration:1800});break;
      // 3.6.0 a mega jackpot always says 대박 (reward-cues.js jackpotCue), even with every site at Lv5; a gold one only when it buys something.
      case 'jackpot':
        if(jackpotCue(live,e)) {
          luck.jackpot();
          enqueue('대박! +'+number(e.amount),'',e.tier==='toad'?'toad':'gold','jackpot');
        }
        break;
      // 3.6.0: the crate is open, so its '보급이 떨어졌어요 … 초 안에' line (if it still waits for the strip) is stale.
      case 'crateRoll':slot.push(e);notices.drop(crateNotice);break;
      case 'fever':
        if(e.on) luck.startFever(e.dur);
        if(feverStarts.has(e)) {
          // (6.0.0: after the first, a new run's word is short: the gauge counts and the field glows.)
          const known=again('fever');
          enqueue('피버!',known ? '' : feverSoon(e.dur),'fever','fever',{duration:known ? 900 : 2000,ttl:known ? 1500 : Infinity});
        }
        feverSeen=true;
        break;

      // 3.2.0 round 2: a leader that falls or reaches the barn keeps its row a moment, with the word for it (boss-hud.js).
      // 3.6.0 손맛 한 방: and the leader's own lines still waiting or showing ('가시 비가 내려요!', '마지막 힘으로 달려요!') go with it, once no other leader
      // of its kind is left on the field (notices.js leaderLines); a line said once a run that goes unseen may be said again.
      // 3.6.0 손맛 한 방 review: a fall the thrown log made comes with the landing (land, which refreshes the HUD at once, so the beat shows with
      // the '퐁!'), and its row kept its place until then (boss-hud.js LEADER_HOLD).
      case 'kill':
        if(e.boss && !e.decoy) {
          bossHud.end(e.id,'down');
          // 3.8.0 2부: the finale of a gear stage takes its acorns and leaves its gear (the view's exit: view/enemies.js). 3.9.0: its line by gear.
          if(live.mode==='story' && exitOf(live,e)) enqueue(GEAR_EXIT[rulesOf(live).data.CHAPTERS[live.chapter-1].gear] ?? OTTER_TEXT.exit,'',e.enemy,'boss',{duration:3000,ttl:6000});
          if(!live.bosses.some(b=>b.type===e.enemy)) notices.drop(leaderLines(e.enemy),(n,shown)=>{if(n.once && !shown) surprisesSaid.delete(n.once);});
        }
        break;
      case 'leak':case 'bossLeak': {
        if(e.type==='bossLeak') bossHud.end(e.id,'leak');
        const enemy=ENEMIES[e.enemy];
        // A leader that bites is counted by its leak; one that bites nothing (the story's bear) by its bossLeak. 3.6.0: the endless bear bites, so it is
        // counted once too.
        // (6.0.0: with the points it took and, for a leader, the health it still had.)
        if(e.type==='leak' || !(e.bite>0)) screens.recordLeak(e.enemy,e.bite ?? 0,enemy?.boss ? bossHud.left(e.id) : null,!!e.horde);
        // A boss bite also emits an ordinary leak. Give the impact one caption and one pulse.
        if(e.type==='leak' && enemy?.boss) break;
        const bite=e.bite ?? enemy?.bite ?? 1;
        if(e.type==='bossLeak' && bite>0) {
          biteNotice(e);
        }
        // 3.5.0 오소리: the first breakout under the barn in a run says what it bit and how to stop the next.
        if(e.breach && told(surprisesSaid,'breach')) {
          const [title,desc]=GUEST_BREACH(six ? wholeBite(bite) : Math.round(bite*10)/10);
          enqueue(title,desc,'badger','bite',{duration:2800,ttl:8000});
        }
        strongestBite=Math.max(strongestBite ?? 0,e.type==='bossLeak' ? Math.max(4,bite) : bite);
        break;
      }
      case 'rush':
        if(told(surprisesSaid,'rush')) enqueue('곳간 냄새를 맡으면 달려요!','곳간 앞에도 초소를 세워요','rush','toast',{duration:2600});
        break;
      case 'honeyReady':pulse(honey);break;
      case 'rallyReady':pulse(rally);break;
      // v2.1 rally horn (3.2.3: it sounds by itself, like fever): say what it did (the stunned towers it woke matter most against a boss).
      case 'rally':
        if(!again('rally') || e.woke) enqueue('응원 나팔이 울려요!',e.woke?'멈춘 초소 '+e.woke+'곳이 깨어났어요':'모든 초소가 '+Math.round(e.time)+'초 동안 빨리 쏴요','rally','toast',{duration:2200});
        pulse(rally);haptic(24);clock.force('hud');break;
      // 3.6.0 손맛 한 방 review: the log is in the air until its landing (land): a leader it fells keeps its row until then (boss-hud.js hold).
      case 'logRoll':if(e.from) bossHud.hold();pulse(ult);haptic(18);clock.force('hud');break;
      // Said once the field is back in view: a retried opening wave shows the chapter briefing first.
      case 'retryGift':supply=e.amount;break;
      case 'levelUp': {
        const {stat,from,to}=e.improvement,[name,unit]=improvements[stat];
        const value=n=>Number(n.toFixed(2))+unit;
        const gain=name+' '+value(from)+' → '+value(to);
        // 3.1.3: a level that evolves the hero says what the hero now wears, with the level's gain on the second line.
        const evolved=events.find(o=>o.type==='heroEvolve' && K.HERO.evolveAt[o.stage-1]===e.level);
        const look=evolved && evolveNotice(evolved.stage,e.level,gain,campaignOf(live));
        if(look) enqueue(look[0],look[1],'evolve','evolve',{overModal:true,duration:2800,ttl:Infinity});
        // 6.0.0 a plain level of a new run only bumps the level pill (the field shows the leader's own glow).
        else if(six) pulse(level);
        else enqueue('대장 Lv.'+e.level,gain,'evolve','evolve',{overModal:true,duration:2200,ttl:Infinity});
        haptic(30);clock.force('hud');break;
      }
      case 'lost':clearNotices();if(six) haptic(120);screens.recordLoss(e.reason);break;
      case 'combo':if(shouts[e.count] && !(six && (e.count<100 || again('combo:'+e.count)))) enqueue(e.count+' 연속!',shouts[e.count],'star');break;
      // 6.0.0 from ×10 on the field's own running count says it (view/crowd.js), once.
      case 'multiKill':if(multiShows(live,e.count) && !v6Of(live) && e.count<CROWD_COUNT) multiPop(e.count);break;
      // 6.0.0 the horde, the sweep and a tower waking (docs/V6.md section 4): one line in the notice band for what is coming and for what woke; the
      // sweep itself is the field's.
      case 'hordeWarn': {
        // Two masses of one wave that leave their burrows together are one warning: both roads, the whole count.
        // (And so are two kinds down one road: the handful of 전투개미 in the mice's dust. The warning names the larger one, with the sum.)
        const pair=(live.hordes ?? []).filter(h=>h.wave===e.wave && (h.enemy===e.enemy || h.pathId===e.pathId) && (h.state==='waiting' || h.state==='warned') && Math.abs(h.in-e.in)<=2);
        if(pair.some(h=>h.id!==e.id && h.in<e.in)) break;
        const most=pair.reduce((a,h)=>h.count>a.count ? h : a,e),where=pair.length>1 ? roadNames(pair.map(h=>h.pathId))+' 길' : road(e.pathId).name,count=pair.length>1 ? pair.reduce((n,h)=>n+h.count,0) : e.count;
        const own=hordeName(most),[title,desc]=HORDE_TEXT.warn(where,nameOf(most.enemy),count);
        // dust: the first ball of a run says its rule in the second line's place, and the road goes up into the title.
        const ball=!own && v6Of(live)?.dust && DUST_TEXT.runs(most.enemy) && told(surprisesSaid,'dust');
        enqueue(own ? own+'!' : ball ? HORDE_TEXT.first(where,nameOf(most.enemy),count) : title,ball ? DUST_TEXT.first : desc,most.enemy,'ambush',{duration:ball ? 4000 : 3200,ttl:3000});haptic(60);break;
      }
      case 'rout':if(e.n>=8 && told(surprisesSaid,'rout')) enqueue(LEADER6.rout[0],LEADER6.rout[1],e.enemy,'boss',{duration:2600,ttl:2500});break;
      // late
      case 'finaleCall':haptic(90);if(told(surprisesSaid,'finale')) enqueue(LEADER6.call[0],LEADER6.call[1],e.enemy,'boss',{duration:3600,ttl:4000});break;
      case 'finaleFall':if(e.n) haptic(60);break;
      case 'finaleEnd':if(e.n>=8) haptic(90);break;
      case 'escortCall':if(told(surprisesSaid,'escort')) enqueue(LEADER6.escort[0],LEADER6.escort[1],e.enemy,'boss',{duration:2600,ttl:2500});break;
      // dust
      case 'dustOpen':if(!e.k) haptic(40);break;
      // hands
      // (A card's worth of words would only hide him: the field says it, the hand feels it.)
      case 'holdStart':heldOnce=true;break;
      case 'holdBeat':if(spentSoon(v6Of(live).hands.hold,e.left,e.n)) haptic(12);break;
      case 'holdEnd':if(e.n) haptic(e.over ? 45 : 30);break;
      case 'honey':if(e.refund) {pulse(honey);haptic(e.n>=40 ? 40 : 25);clock.force('hud');}break;
      case 'doorStart':if(told(surprisesSaid,'door')) enqueue(HANDS_TEXT.door[0],HANDS_TEXT.door[1],e.enemy,'bite',{duration:2600,ttl:2500});break;
      case 'doorSaved':break;
      // combine: one banner for the two halves that met, in the place of the awakening's (its event says form: true).
      case 'sweepGift':break;
      case 'sweepPay':enqueue(COMBINE_TEXT.blow,COMBINE_TEXT.paid(number(e.value)),'coin','toast',{duration:2000,ttl:2500});haptic(30);break;
      case 'formMade':{
        // (The sites' tags lie over the field: they step aside for the word 합체! on it.)
        flag(game,'ag-merging',true);clearTimeout(mergeT);mergeT=setTimeout(()=>flag(game,'ag-merging',false),1700);
        const form=getSim()?.formInfo?.(e.card);
        if(form) enqueue(COMBINE_TEXT.made(form.name),form.text ?? '',e.family,'evolve',{priority:6,duration:e.first ? 3000 : 2000,ttl:4000,tag:'awaken'});
        haptic(45);break;
      }
      case 'cardLink':break;
      case 'sweep':haptic(20+10*e.tier);break;
      case 'awakening':if(six) wakeAt=performance.now();// (The band takes the ability's first clause: the tower's own sheet has the whole sentence.)
        if(e.form) break;
        // feel: the first of a family in this run has the band; the others are the light over their tower (view/beats.js wake).
        if(!beats.wakes(e,live)) {haptic(40);break;}
        // The first of a run explains itself; the next ones are their names (the open sheet beside the tower has the sentence).
        enqueue(HORDE_TEXT.awakening(e.name),again('awakening') ? '' : (e.text ?? '').split(' · ')[0].replace(/ \([^)]*\)$/,''),e.branchId ?? e.family,'evolve',
          {priority:6,duration:e.first ? 3000 : 1700,ttl:4000,tag:'awaken'});haptic(45);break;
      case 'ultReady':if(live.chapter>=K.SKILL_CHAPTER.ult) toast('불 통나무를 쓸 수 있어요');break;
      case 'explode':if(e.power>=.6) haptic(18,six);break;
      case 'reject':
        // A pad exit or frozen phase already releases a hold in the simulation.
        if(e.reason==='skillLocked') toast('스테이지 '+K.SKILL_CHAPTER[e.cmd]+'에서 배우는 기술이에요');
        else if(skillRejects[e.cmd]) {
          const lines=skillRejects[e.cmd];
          toast(lines[e.reason] || lines.cooldown);
        } else if(e.cmd!=='holdSell') reject(e.reason);
        break;
      case 'phase':
        if(e.prev==='chapterIntro' && live.chapter===1 && live.mode==='story' && e.phase==='wave' && told(surprisesSaid,'openingTip'))
          enqueue('추천 터 옆에서 초소 카드를 눌러 보세요','','sling','toast',{duration:2000});
        // 3.7.0 숲의 한 해: the countdown before a built zone's first wave is the refund window (sim/towers.js): said once a fight.
        if(e.phase==='countdown' && live.mode==='endless' && live.wave.next!=null && builtZoneAt(live.wave.next-K.ENDLESS.offset)?.local===0 &&
          told(gimmicksSaid,'zoneRefund:'+live.wave.next)) {const [title,line]=refundNotice();enqueue(title,line,'coin','toast',REFUND_NOTICE);}
        break;
      case 'perkOffer':input.clear();break;
      // 3.4.0 자라는 끝없는 숲: the change waits for the field (the toast says so once), happens (a banner: what moved or opened), or happened while the
      // player was away (a save from before it loads on its wave's forest: said once, as the load's first notice).
      case 'forestHold':enqueue(FOREST_HOLD.toast,'','forest','toast',FOREST_HOLD_NOTICE);break;
      // The hold's toast, waiting or showing, gives way: the banner says what happened at once.
      case 'forestShift':{const [title,line]=forestBanner(e);notices.drop(holdToast);enqueue(title,line,'forest','banner',FOREST_NOTICE);haptic(30);break;}
      case 'forestRestored':if(told(surprisesSaid,'forestRestored:'+live.gen)) enqueue(FOREST_RESTORED[0],FOREST_RESTORED[1],'forest','banner',{...FOREST_NOTICE,ttl:20000});break;
      // 3.6.0 대장 사냥 표식 (sim/economy.js markLeader): a leader felled from endless wave 25 leaves a mark (s.endless.marks, +8% damage to leaders
      // each). The first mark of a run says the rule, the later ones the count and the sum ("피버!" comes with its own notice), and the chip in the buff
      // row keeps them (chips.sync). The milestones (25, 50, 75...) bring the forest's gift (sim/perks.js grantGift), a card pick with a keystone
      // among the cards, whose hand waits on the HUD's card button: the banner says so over the card.
      // 빠른 사냥: a leader felled while the gold notch on its bar still showed (e.quick) leaves two marks: its own notice (the first of a run says why
      // and the mark rule, endless.js leaderMarkNotice) and its row's beat says "빠른 사냥!" (bossHud.quick; the beat itself starts with its kill,
      // just before, or, for a fall the thrown log made, at the landing, after this mark).
      // 3.6.0 review: the first mark and the first quick fall of a run are its teaching lines (MARK_RULE_NOTICE: they wait until seen, ahead of the
      // fever and the resist lines); a quick fall's title carries the count, so a second one while the first waits is not taken for it.
      case 'leaderMark': {
        const notice=live.mode==='endless' ? leaderMarkNotice(e,surprisesSaid) : null;
        if(notice) {
          enqueue(notice[0],notice[1],'wanted','jackpot',notice[2]);haptic(30);clock.force('hud');
          if(e.quick) bossHud.quick(e.id);
        }
        break;
      }
      // 3.7.0 숲의 한 해: a built zone's band as its first wave starts, and the 숲지기 festival's line in place of its crate's own.
      // 4.0.0 셋째 해: an overlapping zone's second band (endless.js overlapBand) right after its own.
      case 'zoneEnter':if(live.mode==='endless') {const band=zoneBand(e),both=overlapBand(e);if(band) {enqueue(band[0],band[1],'forest','banner',ZONE_NOTICE);haptic(30);}
        if(both) enqueue(both[0],both[1],'forest','banner',ZONE_NOTICE);}break;
      case 'festival':if(live.mode==='endless') {const [title,line]=festivalNotice(e);notices.drop(crateNotice);enqueue(title,line,'crate','jackpot',FESTIVAL_NOTICE);haptic(40);}break;
      // 3.7.0 깃털 어깨받이: the gear's toast, once a device (gearFirst); it waits until it is seen, as the hero's new looks do.
      case 'gearGain':{const look=gearNotice(e.id);if(look && gearFirst(e.id)) {const told=gearNew(e.id),[title,line]=told.length>1 ? gearBoth(told) : look;if(told.length>1) notices.drop(n=>told.some(id=>gearNotice(id)[0]===n.title));enqueue(title,line,'evolve','evolve',{overModal:true,duration:2800,ttl:Infinity});haptic(30);}}break;
      case 'milestone':
        if(live.mode==='endless' && e.k>0) {const [title,desc]=milestoneNotice(e.k);enqueue(title,desc,'forest','banner',MILESTONE_NOTICE);haptic(40);}
        break;
    }
    if(strongestBite!==null) {
      haptic(45);feedback(barn,'danger');barnHit(strongestBite);
    }
    // 3.6.0 review: a crate's fever event comes before its crateRoll (sim/economy.js openCrate): the gauge is told after the whole batch, when the
    // slot already holds that roll, so a fever a crate pays waits for its reels (one told at its own event lit the gauge before the 777 landed).
    if(feverSeen) luck.sync(live.fever,slot.holds('fever'));
    if (events.some(e=>e.type==='starRoll' || e.type==='reset')) {
      // (A star that made a 합체 has the longer moment of the two: the word and the name are read before its strip opens over them.)
      const formed=events.some(e=>e.type==='formMade');
      for (const receipt of [...(live.run.starReceipts??[])]) starReels.push(v6Of(live) && (receipt.awaken || formed) ? {...receipt,awaken:null,after:formed ? 2.3 : 1.6} : receipt);
    }
    if(six) beats.handle(events,live,ending);
    // Enter frozen phases even when the same batch also includes a wave or a reset.
    if(!showingTitle) screens.sync(live);
  }
  // 3.4.0: the line the collapsed briefs wrap in on an upright phone (measured when the forecast is rebuilt; 0 elsewhere: nothing folds).
  function briefLine() {
    if(!upright.matches) return 0;
    const w=forecastArt.clientWidth;
    return w>0 ? w : lastBriefLine;
  }
  let lastBriefLine=0;
  function forecast(live,sim) {
    const w=live.wave;
    const mod=modifiers[w.nextMod];
    // 3.4.0: the forecast stays up while the forest's change waits for the field (its roads wear their 이사 or 새 길 tags).
    const holding=forestHolding(live,sim),pending=forestPending(live,sim);
    const on=w.next!=null && (live.phase==='build'||live.phase==='countdown'||w.canCall||w.nextIn!=null||!!mod||holding);
    visible(preview,on);
    if(!on) {previewKey='';forecastCounters=[];forestLead='';return;}
    // 3.7.0 숲의 한 해: the chip also names the built zone two waves ahead and, before the first one, counts the waves to it (quiet: no hint line).
    const ahead=w.forestNext ?? null,tagOf=row=>forestTag(row,ahead),chip=forestChip(ahead,pending,live.mode==='endless' ? w.next-K.ENDLESS.offset : null);
    forestLead=chip && !chip.quiet ? chip.detail : '';
    lastBriefLine=briefLine();
    const routes=w.preview.map(r=>[r.pathId,r.enemies,r.traits,r.threats,r.tags,r.champions ?? r.elites ?? r.elite,r.surge,r.crunch,r.count,r.twin,r.hordes?.map(h=>h.enemy+h.count),r.affixes,r.wanted,r.moved,
      r.squads?.map(g=>g.enemy+g.count),tagOf(r)]
      .map(v=>Array.isArray(v)?v.join('+'):String(v ?? '')).join(':')).join('|')+'/'+(chip?.text ?? '')+'/'+lastBriefLine;
    // Champions are planned at preview (D6): wave.nextChampions holds the [group, spawn] slots and
    // every preview row counts its own crowns.
    const planned=Array.isArray(w.nextChampions) ? w.nextChampions.length :
      w.preview.reduce((n,r)=>n+(Number.isFinite(r.champions)?r.champions:0),0);
    const champs=Math.max(0,Math.min(9,planned|0));
    const guided=advised(sim),v6=v6Of(live);
    const key=guided+'/'+live.chapter+'/'+w.next+'/'+w.nextMod+'/'+(w.nextSurge??'')+'/'+champs+'/'+live.unlocked.join(',')+'/'+routes;
    if(key===previewKey) return;previewKey=key;
    // Each threat of the next wave with the unlocked towers that counter it (§20, forecast).
    const threats=previewThreats(w);
    const lines=[],spoken=[];
    const threatRow=preview.querySelector('.ag-forecast-threats');
    threatRow.replaceChildren();
    for(const threat of threats) {
      // 6.0.0 past the first two towers a new run's forecast says what comes, and leaves what to build to the player.
      const answers=guided && !v6 ? countersFor(threat,live.unlocked) : [];
      const badge=document.createElement('span');
      badge.className='ag-threat'+(answers.length || v6?'':' open');
      badge.append(art(THREAT_ICONS[threat]));
      for(const family of answers.slice(0,2)) badge.append(art(family));
      const words=THREAT_LONG[threat]+(answers.length?' · '+answers.map(towerName).join('·'):'');
      badge.title=words;badge.setAttribute('role','img');badge.setAttribute('aria-label',words);
      threatRow.append(badge);
      lines.push(answers.length ? THREAT_LONG[threat]+' → '+answers.slice(0,3).map(towerName).join('·') : (v6 ? '' : '조심 · ')+THREAT_LONG[threat]);
      spoken.push(words);
    }
    visible(threatRow,threats.length>0);
    // A surge names its lane (v2): the player can still grow the towers on that road.
    const surge=w.nextMod==='surge' && ROAD_SIDES[w.nextSurge] ? ' · '+ROAD_SIDES[w.nextSurge]+' 길' : '';
    // v2.1: the chapter's crunch is named before it comes ("다음 · 양쪽 협공").
    const crunch=CRUNCH[w.preview.find(r=>r.crunch)?.crunch];
    // 3.4.0: the countdown after the forest changed is its breather (FOREST.breather): the title says so while no modifier or crunch claims it.
    const breather=ahead?.in===0 && !pending && w.nextIn!=null;
    label(preview.firstChild,mod?'다음 · '+mod[0]+surge:crunch?'다음 · '+crunch.name:breather?FOREST_HOLD.breather:'다음 웨이브');
    // v2.1: the next wave by road. Each road shows its side (↑북 →동 ←서 ↓남: N is the top of the default
    // camera) and its animals in their colour tier; crowns ride with their road, a surge road is marked.
    const ways=forecastArt,told=[],modArt=preview.querySelector('.ag-forecast-mod');
    ways.replaceChildren();modArt.replaceChildren();
    if(mod) modArt.append(art(mod[1]));
    // 3.4.0: the tree chip counts down to the forest's next change (2, then 1 wave ahead; "곧" while it waits for the field).
    visible(forestChipNode,!!chip);
    if(chip) {
      forestChipNode.replaceChildren(art('forest'),el('b','',chip.text));
      forestChipNode.title=chip.detail;forestChipNode.setAttribute('role','img');forestChipNode.setAttribute('aria-label',chip.detail);
    }
    const rows=[...w.preview].sort((a,b)=>byRoad(a.pathId,b.pathId));
    // 3.4.0: on an upright phone the collapsed briefs keep to two lines (eight roads in the grown forest): the roads that fold wait behind a "+N"
    // chip, and a tap lists them all (forecast.js foldBriefs).
    const folded=new Set(lastBriefLine ? foldBriefs(rows,lastBriefLine,tagOf) : []);
    // 3.9.0 솔숲: a 2부 stage's burrows' levels by opening slot. 4.0.0: on any board of the stage (layout.js slotOnStage: a moved burrow keeps its slot).
    const rules=rulesOf(live),slotOf=rules.deal && live.chapter<=rules.built ? id=>slotOnStage(live.run.seed,live.chapter,id) : null;
    for(const row of rows) {
      const tag=tagOf(row),{way,words,burrow}=wayRow(row,live.chapter,tag,strengthOf(live),slotOf);
      if(burrow) lines.unshift(burrow);
      for(const h of row.hordes ?? []) lines.unshift(HORDE_TEXT.line(road(row.pathId).name,nameOf(h.enemy),h.count));
      for(const g of row.squads??[]) if(VISITOR_HINTS[g.enemy]) lines.unshift(VISITOR_HINTS[g.enemy]);
      if(folded.has(row)) way.classList.add('ag-folded');
      ways.append(way);told.push(words);
    }
    if(rows.some(r=>r.twin)) lines.unshift(HORDE_TEXT.twin);
    if(folded.size) {
      const more=el('b','ag-way-more','+'+folded.size);
      more.title='길 '+folded.size+'개 더 · 눌러서 모두 봐요';
      ways.append(more);
    }
    // 3.4.0: after an opening, that the new road's first wave brings only its scouts leads the forecast's lines (the chip's detail leads the
    // whole hint line while the chip shows: forestLead).
    if(ahead?.in===0 && !pending && ahead.kind==='open') lines.unshift(SCOUT_TIP);
    // Exactly one class tells how long the roads are (ag-load-0 ... -N); a short landscape panel lists the animals or shows the brief by it.
    const klass=loadClass(forecastLoad(w.preview,tagOf));
    for(let i=0;i<=FOLD_LOADS.length;i++) flag(preview,'ag-load-'+i,i===klass);
    preview.title=[preview.firstChild.textContent,chip?.detail,...told,...spoken].filter(Boolean).join(' · ');
    forecastCounters=lines;
  }
  // A round skill button: cooldown ring, seconds left and a glow while it can be used right now.
  // wait: why a ready skill cannot be used yet. cue: why now is the moment. live/liveMax: seconds left of a running effect.
  function skillHud(b,name,word,cd,max,{wait='',cue='',live=0,liveMax=0}={}) {
    const ready=cd<=0,on=live>0,secs=Math.ceil(on?live:cd);
    const pct=Math.round(100*Math.max(0,Math.min(1,on?live/(liveMax || live):ready?1:1-cd/(max || cd))));
    const key=pct+'|'+secs+'|'+on+'|'+word+'|'+wait+'|'+cue;
    if(b._agSkill===key) return;
    b._agSkill=key;
    b.style.setProperty('--charge',pct+'%');
    label(b.lastElementChild,on || !ready?secs+'초':word);
    b.setAttribute('aria-label',name+' · '+(on?'울리는 중 · '+secs+'초 남았어요':ready?wait || cue || '준비됐어요':secs+'초 남았어요'));
    flag(b,'active',on);flag(b,'ready',ready && !wait);flag(b,'urgent',ready && !wait && !!cue);
    b.setAttribute('aria-disabled',String(!ready || !!wait));
  }
  function skillsHud(live) {
    const h=live.hero,wait=live.phase==='wave' || live.phase==='countdown'?'':'적이 오면 쓸 수 있어요';
    const cd=h.honeyCd,has=Number.isFinite(cd);
    const now=performance.now();
    if(learnedStage && !learnedUntil) learnedUntil=now+2800;
    for(const [skill,button] of Object.entries(skillButtons)) {
      const stage=K.SKILL_CHAPTER[skill];
      visible(button,live.chapter>=stage && (skill!=='honey' || has));
      flag(button,'learned',live.mode==='story' && live.chapter===learnedStage && stage===learnedStage && now<learnedUntil);
    }
    if(has) {
      // The sim reports the full cooldown (cards shorten it); otherwise the value right after a use is the full ring.
      if(Number.isFinite(h.honeyCdMax) && h.honeyCdMax>0) honeyMax=h.honeyCdMax;
      else if(cd>lastHoneyCd+0.05) honeyMax=Math.max(cd,0.1);
      lastHoneyCd=cd;
      skillHud(honey,'끈끈이 꿀단지','꿀단지',cd,honeyMax,{wait});
    }
    hornHud(h,wait);
  }
  // 3.2.3 the horn is a gauge like fever's: it fills over its cooldown, waits full until a wave brings animals near the hero, and then sounds by itself;
  // while it sounds the gauge drains with the buff and says the seconds left.
  function hornHud(h,wait) {
    const on=h.rallyT>0,max=h.rallyCdMax>0 ? h.rallyCdMax : 1,full=h.rallyCd<=0;
    const pct=Math.round(100*Math.max(0,Math.min(1,on ? h.rallyT/Math.max(rallyMax,h.rallyT) : full ? 1 : 1-h.rallyCd/max)));
    rallyMax=on ? Math.max(rallyMax,h.rallyT) : 0;
    const secs=Math.ceil(on ? h.rallyT : h.rallyCd),key=pct+'|'+secs+'|'+on+'|'+full+'|'+!!wait;
    if(rally._agKey===key) return;
    rally._agKey=key;
    bar(rallyFill,pct/100);
    const words=on ? '울리는 중 '+secs+'초' : full ? (wait ? '적이 오면 울려요' : '곧 울려요') : '차오르는 중 '+pct+'%';
    label(rallyText,words);
    rally.setAttribute('aria-valuenow',String(pct));rally.setAttribute('aria-valuetext','응원 나팔 · '+words);
    rally.title='모든 초소가 빨리 쏘고 멈춘 초소가 깨어나요. 힘이 차고 적이 가까이 오면 저절로 울려요';
    flag(rally,'active',on);flag(rally,'ready',!on && full);
  }
  // A chip with an omen's icon: its rule is the chip's title, its aria-label and what a tap says.
  function showOmenChip(node,omen,head) {
    const words=head+' · '+omen.name+': '+omen.line;
    node.replaceChildren(art(omen.icon),el('b','',omen.name));
    // 3.7.0: 겨울숲's next omen (endless.js zoneChips `in`) says when it comes and is drawn faint and dashed, apart from the one that rules now.
    if(omen.in!=null) node.append(el('small','ag-omen-in',omen.in>0 ? omen.in+'웨이브 뒤' : '곧'));
    flag(node,'ag-omen-next',omen.in!=null);
    node.title=words;node.setAttribute('aria-label',words);
    node.onclick=()=>enqueue(head+' · '+omen.name,omen.line,omen.icon,'toast',{overModal:true,duration:2800,ttl:3000});
    visible(node,true);
  }
  // 3.1.8 the stage's 겨울 징조 as a chip with its icon. 3.2.0 눈보라: from the countdown before wave TWIST.wave (twistPhase of the stage row and the
  // wave record: derived here in the view, the state carries nothing for it) a second chip with the twist's rule joins it, and the breather before
  // that wave (TWIST_NEXT) also says so once in a toast.
  // 3.7.0 숲의 한 해: in the endless forest the same row holds the zone's chips (endless.js zoneChips): 솔숲's 송진, whose tap says its rule, or 겨울숲's
  // omen of the epoch, and in the twist's place the next omen from two waves before it rules.
  function omenHud(live,ch,phase) {
    const story=live.mode==='story',zone=live.mode==='endless' ? zoneChips(live) : null;
    // A next omen with no zone chip before it takes the first chip, so 'ag-two' still means two chips; a chip's key holds its head (the next omen
    // turns into the epoch's under the same id), and a next omen's its count (its label counts down).
    const first=zone ? zone.now ?? zone.next : null,second=zone?.now ? zone.next : null,chipKey=o=>o ? o.head+':'+o.id+(o.in!=null ? ':'+o.in : '') : '';
    const twistId=zone ? chipKey(second) : phase!==TWIST_NONE ? ch.twist : '',nowId=zone ? chipKey(first) : omenShown;
    if(live.mode===omenMode && live.chapter===omenChapter && twistId===twistShown && nowId===omenShown) return;
    omenMode=live.mode;omenChapter=live.chapter;
    const omen=zone ? first : story ? omenOfStage(live.chapter) : null, key=zone ? nowId : omen?.id ?? '';
    if(key!==omenShown) {
      omenShown=key;
      if(omen) showOmenChip(omenChip,omen,omen.head ?? '겨울 징조');
      else {visible(omenChip,false);omenChip.replaceChildren();}
    }
    const twist=zone ? second : omen && twistId ? omenRule(twistId) : null,twistKey=zone ? twistId : twist?.id ?? '';
    if(twistKey!==twistShown) {
      twistShown=twistKey;
      if(twist) {
        showOmenChip(twistChip,twist,twist.head ?? '눈보라');
        if(!zone && phase===TWIST_NEXT) enqueue(twistTitle(twist),twist.line,twist.icon,'toast',TWIST_NOTICE);
      } else {visible(twistChip,false);twistChip.replaceChildren();}
    }
    visible(omenRow,!!omen);
    // Two chips in the row: a short landscape screen puts them side by side as icons (style.css, the landscape block).
    flag(omenRow,'ag-two',!!twist);
  }
  // The animals still on the field (the gold toad is a bonus, not one of them), as the sim's call counts them.
  function fieldCount(live) {
    let n=0;
    for(const e of live.enemies) if(e.hp>0 && e.type!=='toad') n++;
    return n;
  }
  function hud(live,sim) {
    const h=live.hero,w=live.wave,ch=live.mode==='story' ? rulesOf(live).data.CHAPTERS[live.chapter-1] : null,phase=twistPhase(ch,w);
    // 6.0.0 while an ordinary crowd stands at the door the panel counts it in red in the stage's place.
    flag(barn,'threat',!!near?.on);
    label(barnText,near?.on ? HORDE_TEXT.near(near.count) : stageProgress(live));
    omenHud(live,ch,phase);
    // Bites may be fractional (ants 0.5, champions ×1.5): round down so every leak reads as a loss,
    // but a barn that still stands never shows 0.
    const hp=live.barn.hp,shownHp=hp>=1?Math.floor(hp+1e-9):hp>0?1:0;
    label(hpText,shownHp+'/'+live.barn.maxHp);bar(hpBar,hp/live.barn.maxHp);
    flag(barn,'low',live.barn.hp<30);flag(edge,'low',live.barn.hp<30);
    label(levelText,'Lv.'+h.level);bar(xpBar,h.xp/h.xpNext);
    // 3.2.0: from stage 7 on the waves never pause, so the waiting card is a button while a wave runs: a tap opens the pick at once
    // (the openPerks command; the field waits behind the sheet). At a quiet phase the offer comes by itself and the chip only waits.
    const wait=cardWaitLine(live,!!sim.retryWaits);
    visible(cardWait,!!wait && !(v6Of(live) && beats.holdsCard(live)));
    if(wait) {
      label(cardWait,wait.text);
      if(cardWait.disabled===wait.pickable) cardWait.disabled=!wait.pickable;
    }
    const xpTitle='경험치 '+h.xp+' / '+h.xpNext;
    if(level.title!==xpTitle) level.title=xpTitle;
    // 3.4.0: while the forest's change waits for the field the bar stays, unpressable, and says why with the animals still out (a tap says it again).
    const holding=forestHolding(live,sim);
    visible(call,((w.canCall || live.phase==='build') && w.next!=null) || holding);
    flag(call,'ag-holding',holding);
    if(call.getAttribute('aria-disabled')!==String(holding)) call.setAttribute('aria-disabled',String(holding));
    const secs=w.nextIn!=null && w.nextIn<=WAVE.autoNext ? (Math.ceil(10*w.nextIn)/10).toFixed(1) : Math.ceil(w.nextIn ?? live.phaseT);
    // feel: a retried wave that waits for the player (sim.retryWaits) runs no clock; what the call brings is ui/beats.js callWords'.
    let words=[live.phase==='build' || sim.retryWaits?'준비 끝!':'지금 불러요',
    // An overlap (animals still on the road) pays more: say so, with how many are left.
      holding?'남은 적 '+fieldCount(live):(w.nextIn!=null || live.phase==='build'?secs+'초 · ':'')+'+'+w.callBonus+
      (w.callField ? ' · 남은 적 '+w.callField+' 겹치기 ×'+COIN.overlapMul : '')];
    if(v6Of(live) && !holding) words=beats.callWords(live,sim,words);
    label(call.firstElementChild,holding?FOREST_HOLD.call:words[0]);label(call.lastElementChild,words[1]);
    forecast(live,sim);
    // (6.0.0: the stage's lessons name towers too, so they go with the guidance.)
    // A new run's own line (what comes, never a tower) stays with it from the first wave to the last.
    const soon=live.mode==='story' && (live.phase==='build' || w.nextIn!=null);
    const tip=!soon ? '' : waveTipOf(live,live.chapter,w.latestIndex+2) || (advised(sim) ? (rulesOf(live).deal ? springLessons : lessons)[w.next-1] : '');
    if(clock.due('todo')) {todoLines=advised(sim) ? sim.todo() : [];clock.ahead('todo',.48);}
    const lines=todoLines.filter(line=>boss.hidden || line!==bossRule.textContent);
    // 3.2.0: in the breather before the twist's wave the hint line says what is coming (the toast said it once).
    const twistLine=phase===TWIST_NEXT && OMENS[ch.twist] ? twistWords(OMENS[ch.twist]) : '';
    // 3.4.0 review: the forest's coming change (which roads) comes first: on an upright phone the collapsed panel hides the hint line, so a tap
    // opens it on the road names instead of after the twist, the lesson and every to-do line.
    waveHints.update(w.next,[forestLead,twistLine,tip,...lines,...forecastCounters]);
    skillsHud(live);
    if(!cheerShown && live.towers.some(t=>t.cheered)) {
      cheerShown=true;
      enqueue('수비대장 곁의 초소는 더 빨리 쏴요','','hero','toast',{duration:3000});
    }
    const n=live.stats.combo;visible(combo,n>1 || !multi.hidden);label(comboCount,n+' 연속');
    luck.sync(live.fever,slot.holds('fever'));chips.sync(live.buffs,slot.pending(),marksOf(live));
    const pct=Math.floor(Math.min(1,h.ult)*100);
    // 3.6.0: a full gauge says whether a press would throw now (ULT_STATE): '불!' with an animal in reach (the sim's aim, h.logPreview), '멀어요'
    // without one, '굴러요' while the throw is in the air or the last log still rolls, '준비' outside a wave (the press is refused for the phase).
    const when=!h.ultReady ? '' : live.phase!=='wave' && live.phase!=='countdown' ? 'wait' : h.casting>0 || live.logs.length ? 'busy' : h.logPreview ? 'aim' : 'far';
    if(pct!==lastPct || h.ultReady!==lastReady || when!==lastAim) {
      lastPct=pct;lastReady=h.ultReady;lastAim=when;
      ult.style.setProperty('--charge',pct+'%');label(ult.lastChild,h.ultReady?ULT_STATE[when][0]:pct+'%');
      ult.setAttribute('aria-label','불 통나무 · '+(h.ultReady?ULT_STATE[when][1]:pct+'%'));
      flag(ult,'ready',h.ultReady);flag(ult,'far',h.ultReady && when!=='aim');ult.setAttribute('aria-disabled',String(!h.ultReady));
    }
  }
  // 6.0.0 danger: the crowd at the barn's door (view/danger.js, read once a frame by the view), for the barn panel.
  let near=null;
  function update(live,dt,sceneChanged=true,danger=null) {
    near=danger;
    flag(game,'ag-sweeping',!!danger?.sweep || wildHush(live));
    step(live,dt,sceneChanged);
    relate();
  }
  function step(live,dt,sceneChanged) {
    const sim=getSim();if(!live || !sim) return;
    s=live;
    if(generation!==live.gen || simRef!==sim) reset(live);
    if(showingTitle) return;
    visible(game,true);screens.sync(live,dt);
    const blocked=screens.blocked();
    clock.tick(dt,!blocked);
    const refresh=clock.due('hud');
    if(refresh) clock.book('hud');
    if(refresh || live.phase!==bossPhase) {
      bossHud.update(live,clock.lap('boss'));
      bossPhase=live.phase;
    }
    notices.update();
    if(blocked) {
      if (!paused && live.phase==='chapterIntro' && sceneChanged) {
        if (refresh) {recommended=advised(sim) ? sim.recommendPlotId() : null;onRecommend?.(recommended);world.refresh(live,sim,recommended,overview,bossHud.order);drawMap(live,sim);}
        world.position();
      }
      starReels.sync(dt);slot.sync(dt);return;
    }
    if(supply) {
      enqueue('보급 도토리 +'+number(supply),'','coin','banner',{duration:1800});
      supply=0;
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
      // 3.2.1: a wallet of 100,000 or more (the admin's million) reads in 만 so it fits the phone's pill.
      if(moneyNum._agValue!==n) {moneyNum._agValue=n;label(moneyNum,n>=100000 ? compact(n,number) : number(n));}
    }
    // 3.2.2: after 이어가기, a reload or a retry, the replayed wave repays acorns a durable purchase already spent (sim.owed) out of half of each
    // acorn it collects; the note under the wallet says how many are left, and #ui.ag-owing lets the column below it (and the forecast panel
    // on a phone) step aside while it shows.
    const owed=sim.owed??0;
    if(owedNote._agValue!==owed) {
      owedNote._agValue=owed;owedNote.hidden=!owed;root.classList.toggle('ag-owing',!!owed);
      if(owed) label(owedNote,'다시 모으는 중 '+(owed>=100000 ? compact(owed,number) : number(owed)));
    }
    if(v6Of(live)) {handsUpdate(live,sim);beats.update(live,sim,dt,near?.word ?? null,!!near?.loud);}
    if(refresh) {
      recommended=advised(sim) ? sim.recommendPlotId() : null;onRecommend?.(recommended);
      hud(live,sim);mvp.track(live);
    }
    if(clock.due('tray') || lastPad!==live.hero.padPlotId) {
      lastPad=live.hero.padPlotId;
      clock.book('tray',.03);
      // The sheet opens or closes in this refresh: the skill pad glides to its new place (moveSkills).
      const site=traySite(live);
      if(!!site!==trayNode.classList.contains('open'))
        moveSkills(()=>tray.refresh(live,sim,site));
      else tray.refresh(live,sim,site);
      syncSide();
    }
    if(clock.due('world')) {world.refresh(live,sim,recommended,overview,bossHud.order);clock.book('world',.06);}
    if(clock.due('map')) {drawMap(live,sim);clock.book('map',.09,smallMap.matches ? .24 : .12);}
    starReels.sync(dt);slot.sync(dt);world.position();
  }
  syncSettings();
  // 3.6.0 손맛 한 방 review: the thrown log's landing (main.js onLand): what it held, then the boss HUD lets go of the leaders it kept for it.
  function land(events) {
    handle(events);
    bossHud.land();clock.force('hud');
  }
  return {move:input.move,measure:world.measureKeep,update,handle,land,showTitle,updateTitle:screens.updateTitle,presentTitleNotice:screens.presentTitleNotice,hideTitle,setPaused,toast,storageFailed,setLogo:screens.setLogo};
}
