import {art,button,el,flag,label,visible,number,big,meter,bar,keepTogether,keyHint} from './dom.js';
import {STAR_ICONS,changeShort,statName} from './stars.js';
import {FOOTPRINT,LUCK,STAR} from '../data/constants.js';
import {starBonus,symbolOf} from '../sim/luck.js';
import {isStarTrait,starLine,STAR_RESULT} from '../data/text.js';
import {roles,roleSpans,strongLine,THREAT_LONG,recommendedBuild} from './counters.js';
import {byRoad,hillRange,road} from './briefing.js';
import {coverWord} from './cover.js';
import {HORDE_TEXT} from '../data/text.js';
import {AWAKEN_NAME,awakenPromise} from '../data/abilities.js';
import {ENDLESS_MAP,plotFrom} from '../data/endless-forest.js';

const modes=['first','strong','close','last'];
// 6.0.0 feel: the crowd aim of a new run (data/v6/feel.js aim; sim/feel.js) stands first for the families whose shot bursts or jumps.
const CROWDS=new Set(['cannon','dandelion','shroom']);
const modesOf=(sim,info)=>sim?.v6?.feel?.aim && (CROWDS.has(info.family) || info.targetMode==='crowd') ? ['crowd',...modes] : modes;
// What the aim button of the slim row says.
const TARGET_SHORT={first:'앞선 적',strong:'센 적',close:'가까운 적',last:'뒤쪽 적',crowd:'몰린 곳'};
// Targeting ids stay; the words say what each one means (CONTRACT §20.13).
// D19 renames "last": it ranks by route distance, so it is the enemy furthest from the barn.
export const TARGETS={first:'곳간에 가까운 적',strong:'최대 체력이 높은 적',close:'초소에 가까운 적',last:'곳간에서 먼 적',crowd:'가장 몰린 곳'};
const TARGET_TIPS={first:'곳간에 가장 가까운 적부터 쏴요',strong:'최대 체력이 높은 적부터 쏴요',
  close:'초소에 가장 가까운 적부터 쏴요',last:'곳간까지 길이 가장 많이 남은 적부터 쏴요',crowd:'동물이 가장 많이 몰린 곳을 쏴요'};
const damageNames={phys:'물리',pierce:'관통',blast:'폭발',frost:'냉기',poison:'독',elec:'전기',beam:'햇살',spring:'튕김'};
// Fountains pulse around themselves (only the jet aims); leaf traps lie where animals come (v2.1).
// 3.4.0: the scarecrow's rattle is a pulse like the fountain's, so it has no target to choose either.
const aims=info=>info.dps>0 && !(info.family==='fountain' && info.branchId!=='jet') && info.family!=='trap' && info.family!=='scarecrow';
const round1=value=>Number(value.toFixed(1));
const finite=v=>typeof v==='number' && Number.isFinite(v);
export const mirrorAdvice=seconds=>'한 마리를 '+Number(seconds.toFixed(2))+'초 비추면 가장 세져요';
// 3.2.0: damage counts read in Korean units from 10,000 ('1분 예상 피해 1.2만'); acorn prices keep their own format.
const perMinute=rate=>big(Math.round(rate*60));
const shortRoads=lanes=>[...lanes].sort(byRoad).map(id=>road(id).short).join('·');
export function reachLine(placement) {
  if (!placement?.lanes.length) return '길에 안 닿아요';
  const {lanes,branches,shared,unique}=placement;
  const metres='약 '+Math.round(unique)+'m';
  if (lanes.length===1) return road(lanes[0]).short+'길 '+metres+(shared.length ? ' · 합류 포함' : '');
  const parts=[];
  if (branches.length && branches.length===lanes.length && shared.length===lanes.length)
    parts.push(shortRoads(lanes)+' 갈래·합류');
  else {
    if (branches.length) parts.push(shortRoads(branches)+' 갈래');
    if (shared.length) parts.push(shortRoads(shared)+' 합류');
  }
  parts.push(lanes.length+'개 길 · '+metres);
  return parts.join(' · ');
}
const HILL='언덕 터 · 사거리 +'+hillRange+'%';
// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는숲 모드에서는 숲모양 변형을 좀 주고 주기적으로 구멍 위치도"): a burrow that moves can leave a site
// reaching no open road. The tower there rests (쉬는 초소, sim towerInfo `idle`) and sells for every acorn it took while it does (제값에 팔기), so
// following the burrows costs nothing. Before anything is built, a site says so when the chosen card's Lv1 may rest there (buildOptions `rests`;
// 3.4.0 review: judged by the card's own reach, which leaves only short reaches on G5, not every site of RESTING).
export const IDLE={chip:'쉬는 초소',sell:'꾹 눌러 제값에 팔기 · ',line:'이 초소에 닿는 길이 지금은 닫혔어요 — 팔면 쓴 도토리를 모두 돌려받아요',
  site:'가끔 쉬는 자리 · 굴이 옮기면 길이 닿지 않을 수 있어요',
  // 3.8.0 봄숲: a 2부 site that rests on this stage's dealt board (쉬는 터, drawn grey) says so as the hero comes close.
  far:'이번엔 굴이 멀어요'};
// 3.4.0: a tower with every star a save holds (sim towerInfo `starMax`, STAR.saveMax) buys no more: its badge and button say 최고.
export const STAR_TOP='최고';
// The endless forest's site rows by id, for the wave a closed one opens at (the state's rows carry no `from`).
const ENDLESS_SITE=new Map(ENDLESS_MAP.plots.map(p=>[p.id,p]));
export const siteOpensAt=id=>{const p=ENDLESS_SITE.get(id);return p ? plotFrom(p) : null;};

// The sheet's one line of advice about the next purchase: the branch pick, the star roulette and the Lv5 roulette have their own,
// an upgrade says what is still missing. `due` is the price still to pay, `picking` that the level-4 branch is yet to be chosen.
function hintLine(money,info,{due,paying,starNext,picking}) {
  const short=()=>'도토리 '+number(due-money)+'개 더 필요해요';
  if(picking && money<due) return short();
  if(info.bigStar) return money>=info.starDue ? '' : '도토리 '+number(info.starDue-money)+'개 더 필요해요';
  if(starNext) return '대박이면 강화비를 돌려받아요'+(money>=info.starDue ? ' · 별 강화'+keyHint('U') : ' · 도토리 '+number(info.starDue-money)+'개 더');
  if(!paying) return '';
  if(info.level===4) return 'Lv5에 강화 룰렛이 돌아요'+(money<due ? ' · '+short() : '');
  let note=(money>=due ? '강화 버튼'+keyHint('U')+'을 눌러요' : '도토리 '+number(due-money)+'개 더 모아요')+' · '+info.paid+'/'+info.nextCost;
  if(info.nextPreview?.desc && !info.dps) note+=' · '+info.nextPreview.desc;
  return note;
}

function roleChips(node,family,source,branchId=source?.branchId) {
  const r=roles(family,source,branchId);
  node.replaceChildren(...roleSpans(r,true));
  const words=[r.strong.length && r.strong.map(t=>THREAT_LONG[t]).join('·')+'에 강해요',
    r.weak.length && r.weak.map(t=>THREAT_LONG[t]).join('·')+'에 약해요'].filter(Boolean).join(' / ');
  node.title=words;
  return words;
}

function attackRole(family,b) {
  if (b.id==='rapid') return '빠른 적과 하늘에 강해요';
  if (b.id==='hornet' || b.id==='lens' || b.id==='coil') return '한 마리에 강해요';
  if (b.id==='sniper' || b.id==='flip') return '갑옷에 강해요';
  if (b.id==='freeze') return '주변 적을 함께 얼려요';
  if (b.id==='jet' && b.targets===1) return '물줄기로 밀어내요';
  if (b.id==='queen' || b.beams>1 || b.chains>1 || b.targets>1)
    return '한 번에 최대 '+b.targets+'마리를 맞혀요';
  if (b.id==='mortar') return '멀리서 갑옷 무리를 맞혀요';
  // 3.4.0 review: both dandelion branches have splash and read the cannon's line, so nothing on the cards told 홀씨 그물's grounding apart.
  if (b.id==='fluff') return '하늘 무리에 '+b.hunt+'배, 크게 터져요';
  if (b.id==='seednet') return '나는 새를 땅에 떨어뜨려요';
  if (b.splash || family==='cannon') return '몰려 있는 적을 함께 맞혀요';
  return b.desc || b.role;
}
function waveEstimate(wave,rate) { return wave+' · 1분 예상 피해 '+perMinute(rate); }
function recentLine(info) {
  return '최근 1분 피해 '+big(info.recentDamage)+(info.recentSinceLoad?' · 불러온 뒤부터 집계해요':'');
}
function showRecord(info,stageTotals,runTotals) {
  label(stageTotals,'이번 스테이지 깎은 체력 '+big(info.chapterDamage)+' · 처치 '+(info.chapterKills==null?'기록 없음':number(info.chapterKills)));
  label(runTotals,'이번 판 전체 · 깎은 체력 '+big(info.dmgDealt)+' · 처치 '+number(info.kills));
  visible(runTotals,(Math.round(info.chapterDamage)!==Math.round(info.dmgDealt) || info.chapterKills!==info.kills));
}
// What the next star's own step is worth, in percent: the sim's own number in a new run (starGain), 4.0.0's in an older one.
const starPercent=info=>Math.round(((info.starGain ?? STAR.growth)-1)*100);
// 6.0.0 큰 별: one of its two cards on the full sheet.
function bigStarCard(c,choose) {
  const b=button('',choose,'ag-branch');
  b.setAttribute('aria-keyshortcuts',c.key==='A'?'Q':'E');b.dataset.branch=c.key;
  b.append(art(STAR_ICONS[c.star]),el('b','',statName(c.star)),el('small','ag-branch-desc',changeShort({...c,key:c.star})),el('span','ag-branch-price','도토리 '+number(c.cost)+'개'));
  return b;
}
function branchCard(c,choose,family,wave,advise=true) {
  const b=button('',choose,'ag-branch');
  b.setAttribute('aria-keyshortcuts',c.key==='A'?'Q':'E');
  b.dataset.branch=c.key;
  const chips=el('span','ag-branch-chips');
  // 3.4.0 review: a scarecrow's branch says what it keeps (its utility), not the rattle's chip damage.
  const damage=c.dps>0 && !c.guard;
  const target=c.splash?'반경 '+round1(c.splash)+'m':c.targets===0?'공격 없음':
    c.targets+'마리'+(c.shots>1 && c.targets===1?' · '+c.shots+'발':'');
  const traits=[damage && (c.air?'대공':'지상'),c.traps && '덫 '+c.traps+'개',damage && damageNames[c.dtype]].filter(Boolean);
  chips.append(el('span','',c.range?'거리 '+round1(c.range)+'m':'거리 없음'),el('span','',target),
    el('span','',traits.join(' · ')));
  let output=c.utility;
  if(damage) {
    output=waveEstimate(wave,c.expectedDps);
    if(finite(c.gainPerHundred)) output+=' · 도토리 100당 '+(c.gainPerHundred>0?'+':'')+perMinute(c.gainPerHundred);
  }
  const price=el('span','ag-branch-price','도토리 '+number(c.cost)+'개');
  // A branch can change the family's matchups (D1), so its card says what it is good against.
  const matchups=el('span','ag-roles ag-branch-roles');
  if(family) roleChips(matchups,family,c,c.id);
  b.append(art(c.id),el('b','',c.name),el('small','ag-branch-desc',keepTogether(damage?attackRole(family,c):c.desc)),chips,matchups,
    el('span','ag-branch-output',keepTogether(output)),price);
  // 3.1.5: the ability a ★5 star awakens in this branch, told before it is picked.
  if(c.awaken) b.append(el('span','ag-branch-awaken','★'+c.awaken.at+'에서 각성: '+c.awaken.name));
  // Both branches cost the same. The ribbon compares their forecasts.
  if(advise && c.recommended) b.append(el('span','ag-build-ribbon ag-branch-ribbon','추천'));
  return b;
}

// v2.2 star upgrades: a tower's results so far as chips ('공격 +40%', '돌려받기 1번'); the rolls still spinning stay hidden
// behind a '…' chip until their reel lands.
const traitNames=new Set(Object.keys(STAR_RESULT).filter(isStarTrait).map(key=>STAR_RESULT[key]));
function starChips(node,rolls,pending) {
  const shown=pending ? rolls.slice(0,Math.max(0,rolls.length-pending)) : rolls;
  const text=starLine(starBonus(shown),shown.filter(roll=>symbolOf(roll)==='refund').length);
  const key=text+'|'+pending;
  if(node._agKey===key) return;
  node._agKey=key;
  const parts=text ? text.split(' · ') : [], chips=[];
  for(let i=0;i<parts.length;i++) {
    // A family trait's name and effect share one chip.
    chips.push(traitNames.has(parts[i]) ? parts[i]+' · '+parts[++i] : parts[i]);
  }
  node.replaceChildren(...chips.map(text=>el('span','',text)));
  if(pending>0) node.append(el('span','ag-star-wait','…'));
  node.title=chips.length ? '별 강화: '+chips.join(', ') : '';
}

// 3.2.0 flow: on a short landscape screen the tray is a side panel at the left (style.css) and the camera carries the hero this many
// pixels to the right, to the middle of the ground between the panel's right edge and the skill pad's left edge (nothing with no panel).
export const trayShift=(panelRight,padLeft,width)=>Math.max(0,Math.round((panelRight+padLeft)/2-width/2));

export function traySite(s) {
  const active=s.plots.find(p=>p.id===s.hero.padPlotId);
  return active ?? s.plots.find(p=>!p.open && (s.hero.x-p.x)**2+(s.hero.z-p.z)**2<=FOOTPRINT.nearRadius**2);
}

// 6.0.0 feel: a press that began before the sheet came or changed, or lands this many ms after, was meant for what stood there before.
const SETTLE=250;
export function makeTray(root, getState, command, onBuildPreview, notify, stars=null, getSim=()=>null) {
  let awakenRow,awakenNow,awakenNext,plotId=null,towerId=null,options=[],info=null,mode='',hold=null,holdSource=null,branchId='',faceKey='',roleKey='';
  let previewKey=null;
  const heading=el('h2','ag-tray-title'), body=el('div','ag-tray-body');
  // Paid stars and lucky damage stars have separate badges.
  const headText=el('span'), starBadge=el('b','ag-starup-badge'), lucky=el('span','ag-lucky'), idleChip=el('b','ag-idle-chip',IDLE.chip);
  // 6.0.0 lastFamily: what the player built last; a new run's sheet, which recommends nothing, draws that card's reach at first.
  let selectedFamily=null,lastFamily=null;
  const moreBtn=button('자세히',()=>setLook(!look),'ag-tray-more');   // 6.0.0 feel: the second look
  visible(moreBtn,false);
  const swapHint=el('p','ag-swap-hint','다른 카드를 누르면 초소를 바꿀 수 있어요');
  const siteNote=el('p','ag-site-note',IDLE.site);
  idleChip.title=IDLE.line;
  visible(idleChip,false);
  heading.append(headText,idleChip,starBadge,lucky);
  root.dataset.widget='';
  root.setAttribute('aria-label','초소 관리');
  root.append(heading,body,moreBtn);
  let slots=[],portrait,details,stageTotals,runTotals,lanesLine,roleLine,starRow,preview,hint,compare,progress,branches,sellBtn,targetBtn,upgradeBtn;
  let buildRow=null,towerNodes=null;
  // 6.0.0 feel: in a fight the sheet of a new run is one slim row; `look` is the player's second look (the whole sheet), until he walks off.
  const low568=globalThis.matchMedia?.('(max-height:600px) and (orientation:portrait)') ?? {matches:false};
  let slim=false,look=false,slimRow=null,slimArt,slimLevel,slimUp,slimAim,slimPicks,slimFace='',slimStamp='',downAt=0,movedAt=-1e9;
  root.addEventListener('pointerdown',()=>{downAt=performance.now();},true);
  root.addEventListener('click',e=>{
    if(!getSim()?.v6 || !e.detail || (downAt-movedAt>SETTLE && downAt>=movedAt)) return;
    e.preventDefault();e.stopPropagation();
  },true);
  function setLook(on) {look=on;movedAt=performance.now();cancelSell();const s=getState(),sim=getSim();if(s && sim) refresh(s,sim);}
  function clearHold() {
    clearTimeout(hold);
    hold=holdSource=null;
    if(sellBtn) flag(sellBtn,'holding',false);
  }
  function cancelSell(source) {
    if(hold===null || (source!=null && source!==holdSource)) return;
    clearHold();
    if(currentPlot()?.towerId===towerId) command({type:'holdSell',plotId,on:false});
  }
  function currentPlot() {
    const s=getState();
    return s?.hero.padPlotId===plotId && ['build','countdown','wave','chapterClear'].includes(s.phase)
      && s.plots.find(p=>p.id===plotId);
  }
  function holdSell(source) {
    const p=currentPlot();
    if(!towerId || hold!==null || !info || !p || p.towerId!==towerId) return;
    const originalId=towerId,originalPlot=plotId;
    if(command({type:'holdSell',plotId,on:true})?.ok===false) return;
    holdSource=source;
    flag(sellBtn,'holding',true);
    hold=setTimeout(()=>{
      if(originalPlot!==plotId || currentPlot()?.towerId!==originalId) {cancelSell();return;}
      clearHold();
      command({type:'sell',plotId});
    },600);
  }
  function selectAt(index) {
    const o=options[index];
    if(!currentPlot() || (mode!=='build' && mode!=='swap') || !o) return;
    // Playtest 3.0.0 ("위치위에 올라가니까 자동으로 생성되네"): nothing builds by standing; tapping a card builds it.
    const empty=!currentPlot().towerId;
    const result=command(empty ? {type:'build',plotId,family:o.family,swappable:true} : {type:'select',plotId,family:o.family});
    if(result?.ok) {lastFamily=o.family;onBuildPreview?.(plotId,o.range,o.family);return;}
    if(empty && result?.reason==='money') {
      command({type:'select',plotId,family:o.family});
      notify?.('도토리 '+number(o.cost-getState().money)+'개 더 필요해요');
    }
  }
  function branch(key) {
    const big=info?.bigStar?.find(c=>c.key===key),choice=big ?? info?.branchChoice?.find(c=>c.key===key);
    if(currentPlot()?.towerId!==towerId || !choice) return;
    if(big) {
      const missing=info.starDue-getState().money;
      if(missing>0) notify?.('도토리 '+number(missing)+'개 더 필요해요');else command({type:'branch',plotId,branch:key});
      return;
    }
    previewKey=key;
    // 3.4.0: the family, level and branch let the view draw a scarecrow's guard and chime ring beside its reach.
    onBuildPreview?.(plotId,choice.range,info.family,4,key);
    const missing=info.due-getState().money;
    if(missing>0) notify?.('도토리 '+number(missing)+'개 더 필요해요');
    else command({type:'branch',plotId,branch:key});
  }
  function cycle() {
    if(!info || !aims(info) || currentPlot()?.towerId!==towerId) return;
    const live=getState().towers.find(t=>t.id===towerId);
    if(!live) return;
    const list=modesOf(getSim(),info),next=list[(list.indexOf(live.targetMode)+1)%list.length];
    if(command({type:'targetMode',plotId,mode:next})?.ok===true) notify?.(TARGETS[next]+' · '+TARGET_TIPS[next]);
  }
  function close() {
    if(mode) {
      onBuildPreview?.(null,0);
      flag(root,'open',false);
      root.inert=true;
      cancelSell();
    }
    plotId=towerId=info=null; mode=''; slim=look=false;
    shape();
  }
  function buildList() {
    const row=el('div','ag-build-list');
    function previewOption(index) {
      if(options[index]) onBuildPreview?.(plotId,options[index].range,options[index].family);
    }
    const restoreReach=()=>previewOption(options.findIndex(o=>o.family===selectedFamily));
    // 3.4.0 review: a mouse wheel scrolls the cards sideways while the list is wider than the sheet (nine cards on a narrow desktop window),
    // and hands the wheel back to the page at either end.
    row.addEventListener('wheel',e=>{
      const delta=Math.abs(e.deltaY)>Math.abs(e.deltaX) ? e.deltaY : 0, room=row.scrollWidth-row.clientWidth;
      if(!delta || room<=0 || (delta<0 ? row.scrollLeft<=0 : row.scrollLeft>=room-1)) return;
      row.scrollLeft+=delta;
      e.preventDefault();
    },{passive:false});
    row.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch') return;
      const card=document.elementFromPoint(e.clientX,e.clientY)?.closest('.ag-build-card');
      if(card && row.contains(card)) previewOption(Number(card.dataset.slot));
      else restoreReach();
    });
    slots=options.map((o,index)=>{
      const b=button('',()=>selectAt(index),'ag-build-card');
      const ribbon=el('span','ag-build-ribbon','추천');
      const role=el('small','ag-role',keepTogether(o.role));
      b.append(ribbon,art(o.family),el('b','',o.name),role);
      b.dataset.slot=String(index);
      const showReach=()=>previewOption(index);
      for(const event of ['pointerenter','pointerdown','focus']) b.addEventListener(event,showReach);
      for(const event of ['pointerleave','pointercancel','blur']) b.addEventListener(event,restoreReach);
      const chips=el('span','ag-roles');
      const words=roleChips(chips,o.family,o);
      if(words) b.setAttribute('aria-description',words);
      const damage=el('small','ag-card-damage');
      const record=el('small','ag-card-record'), stage=el('span'), run=el('small','ag-run-total');
      record.append(stage,run);
      const price=el('span','ag-price');
      price.append(art('acorn'),el('b','',number(o.cost)));
      const why=el('small','ag-reason');
      const reach=el('small','ag-reach-warning','길에 안 닿아요');
      const lanes=el('small','ag-lanes');
      // v2.1 answers (sim options): this card answers a threat of the next wave that nobody answers yet.
      const need=el('small','ag-need','지금 필요');
      b.append(need,chips,damage,record,lanes,reach,price,why); row.append(b);
      b.setAttribute('aria-keyshortcuts',String(index+1));
      return {b,why,price,reach,ribbon,damage,record,stage,run,chips,lanes,need,role};
    });
    return row;
  }
  function towerPanel() {
    const summary=el('div','ag-tower-summary');
    portrait=el('span','ag-tower-portrait');
    details=el('div','ag-tower-stats');
    roleLine=el('span','ag-roles');
    starRow=el('span','ag-starups');
    awakenRow=el('span','ag-awaken');
    awakenNow=el('b'); awakenNext=el('small');
    awakenRow.append(awakenNow,awakenNext);
    stageTotals=el('span'); runTotals=el('small','ag-run-total');
    lanesLine=el('small','ag-lanes');
    details.append(el('b'),stageTotals,runTotals,lanesLine,roleLine,starRow,awakenRow);
    const next=el('div','ag-upgrade');
    preview=el('b'); hint=el('small');progress=meter();compare=el('small','ag-compare');
    next.append(preview,progress,hint,compare);summary.append(portrait,details,next);
    branches=el('div','ag-branches');
    const actions=el('div','ag-tower-actions');
    // v2: upgrades are bought with this button (or U); standing on the pad no longer spends acorns.
    upgradeBtn=button('',buyUpgrade,'ag-upgrade');
    upgradeBtn.setAttribute('aria-keyshortcuts','U');
    targetBtn=button('',cycle);
    targetBtn.setAttribute('aria-keyshortcuts','T');
    sellBtn=el('button','ag-sell');
    sellBtn.type='button';
    sellBtn.setAttribute('aria-keyshortcuts','X');
    const saleLabel=el('b');
    sellBtn.append(saleLabel);
    sellBtn.addEventListener('pointerdown',e=>{
      if(e.button!==0 || hold!==null) return;
      e.preventDefault();
      try {sellBtn.setPointerCapture(e.pointerId);} catch {}
      holdSell(e.pointerId);
    });
    const pointerEnd=e=>{if(holdSource===e.pointerId) cancelSell();};
    for(const event of ['pointercancel','pointerup','lostpointercapture']) sellBtn.addEventListener(event,pointerEnd);
    sellBtn.addEventListener('keydown',e=>{
      if(e.code!=='Space' && e.code!=='Enter') return;
      e.preventDefault();e.stopPropagation();if(!e.repeat) holdSell('button');
    });
    sellBtn.addEventListener('keyup',e=>{if(holdSource==='button') cancelSell();});
    sellBtn.addEventListener('blur',()=>{if(holdSource==='button') cancelSell();});
    actions.append(upgradeBtn,targetBtn,sellBtn);
    return [summary,branches,actions];
  }
  // The upgrade line shows its forecast gain or the range it buys.
  function upgradeText(info,next) {
    const remaining=Math.max(0,info.nextCost-info.paid);
    const nextDps=next?.expectedDps ?? info.nextPreview?.expectedDps;
    let gain='';
    if(info.expectedDps>0 && finite(nextDps)) {
      // dpsGain is a fraction of throughput (chains and beams count every target).
      const pct=Math.round((finite(next?.dpsGain) ? next.dpsGain : nextDps/info.expectedDps-1)*100);
      if(pct) gain=' · 1분 예상 피해 '+(pct>0?'+':'')+pct+'%';
    }
    if(!gain) {
      const reach=finite(next?.rangeGain) ? next.rangeGain : finite(next?.range) && finite(info.range) ? next.range-info.range : 0;
      if(reach>0.05) gain=' · 사거리 +'+round1(reach)+'m';
    }
    return '강화 '+number(remaining)+gain;
  }
  // "도토리 100당 1분 예상 피해 720 (새로 짓기 660)" (§20.12): D17 compares the upgrade's marginal
  // expected gain per acorn with a new Lv1 build on the same plot.
  function compareText(sim,info,next) {
    if(!(info.dps>0)) return '';
    const marginal=finite(next?.gainPerHundred) ? next.gainPerHundred : null;
    const own=marginal ?? (finite(next?.perHundred) ? next.perHundred : finite(info.perHundred) ? info.perHundred : null);
    if(own==null) return '';
    const fresh=sim.buildPerHundred(plotId,info.family);
    const text='도토리 100당 1분 예상 피해 '+perMinute(own)+(finite(fresh)?' (새로 짓기 '+perMinute(fresh)+')':'');
    return next ? '강화하면 '+text : text;
  }
  function refreshSheet(s,sim,p) {
    if(!p) {close();return;}
    if(!p.open) {
      if(mode!=='locked' || plotId!==p.id) {
        close();
        mode='locked'; plotId=p.id;
        flag(root,'open',true); root.inert=false;
        visible(starBadge,false); visible(lucky,false); visible(idleChip,false); flag(heading,'hill',false);
        // 3.4.0: an endless site opens with its clearing, at an endless wave (a story site with its stage).
        const from=s.mode==='endless' ? siteOpensAt(p.id) : null;
        label(headText,'터 예정지 · '+(from!=null ? from+'웨이브에' : p.chapter+'스테이지에')+' 열려요');
        body.replaceChildren();
      }
      return;
    }
    const wave=s.wave.next!=null?'다음 웨이브':'이번 웨이브';
    // Playtest 3.0.5 ("짓고 나왔다가 다시 근처로가면 정상이거든 짓자마자 그렇게 되도록해줘"): a fresh tower shows the same sheet as on a return.
    const nextMode=p.towerId==null?'build':'tower';
    const changed=mode!==nextMode || plotId!==p.id || towerId!==p.towerId;
    // 6.0.0 feel: whole where nothing runs (the opening, a retried wave that waits, a field at rest as he steps up); a fight folds it.
    if(sim.v6) {
      const fight=s.phase==='wave' || (s.phase==='countdown' && s.enemies.length>0), opened=plotId!==p.id, was=slim;
      if(opened) look=false;
      // (On a screen too low for both, the whole sheet lifts the skills onto the buttons above them: it opens folded there at any time.)
      const low=low568.matches;
      slim=!look && (fight || low || (slim && !opened && s.phase==='countdown'));
      if(opened || slim!==was) movedAt=performance.now();
      visible(moreBtn,(fight || low || look) && !(slim && nextMode==='tower'));
      label(moreBtn,look ? '접기' : '자세히');
    } else {slim=look=false;visible(moreBtn,false);}
    if(changed) {
      cancelSell();previewKey=null;onBuildPreview?.(null,0);body.scrollTop=0;
      faceKey=roleKey=branchId='';
      branches?.replaceChildren();
    }
    plotId=p.id; towerId=p.towerId; mode=nextMode;
    flag(root,'open',true);if(root.inert) root.inert=false;
    flag(heading,'hill',!!p.high);
    if(mode!=='tower') {
      info=mode==='swap' ? sim.towerInfo(towerId) : null;
      options=sim.buildOptions(plotId);
      if(!buildRow || slots.length!==options.length) buildRow=buildList();
      // 3.4.0: a site that rests in some layout of the endless forest says so before a tower goes up on it, above the cards (below them a phone's
      // sheet scrolls it out of sight).
      if(mode==='build' && body.firstChild!==siteNote) body.replaceChildren(siteNote,buildRow);
      if(changed) buildRow.scrollLeft=0;
      const advise=sim.guided!==false;
      const recommended=info || !advise ? null : recommendedBuild(options,s);
      const family=info?.family ?? p.selectedFamily ?? recommended ?? (options.some(o=>o.family===lastFamily) ? lastFamily : null);
      const selected=options.find(o=>o.family===family);
      visible(siteNote,mode==='build' && !!selected?.rests);
      if(selected?.rests) label(siteNote,s.mode==='story' && s.run?.campaign==='spring' ? IDLE.far : IDLE.site);
      if(changed || family!==selectedFamily) onBuildPreview?.(plotId,selected?.range ?? 0,selected?.family ?? null);
      selectedFamily=family;
      if(mode==='build') {
        visible(starBadge,false); visible(lucky,false); visible(idleChip,false);
        const guide=s.hero.soldHere ? '새로 세울 초소를 골라요' :
          selected?.shortfall ? '도토리가 모이면 카드를 눌러 지어요' : '초소 카드를 눌러 지어요';
        // 6.0.0 a new run: the roads this site covers stand in the heading, before any card.
        const roads=sim.v6 ? coverWord(sim.siteCover?.(plotId)) : null;
        label(headText,(roads==null ? guide : roads ? HORDE_TEXT.cover(roads) : HORDE_TEXT.noRoad)+(p.high ? ' · '+HILL : ''));
      }
      options.forEach((o,i)=>{
        const slot=slots[i];
        const pressed=String(o.family===family);
        if(slot.b.getAttribute('aria-pressed')!==pressed) slot.b.setAttribute('aria-pressed',pressed);
        if(o.family==='mirror') label(slot.role,mirrorAdvice(o.heatTime));
        label(slot.ribbon,info?'현재 초소':'추천');
        // 3.4.0 모든 초소를 처음부터 (owner: "처음부터 초소 제한없이 다 설치할수있게 해주고"): until the stage's first two towers stand, every
        // starter card (stage 1: sling and cannon, options() `starter`) wears 추천, not only the one the sheet picks, so a newcomer facing
        // nine cards sees both easy first towers marked.
        visible(slot.ribbon,info ? o.family===info.family : advise && (o.family===recommended || !!o.starter));
        if(changed && o.family===family) globalThis.requestAnimationFrame?.(()=>{
          if(mode==='tower' || plotId!==p.id || slot.b.hidden) return;
          const offset=slot.b.getBoundingClientRect().left-buildRow.getBoundingClientRect().left;
          const width=slot.b.offsetWidth, listWidth=buildRow.clientWidth;
          if(offset<0 || offset+width>listWidth) buildRow.scrollLeft+=offset-(listWidth-width)/2;
        });
        const built=info?.family===o.family;
        // 3.4.0 review: a guard's card says what it keeps (o.utility) instead of its rattle's chip damage.
        const output=built ? recentLine(info) : o.utility ?? waveEstimate(wave,o.expectedDps)+' · 도토리 100당 '+perMinute(o.perHundred);
        label(slot.damage,output);
        visible(slot.record,built);
        if (built) showRecord(info,slot.stage,slot.run);
        visible(slot.reach,o.covers===false);
        flag(slot.b,'short-reach',o.covers===false);
        const lanes=o.covers===false ? '' : reachLine(o.placement);
        label(slot.lanes,lanes);visible(slot.lanes,!!lanes);
        const needs=o.locked || !advise ? [] : o.answers ?? [];
        visible(slot.need,needs.length>0);
        const needWords=needs.length ? '다음 웨이브 대비 · '+strongLine(needs) : '';
        if(slot.need.title!==needWords) {slot.need.title=needWords;slot.need.setAttribute('aria-label',needWords);}
        const why=o.locked?'잠겨 있어요':!o.affordable?'도토리 '+number(o.shortfall)+'개 더':'';
        label(slot.why,why); visible(slot.why,!!why);
        const action=info ? o.family===family?'현재 초소':'초소 바꾸기' : '눌러서 짓기';
        const name=[o.name,action,'도토리 '+number(o.cost)+'개',output,why].filter(Boolean).join(' · ');
        if(slot.b.getAttribute('aria-label')!==name) slot.b.setAttribute('aria-label',name);
        flag(slot.b,'unavailable',!!why);
        label(slot.price.lastChild,number(o.cost));
      });
      if(mode==='build') return;
    }
    if(mode==='tower') info=sim.towerInfo(towerId);
    if(!info) {close();return;}
    if(slim) {refreshSlim(s,sim,changed);return;}
    towerNodes??=towerPanel();
    if(changed || body.firstChild!==towerNodes[0]) {
      body.replaceChildren(...towerNodes);
      if(mode==='swap') body.append(swapHint,buildRow);
    }
    const name=(info.branchName || info.name)+(info.pendingBranch ? ' → '+info.pendingBranch : '');
    label(headText,name+' · '+info.level+'단계');
    // Paid and lucky stars have separate badges.
    const upgrades=info.level===5 && Number.isFinite(info.starLevel), top=info.starMax!=null;
    visible(starBadge,upgrades);
    if(upgrades) {
      label(starBadge,'★'+info.starLevel+(top ? ' '+STAR_TOP : ''));
      starBadge.title='별 강화 '+info.starLevel+'회'+(top ? ' · 더 강화할 수 없어요' : '');
    }
    flag(starBadge,'top',top);
    // 3.4.0 review: the rest shows only on a tower that is forecast to deal nothing (the sim judges idle by its reach and a nominal body; a big
    // animal grazing that reach can still be hit), so the chip and 'roads closed' never stand beside a damage forecast.
    const resting=!!info.idle && !(info.expectedDps>0);
    visible(idleChip,resting);
    visible(lucky,info.stars>0);
    label(lucky,info.stars ? '행운 '+'★'.repeat(info.stars) : '');
    lucky.title=info.stars ? '행운 별 '+info.stars+'개 · 피해 +'+Math.round(100*LUCK.starDamage*info.stars)+'%' : '';
    const face=info.branchId || info.family;
    if(face!==faceKey) {portrait.replaceChildren(art(face));faceKey=face;}
    let utility=info.utility || '';
    if(info.family==='mirror') utility=[mirrorAdvice(info.heatTime),utility].filter(Boolean).join(' · ');
    label(details.firstChild,keepTogether([recentLine(info),utility].filter(Boolean).join(' · ')));
    showRecord(info,stageTotals,runTotals);
    const where=resting ? IDLE.line : [reachLine(info.placement),info.high && HILL].filter(Boolean).join(' · ');
    label(lanesLine,where);visible(lanesLine,!!where);
    flag(lanesLine,'hill',!!info.high);
    const roleStamp=info.family+'|'+info.branchId+'|'+(info.strong||'')+'|'+(info.weak||'');
    if(roleStamp!==roleKey) {
      roleKey=roleStamp;
      roleChips(roleLine,info.family,info);
    }
    const choice=info.branchChoice;
    const next=info.next && typeof info.next==='object' ? info.next : null;
    const starNext=info.level===5 && info.starCost!=null;
    let description='';
    const selected=choice?.find(c=>c.key===previewKey) ?? (sim.guided!==false ? choice?.find(c=>c.recommended) : null) ?? choice?.[0];
    if (selected) previewKey=selected.key;
    if(choice?.length) description=selected ? selected.name+' · '+selected.desc : '4단계 갈래를 골라요';
    else if(info.nextCost>0) description=upgradeText(info,next);
    // 3.4.0: a star grows what applySpin grows for the kind (the scarecrow, a 'guard' support, stands up sooner).
    else if(info.bigStar) description='큰 별 · 둘 중 하나를 골라요';
    else if(starNext) description='룰렛 · '+(info.kind!=='support' ? '공격력' : info.support==='guard' ? '일어나는 빠르기' : '젖음·감속 시간')+' +'+starPercent(info)+'%';
    else if(upgrades && top) description='별 '+info.starMax+'개 · '+STAR_TOP+'예요';
    label(preview,description);
    if(starRow) {
      starChips(starRow,info.starRolls ?? [],stars?.pending(towerId) ?? 0);
      visible(starRow,starRow.childElementCount>0);
    }
    // 3.1.5 awakening: the ability the tower has now (gold), and what the next star count unlocks.
    const aw=info.awaken, awakened=!!aw?.tier;
    visible(awakenRow,!!aw);
    if(aw) {
      const bought=info.level===5 ? info.starLevel : null;
      label(awakenNow,awakened ? AWAKEN_NAME[aw.tier]+' · '+aw.name : '');
      visible(awakenNow,awakened);
      // 6.0.0 a new run's woken tower says the next star's step without the name again, on a line of its own.
      const later=aw.next==null ? '' : sim.v6 && awakened ? '★'+aw.next+'에서 '+AWAKEN_NAME[aw.tier+1]+(bought!=null && bought<aw.next ? ' · 별 '+(aw.next-bought)+'번 더' : '') : awakenPromise(aw,bought);
      label(awakenNext,awakened ? (aw.next==null ? aw.text : aw.text+' · '+later)
        : (info.level===5 ? '' : '5단계 ') + awakenPromise(aw,bought));
      // combine: '별을 주면 합체!' while the card of this family waits for an awakened tower (sim/combine.js formHint).
      const hint=sim.formHint?.(info.id ?? towerId);
      if(hint) label(awakenNext,hint+' · '+awakenNext.textContent);
      awakenRow.title=awakened ? aw.text : aw.nextText;
      flag(awakenRow,'on',awakened);flag(details,'ag-woken',awakened && !!sim.v6);
    }
    const paying=!choice?.length && info.nextCost>0;
    visible(progress,paying);
    if(paying) bar(progress.firstChild,info.paid/info.nextCost);
    // v2: upgrades are bought with the button; the note says what is still missing.
    const due=Math.max(0,info.nextCost-info.paid);
    const note=hintLine(s.money,info,{due,paying,starNext,picking:!!choice?.length});
    label(hint,note); visible(hint,!!note);
    const versus=resting ? '' : compareText(sim,info,paying?next:null);
    // (keepTogether: at 740×360 this line broke inside '(새로 짓기 20)' and started a line with '· 밟을 때'.)
    label(compare,keepTogether(versus)); visible(compare,!!versus);
    const stars2=info.bigStar,stamp=choice?.length ? wave+JSON.stringify(choice) : stars2 ? JSON.stringify(stars2) : '';
    visible(branches,!!stamp);
    if(stamp!==branchId) {
      // A branch is picked: the sheet shows the new level from its top. On a 320×568 phone the cards sit below the
      // sheet's fold, so the pick was made scrolled down and left the new level's first lines above it (v2.1 review).
      if(branchId && !stamp) {body.scrollTop=0;previewKey=null;onBuildPreview?.(null,0);}
      branchId=stamp;
      branches.replaceChildren();
      for(const c of stars2 || []) branches.append(bigStarCard(c,()=>branch(c.key)));
      for(const c of choice || []) branches.append(branchCard(c,()=>branch(c.key),info.family,wave,sim.guided!==false));
    }
    for(const card of branches.children) {
      const pressed=String(card.dataset.branch===previewKey);
      if(card.getAttribute('aria-pressed')!==pressed) card.setAttribute('aria-pressed',pressed);
    }
    // Only towers that pick a target can change it: leaf traps and pulse fountains never aim.
    visible(targetBtn,aims(info));
    label(targetBtn,'겨냥 · '+(TARGETS[info.targetMode] || TARGETS.first));
    const tip=TARGET_TIPS[info.targetMode] || TARGET_TIPS.first;
    if(targetBtn.title!==tip) {targetBtn.title=tip;targetBtn.setAttribute('aria-description',tip);}
    label(sellBtn.firstChild,(resting ? IDLE.sell : '꾹 눌러 팔기 · ')+number(info.sellValue));
    flag(sellBtn,'full',resting);
    const cost=starNext ? info.starDue : due, capped=upgrades && top;
    visible(upgradeBtn,(info.level<5 || starNext || capped) && !stars2);
    label(upgradeBtn,capped ? STAR_TOP : '강화 · '+number(cost));
    flag(upgradeBtn,'star',starNext || capped);
    upgradeBtn.disabled=capped || s.money<cost;
  }
  // 6.0.0 feel: the slim row: what stands here (a tap opens the whole sheet), the next purchase with its price and what it gives, the aim.
  function slimPanel() {
    const row=el('div','ag-slim-row'),who=button('',()=>setLook(true),'ag-slim-look');
    slimArt=el('span','ag-tower-portrait');slimLevel=el('b');
    who.append(slimArt,slimLevel,el('i','ag-slim-chevron'));who.setAttribute('aria-label','초소 자세히 보기');
    slimUp=button('',buyUpgrade,'ag-upgrade ag-slim-up');slimUp.append(el('b'),el('small'));slimUp.setAttribute('aria-keyshortcuts','U');
    slimAim=button('',cycle,'ag-slim-aim');slimAim.append(el('small','','겨냥'),el('b'));slimAim.setAttribute('aria-keyshortcuts','T');
    slimPicks=el('span','ag-slim-picks');
    row.append(who,slimUp,slimPicks,slimAim);
    return row;
  }
  function slimGain(info) {
    const next=info.next && typeof info.next==='object' ? info.next : null, nextDps=next?.expectedDps ?? info.nextPreview?.expectedDps;
    if(info.level===5) {
      const aw=info.awaken;
      if(aw?.next!=null && info.starLevel+1>=aw.next) return '별을 주면 '+AWAKEN_NAME[(aw.tier || 0)+1]+'!';
      return (info.kind!=='support' ? '공격력' : info.support==='guard' ? '더 빨리 일어나요' : '효과 시간')+(info.support==='guard' ? '' : ' +'+starPercent(info)+'%');
    }
    if(info.expectedDps>0 && finite(nextDps)) {
      const pct=Math.round((finite(next?.dpsGain) ? next.dpsGain : nextDps/info.expectedDps-1)*100);
      if(pct>0) return '피해 +'+pct+'%';
    }
    const reach=finite(next?.rangeGain) ? next.rangeGain : finite(next?.range) && finite(info.range) ? next.range-info.range : 0;
    return reach>0.05 ? '사거리 +'+round1(reach)+'m' : info.level===4 ? '마지막 단계' : '';
  }
  function refreshSlim(s,sim,changed) {
    slimRow??=slimPanel();
    if(body.firstChild!==slimRow) {body.replaceChildren(slimRow);body.scrollTop=0;}
    const face=info.branchId || info.family;
    if(face!==slimFace) {slimArt.replaceChildren(art(face));slimFace=face;}
    label(slimLevel,info.level===5 && Number.isFinite(info.starLevel) && info.starLevel ? '★'+info.starLevel : info.level+'단계');
    const choice=info.branchChoice?.length ? info.branchChoice : info.bigStar ?? null, starNext=info.level===5 && info.starCost!=null, top=info.level===5 && !starNext;
    const cost=starNext ? info.starDue : Math.max(0,info.nextCost-info.paid), short=cost-s.money;
    flag(slimRow,'picking',!!choice);visible(slimUp,!choice);visible(slimPicks,!!choice);visible(slimAim,!choice && aims(info));
    if(choice) {
      previewKey=choice.find(c=>c.key===previewKey)?.key ?? choice[0].key;
      const stamp=info.family+choice.map(c=>(c.id ?? c.star+c.after)+c.cost).join();
      if(stamp!==slimStamp) {
        slimStamp=stamp;
        slimPicks.replaceChildren(...choice.map(c=>{
          const b=button('',()=>branch(c.key),'ag-slim-pick');b.dataset.branch=c.key;b.setAttribute('aria-keyshortcuts',c.key==='A'?'Q':'E');
          if(c.star) b.append(art(STAR_ICONS[c.star]),el('b','',statName(c.star)),el('small','',changeShort({...c,key:c.star})),el('i','',number(c.cost)));
          else b.append(art(c.id),el('b','',c.name),el('small','',keepTogether(c.dps>0 && !c.guard ? attackRole(info.family,c) : c.role || c.desc)),el('i','',number(c.cost)));
          return b;
        }));
      }
      for(const b of slimPicks.children) flag(b,'poor',short>0);
      return;
    }
    label(slimUp.firstChild,top ? STAR_TOP : (starNext ? '별 강화 · ' : '강화 · ')+number(cost));
    label(slimUp.lastChild,top ? '다 키웠어요' : slimGain(info)+(short>0 ? ' · '+number(short)+'개 더' : ''));
    flag(slimUp,'star',starNext || top);flag(slimUp,'wake',starNext && info.awaken?.next!=null && info.starLevel+1>=info.awaken.next);
    slimUp.disabled=top || short>0;
    label(slimAim.lastChild,TARGET_SHORT[info.targetMode] || TARGET_SHORT.first);
    const tip=TARGET_TIPS[info.targetMode] || TARGET_TIPS.first;
    if(slimAim.title!==tip) {slimAim.title=tip;slimAim.setAttribute('aria-description',tip);}
  }
  // What the sheet shows, as classes for style.css. They stand in for :has() rules (see ui/index.js relate()).
  function shape() {
    const tower=!!towerNodes && towerNodes[0].parentNode===body;
    flag(root,'ag-slim',slim);flag(root,'ag-slim-tower',slim && mode==='tower');flag(root,'ag-walks',!!getSim()?.v6);
    flag(root,'ag-has-summary',tower);
    flag(body,'ag-has-summary',tower);
    flag(body,'ag-has-branches',tower && !!branches && !branches.hidden);
    flag(body,'ag-has-builds',!!buildRow && buildRow.parentNode===body);
    if(root.parentElement) flag(root.parentElement,'ag-tray-open',root.classList.contains('open'));
  }
  function refresh(s,sim,p=traySite(s)) {
    refreshSheet(s,sim,p);
    shape();
  }
  function buyUpgrade() {
    if(currentPlot()?.towerId!==towerId || !info) return;
    if(info.branchChoice?.length || info.bigStar) branch(previewKey ?? 'A');
    else command({type:'upgrade',plotId});
  }
  root.inert=true;
  return {refresh,close,cancelSell,holdSell,selectAt,branch,cycle,buyUpgrade};
}
