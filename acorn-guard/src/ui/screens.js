import {CHAPTERS} from '../data/chapters.js';
import {TOWERS,TOWER_ORDER} from '../data/towers.js';
import {ENEMIES,tierName} from '../data/enemies.js';
import {AWAKEN_AT} from '../data/abilities.js';
import {AWAKEN} from '../data/v6/awaken.js';
import {HOWTO,HOWTO6,HUNT,STORY,ENEMY_INTRO,LEADER_RULES,LOSS_TEXT,SPRING_TEXT,TOWER_BOOK,WINTER_BOOK,enemyName} from '../data/text.js';
import {art,button,el,keepTogether,keyHint,number} from './dom.js';
import {PACES,checkAdminPassword,clock,firstSplitStage,records,receivedRecord,runRecord,shareRecord,springRecords} from './share.js';
import {SYNERGIES} from '../data/synergies.js';
import {ADMIN,CRATE,ENDLESS,LOGROLL,RALLY,SKILL_CHAPTER,WAVE} from '../data/constants.js';
import {THREATS,THREAT_NAMES,THREAT_LONG,THREAT_ICONS,roles,roleSpans,threatExamples} from './counters.js';
import {ALL_CARDS,ownedCards,perkById,perkCopy} from './perk-effects.js';
import {hasIcon} from './icons.js';
import {introFor,retryGiftFor,tablesFor,V6,v6Of} from '../data/v6/index.js';
import {wildOn} from '../data/v6/wild/index.js';
import {feverNotice,feverFill} from './luck.js';
import {lossRows,lossTip} from './loss.js';
// feel
import {closeLine,lossLines,resultLine,resultTiles,resultTitle} from './result.js';
// combine
import {COMBINE_TEXT,FEEL_TEXT} from '../data/text.js';
import {briefCounter,chapterBrief,counterLine,endlessBrief,hillRange,roadNames,siteLine,tierColor} from './briefing.js';
import {PLAY_LAND} from '../site.js';
import {giftWaiting} from '../sim/hunt.js';
import {AUTHORED_STAGES,actOf,isLate,supplyStage} from '../data/late.js';
import {stageGain} from './hero-looks.js';
import {ROAD_SIDES} from '../data/road-cues.js';
import {batchim,percent} from '../data/units.js';
import {huntBonus,marksOf,nextMilestone,storedBest,yearRecord} from './endless.js';
import {actTitleOf,campaignOf,rulesOf,strengthOf} from '../data/campaigns.js';
import {ACT_FIRST,CROSSING_PLOT,actOfStage,dealOf} from '../data/spring/layout.js';

export const eliteIntro=()=>ENEMY_INTRO.elite || '왕관 쓴 정예 · 네 배 튼튼해요 · 도토리도 세 배예요';
export const currentEndless=s=>s.endless.current ?? Math.max(0,s.wave.latest-ENDLESS.offset);
// 3.4.0 the endless briefing's first line (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고"): the forest no longer opens
// every road at once, so it no longer says so; the tip under it (briefing.js FOREST_LINE) tells when it grows.
export const ENDLESS_INTRO='무리가 끝없이 와요. 몇 번째 무리까지 지킬 수 있을까요?';
// 3.2.0 겨울 보급: the card pick at a late story stage's opening (before its first wave): the same state sim/perks.js supplyOpening reads (data/late.js
// supplyStage), so a reloaded opening says it too.
// 3.8.0: 2부's forest gift is the opening of the stages its rules name (inert in 3.8.0: none is built).
export const supplyOffer=s=>rulesOf(s).gifts?.stages ? s.mode==='story' && rulesOf(s).gifts.stages.includes(s.chapter) && s.wave.latestIndex<0 :
  supplyStage(s,CHAPTERS.length);
// 3.2.0: the HUD's waiting-card chip (null: nothing waits or the offer is up). While a wave runs it is a button (pickable): a tap sends
// openPerks. At a quiet phase the offer comes by itself and the chip only says it waits. 3.6.0: the endless forest's gift (sim/hunt.js) says so.
// 3.9.0 솔숲: 2부's forest gift (stages 5 and 9) says its own name, not 1부's winter supply.
// waits (6.0.0 sim.retryWaits): a lost wave waits for 준비 끝! with no clock: the quietest moment there is to choose a card.
export function cardWaitLine(s,waits=false) {
  const pending=s.perks.pending;
  if(!(pending>0) || s.perks.offer) return null;
  const pickable=s.phase==='wave' || waits && s.phase==='countdown';
  return {pickable,text:(supplyOffer(s) ? (rulesOf(s).gifts?.stages ? '숲 선물' : '겨울 보급') : giftWaiting(s) ? HUNT.chip : '카드 '+pending+'장')+(pickable ? ' 고르기' : ' 대기')};
}

export function stageProgress(s) {
  return s.mode==='endless' ? '끝없는 숲 · '+currentEndless(s) :
    s.chapter+'스테이지 · '+(s.wave.latestIndex+1)+'/'+s.wave.total;
}

// 3.5.0 the five guests' words (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘").
const traits={fast:'빠름',hopper:'폴짝',sprayer:'냄새 구름',flock:'무리 지어 날아요',nocturnal:'밤에 빨라요',swarm:'떼',flying:'하늘',hidden:'숨어 옴',armored:'갑옷',rolling:'구르기',healer:'회복',transform:'변신',thief:'도둑',event:'황금 친구',boss:'보스',
  roller:'눈덩이',splitter:'갈라짐',galloper:'달리며 막기',digger:'땅굴',mimic:'물들기'};
const rarityName={common:'보통',rare:'귀함',epic:'전설',keystone:'결단'};
const settingNames={sound:'소리',music:'음악',shake:'흔들림',flash:'번쩍임',vibrate:'진동'};
const perkImages={allDmg:'sling',allRange:'sniper',heroDmg:'hero',magnet:'acorn',speed:'hero',auraRange:'hero',waveBonus:'coin',discount:'acorn',wetShock:'shroom',shatter:'freeze',plague:'hornet',shrapnel:'burst',mark:'trap',cheer:'hero',ultCharge:'fireLog',acornValue:'acorn',goldChance:'acorn',crit:'sniper',chainPop:'burst',bossHunter:'bear',doubleShot:'rapid',blessing:'leaf',goldenAcorn:'acorn',barnKeeper:'barn'};
// Honey cards (§20.18) arrive with the sim's ids; recognise them by id or stat.
export function perkArt(id) {
  const card=perkById.get(id);
  // 6.0.0 a rule card has a picture of its own (icons.js).
  if(hasIcon('card-'+id)) return 'card-'+id;
  const family=card?.tags?.find(t=>TOWERS[t]);
  if(family) return family;
  if(perkImages[id]) return perkImages[id];
  const key=id+' '+(card?.effect?.stat || '');
  if(/honey/i.test(key)) return /cd|cool|fast|quick|speed/i.test(key)?'honeyFast':'honeyWide';
  if(/rally/i.test(key)) return 'rally';
  return card?.effect?.kind==='heroStat' ? 'hero' : 'acorn';
}
// offer: the sim's offer card ({ id, owned, max }); its counts win over the local data.
function stackLine(offer,owned) {
  const id=offer.id,card=perkById.get(id);
  if(!card || card.fallback || card.effect?.kind==='instant') return '';
  const max=Number.isFinite(offer.max) ? offer.max : card.max ?? 1;
  const have=Number.isFinite(offer.owned) ? offer.owned : owned.find(o=>o.id===id)?.stacks ?? 0;
  return '보유 '+have+'장 · 최대 '+max+'장';
}
const focusQuery='button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]';
const festivalSeconds=12,FESTIVAL_CARD=4;
const goButton=(name,fn)=>button(name,fn,'ag-primary');
// play land site build only (src/site.js): back to the hub.
const hubButton=go=>button('← play land',go,'ag-secondary ag-hub');
// The pause menu's own pages: their 닫기, 돌아가기 and 계속 지킬래요 lead back to it.
const pausePages=['brief','cards','guide','towers','settings','restart'];
// A tap this soon after a screen opened is the second half of a double tap on what opened it.
const doubleTap=400;

function statPair(parent,key,value,tag='',note='') {
  const cell=el('div','ag-stat');
  cell.append(el('span','',key),el('b','',value));
  if(tag) cell.append(el('em','ag-stat-tag',tag));
  if(note) cell.append(el('small','ag-stat-note',note));
  parent.append(cell);
}
// 3.6.0 the endless forest's result card: the run in a few numbers, as [{key, value, tag, note}] in the grid's order (a tag is a gold pill, a note a
// small line). The wave it fell on; the best the record book now holds (`stored`, ui/endless.js storedBest; null for a run that keeps no record, which
// has no row) with a 새 기록 tag when the run went past the best it started from (`prev`, the record watch's); the time it held; its kills; its leader
// marks while it has any, with what they add; its highest star tower (the family's name and its bought stars); and the waves to the next milestone.
export function endlessRows(s,{prev=0,stored=null}={}) {
  const wave=currentEndless(s),furthest=Math.max(wave,s.endless?.wave ?? 0),rows=[{key:'웨이브',value:String(wave)}];
  if(stored!=null) rows.push({key:'최고 기록',value:'웨이브 '+Math.max(stored,furthest),tag:prev>0 && furthest>prev ? '새 기록' : ''});
  rows.push({key:'지킨 시간',value:clock(s.t)},{key:'처치 수',value:number(s.stats.kills)});
  const marks=marksOf(s);
  if(marks) rows.push({key:'사냥 표식',value:marks+'개',note:'대장 피해 +'+percent(huntBonus(marks))+'%'});
  let top=null,stars=0;
  for(const t of s.towers ?? []) {
    const n=t.starUps?.length ?? 0;
    if(TOWERS[t.type] && n>0 && (n>stars || (n===stars && (t.dmgDealt ?? 0)>(top.dmgDealt ?? 0)))) {top=t;stars=n;}
  }
  if(top) rows.push({key:'가장 높은 별 초소',value:TOWERS[top.type].name+' ★'+stars});
  rows.push({key:'다음 이정표까지',value:nextMilestone(wave).left+'웨이브'});
  return rows;
}
// An animal's face: its icon, a ring in its colour tier's tint (v2.1) and a dot when it is new this chapter.
// The name is the face's label and tooltip, so a road of six animals still reads as one line.
export function animalFace(a) {
  const face=art(a.id);
  face.classList.add('ag-face');
  if(a.tier) {face.classList.add('tiered');face.style.setProperty('--tier',tierColor(a.tier));}
  if(a.isNew) face.classList.add('new');
  face.title=a.name+(a.isNew?' · 새 동물':'');
  face.setAttribute('role','img');face.setAttribute('aria-label',face.title);
  return face;
}
function entry(id,title,desc) {
  const row=el('article','ag-book-entry');
  row.append(art(id),el('h3','',title),el('p','',desc));
  return row;
}
export function makeScreens(overlay, game, api) {
  const {state,settings,command,menu,setting,clear,toast,mvp}=api;
  let screen='',titleData=null,paused=false,logo='',offerId=null,previousFocus=null;
  let received=receivedRecord(location.hash),tab='how',guideFrom=null;
  let chapterDetail=null;
  let festivalLeft=null,commitNickname=null;
  // 4.0.0 봄 잔치: whether the endless forest was open when the run started (main.js, through hideTitle), the festival's card on show, and a title
  // notice owed once a 2부 finale opened the forest.
  let endlessWasOpen=true,festivalText=null,festivalShown=-1,openedNotice=false;
  let celebrationLeft=0,clearHold=0,lossReason=null;
  const leaks=new Map();
  const panel=el('section','ag-panel');
  panel.tabIndex=-1;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  overlay.append(panel);overlay.hidden=true;
  // kicker (3.2.0): a small line above the heading (a late stage's act).
  function open(name,title,kicker='') {
    commitNickname?.();commitNickname=null;
    if(!screen) previousFocus=document.activeElement;
    if (screen==='title' && name!=='title') titleNotice=null;
    clear();screen=name;game.inert=true;
    overlay.hidden=false;overlay.dataset.screen=name;
    panel.replaceChildren();panel.className='ag-panel ag-'+name;
    panel.setAttribute('aria-label',title);
    if(kicker) panel.append(el('small','ag-act',kicker));
    if(name!=='title' && name!=='festival') panel.append(el('h2','ag-heading',title));
    panel.scrollTop=0;
  }
  function focus() {
    const n=panel.querySelector('[data-initial]') || panel.querySelector(focusQuery) || panel;
    n.focus({preventScroll:true});
  }
  function close() {
    if(!screen) return;
    commitNickname?.();commitNickname=null;
    clear();screen='';offerId=null;guideFrom=null;
    overlay.hidden=true;panel.replaceChildren();game.inert=false;
    if(previousFocus?.isConnected && !previousFocus.closest('[hidden],[inert]')) previousFocus.focus({preventScroll:true});
    previousFocus=null;
  }
  function back(fn) {panel.append(button('돌아가기',fn,'ag-secondary'));}
  function subhead(text) {panel.append(el('h3','ag-subheading',text));}
  function displayLogo() {
    const brand=el('div','ag-brand');
    const fallback=el('h1','ag-logo');
    // 4.0.0 도토리 수비대 2: the fallback title wears the logo's '2' badge after 수비대.
    const name=el('b','','수비대');name.append(el('i','ag-logo-two','2'));
    fallback.append(art('acorn'),el('span','','도토리'),name);
    brand.append(fallback);
    if(logo) {
      const img=el('img','ag-logo-img');
      img.alt='도토리 수비대 2';img.hidden=true;
      img.onload=()=>{fallback.hidden=true;img.hidden=false;};
      img.onerror=()=>{fallback.hidden=false;img.hidden=true;};
      img.src=logo;brand.append(img);
    }
    brand.append(el('small','ag-build-version','v'+__APP_VERSION__));
    return brand;
  }
  let titleNotice=null;
  // 3.8.0 봄숲 (M2-build §3.5): 2부 is the title's big entry: '봄숲 이야기', '이어 하기 · 봄숲 N', or, while the run waits for the next update, a label
  // with a small 처음부터 다시. The endless forest follows (or the line that says how it opens), then 1부 behind '지난 이야기 · 겨울 곳간' (the primary
  // button while 2부 waits and 1부 is not won), then the small ones.
  function title() {
    open('title','도토리 수비대 2');
    panel.append(displayLogo());
    if (titleNotice) panel.append(el('p','ag-story',titleNotice));
    const spring=titleData?.spring,waiting=!!spring?.waiting;
    if(waiting) {
      const box=el('div','ag-spring-wait');
      box.append(el('b','ag-spring-label',SPRING_TEXT.waiting(spring.next)),el('small','',SPRING_TEXT.waitingSub),
        button(SPRING_TEXT.restart,()=>newRun('spring'),'ag-secondary ag-spring-again'));
      panel.append(box);
    } else {
      const go=goButton(spring ? SPRING_TEXT.resume(spring.stage) : SPRING_TEXT.start,spring ? ()=>menu({action:'spring',resume:true}) : springStart);
      go.dataset.initial='';panel.append(go);
      // A resumable run keeps its big button whole; the small 처음부터 다시 sits under it.
      if(spring) panel.append(button(SPRING_TEXT.restart,()=>newRun('spring'),'ag-secondary ag-spring-again'));
    }
    const forest=titleData?.endless;
    if(forest?.unlocked) endlessButtons(forest.save,title,true);
    else if(titleData) panel.append(el('small','ag-title-lock','끝없는 숲 · '+SPRING_TEXT.endlessLocked));
    const winter=(waiting && !titleData?.winterDone ? goButton : button)(SPRING_TEXT.winter,winterStory);
    if(waiting && !titleData?.winterDone) winter.dataset.initial='';
    if(titleData?.saveInfo) winter.append(el('small','','스테이지 '+titleData.saveInfo.chapter+' · 이어 하기'));
    panel.append(winter);
    const best=records().fair;
    const r=button('이 기기 기록',recordBook,'ag-secondary');
    const chapters=best.times.filter(t=>t!=null).length;
    if(best.total!=null) r.append(el('small','','전체 시간 · '+clock(best.total)));
    else if(best.legacyTotal8!=null) r.append(el('small','','이전 8스테이지 · '+clock(best.legacyTotal8)));
    else if(best.legacyTotal!=null) r.append(el('small','','이전 5스테이지 · '+clock(best.legacyTotal)));
    else if(best.endless) r.append(el('small','','끝없는 숲 · 웨이브 '+best.endless));
    else if(chapters) r.append(el('small','','스테이지 '+chapters+' 클리어'));
    else if(best.legacyTimes?.some(t=>t!=null)) r.append(el('small','','이전 스테이지 기록'));
    // play land: ← play land shares the last row with 이 기기 기록 (v2.1 review: below the fold at 360×640 with saves). 3.8.0: and 친구 도감.
    const row=el('div','ag-title-row');
    row.append(button('친구 도감',()=>guide('enemy'),'ag-secondary'),r);
    if(PLAY_LAND) row.append(hubButton(()=>menu({action:'hub'})));
    panel.append(row);
    focus();
  }
  // 1부 (겨울 곳간) behind one title button: its 이어 하기 and 새로 시작, as the title had them before 3.8.0.
  function winterStory() {
    open('winter',SPRING_TEXT.winter);
    const main=goButton('새로 시작',()=>newRun('newGame',winterStory));
    main.dataset.initial='';panel.append(main);
    if(titleData?.hasSave) {
      const c=goButton('이어 하기',()=>menu({action:'continue'}));
      const save=titleData.saveInfo;
      if(save) {
        const progress='웨이브 '+(save.waveIndex+1)+' 준비';
        const act=actOf(save.chapter);
        c.append(el('small','','스테이지 '+save.chapter+' · '+(act ? act.id+'막 · ' : '')+progress));
      }
      delete main.dataset.initial;c.dataset.initial='';panel.append(c);
    }
    back(title);focus();
  }
  // The story cards at the first 2부 start, once on this device (acorn-guard-spring-intro-v1): a tap on 다음 turns the page; the last starts the run.
  const INTRO_SEEN='acorn-guard-spring-intro-v1';
  function springStart() {
    let seen=true;
    try { seen=localStorage.getItem(INTRO_SEEN)!==null; } catch {}
    if(seen) {menu({action:'spring',resume:false});return;}
    const veteran=Object.values(records()).some(row=>row.total!=null);
    springCards([...SPRING_TEXT.cards,...(veteran ? [SPRING_TEXT.veteran] : []),SPRING_TEXT.act1],0);
  }
  function springCards(cards,at) {
    open('springIntro',SPRING_TEXT.start);
    panel.prepend(art(at===cards.length-1 ? 'forest' : 'leaf'));
    panel.append(el('p','ag-story',cards[at]));
    const last=at===cards.length-1;
    const next=goButton(last ? '시작해요' : '다음',()=>{
      if(!last) {springCards(cards,at+1);return;}
      try { localStorage.setItem(INTRO_SEEN,'1'); } catch {}
      menu({action:'spring',resume:false});
    });
    next.dataset.initial='';panel.append(next,el('small','ag-card-count',(at+1)+' / '+cards.length));focus();
  }
  // compact (the title): with a save the forest's two buttons share one row in a box named after it, so a title
  // with both saves fits a 320×568 phone and a landscape screen without scrolling (v2.1 review).
  function endlessButtons(save,backTo,compact=false) {
    const again=()=>newRun('endless',backTo);
    if(save) {
      const progress='(웨이브 '+save.wave+')';
      const resume=()=>menu({action:'endless',resume:true});
      if(compact) {
        const box=el('div','ag-forest'),go=button('이어 하기',resume,'ag-gold'),fresh=button('새로 시작',again,'ag-gold');
        box.setAttribute('role','group');box.setAttribute('aria-label','끝없는 숲');
        go.append(el('small','',progress));
        // Named with the forest, as before (the story's 이어 하기 keeps its own name).
        go.setAttribute('aria-label','끝없는 숲 이어 하기 '+progress);fresh.setAttribute('aria-label','끝없는 숲 새로 시작');
        box.append(el('b','ag-forest-label','끝없는 숲'),go,fresh);panel.append(box);
        return;
      }
      panel.append(button('끝없는 숲 이어 하기 '+progress,resume,'ag-gold'));
    }
    panel.append(button(save?'끝없는 숲 새로 시작':'끝없는 숲',again,'ag-gold'));
  }
  function endlessSave() {
    return api.getEndlessSave ? api.getEndlessSave() : titleData?.endless?.save;
  }
  function newRun(action,backTo=title) {
    // 3.8.0: a new 2부 run over a saved one asks first; over a waiting one with the waiting words (the run cannot go on in this version).
    if(action==='spring') {
      const saved=titleData?.spring;
      if(!saved) {springStart();return;}
      open('replaceSpring',saved.waiting ? SPRING_TEXT.replaceTitle : SPRING_TEXT.replaceResume);
      panel.append(el('p','',saved.waiting ? SPRING_TEXT.replaceBody(saved.next) : '새로 시작하면 봄숲 '+saved.stage+' · 웨이브 '+(saved.waveIndex+1)+' 저장 기록이 사라져요.'),
        goButton('돌아가기',backTo),button(saved.waiting ? SPRING_TEXT.restart : '새로 시작',springStart,'ag-danger-btn'));
      focus();
      return;
    }
    const endless=action==='endless';
    const start=()=>menu(endless?{action,resume:false}:{action});
    const save=endless?endlessSave():titleData?.saveInfo;
    if(!(endless?save:titleData?.hasSave)) {start();return;}
    const progress=endless?'웨이브 '+save.wave:save?'스테이지 '+save.chapter+' · 웨이브 '+(save.waveIndex+1):'이야기';
    open(endless?'replaceEndless':'replaceStory',endless?'끝없는 숲을 새로 시작할까요?':'이야기를 새로 시작할까요?');
    panel.append(el('p','','새로 시작하면 '+progress+' 저장 기록이 사라져요.'),
      goButton('돌아가기',backTo),button('새로 시작',start,'ag-danger-btn'));
    focus();
  }
  function recordBook() {
    open('records','이 기기 최고 기록');
    // 3.8.0: 2부's own record (share.js springRecords): the furthest stage cleared, and its whole time once stage 16 is won.
    const spring=springRecords();
    const groups=Object.entries(records()).filter(([group,r])=>r.times.some(t=>t!=null) || r.endless || r.total!=null || r.legacyTotal!=null || r.legacyTotal8!=null || r.legacyTimes?.some(t=>t!=null) || spring[group].best);
    if(groups.length) {
      const table=el('table','ag-record-table');
      const header=table.createTHead().insertRow();
      header.append(el('th','','기록'));
      for(const [group] of groups) header.append(el('th','',group==='assisted'?'도움받은 판':'도움 없이 지킨 판'));
      const body=table.createTBody();
      function row(name,values,format) {
        if(values.every(value=>value==null)) return;
        const line=body.insertRow();
        const heading=el('th','',name);heading.scope='row';line.append(heading);
        for(const value of values) line.append(el('td','',value==null?'—':format(value)));
      }
      for(let i=0;i<CHAPTERS.length;i++) row('스테이지 '+(i+1),groups.map(([,r])=>r.times[i]),clock);
      for(let i=1;i<=CHAPTERS.length;i++) row('스테이지 '+i+' MVP',groups.map(([,r])=>r.stageMvps?.[i]),m=>TOWERS[m.family].name);
      for(let i=0;i<5;i++) row('이전 기록 · 스테이지 '+(i+1),groups.map(([,r])=>r.legacyTimes?.[i]),clock);
      row('이전 5스테이지 전체 시간',groups.map(([,r])=>r.legacyTotal),clock);
      row('이전 8스테이지 전체 시간',groups.map(([,r])=>r.legacyTotal8),clock);
      row('전체 시간',groups.map(([,r])=>r.total),clock);
      row('끝없는 숲',groups.map(([,r])=>r.endless || null),wave=>'웨이브 '+wave);
      // 3.7.0 숲의 한 해: where in the forest's year the best wave stands ("1년째 · 겨울숲"), from k25.
      row('숲의 해',groups.map(([,r])=>yearRecord(r.endless)),year=>year);
      row(SPRING_TEXT.record,groups.map(([group])=>spring[group].best || null),SPRING_TEXT.recordBest);
      row(SPRING_TEXT.record+' 전체 시간',groups.map(([group])=>spring[group].total),clock);
      panel.append(table);
    } else panel.append(el('p','','첫 스테이지를 클리어하면 기록이 남아요.'));
    back(title);focus();
  }
  function receivedCard(r) {
    open('received','숲에서 온 기록');
    panel.prepend(art('hero'));
    panel.append(el('p','',(r.n || '다람쥐 대장')+'의 수비 기록이에요.'));
    const grid=el('div','ag-stats');
    statPair(grid,'처치',number(r.k));
    r.t.forEach((t,i)=>statPair(grid,'스테이지 '+(i+(r.start??1)),clock(t)));
    if(r.t.length) statPair(grid,'클리어 시간 합계',clock(r.t.reduce((a,b)=>a+b,0)));
    // 3.8.0: a 2부 run's splits (s).
    r.s?.forEach((t,i)=>statPair(grid,SPRING_TEXT.record+' '+(i+1),clock(t)));
    if(r.w) statPair(grid,'끝없는 숲','웨이브 '+r.w);
    panel.append(grid,el('small','',r.f?'도움 없이 지켰어요':'도움받은 기록이에요'),goButton('숲으로 가요',title));focus();
  }
  function pause() {
    // Back from one of its pages the ways out of the run wait a moment: a quick double tap on the page's 닫기 or
    // 돌아가기 landed its second tap on 제목 화면 or ← play land and left the run mid-wave (v2.1 review: the briefing's
    // 닫기 at 320×568, 360×640 and 640×360).
    const opened=performance.now(),back=pausePages.includes(screen);
    const away=action=>()=>{if(!back || performance.now()-opened>=doubleTap) menu({action});};
    open('pause','잠깐 쉬어요');
    panel.prepend(art('leaf'));
    const count=(state()?.perks?.owned || []).length;
    const cards=button('내 카드',myCards);
    cards.append(el('small','',count?'고른 카드 '+count+'종':'아직 고른 카드가 없어요'));
    panel.append(goButton('계속하기',()=>menu({action:'resume'})),cards,button('길 안내 다시 보기',()=>briefing(state(),true)),
      button('하는 법 · 상성표 · 도감 · 겨울 규칙',()=>guide('how')),button('설정',preferences),
      button('처음부터',confirmRestart),button('제목 화면',away('title'),'ag-secondary'));
    if(PLAY_LAND) panel.append(hubButton(away('hub')));
    focus();
  }
  // "내 카드": every owned defence card with its stacks and combined effect (§20.14).
  function myCards() {
    open('cards','내 카드');
    const owned=ownedCards(state());
    const list=el('div','ag-book-list');
    if(!owned.length) list.append(el('p','','레벨이 오를 때마다 카드를 한 장씩 골라요.'));
    for(const c of owned) {
      const card=perkById.get(c.id),duration=perkCopy(card ?? c,state().chapter).duration;
      const row=entry(perkArt(c.id),c.name+(c.stacks>1?' ×'+c.stacks:''),card?.keystone ? card.up : card?.desc ?? c.effect);
      row.classList.add('ag-card-entry',c.rarity);
      if(card?.keystone) {row.classList.add('keystone');row.querySelector('p').append(el('em','ag-down',card.down));}
      // The numbers of a keystone: its gains as they are, its downside in red with its minus (the sim's rows, perk-effects.js).
      const numbers=card?.keystone && c.rows.length ? el('small','ag-traits') : null;
      if(numbers) c.rows.forEach((r,i)=>{if(i) numbers.append(' · ');numbers.append(el('span',r.down?'ag-minus':'',r.text));});
      row.append(el('small','ag-traits',duration+' · 보유 '+c.stacks+'장'));
      // combine
      const form=api.formInfo?.(c.id);
      if(form) row.append(el('small','ag-traits ag-form-'+form.state,form.state==='made' ? COMBINE_TEXT.made(form.name)+' · '+form.text : form.pair ? COMBINE_TEXT.pair : COMBINE_TEXT.wants(TOWERS[form.family].name,form.name,form.need)));
      if(numbers) row.append(numbers);
      if(c.stacks>1 && c.effect && duration!=='즉시') row.append(el('small','ag-traits',c.effect));
      list.append(row);
    }
    panel.append(list);back(pause);focus();
  }
  // 상성표: towers × threats (§20.1). ◎ strong, × weak, blank = ordinary.
  function counterChart(list) {
    const table=el('table','ag-counter-table');
    const caption=el('caption','','초소마다 강한 상대와 약한 상대가 달라요');
    table.append(caption);
    const head=table.createTHead().insertRow();
    head.append(el('th','','초소'));
    for(const threat of THREATS) {
      const th=el('th');th.scope='col';th.title=THREAT_LONG[threat];
      th.append(art(THREAT_ICONS[threat]),el('span','',THREAT_NAMES[threat]));head.append(th);
    }
    const body=table.createTBody();
    for(const family of TOWER_ORDER) {
      const t=TOWERS[family],r=roles(family),line=body.insertRow();
      const name=el('th');name.scope='row';
      name.append(art(family),el('span','',t.name));
      if(r.support) name.append(el('small','',r.support));
      line.append(name);
      for(const threat of THREATS) {
        const good=r.strong.includes(threat),bad=r.weak.includes(threat);
        const cell=el('td',good?'good':bad?'weak':'',good?'◎':bad?'×':'');
        cell.setAttribute('aria-label',THREAT_LONG[threat]+' · '+(good?'강해요':bad?'약해요':'보통이에요'));
        line.append(cell);
      }
    }
    list.append(table,el('small','ag-legend','◎ 강해요 · × 약해요 · 빈칸은 보통이에요'));
    for(const threat of THREATS) {
      const best=TOWER_ORDER.filter(f=>roles(f).strong.includes(threat)).map(f=>TOWERS[f].name).join(', ');
      list.append(entry(THREAT_ICONS[threat],THREAT_LONG[threat],threatExamples(threat).join(' · ')+(best?' — '+best:'')));
    }
  }
  // 초소 설명 (3.0.7; owner: "오른쪽위에 타워 설명 같은거 두고 클릭하면 멈춤으로 읽을수있게 해줘"): every family with what
  // it is for, what it beats and what it loses to, its two branches, and the pairings of data/synergies.js at the
  // end. Shared by the HUD's panel and the pause menu's 안내서 tab, so both always say the same. (3.4.0: every family
  // is open from stage 1, so no entry or pairing is dimmed with the stage that opens it any more.)
  function towerBook(list) {
    for(const family of TOWER_ORDER) {
      const t=TOWERS[family],row=entry(family,t.name,t.role),r=roles(family);
      row.classList.add('ag-tower-entry');
      // 3.4.0: a family whose work is new to the player (the dandelion, the scarecrow) says a little more (data/text.js TOWER_BOOK).
      if(TOWER_BOOK[family]) row.append(el('p','ag-book-more',TOWER_BOOK[family]));
      if(r.strong.length || r.weak.length) {
        const chips=el('div','ag-roles');
        chips.append(...roleSpans(r));
        row.append(chips);
      }
      for(const b of Object.values(t.branches)) {
        const branch=el('div','ag-book-branch');branch.append(art(b.id),el('span','',b.name+' · '+b.desc));
        // A branch that changes the family's matchups (D1) says so in its own words.
        const own=(b.strong || b.weak) ? roles(family,null,b.id) : null;
        if(own && (own.strong.join()!==r.strong.join() || own.weak.join()!==r.weak.join())) {
          const chips=el('span','ag-roles');
          chips.append(...roleSpans(own));
          branch.append(chips);
        }
        row.append(branch);
      }
      list.append(row);
    }
    if(!SYNERGIES.length) return;
    const head=el('h3','ag-subheading','함께 쓰면 더 좋아요');
    head.classList.add('ag-syn-head');list.append(head);
    for(const syn of SYNERGIES) {
      const row=el('article','ag-book-entry ag-synergy'),title=el('h3'),pair=el('span','ag-syn-pair');
      syn.towers.forEach((family,i)=>{
        if(i) pair.append(el('i','','+'));
        if(family==='*') pair.append(el('span','ag-syn-any','모든 초소'));
        else if(TOWERS[family]) pair.append(art(family));
      });
      title.append(pair,el('b','',syn.name));
      row.append(title,el('p','',syn.text));
      list.append(row);
    }
  }
  // The HUD's 초소 설명 panel. from 'run': the run was playing, so closing resumes it; from 'pause': the pause
  // menu was up already, so closing goes back to it.
  function towers(from) {
    guideFrom=from;
    open('towers','초소 설명');
    const body=el('div','ag-tg-body'),list=el('div','ag-book-list');
    body.append(el('p','ag-tg-note','초소마다 강한 적과 약한 적이 달라요. 3단계에서 두 갈래 중 하나를 골라요.'),list);
    towerBook(list);
    const done=goButton(from==='run'?'닫고 이어서 지켜요':'돌아가기',closeTowers);
    done.dataset.initial='';
    panel.append(body,done);focus();
  }
  function closeTowers() {
    const from=guideFrom;
    guideFrom=null;
    if(from==='run') menu({action:'resume'});else pause();
  }
  function guide(which) {
    tab=which;open('guide','수비대 안내서');
    const tabs=el('nav','ag-tabs');
    tabs.setAttribute('aria-label','안내서 목록');
    for(const [k,name] of [['how','하는 법'],['counter','상성표'],['tower','초소 설명'],['enemy','친구 도감'],['winter','겨울 규칙']]) {
      const b=button(name,()=>guide(k),k===tab?'selected':'');
      b.setAttribute('aria-pressed',String(k===tab));
      if(k===tab) b.dataset.initial='';
      tabs.append(b);
    }
    panel.append(tabs);
    const list=el('div','ag-book-list');
    const six=!state() || !!v6Of(state());
    if(which==='how') {
      for(const h of [...HOWTO,...(six ? HOWTO6.more : []),SPRING_TEXT.shallows]) {const body=six && HOWTO6.instead[h.title] || h.body;list.append(entry(h.icon,h.title,six && keyHint('x')==='' ? body.replace(/\((?:F|Space|U|T)\)/g,'') : body));}
      list.append(entry('honey','끈끈이 꿀단지',SKILL_CHAPTER.honey+'스테이지부터 꿀단지 버튼이나 F를 눌러요. 꿀이 묻으면 나는 적도 느려져요.'),
        entry('rally','응원 나팔',SKILL_CHAPTER.rally+'스테이지부터 나팔 게이지가 차올라요(피버처럼 버튼이 없어요). 가득 차면 웨이브 중 적이 대장 곁 '+RALLY.reach+'m 안에 모일 때 저절로 울려요. 모든 초소가 '+RALLY.time+'초 동안 더 빨리 쏘고, 멈춘 초소가 바로 깨어나요.'),
        entry('fireLog','불 통나무',SKILL_CHAPTER.ult+'스테이지부터 힘이 차면 불 통나무 버튼이나 Space를 눌러요. 대장이 '+LOGROLL.throwReach+'m 안의 가장 가까운 보스(없으면 가장 많이 모인 무리) 앞 길에 불붙은 통나무를 던져요. 떨어진 자리에서 불길이 터지고, 통나무는 그 무리를 거슬러 굴 쪽으로 굴러가며 닿은 적의 최대 체력 '+Math.round(LOGROLL.pctHp*100)+'%(보스는 '+Math.round(LOGROLL.bossPct*100)+'%)를 깎고 밀어내요. 지나온 길에는 불이 남아 서 있는 적을 태워요. 버튼이 불꽃으로 빛나면 던질 적이 가까이 있다는 뜻이에요. 나는 적은 터지는 불길만 닿아요.'),
        entry('target','겨냥 바꾸기',six ? HOWTO6.aim : '겨냥 버튼(T)을 누를 때마다 곳간에 가까운 적, 최대 체력이 높은 적, 초소에 가까운 적, 곳간에서 먼 적 순서로 바뀌어요.'),
        entry('evolve','수비 카드','카드마다 효과와 지속 시간이 적혀 있어요. 일시정지 메뉴의 내 카드에서 다시 볼 수 있어요.'),
        entry('fever','피버',feverFill+'. '+feverNotice()+'.'),
        entry('crate','보급 슬롯',CRATE.minTime+'~'+CRATE.maxTime+'초마다 보급이 떨어져요. 빛기둥으로 달려가 닿으면 슬롯이 돌아요. 모든 초소 공격력·공격 속도·사거리, 강화 할인, 도토리, 피버가 나오고 대박은 두 배, 잭팟 777은 전부예요. 버프는 이번 판 내내 가고 위쪽 칩에서 볼 수 있어요.'),
        // 3.4.0: one number key per family, the two new ones on 8 and 9 (ui/input.js).
        entry('hero','키보드로 조작해요','WASD·방향키로 걸어요. 1~'+Math.min(9,TOWER_ORDER.length)+'로 초소 카드를 고르고 Q·E로 갈래를 골라요. T로 겨냥하고 X를 꾹 눌러 팔아요. Enter·N으로 부르고 Space로 불 통나무, F로 꿀단지를 써요. 응원 나팔은 저절로 울려요. H로 초소 설명을 열고, Tab은 지도, Esc·P는 멈춤이에요.'));
    } else if(which==='winter') {
      // 3.2.2: the rules the late stages and the winter added, from the data (data/text.js WINTER_BOOK).
      list.append(el('p','ag-tg-note','스테이지 9부터 겨울이 깊어져요. 이 규칙들은 처음 나올 때 알림으로도 알려 줘요.'));
      for(const w of WINTER_BOOK) list.append(entry(w.icon,w.title,six ? w.body.replace(`별 ${AWAKEN_AT[0]}개를`,`별 ${AWAKEN.at[0]}개를`).replace(`별 ${AWAKEN_AT[1]}개(`,`별 ${AWAKEN.at[1]}개(`) : w.body));
    } else if(which==='counter') counterChart(list);
    else if(which==='tower') towerBook(list);
    else {
      for(const [id,e] of Object.entries(ENEMIES)) {
        // 6.0.0 새 동물 (data/v6/wild): only where they are met, a flagged run or the title, and only once their thing is on.
        if(e.wild && !(six && wildOn(V6,e.wild))) continue;
        const row=entry(id,e.name,e.desc);
        const tags=e.traits.map(t=>traits[t]).filter(Boolean);
        if(tags.length) row.append(el('small','ag-traits',tags.join(' · ')));
        if(e.counter) row.append(el('span','ag-counter',counterLine(id,state())));
        list.append(row);
      }
      const [name,...details]=eliteIntro().split(' · ');
      list.append(entry('elite',name,details.join(' · ')));
      // v3.1.6 갑옷 변종: a shared word for the armoured ones of four animals (they come from stage 9; like the elite entry the word is always listed).
      const [armour,...armourDetails]=ENEMY_INTRO.plated.split(' · ');
      list.append(entry('plated',armour,armourDetails.join(' · ')));
    }
    // 3.8.0: the title opens the 도감 too; from there it goes back to the title.
    panel.append(list);back(titleData ? title : pause);focus();
  }
  // 관리자 모드 (owner: "2배 속도는 설정에서 세팅할수있게하고 admin만 가능하도록 비밀번호는 0512"): the password turns it
  // on for this device, 끄기 turns it off again (and the speed back to 1배). Admin mode shows the speed row and the HUD's speed button.
  function adminRow() {
    const box=el('div','ag-admin wide');
    box.setAttribute('role','group');box.setAttribute('aria-label','관리자 모드');
    box.append(el('b','','관리자 모드'));
    if(settings.admin) {
      const off=button('끄기',()=>{setting('admin',false);preferences();},'ag-admin-btn');
      off.dataset.initial='';
      box.append(el('span','ag-admin-state','켜짐'),off);
      // 3.2.1: 도토리 100만 개, into the running game only (the title and the result screens have no wallet to fill).
      const gift=button('도토리 +'+(ADMIN.money/10000)+'만',()=>{
        const reason=command({type:'adminMoney'});
        toast(reason?.ok ? '도토리 '+(ADMIN.money/10000)+'만 개를 넣었어요' : '게임 중에만 넣을 수 있어요');
      },'ag-admin-btn ag-admin-money');
      box.append(gift);
      // 3.2.2: start a new run at the stage typed here (1-20), on that stage's ready board; the run that was playing is replaced.
      const stages=CHAPTERS.length;
      const jump=el('input');
      jump.type='number';jump.min='1';jump.max=String(stages);jump.step='1';jump.inputMode='numeric';jump.placeholder='1–'+stages;
      jump.setAttribute('aria-label','이동할 스테이지');jump.className='ag-admin-stage';
      const go=()=>{
        const n=Number(jump.value);
        if(!Number.isInteger(n) || n<1 || n>stages) {toast('1부터 '+stages+' 사이 숫자를 넣어 주세요');jump.focus({preventScroll:true});return;}
        toast(n+'스테이지로 가요');menu({action:'jump',stage:n});
      };
      jump.addEventListener('keydown',e=>{if(e.key==='Enter') {e.preventDefault();go();}});
      box.append(el('span','ag-admin-label','스테이지 이동'),jump,button('이동',go,'ag-admin-btn ag-admin-go'),
        el('small','ag-admin-hint','하던 판 대신 그 스테이지의 준비된 판으로 새로 시작해요'));
      // 3.7.0 숲의 한 해: the deep forest's board (endless wave 130, 겨울숲) to look at, from a copy of the test fixture (main.js adminBoard). It takes
      // the endless slot and writes no record (game/save.js mergeRecord); a run already in the slot is asked about first.
      const board=()=>{
        const go=()=>menu({action:'adminBoard'});
        if(!endlessSave()) {go();return;}
        // As confirmRestart: the tap that opened this must not take the slot too (doubleTap), and the safe answer comes first, where focus() lands.
        const opened=performance.now();
        open('adminBoard','지금 판을 덮어요 · 괜찮아요?');
        panel.append(el('p','','웨이브 '+endlessSave().wave+' 저장 기록이 사라져요.'),goButton('돌아가기',preferences),
          button('열어 보기',()=>{if(performance.now()-opened>=doubleTap) go();},'ag-danger-btn'));focus();
      };
      box.append(button('끝없는 숲 130웨이브 판 열어 보기',board,'ag-admin-btn ag-admin-board'));
      return box;
    }
    const field=el('input'),note=el('small','ag-admin-note');
    field.type='password';field.maxLength=12;field.autocomplete='off';field.placeholder='비밀번호';
    field.setAttribute('inputmode','numeric');field.setAttribute('aria-label','관리자 비밀번호');
    note.setAttribute('role','alert');
    const submit=()=>{
      if(checkAdminPassword(field.value)) {
        setting('admin',true);toast('관리자 모드를 켰어요');preferences();
        return;
      }
      field.value='';note.textContent='비밀번호가 달라요';field.focus({preventScroll:true});
    };
    field.addEventListener('keydown',e=>{if(e.key==='Enter') {e.preventDefault();submit();}});
    box.append(field,button('켜기',submit,'ag-admin-btn'),note);
    return box;
  }
  function preferences() {
    open('settings','설정');
    const form=el('div','ag-settings-grid');
    for(const [key,name] of Object.entries(settingNames)) {
      const b=button('',()=>{
        setting(key,!settings[key]);sync();
      },'ag-toggle');
      function sync() {
        b.replaceChildren(el('span','',name),el('b','',settings[key]?'켜짐':'꺼짐'));
        b.setAttribute('aria-pressed',String(settings[key]));
      }
      sync();form.append(b);
    }
    const q=el('label','ag-setting-row','그래픽');
    const quality=el('select');
    for(const [k,n] of [['auto','자동'],['high','높음'],['low','낮음']]) {
      const opt=el('option','',n);opt.value=k;quality.append(opt);
    }
    quality.value=settings.quality;
    quality.onchange=()=>setting('quality',quality.value);q.append(quality);
    const nick=el('label','ag-setting-row','닉네임'), input=el('input');
    input.maxLength=12;input.type='text';input.placeholder='다람쥐 대장';input.value=settings.nick;
    input.autocomplete='off';
    commitNickname=()=>{
      if(input.value!==settings.nick) setting('nick',input.value);
      input.value=settings.nick;
    };
    input.onchange=commitNickname;
    nick.append(input);form.append(q);
    // Play speed (the HUD's speed button, G): admin mode only, and it never makes the run a practice run.
    if(settings.admin) {
      const pace=el('label','ag-setting-row','빠르기'),paces=el('select');
      for(const n of PACES) {const opt=el('option','',n+'배');opt.value=String(n);paces.append(opt);}
      paces.value=String(settings.pace);
      paces.onchange=()=>setting('pace',Number(paces.value));pace.append(paces);form.append(pace);
    }
    form.append(nick,adminRow());
    panel.append(form);
    back(pause);focus();
  }
  function confirmRestart() {
    // Opened by a tap on 처음부터: the same double tap must not start the run over.
    const opened=performance.now();
    open('restart','처음부터 시작할까요?');
    panel.append(el('p','','새로 시작하면 이번 판의 저장 기록이 사라져요.'),
      goButton('계속 지킬래요',pause),button('처음부터 시작',()=>{if(performance.now()-opened>=doubleTap) menu({action:'restart'});},'ag-danger-btn'));
    focus();
  }
  function perks(s) {
    const offer=s.perks.offer;
    const supply=supplyOffer(s);
    // 3.2.0: a card opened by a tap on the HUD's gold button (the fight waits behind the sheet) opens right where that thumb is: a second tap
    // on the same spot would land on a card the player has not read. Cards and the reroll ignore a tap this soon after the sheet opened.
    const opened=performance.now(),midWave=s.suspended?.phase==='wave';
    const early=()=>midWave && performance.now()-opened<doubleTap;
    // 3.6.0 숲의 선물: the endless forest's milestone hand (sim/perks.js offer: gift is its wave) has a keystone too.
    const gift=offer.gift;
    // 3.9.0 솔숲: 2부's forest gift titles its sheet as its briefing line does (data/text.js SPRING_TEXT.forestGift).
    open('perk',gift?HUNT.sheet:offer.sweep?COMBINE_TEXT.gift:supply?(rulesOf(s).gifts?.stages ? SPRING_TEXT.forestGift.split(' · ')[0] : '겨울 보급이 왔어요'):'수비 카드 한 장을 골라요');offerId=offer.id;
    // 3.2.0: a card picked while a wave runs (the HUD's card button): the fight waits behind the sheet.
    const note=gift ? HUNT.sheetNote(gift) : supply ? '카드 한 장을 골라요' : midWave ? '싸움은 잠깐 멈춰 있어요' : '';
    if(note) panel.querySelector('.ag-heading').append(el('small','ag-supply',note));
    // The supply's offer always has a keystone card, which says more (an upside and a downside): its sheet may stand taller than a level-up's.
    if(offer.cards.some(card=>card.keystone)) panel.classList.add('ag-has-keystone');
    // 6.0.0 a new run's rule cards say a sentence each: the sheet may stand as tall, and the line every one of them would repeat (이번 판 내내) goes.
    if(offer.cards.some(card=>perkById.get(card.id)?.rule)) panel.classList.add('ag-has-rule');
    // Most common/rare cards stack to 3 and epics to 1, but honey cards stop at 2 (D11): each card says its own limit.
    const cards=el('div','ag-perk-deck');
    const owned=s.perks.owned || [];
    offer.cards.forEach((p,i)=>{
      const card=button('',()=>{if(!early()) command({type:'pickPerk',offerId:offer.id,index:i});},'ag-perk-card '+p.rarity);
      card.style.setProperty('--deal',i*110+'ms');
      const {duration,desc}=perkCopy(p,s.chapter);
      // 3.2.0 keystone (결단) card: the upside in the card's own colour, the downside below it in another (sim offers carry up and down).
      const words=el('span','',p.keystone ? p.up : desc);
      if(p.keystone) words.append(el('em','ag-down',p.down));
      card.append(el('small','ag-rarity',rarityName[p.keystone?'keystone':p.rarity]),art(perkArt(p.id)),el('b','',p.name),el('strong','ag-duration',duration),words);
      if(p.keystone) card.classList.add('keystone');
      // combine: picking it would make a big form, or would once a tower of its family awakens (sim/combine.js formInfo).
      const form=api.formInfo?.(p.id);
      if(form) {
        const [ribbon,say]=form.state==='ready' ? [COMBINE_TEXT.now,COMBINE_TEXT.into] : form.state==='made' ? [COMBINE_TEXT.again,COMBINE_TEXT.more] : [form.pair ? COMBINE_TEXT.twin : COMBINE_TEXT.maybe(form.need),COMBINE_TEXT.later];
        const line=el('small','ag-form-line'),words=el('span'),[how,name]=say(form.name);
        words.append(el('i','',how),el('b','',name));line.append(art(form.family),words);
        card.classList.add('ag-form','ag-form-'+form.state);card.append(el('em','ag-form-ribbon',ribbon),line);
      }
      const stacks=stackLine(p,owned);
      if(stacks) card.append(el('small','ag-stacks',stacks));
      cards.append(card);
    });
    const reroll=button(offer.free ? COMBINE_TEXT.free : '다시 뽑기 · 이번 스테이지 동안 '+s.perks.rerolls+'회',()=>{if(!early()) command({type:'reroll',offerId:offer.id});},'ag-secondary ag-reroll');
    reroll.setAttribute('aria-keyshortcuts','R');
    reroll.append(el('kbd','','R'));
    reroll.disabled=s.perks.rerolls<1 && !offer.free;panel.append(cards,reroll);focus();
  }
  let transitionClick=null;
  function startChapter(e) {
    if (transitionClick && e && performance.now()-transitionClick.at<doubleTap) {
      const sameInput=e.detail===0 ? transitionClick.detail===0 :
        e.detail>0 && transitionClick.detail>0 && Math.hypot(e.clientX-transitionClick.x,e.clientY-transitionClick.y)<12;
      if (sameInput) return;
    }
    transitionClick=null;
    if(state()?.phase!=='chapterIntro') return;
    command({type:'skipIntro'});sync(state());
  }
  // Chapter briefing (v2.1, sized for a 360×740 phone): one line per road (where its animals come from, a
  // coloured ring for a returning animal's tier), the bosses with what they do, the colour tiers, the
  // newcomers and what works on them, then what the chapter opens (towers, high ground; the hero skills in
  // the first chapter). At a chapter start only its button begins the chapter (the sim holds the intro);
  // `review` is the read-only copy from the pause menu.
  function briefing(s,review=false) {
    // 3.8.0 봄숲: a 2부 stage reads its own row (its name, intro and advice) and its dealt board (briefing.js chapterBrief).
    const endless=s.mode==='endless',spring=campaignOf(s)==='spring',ch=tablesFor(s,rulesOf(s).data).CHAPTERS[s.chapter-1];
    const brief=endless?endlessBrief(s):chapterBrief(s);
    // 3.2.0 acts: a late stage says which act of the winter it is in, above its name (2부: every stage).
    open(review?'brief':'intro',endless?'끝없는 숲':spring?SPRING_TEXT.head(s.chapter,ch.name):'스테이지 '+s.chapter+' · '+ch.name,endless ? '' : actTitleOf(s));
    panel.classList.add('ag-briefing');
    // Each section is one part. A phone held upright reads them in one column; on a short landscape screen they
    // flow into two balanced columns (v2.1 review: the roads and bosses had a column of their own, half empty,
    // while the other one scrolled two screens).
    const body=el('div','ag-brief-body');
    let parts=el('div','ag-brief-parts');
    let into=null;
    const part=(...nodes)=>{into=parts.appendChild(el('section','ag-brief-part'));into.append(...nodes);};
    const head=text=>part(el('h3','ag-subheading',text));
    const list=cls=>into.appendChild(el('div','ag-brief-list'+(cls?' '+cls:'')));
    function row(parent,id,name,...notes) {
      const line=el('div','ag-brief-row'),words=el('span','ag-brief-notes');
      words.append(...notes.filter(Boolean));
      line.append(art(id),el('b','',name),words);parent.append(line);
    }
    const tip=(id,text)=>{const n=el('p','ag-brief-tip');n.append(art(id),text);part(n);return n;};
    // 3.4.0 자라는 끝없는 숲: the endless forest is no longer one map with every road open; it grows and its burrows move, and the first tip says when.
    body.append(el('p','',endless?ENDLESS_INTRO:introFor(s,spring?ch.intro:STORY.chapters[s.chapter-1].intro)),parts);
    // 3.9.0 솔숲: a later act's start card (SPRING_TEXT.act2, .act3 …) leads its first stage's briefing, once on this device (act 1's closes the
    // story cards). Storage blocked: never shown, as the story cards.
    // 4.0.0 봄 잔치: the last stage's card (SPRING_TEXT.final16) the same way, once.
    const act=spring && !review ? actOfStage(s.chapter) : 1,last=spring && !review && s.chapter===rulesOf(s).final;
    const card=act>1 && ACT_FIRST[act]===s.chapter ? 'act'+act // (6.0.0: that stage's intro already says it, a line above.)
      : last && !v6Of(s) ? 'final16' : null,actCard=card ? SPRING_TEXT[card] : null;
    if(actCard) {let seen=true;try {const key='acorn-guard-spring-'+card+'-v1';seen=localStorage.getItem(key)!==null;localStorage.setItem(key,'1');} catch {} if(!seen) tip('forest',actCard);}
    // 3.8.0: how this stage's board was dealt, and a resting tower of the player's (one line each, at most).
    if(brief.dealLine) tip('arrow',brief.dealLine);
    // 4.0.0 풍차 언덕: the first stage whose burrows move says so (briefing.js moveLine).
    if(brief.moveLine) tip('forest',brief.moveLine);
    if(brief.groundLine) tip('forest',brief.groundLine);
    if(brief.restLine) tip('sling',brief.restLine);
    if(brief.forestLine) tip('forest',brief.forestLine);
    if(brief.scoutLine) tip('forest',brief.scoutLine);
    // The site tip reads the sim's plots. Every site is open from stage 4 on, so stages 5-20 have none: a late stage only
    // gets tougher (briefing.js lateLine).
    const sites=endless ? '' : siteLine(s);
    if(sites) tip('sling',sites);
    if(brief.growthLine) tip('branch',brief.growthLine);
    if(brief.lateLine && !v6Of(s)) tip('bear',brief.lateLine);
    if(brief.shape) tip(brief.shape.icon,brief.shape.text);
    // 손보는 시간 (sim/feel.js): told once, when it opens for the first time.
    if(!endless && v6Of(s)?.feel?.shop?.from===s.chapter) tip('coin',FEEL_TEXT.shop);
    if(brief.roadLine) tip('arrow',brief.roadLine);
    // 3.2.2 (audit D13): the supply and the twist are explained above the roads in the first late stage only; the rest of the winter's rules (and the
    // surprises that can come) wait in the details below, so the road list stays near the top of a phone's screen (briefing.js rulesSeen).
    if(brief.supplyLine && !brief.rulesSeen) tip('acorn',brief.supplyLine);
    // 3.1.8: the stage's 겨울 징조, which is a different rule every stage and so always in view.
    if(brief.omen) tip(brief.omen.icon,'겨울 징조 · '+brief.omen.name+': '+brief.omen.line).classList.add('ag-brief-omen');
    // 3.2.0: and that a twist comes (the line does not name it).
    if(brief.twist && !brief.rulesSeen) tip(brief.twist.icon,brief.twist.text).classList.add('ag-brief-omen');
    // 3.3.0: the stage a visitor species debuts in says it comes as a small squad from any road.
    if(brief.guest) tip(brief.guest.icon,brief.guest.text);
    if(brief.roads.length) {
      head(endless?'다음 무리가 오는 길':'이번 스테이지의 길');
      const roads=el('div','ag-roads');
      for(const r of brief.roads) {
        const line=el('div','ag-road'+(r.isNew?' new':'')),sign=el('b','ag-road-sign'),faces=el('span','ag-road-faces');
        const arrow=art('arrow');arrow.dataset.side=r.side;
        sign.append(arrow,(ROAD_SIDES[r.side] ?? r.name)+' 굴');line.append(sign);
        if(r.isNew) line.append(el('small','ag-tag','열려요'));
        if(r.moved) line.append(el('small','ag-tag moved','이사'));
        // 3.1.4: a burrow that has grown shows its level (2 the twin mouths, 3-5 the later looks).
        if(r.level>=2) line.append(el('small','ag-tag lvl','굴 '+r.level+'단계'));
        if(r.busiest) line.append(el('small','ag-tag busy','붐벼요'));
        for(const a of r.animals) {
          const animal=el('span','ag-road-animal');
          animal.append(animalFace(a),a.name);faces.append(animal);
        }
        line.append(faces);
        line.setAttribute('role','group');
        line.setAttribute('aria-label',[r.name+(r.isNew?' (새 길)':r.moved?' (굴 이사)':''),r.level>=2 && '굴 '+r.level+'단계',r.animals.map(a=>a.name+(a.isNew?'(새 동물)':'')).join(', '),r.busiest && '가장 붐벼요'].filter(Boolean).join(' · '));
        roads.append(line);
      }
      into.append(roads);
    }
    const advice=['곳간 왼쪽에서 길이 세 면을 감싸는 터(F1)에 대포를 세워요.',
      '동쪽 길이 열렸어요. 언덕(H1)에 새총을 세우고 공용 굽이(A1)에 낙엽 덫을 놓아요.', '서쪽 길을 따라가면 두 굽이 사이에 터(B1)가 있어요. 벌집이 양쪽 길을 지켜요.',
      '남쪽 길이 동쪽으로 꺾이는 터(C1)에 번개 버섯을 세워요.',
      '언덕 터(H3·H4)에서 여러 길을 멀리까지 지켜요.',
      '곳간 서쪽 굽이(W5·A2)에 빠져나온 무리를 막을 초소를 세워요.',
      '동쪽 굽이(N6)와 서쪽 굽이(W1) 중 무리가 많은 길을 먼저 지켜요.',
      '동쪽 굽이(E2)와 남쪽 길목(S2)에 초소를 더 세울 수 있어요.'];
    // The advice names sites by id; it is left out while one of them is not open in this run (the sim's own plots).
    // Stages 9-20 have no site to name (all 23 have been open since stage 4): they say what to do with what is left.
    // 3.8.0: 2부 has its own advice (springAdvice), naming sites of the dealt board.
    const bare=text=>v6Of(s) ? text.replace(/\([A-Z]\d(·[A-Z]\d)*\)/g,'') : text;
    const spoken=rulesOf(s).deal ? springAdvice(s,ch) : advice[s.chapter-1] ?? (s.chapter>AUTHORED_STAGES ? '빈 터가 있으면 초소를 먼저 채우고, 남는 도토리로 별을 올려요.' : ''),named=[...spoken.matchAll(/\b([A-Z]\d)\b/g)];
    // 6.0.0 a new run's briefing names the sites and the tower to build in its first stage only.
    const advise=!v6Of(s) || s.chapter===1;
    if(!endless && advise && spoken && named.every(m=>s.plots?.find(p=>p.id===m[1])?.open ?? true)) tip('arrow',bare(spoken));
    const counter=briefCounter(brief,s.unlocked,advise,s);
    if(counter) tip(counter.family,counter.text);
    const details=el('details','ag-brief-details');
    parts=el('div','ag-brief-parts');
    // 3.9.0 봄숲: a 2부 stage's forest gift (briefing.js forestGiftLine) is said where it comes, before its surprises; 2부 has no late rules.
    const forestGift=rulesOf(s).deal && brief.supplyLine ? [{icon:'acorn',text:brief.supplyLine}] : [];
    const rules=[...forestGift,...(brief.rulesSeen ? [brief.supplyLine && {icon:'acorn',text:brief.supplyLine},brief.twist].filter(Boolean) : []),...(brief.surprises ?? [])];
    // 3.4.0 모든 초소를 처음부터: every family can be built from stage 1, so the stage's spotlight below is not "newly opened" (3.4.0 review):
    // the fold names what it holds.
    const spotlight=endless ? [] : (ch.spotlight ?? ch.unlock).filter(family=>TOWERS[family]);
    const towersPart=spotlight.length ? (rules.length?', ':'과 ')+'먼저 써 볼 초소' : '';
    details.append(el('summary','',(rules.length?(rulesOf(s).deal?'숲 규칙과 동물별 공략':'겨울 규칙과 동물별 공략'):'동물별 공략')+towersPart),parts);body.append(details);
    for(const rule of rules) tip(rule.icon,rule.text);
    // v2.2: where the new road meets an older one (the Y): one stand there guards both.
    for(const m of brief.merges) tip('arrow',ROAD_SIDES[m.id]+' 길은 '+(m.front?'곳간 앞에서 ':'')+ROAD_SIDES[m.into]+' 길과 만나요. 만나는 곳을 지키면 두 길을 함께 막아요');
    // v2.1: an old boss that comes back mid-chapter, then the chapter's own boss, each with what it does.
    for(const b of [...brief.returning,...brief.finales]) {
      const own=b.last,line=el('div','ag-brief-boss'+(own?'':' back'));
      line.append(art(b.id),el('b','',[b.last?'마지막 웨이브':'웨이브 '+b.wave,b.name,b.road].join(' · ')));
      // (keepTogether: no line of a boss's words starts with a lone '·', as '· 도토리를 먼저 주워요' did at 320 px.)
      if(b.gimmick) line.append(el('small','',keepTogether(b.gimmick)));
      if(own && b.tip) line.append(el('small','ag-brief-answer',keepTogether(b.tip)));
      part(line);
    }
    // v3.2.0 what every leader does to its wave and to itself (the roar and the last stand), once under the bosses' own rows.
    // 3.8.0: a master finale (2부's 수달 대장) has its own rule, not the last stand.
    if(brief.finales.length) tip(brief.finales[0].id,keepTogether(brief.finales.some(b=>ENEMIES[b.id]?.master) ? SPRING_TEXT.masterRule : LEADER_RULES.briefing()));
    // v2.1 colour tiers: an animal met in an earlier chapter comes back tougher, in colour, with a trait.
    if(brief.tiers.length) {
      head('색이 바뀌어 돌아온 친구');
      const tiers=list('ag-brief-tiers');
      for(const t of brief.tiers) {
        const line=el('div','ag-tier-row'),chip=el('b','ag-tier-chip',t.prefix);
        line.style.setProperty('--tier',t.color);
        line.append(chip,el('span','',t.names.join('·')),el('small','',t.note));
        tiers.append(line);
      }
    }
    if(brief.animals.length) {
      head('이렇게 막아요');
      const animals=list();
      // A tower's name in the list never breaks inside: '낙엽 덫' left '덫' alone on a line at 320 px (v2.1 review).
      for(const a of brief.animals) row(animals,a.id,a.name,a.good && el('span','good',a.good.replaceAll(' ','\u00a0')+' 추천'),
        a.bad && el('span','weak',a.bad),a.tip && el('span','',keepTogether(a.tip)));
    }
    // 3.4.0 모든 초소를 처음부터: every family can be built from stage 1, so this block names the stage's spotlight (the towers it used to
    // open, data/chapters.js) as the ones to try first; stage 1 then says the rest are open too (the count from the data).
    if(spotlight.length) {
      head('먼저 써 볼 초소');
      const towers=list('ag-brief-towers');
      for(const family of spotlight) {
        const t=TOWERS[family];
        row(towers,family,t.name,el('span','',keepTogether(t.desc ?? t.role)));
      }
      const rest=ch.unlock.filter(family=>TOWERS[family] && !spotlight.includes(family)).length;
      if(rest) towers.append(el('p','ag-brief-rest','나머지 '+rest+'종도 처음부터 지을 수 있어요 · 초소 설명에서 하나씩 볼 수 있어요'));
    }
    if(brief.skills.length) {
      head('대장 기술');
      const skills=list('ag-brief-skills');
      for(const k of brief.skills) {
        const words=el('span');words.append(el('kbd','',k.key),' '+keepTogether(k.text));
        row(skills,k.id,k.name,words);
      }
    }
    // v2.1 high ground opened in this chapter: the roads it watches and what it adds.
    if(brief.hills.length) {
      const between=brief.hills.map(h=>roadNames(h.between)).join(', ');
      // ('사거리 +35%' stays on one line: '+35%' was alone on the next one at 360 px.)
      // Stage 1 opens a hill (H4) while only the north road is open: it stands beside that road, not between two.
      const beside=brief.hills.every(h=>h.between.length<2);
      tip('hill','언덕 터'+(brief.hills.length>1?' 둘':'')+'('+between+' 길 '+(beside?'옆':'사이')+')에 세운 초소는 사거리\u00a0+'+hillRange+'%');
    }
    const confirm=goButton(review?'닫기':'확인하고 시작',review?pause:startChapter);
    confirm.dataset.initial='';panel.append(body,confirm);focus();
  }
  // 3.8.0 봄숲: a 2부 stage's advice (data/text.js SPRING_TEXT.advice): stage 1 names the crossing site by the north head, stage 2 the gift.
  function springAdvice(s,ch) {
    const line=SPRING_TEXT.advice[s.chapter];
    if(!line) return '';
    return s.chapter===1 ? line(CROSSING_PLOT[dealOf(s.run.seed,1).heads.N]) : s.chapter===2 ? line(ch.gift ?? 0) : line(s);
  }
  function lost(s) {
    const bear=lossReason==='boss';
    const who=bear ? enemyName('bear',s,'곰') : '';
    open('lost',bear?who+(batchim(who)?'이':'가')+' 곳간에 닿았어요':'곳간이 비었어요');
    panel.prepend(art(bear?'bear':'barn'));
    const six=!!v6Of(s),starred=api.finishStars?.(panel,six) ?? 0;
    if(six) api.adviseSwap?.(leaks,s);
    // 6.0.0 a new run says what emptied the barn, by the points it took, and one tip for how it was lost (ui/loss.js).
    panel.append(el('p',six ? 'ag-loss-tip' : '',six && leaks.size ? keepTogether(lossTip(leaks,s)) : '괜찮아요, 다시 지켜 봐요!'));
    const endless=s.mode==='endless';
    if(endless) {
      // 3.6.0: the run in numbers (endlessRows), a grid of the stage result's cells a size smaller, under the cheer and above the losses.
      const grid=el('div','ag-stats ag-endless-stats');
      for(const row of endlessRows(s,{prev:api.endlessRecord?.()?.prev ?? 0,stored:storedBest(s,records())})) statPair(grid,row.key,row.value,row.tag,row.note);
      panel.append(grid,button('기록 자랑하기',share));
    }
    if(leaks.size && six) {
      const advice=el('section','ag-loss-advice');
      advice.append(el('h3','',LOSS_TEXT.head));
      for(const r of lossRows(leaks,s)) {
        const row=el('div','ag-loss-row');
        row.append(art(r.id),el('b','',r.title),el('span','',keepTogether(r.line)));
        advice.append(row);
      }
      panel.append(advice);
      // feel
      for(const line of lossLines(leaks,s)) panel.append(el('p','ag-loss-tip',keepTogether(line)));
    } else if(leaks.size) {
      const top=[...leaks].map(([id,r])=>[id,r.count]).sort((a,b)=>b[1]-a[1]).slice(0,3);
      const advice=el('section','ag-loss-advice');
      advice.append(el('h3','','이번에 놓친 친구'));
      for(const [id,count] of top) {
        const enemy=ENEMIES[id],row=el('div','ag-loss-row');
        row.append(art(id),el('b','',tierName(id,strengthOf(s))+' · '+count+'마리'),el('span','',counterLine(id,s)));
        advice.append(row);
      }
      panel.append(advice);
    }
    const restart=()=>command({type:'retry',from:'chapter'});
    const retryWave=goButton('이번 웨이브 다시',()=>command({type:'retry',from:'wave'}));
    // v2.1: the n-th retry of the same wave brings n times the supply (retryGiftSteps at most), as restore() pays
    // it; the wave checkpoint counts the retries so far.
    const retried=Math.min(WAVE.retryGiftSteps ?? 1,(api.checkpoints?.()?.wave?.retried ?? 0)+1);
    const gift=(WAVE.retryGift ? retryGiftFor(v6Of(s),s) : 0)*retried;
    if(!endless) retryWave.append(el('small','',gift?'곳간을 절반까지 채우고 도토리 '+number(gift)+'개도 드려요':'곳간을 절반까지 채워 드려요'));
    const afresh=button(endless?'처음부터 다시':'이 스테이지 처음부터',endless?()=>{
        open('restartEndless','끝없는 숲을 처음부터 다시 할까요?');
        panel.append(el('p','','웨이브 1부터 다시 시작해요.'),goButton('돌아가기',()=>lost(s)),
          button('처음부터 다시',restart,'ag-danger-btn'));
        focus();
      }:restart);
    if(six) afresh.append(el('small','',LOSS_TEXT.restart));
    panel.append(retryWave,afresh,button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));
    if(six && starred) panel.append(el('p','ag-star-result',LOSS_TEXT.stars(starred)));
    focus();
  }
  function share() {
    const r=runRecord(state(),settings.nick);
    menu({action:'share'});
    void shareRecord(r,toast).catch(()=>toast('기록 링크를 만들 수 없어요'));
  }
  // 3.8.0 봄숲: a 2부 clear reads its row's own words; a stage that gives gear (row.gear) shows it in place of the barn and keeps only its time; a run
  // that waited for the next update showed what came next until 4.0.0 (built to the last stage). Nothing unlocks and no total is kept.
  function result(s,final) {
    const spring=campaignOf(s)==='spring',row=spring ? rulesOf(s).data.CHAPTERS[s.chapter-1] : null,gear=!final && row?.gear;
    // 4.0.0 봄 잔치: 2부's finale has its own words (SPRING_TEXT.finale), and a run that opened the endless forest says so on the title once.
    const six=!!v6Of(s),ctx={final,detail:chapterDetail,mvp,goal:six ? api.formGoal?.() ?? null : null};
    open(final?'victory':'chapterClear',final && spring ? SPRING_TEXT.finale[0] : (six && resultTitle(s,ctx)) || '스테이지 '+s.chapter+' 클리어!',actTitleOf(s));
    if(final && spring && !endlessWasOpen) openedNotice=true;
    panel.prepend(art(final?'hero':gear || 'barn'));
    if (final) api.finishStars?.(panel);
    panel.append(el('p','ag-story',final?(spring ? SPRING_TEXT.finale[1] : STORY.finale.join(' ')):spring?row.clear:STORY.chapters[s.chapter-1].clear));
    if(gear) {const [label,name]=SPRING_TEXT.gear[gear].split(' · ');subhead(label);panel.append(el('p','ag-gain',name),el('small','',SPRING_TEXT.gearNext[gear]));}
    const grid=el('div','ag-stats');
    const first=firstSplitStage(s);
    const split=s.stats.chapterTimes[s.chapter-first];
    const detail=chapterDetail;
    const chapterStats=detail?.stats || s.stats.chapterStats;
    statPair(grid,final?'전체 시간':'걸린 시간',clock(final?s.t:detail?.time ?? split ?? s.t));
    if(gear) {panel.append(grid);springNext(s);return;}
    let tiles=[{key:'처치',value:number(final?s.stats.kills:chapterStats.kills)},{key:'놓친 친구',value:number(final?s.stats.leaks:chapterStats.leaks)}];
    let best=chapterStats.mvp?.family,damage=chapterStats.mvp?.dmgDealt || 0;
    if(final && mvp.best?.damage>damage && Object.hasOwn(TOWERS,mvp.best.family)) {
      best=mvp.best.family;damage=mvp.best.damage;
    }
    if(final) for(const tower of s.towers) {
      if(tower.dmgDealt>damage) {damage=tower.dmgDealt;best=tower.type;}
    }
    tiles.push({key:'가장 많이 도운 초소',value:best?TOWERS[best].name:'수비대장이 지켰어요'});
    if(final) tiles.push({key:'가장 긴 연속 처치',value:number(s.stats.bestCombo)+' 연속'});
    // feel: a new run's card remembers (ui/result.js).
    if(six) tiles=resultTiles(tiles,s,ctx);
    for(const t of tiles) statPair(grid,t.key,t.value,t.tag,t.note);
    panel.append(grid);
    const line=six ? resultLine(s,ctx) : '';
    if(line) panel.append(el('p','ag-result-line',line));
    if(final) {
      const splits=el('div','ag-splits');
      s.stats.chapterTimes.forEach((t,i)=>{
        const family=mvp.chapters[i+first]?.family;
        const winner=Object.hasOwn(TOWERS,family)?' · '+TOWERS[family].name:'';
        splits.append(el('span','','스테이지 '+(i+first)+' · '+clock(t)+winner));
      });
      panel.append(splits);
    }
    const picks=final?s.stats.picks:chapterStats.picks;
    // 3.2.0: what a late stage gave, in one line: the winter supply's card and the hero's newest look (hero-looks.js).
    // 3.9.0 솔숲: 1부's late stages only (rules.late); a 2부 stage past 8 is no late stage, and its gear has its own line.
    const gain=final ? '' : stageGain({late:rulesOf(s).late && isLate(s.chapter),picks:chapterStats.picks,names:new Map(ALL_CARDS.map(p=>[p.id,p.name])),hero:detail?.hero});
    if(gain) {subhead('이번에 얻은 것');panel.append(el('p','ag-gain',gain));}
    if(picks.length) {
      const tally=new Map();
      for(const id of picks) tally.set(id,(tally.get(id)||0)+1);
      subhead('고른 카드');
      panel.append(el('p','ag-picks',Array.from(tally,([id,n])=>(perkById.get(id)?.name || '도토리 주머니')+(n>1?' ×'+n:'')).join(' · ')));
    }
    if(s.run.assisted || s.run.practice) panel.append(el('small','','도움받은 기록이에요'));
    if(final) endlessButtons(endlessSave(),()=>result(s,true));
    else if(spring) {springNext(s);return;}
    else panel.append(goButton('다음 스테이지로',e=>{
      transitionClick={at:performance.now(),detail:e.detail,x:e.clientX,y:e.clientY};
      command({type:'nextChapter'});
    }));
    panel.append(button('기록 자랑하기',share));
    if(final) panel.append(button('축제 다시 보기',()=>{menu({action:'replayFinale'});festivalLeft=festivalSeconds;festival(s);}));
    if(final) panel.append(button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));
    focus();
  }
  // The end of a 2부 clear: the next stage. 4.0.0: 2부 is built to its last stage, so no run waits for an update here (the teaser is gone).
  function springNext(s) {
    panel.append(goButton('다음 스테이지로',e=>{
      transitionClick={at:performance.now(),detail:e.detail,x:e.clientX,y:e.clientY};
      command({type:'nextChapter'});
    }));
    panel.append(button('기록 자랑하기',share));
    focus();
  }
  function festival(s) {
    const spring=campaignOf(s)==='spring';
    open('festival',spring ? SPRING_TEXT.festival.title : '도토리 축제');
    // 4.0.0 봄 잔치: 2부's festival says three cards, FESTIVAL_CARD s each (festivalCard), the last by whether the endless forest was open when the
    // run started (endlessWasOpen).
    festivalShown=-1;
    if(spring) {panel.append(el('b','ag-festival-title',SPRING_TEXT.festival.title));festivalText=panel.appendChild(el('p','ag-festival-card',''));festivalCard();}
    else festivalText=null;
    panel.append(button('건너뛰기',()=>{festivalLeft=0;result(s,true);},'ag-secondary'));
    focus();
  }
  function festivalCard() {
    if(!festivalText) return;
    const i=Math.min(2,Math.floor((festivalSeconds-(festivalLeft ?? festivalSeconds))/FESTIVAL_CARD+1e-9));
    if(i===festivalShown) return;
    festivalShown=i;
    const f=SPRING_TEXT.festival;
    festivalText.textContent=i<2 ? f.cards[i] : endlessWasOpen ? f.open : f.opened;
  }
  function sync(s,dt=0) {
    if(titleData || paused || !s) return;
    if (s.run?.starReceipts?.length && (screen==='lost' || screen==='victory')) api.finishStars?.(panel);
    if(celebrationLeft>0 && (s.phase==='chapterClear' || s.suspended?.phase==='chapterClear')) {
      // 6.0.0 a leader bit the barn in the clear's own moment: the bite is seen first, then the banner (chapterClear hold).
      if(clearHold>0 && (clearHold-=dt)>0) return;
      celebrationLeft=Math.max(0,celebrationLeft-dt);
      if(celebrationLeft>0) {
        if(screen!=='celebration') {
          // feel: a leader that walked in: '아슬아슬했어요' and how little was missing, no fanfare.
          const ctx={final:false,detail:chapterDetail},close=v6Of(s) ? closeLine(s,ctx) : '';
          open('celebration',(close && resultTitle(s,ctx)) || '스테이지 '+s.chapter+' 클리어!');if(close) panel.append(el('p','ag-close-line',close));focus();
        }
        return;
      }
    }
    if(s.phase==='perk' && s.perks.offer) {
      if(screen!=='perk' || offerId!==s.perks.offer.id) perks(s);
    } else if(s.phase==='chapterIntro') {if(screen!=='intro') briefing(s);}
    else if(s.phase==='lost') {if(screen!=='lost' && screen!=='restartEndless') lost(s);}
    else if(s.phase==='victory') {
      if(screen==='replaceEndless') return;
      festivalLeft=Math.max(0,(festivalLeft ?? festivalSeconds)-dt);
      if(festivalLeft>0) {if(screen!=='festival') festival(s);else festivalCard();}
      else if(screen!=='victory') result(s,true);
    } else if(s.phase==='chapterClear') {
      if(screen!==s.phase) result(s,false);
    } else if(screen) close();
  }
  function key(e) {
    if(!screen) return;
    if(e.code==='Tab') {
      const items=panel.querySelectorAll(focusQuery),first=items[0],last=items[items.length-1];
      if(!first) {e.preventDefault();return;}
      if(e.shiftKey && (document.activeElement===first || document.activeElement===panel)) {e.preventDefault();last.focus();}
      else if(!e.shiftKey && document.activeElement===last) {e.preventDefault();first.focus();}
      return;
    }
    if(e.target.matches?.('input,select,textarea') && e.code!=='Escape') return;
    const briefed=screen==='intro' || screen==='brief';
    // The briefing and the tower guide scroll their body from the keyboard (their button holds the focus).
    const scroller={intro:'.ag-brief-body',brief:'.ag-brief-body',towers:'.ag-tg-body'}[screen];
    const scroll=scroller && {ArrowDown:1,ArrowUp:-1,PageDown:5,PageUp:-5}[e.code];
    if(scroll) {e.preventDefault();panel.querySelector(scroller).scrollBy(0,scroll*56);return;}
    if(e.repeat) {e.preventDefault();return;}
    // A focused button presses itself; anywhere else Enter and Space answer the briefing.
    if(briefed && ['Enter','NumpadEnter','Space'].includes(e.code) && !e.target.closest?.('button,summary')) {
      e.preventDefault();
      if(screen==='intro') startChapter();else pause();
      return;
    }
    if(screen==='perk') {
      const index=['Digit1','Digit2','Digit3'].indexOf(e.code),s=state();
      if(index>=0 && index<(s?.perks.offer?.cards.length||0)) {e.preventDefault();command({type:'pickPerk',offerId,index});return;}
      if(e.code==='KeyR' && (s.perks.rerolls>0 || s.perks.offer?.free)) {e.preventDefault();command({type:'reroll',offerId});return;}
    }
    // 초소 설명: H, P and Esc all close it; H also opens it from the pause menu.
    if(screen==='towers' && ['Escape','KeyP','KeyH'].includes(e.code)) {e.preventDefault();closeTowers();return;}
    if(screen==='pause' && e.code==='KeyH') {e.preventDefault();towers('pause');return;}
    if(e.code==='Escape' || e.code==='KeyP') {
      e.preventDefault();
      if(titleData) {title();return;}
      if(state()?.phase==='victory') return;
      if(screen==='restartEndless') lost(state());
      else if(paused && screen==='pause') menu({action:'resume'});
      else if(paused) pause();
      else if(!['lost','victory','chapterClear'].includes(screen)) menu({action:'pause'});
    }
  }
  return {
    sync,key,towerGuide:towers,blocked:()=>!!screen || !!titleData || paused,get screen(){return screen;},
    // 3.8.0 봄숲: the seconds of the clear's celebration left (ui/index.js holds the boots' toast for the share beat).
    get celebrating(){return celebrationLeft;},
    showTitle(data) {
      paused=false;titleData=data;
      if(openedNotice && data?.endless?.unlocked) {openedNotice=false;titleNotice=SPRING_TEXT.endlessOpened;}
      overlay.classList.add('ag-cover');
      if(received) {const r=received;received=null;receivedCard(r);} else title();
    },
    updateTitle(data) {
      titleData=data;
      if(screen==='title' || screen==='replaceStory' || screen==='replaceEndless' || screen==='replaceSpring') title();
      else if(screen==='winter') winterStory();
    },
    presentTitleNotice(message) {
      if (screen!=='title' || overlay.hidden) return false;
      if (titleNotice!==message) panel.append(el('p','ag-story',message));
      titleNotice=message;
      return true;
    },
    hideTitle(run) {if(run) endlessWasOpen=!!run.endlessOpen;titleNotice=null;titleData=null;overlay.classList.remove('ag-cover');close();},
    setLogo(url) {logo=typeof url==='string'?url:'';if(screen==='title') panel.querySelector('.ag-brand').replaceWith(displayLogo());},
    setPaused(on) {if(!!on===paused || titleData) return;paused=!!on;if(paused) pause();else {close();sync(state());}},
    // bite: the points it took; left: a leader's share of health at the door (ui/loss.js reads both).
    // horde: it came in a horde (docs/V6.md section 12).
    recordLeak(id,bite=0,left=null,horde=false) {
      if(!ENEMIES[id]) return;
      const r=leaks.get(id) ?? {count:0,bite:0,left:null,horde:0};
      r.count++;if(horde) r.horde++;r.bite+=bite;if(left!=null) r.left=Math.max(r.left ?? 0,left);
      leaks.set(id,r);
    },
    recordLoss(reason) {lossReason=reason;},
    chapterStart() {chapterDetail=null;leaks.clear();lossReason=null;},
    // 3.8.0: a clear that gives gear (2부 stage 4) celebrates for 3 s, so the share beat plays out.
    chapterClear(e,hold=0) {clearHold=hold;chapterDetail=e;const s=state();celebrationLeft=campaignOf(s)==='spring' && rulesOf(s).data.CHAPTERS[s.chapter-1]?.gear ? 3 : 1.2;},
    reset() {chapterDetail=null;festivalLeft=null;celebrationLeft=clearHold=0;lossReason=null;leaks.clear();if(!titleData){paused=false;close();}}
  };
}
