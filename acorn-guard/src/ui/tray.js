import {art,button,decimal as formatDecimal,el,flag,label,visible,number,meter,bar,keepTogether} from './dom.js';
import {STAR} from '../data/constants.js';
import {starBonus,symbolOf} from '../sim/luck.js';
import {isStarTrait,starLine,STAR_RESULT} from '../data/text.js';
import {roles,strongLine,weakLine,THREAT_LONG,recommendedBuild} from './counters.js';
import {byRoad,hillRange,road} from './briefing.js';

const modes=['first','strong','close','last'];
// Targeting ids stay; the words say what each one means (CONTRACT §20.13).
// D19 renames "last": it ranks by route distance, so it is the enemy furthest from the barn.
export const TARGETS={first:'곳간에 가까운 적',strong:'최대 체력이 높은 적',close:'초소에 가까운 적',last:'곳간에서 먼 적'};
export const TARGET_TIPS={first:'곳간에 가장 가까운 적부터 쏴요',strong:'최대 체력이 높은 적부터 쏴요',
  close:'초소에 가장 가까운 적부터 쏴요',last:'곳간까지 길이 가장 많이 남은 적부터 쏴요'};
const damageNames={phys:'물리',pierce:'관통',blast:'폭발',frost:'냉기',poison:'독',elec:'전기',beam:'햇살',spring:'튕김'};
const fullBranch=c=>c.limit!=null && c.count>=c.limit;
// Fountains pulse around themselves (only the jet aims); trees deal no damage; leaf traps lie where animals come (v2.1).
const aims=info=>info.dps>0 && !(info.family==='fountain' && info.branchId!=='jet') && info.family!=='trap';
const decimal=value=>Number(value.toFixed(1));
const finite=v=>typeof v==='number' && Number.isFinite(v);
export const mirrorAdvice=seconds=>'한 적을 오래 비추면 점점 세져요 · 긴 곧은 길과 보스에 좋아요 · 최대 위력까지 '+Number(seconds.toFixed(2))+'초';
const per=v=>v>=10 ? String(Math.round(v)) : String(decimal(v));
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

const harvestNumber=formatDecimal(1);
export function treeLine(current,next,waves,wavesLeft=null) {
  const head='웨이브당 평균 수확 '+harvestNumber(current)+' → '+harvestNumber(next)+'개';
  if(waves==null) return head;
  return head+' · 본전까지 '+number(waves)+'웨이브'+
    (finite(wavesLeft) && waves>wavesLeft ? ' · 남은 '+wavesLeft+'웨이브 안에 본전을 못 찾아요' : '');
}
function roleChips(node,family,source,branchId=source?.branchId) {
  const r=roles(family,source,branchId);
  node.replaceChildren();
  if(r.strong.length) node.append(el('span','good',strongLine(r.strong)));
  if(r.weak.length) node.append(el('span','weak',weakLine(r.weak)));
  if(r.support) node.append(el('span','support',r.support));
  const words=[r.strong.length && r.strong.map(t=>THREAT_LONG[t]).join('·')+'에 강해요',
    r.weak.length && r.weak.map(t=>THREAT_LONG[t]).join('·')+'에 약해요'].filter(Boolean).join(' / ');
  node.title=words;
  return words;
}

function branchCard(c,choose,family,base) {
  const b=button('',choose,'ag-branch');
  b.setAttribute('aria-keyshortcuts',c.key==='A'?'Q':'E');
  b.disabled=fullBranch(c);
  b.dataset.branch=c.key;
  const chips=el('span','ag-branch-chips');
  const damage=c.dps>0;
  const target=c.splash?'반경 '+decimal(c.splash)+'m':c.targets===0?'공격 없음':
    c.targets+'마리'+(c.shots>1 && c.targets===1?' · '+c.shots+'발':'');
  const traits=[damage && (c.air?'대공':'지상'),c.traps && '덫 '+c.traps+'개',damage && damageNames[c.dtype]].filter(Boolean);
  chips.append(el('span','',c.range?'거리 '+decimal(c.range)+'m':'거리 없음'),el('span','',target),
    el('span','',traits.join(' · ') || '수확'));
  let output=c.utility;
  if(damage) {
    const perTarget=c.dpsNote?' ('+c.dpsNote+')':'';
    output='초당 '+c.dps+perTarget+' × '+(c.splash?'맞은 수':c.targets+'마리');
    if(c.targets>1) {
      // Chains lose power at each jump and split bees share their direct damage.
      output=Math.abs(c.dps*c.targets-c.dpsTotal)<0.11 ? output+' = '+c.dpsTotal :
        c.targets+'마리 합계 · 초당 '+c.dpsTotal+perTarget;
    }
    if(finite(c.gainPerHundred) && c.gainPerHundred>0) output+=' · 도토리 100당 +'+per(c.gainPerHundred);
  } else if(family==='tree' && finite(c.yieldPerWave)) {
    // Tree branches: what the branch adds per wave and how fast it repays (§20.10, D8).
    const bonus=(c.utility||'').split(' · ').filter(part=>part.startsWith('보너스'));
    output=[treeLine(base.yieldPerWave,c.yieldPerWave,c.paybackWaves,base.wavesLeft),...bonus].join(' · ');
  }
  const price=el('span','ag-branch-price','도토리 '+number(c.cost)+'개');
  if(c.limit!=null) price.append(el('strong','ag-branch-limit',c.count+'/'+c.limit+(b.disabled?' · 자리가 다 찼어요':'')));
  // A branch can change the family's matchups (D1), so its card says what it is good against.
  const matchups=el('span','ag-roles ag-branch-roles');
  if(family && family!=='tree') roleChips(matchups,family,c,c.id);
  b.append(art(c.id),el('b','',c.name),el('small','ag-branch-desc',keepTogether(c.desc)),chips,matchups,
    el('span','ag-branch-output',keepTogether(output)),price);
  // The branch that answers this chapter's coming threats on this tower's lanes (sim branchAdvice).
  if(c.recommended) b.append(el('span','ag-build-ribbon ag-branch-ribbon','추천'));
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

export function makeTray(root, getState, command, onBuildPreview, notify, stars=null) {
  let plotId=null,towerId=null,options=[],info=null,mode='',hold=null,holdSource=null,branchId='',faceKey='',roleKey='';
  let previewKey=null;
  const heading=el('h2','ag-tray-title'), body=el('div','ag-tray-body');
  // Paid stars and lucky damage stars have separate badges.
  const headText=el('span'), starBadge=el('b','ag-starup-badge'), lucky=el('span','ag-lucky');
  let selectedFamily=null;
  const swapUpgrade=button('',buyUpgrade,'ag-swap-upgrade');
  swapUpgrade.setAttribute('aria-keyshortcuts','U');
  heading.append(headText,starBadge,lucky,swapUpgrade);
  root.dataset.widget='';
  root.setAttribute('aria-label','초소 관리');
  root.append(heading,body);
  let slots=[],portrait,details,roleLine,starRow,preview,hint,compare,progress,branches,sellBtn,targetBtn,upgradeBtn;
  let buildRow=null,towerNodes=null;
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
    if(mode!=='tower' || hold!==null || !info || !p || p.towerId!==towerId) return;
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
    if(!currentPlot() || mode==='tower' || !o || o.misplaced) return;
    // Playtest 3.0.0 ("위치위에 올라가니까 자동으로 생성되네"): nothing builds by standing; tapping a card builds it.
    const empty=!currentPlot().towerId;
    const result=command({type:empty?'build':'select',plotId,family:o.family});
    if(result?.ok) {onBuildPreview?.(plotId,o.range);return;}
    if(empty && result?.reason==='money') {
      command({type:'select',plotId,family:o.family});
      notify?.('도토리 '+number(o.cost-getState().money)+'개 더 필요해요');
    }
  }
  function branch(key) {
    const choice=info?.branchChoice?.find(c=>c.key===key);
    if(currentPlot()?.towerId!==towerId || !choice || fullBranch(choice)) return;
    previewKey=key;
    onBuildPreview?.(plotId,choice.range);
    const missing=info.due-getState().money;
    if(missing>0) notify?.('도토리 '+number(missing)+'개 더 필요해요');
    else command({type:'branch',plotId,branch:key});
  }
  function cycle() {
    if(!info || !aims(info) || currentPlot()?.towerId!==towerId) return;
    const live=getState().towers.find(t=>t.id===towerId);
    if(!live) return;
    const next=modes[(modes.indexOf(live.targetMode)+1)%modes.length];
    if(command({type:'targetMode',plotId,mode:next})?.ok===true) notify?.(TARGETS[next]+' · '+TARGET_TIPS[next]);
  }
  function close() {
    if(mode) {
      onBuildPreview?.(null,0);
      flag(root,'open',false);
      root.inert=true;
      cancelSell();
    }
    plotId=towerId=info=null; mode='';
  }
  function buildList() {
    const row=el('div','ag-build-list');
    function previewOption(index) {
      if(options[index]) onBuildPreview?.(plotId,options[index].range);
    }
    const restoreReach=()=>previewOption(options.findIndex(o=>o.family===selectedFamily));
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
      flag(b,'tree',o.family==='tree');
      const showReach=()=>previewOption(index);
      for(const event of ['pointerenter','pointerdown','focus']) b.addEventListener(event,showReach);
      for(const event of ['pointerleave','pointercancel','blur']) b.addEventListener(event,restoreReach);
      const chips=el('span','ag-roles');
      const words=o.family==='tree' ? '' : roleChips(chips,o.family,o);
      if(words) b.setAttribute('aria-description',words);
      const income=el('small','ag-income');
      const price=el('span','ag-price');
      price.append(art('acorn'),el('b','',number(o.cost)));
      const why=el('small','ag-reason');
      const reach=el('small','ag-reach-warning','길에 안 닿아요');
      const lanes=el('small','ag-lanes');
      // v2.1 answers (sim options): this card answers a threat of the next wave that nobody answers yet.
      const need=el('small','ag-need','지금 필요');
      b.append(need,chips,income,lanes,reach,price,why); row.append(b);
      b.setAttribute('aria-keyshortcuts',String(index+1));
      return {b,why,price,reach,ribbon,income,chips,lanes,need,role};
    });
    return row;
  }
  function towerPanel() {
    const summary=el('div','ag-tower-summary');
    portrait=el('span','ag-tower-portrait');
    details=el('div','ag-tower-stats');
    roleLine=el('span','ag-roles');
    starRow=el('span','ag-starups');
    details.append(el('b'),el('span'),el('small','ag-lanes'),roleLine,starRow);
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
  // The upgrade line: "강화 240 · 초당 피해 +56%" (§20.12), or the range/yield it buys.
  function upgradeText(info,next) {
    const remaining=Math.max(0,info.nextCost-info.paid);
    const nextDps=finite(next?.dps) ? next.dps : info.nextPreview?.dps;
    let gain='';
    if(info.family==='tree') {
      gain=' · '+treeLine(info.yieldPerWave,next.yieldPerWave,next.paybackWaves,info.wavesLeft);
    } else if(info.dps>0 && (finite(next?.dpsGain) || nextDps>0)) {
      // dpsGain is a fraction of throughput (chains and beams count every target).
      const pct=Math.round((finite(next?.dpsGain) ? next.dpsGain : nextDps/info.dps-1)*100);
      if(pct>0) gain=' · 초당 피해 +'+pct+'%';
    }
    if(!gain) {
      const reach=finite(next?.rangeGain) ? next.rangeGain : finite(next?.range) && finite(info.range) ? next.range-info.range : 0;
      if(reach>0.05) gain=' · 사거리 +'+decimal(reach)+'m';
    }
    return '강화 '+number(remaining)+gain;
  }
  // "도토리 100당 초당 피해 12 (새로 짓기 11)" (§20.12): D17 compares the upgrade's marginal
  // ΔDPS per acorn with a new Lv1 build; mirrors and hives assume full heat or poison.
  function compareText(sim,info,next) {
    if(!(info.dps>0)) return '';
    const marginal=finite(next?.gainPerHundred) ? next.gainPerHundred : null;
    const own=marginal ?? (finite(next?.perHundred) ? next.perHundred : finite(info.perHundred) ? info.perHundred : null);
    if(own==null) return '';
    const fresh=sim.buildPerHundred(plotId,info.family);
    const text='도토리 100당 초당 피해 '+per(Math.max(0,own))+(finite(fresh)?' (새로 짓기 '+per(fresh)+')':'')+(info.dpsNote?' · '+info.dpsNote:'');
    return next ? '강화하면 '+text : text;
  }
  function refresh(s,sim) {
    const p=s.plots.find(p=>p.id===s.hero.padPlotId);
    if(!p?.open) {close();return;}
    const nextMode=p.towerId==null?'build':!p.orchard && s.hero.swapTowerId===p.towerId?'swap':'tower';
    const changed=mode!==nextMode || plotId!==p.id || towerId!==p.towerId;
    if(changed) {
      cancelSell();previewKey=null;onBuildPreview?.(null,0);body.scrollTop=0;
      faceKey=roleKey=branchId='';
      branches?.replaceChildren();
    }
    plotId=p.id; towerId=p.towerId; mode=nextMode;
    visible(swapUpgrade,mode==='swap');
    flag(root,'open',true);if(root.inert) root.inert=false;
    if(mode!=='tower') {
      info=mode==='swap' ? sim.towerInfo(towerId) : null;
      options=sim.buildOptions(plotId);
      // v2.1 high ground: everything built here reaches HIGH_GROUND.range times as far.
      visible(starBadge,false);visible(lucky,false);
      flag(heading,'hill',!!p.high);
      if(!buildRow || slots.length!==options.length) buildRow=buildList();
      if(body.firstChild!==buildRow) body.replaceChildren(buildRow);
      if(changed) buildRow.scrollLeft=0;
      const recommended=info ? null : recommendedBuild(options,s);
      const family=info?.family ?? p.selectedFamily ?? recommended;
      const selected=options.find(o=>o.family===family);
      if(changed || family!==selectedFamily) onBuildPreview?.(plotId,selected?.range ?? 0);
      selectedFamily=family;
      const guide=info ? '다른 카드를 고르면 초소를 바꿔요' : s.hero.soldHere ? '새로 세울 초소를 골라요' :
        selected?.shortfall ? '도토리가 모이면 카드를 눌러 지어요' :
        p.orchard ? '멈추면 도토리 나무를 심어요' : '빈 터 옆에 멈추면 초소가 생겨요';
      label(headText,guide+(p.high ? ' · '+HILL : ''));
      if(info) {
        label(swapUpgrade,'강화 · '+number(info.due));
        swapUpgrade.disabled=s.money<info.due;
      }
      options.forEach((o,i)=>{
        const slot=slots[i];
        const pressed=String(o.family===family);
        if(slot.b.getAttribute('aria-pressed')!==pressed) slot.b.setAttribute('aria-pressed',pressed);
        if(o.family==='mirror') label(slot.role,mirrorAdvice(o.heatTime));
        label(slot.ribbon,info?'현재 초소':'추천');
        visible(slot.ribbon,o.family===(info?.family ?? recommended));
        if(changed && o.family===family) globalThis.requestAnimationFrame?.(()=>{
          if(mode==='tower' || plotId!==p.id || slot.b.hidden) return;
          const offset=slot.b.getBoundingClientRect().left-buildRow.getBoundingClientRect().left;
          const width=slot.b.offsetWidth, listWidth=buildRow.clientWidth;
          if(offset<0 || offset+width>listWidth) buildRow.scrollLeft+=offset-(listWidth-width)/2;
        });
        // v2 orchards: an orchard plot offers only the tree card, a road plot never offers it.
        visible(slot.b,!o.misplaced);
        const tree=o.family==='tree';
        label(slot.income,tree?treeLine(0,o.yieldPerWave,o.paybackWaves,o.wavesLeft):'');visible(slot.income,tree);
        visible(slot.reach,o.covers===false);
        flag(slot.b,'short-reach',o.covers===false);
        const lanes=tree || o.covers===false ? '' : reachLine(o.placement);
        label(slot.lanes,lanes);visible(slot.lanes,!!lanes);
        const needs=o.locked || o.misplaced ? [] : o.answers ?? [];
        visible(slot.need,needs.length>0);
        const needWords=needs.length ? '다음 웨이브 대비 · '+strongLine(needs) : '';
        if(slot.need.title!==needWords) {slot.need.title=needWords;slot.need.setAttribute('aria-label',needWords);}
        const why=o.locked?'잠겨 있어요':o.limitReached?(tree?'나무는 한 그루만 심어요':'더 못 세워요'):!o.affordable?'도토리 '+number(o.shortfall)+'개 더':'';
        label(slot.why,why); visible(slot.why,!!why);
        const action=info ? o.family===family?'현재 초소':'초소 바꾸기' : '눌러서 짓기';
        const name=[o.name,action,'도토리 '+number(o.cost)+'개',why].filter(Boolean).join(' · ');
        if(slot.b.getAttribute('aria-label')!==name) slot.b.setAttribute('aria-label',name);
        flag(slot.b,'unavailable',!!why);
        label(slot.price.lastChild,number(o.cost));
      });
      return;
    }
    info=sim.towerInfo(towerId);
    if(!info) {close();return;}
    towerNodes??=towerPanel();
    if(body.firstChild!==towerNodes[0]) body.replaceChildren(...towerNodes);
    const name=(info.branchName || info.name)+(info.pendingBranch ? ' → '+info.pendingBranch : '');
    label(headText,name+' · '+info.level+'단계');
    // Paid and lucky stars have separate badges.
    const upgrades=info.level===5 && Number.isFinite(info.starLevel);
    visible(starBadge,upgrades);
    if(upgrades) {
      label(starBadge,'★'+info.starLevel);
      starBadge.title='별 강화 '+info.starLevel+'회';
    }
    visible(lucky,info.stars>0);
    label(lucky,info.stars ? '행운 '+'★'.repeat(info.stars) : '');
    lucky.title=info.stars ? '행운 별 '+info.stars+'개 · 피해 +'+15*info.stars+'%' : '';
    const face=info.branchId || info.family;
    if(face!==faceKey) {portrait.replaceChildren(art(face));faceKey=face;}
    const attack=info.dps>0?'초당 피해 '+(Math.round(info.dps*10)/10)+(info.dpsNote?' · '+info.dpsNote:''):'';
    // The sim's utility text names the raw data yield; the cards and the upgrade line use the
    // chapter-scaled yieldPerWave (§20.10, D8), so the panel says the same number.
    let utility=info.utility || '';
    if(info.family==='mirror') utility=[mirrorAdvice(info.heatTime),utility].filter(Boolean).join(' · ');
    if(info.family==='tree' && finite(info.yieldPerWave))
      utility=utility.replace(/웨이브마다 도토리 [\d.,]+/,'웨이브당 평균 수확 '+harvestNumber(info.yieldPerWave));
    label(details.firstChild,keepTogether([attack,utility].filter(Boolean).join(' · ')));
    label(details.children[1],'이번 판 피해 '+number(info.dmgDealt)+' · 처치 '+number(info.kills));
    const where=[info.family!=='tree' && reachLine(info.placement),info.high && HILL].filter(Boolean).join(' · ');
    label(details.children[2],where);visible(details.children[2],!!where);
    flag(details.children[2],'hill',!!info.high);
    const roleStamp=info.family+'|'+info.branchId+'|'+(info.strong||'')+'|'+(info.weak||'');
    if(roleStamp!==roleKey) {
      roleKey=roleStamp;
      if(info.family==='tree') {roleLine.replaceChildren();roleLine.title='';}
      else roleChips(roleLine,info.family,info);
      visible(roleLine,info.family!=='tree');
    }
    const choice=info.branchChoice;
    const next=info.next && typeof info.next==='object' ? info.next : null;
    // Only the tree runs out of star purchases.
    const starNext=info.level===5 && info.starCost!=null;
    let description='나무가 다 자랐어요';
    const selected=choice?.find(c=>c.key===previewKey && !fullBranch(c)) ?? choice?.find(c=>c.recommended && !fullBranch(c)) ?? choice?.find(c=>!fullBranch(c));
    if (selected) previewKey=selected.key;
    if(choice?.length) description=selected ? selected.name+' · '+selected.desc : '4단계 갈래를 골라요';
    else if(info.nextCost>0) description=upgradeText(info,next);
    else if(starNext) description=info.family==='tree' ? treeLine(info.yieldPerWave,info.nextStarYield,info.paybackWaves,info.wavesLeft) :
      '룰렛 · '+(info.kind==='support' ? '젖음·감속 시간' : '공격력')+' +'+Math.round((STAR.growth-1)*100)+'%';
    label(preview,description);
    if(starRow) {
      starChips(starRow,info.starRolls ?? [],stars?.pending(towerId) ?? 0);
      visible(starRow,starRow.childElementCount>0);
    }
    const paying=!choice?.length && info.nextCost>0;
    visible(progress,paying);
    if(paying) bar(progress.firstChild,info.paid/info.nextCost);
    // v2: upgrades are bought with the button; the note says what is still missing.
    const due=Math.max(0,info.nextCost-info.paid);
    let note=paying ? (s.money>=due ? '강화 버튼(U)을 눌러요' : '도토리 '+number(due-s.money)+'개 더 모아요') : '';
    if(paying) note+= ' · '+info.paid+'/'+info.nextCost;
    if(paying && info.nextPreview?.desc && !info.dps && info.family!=='tree') note+=' · '+info.nextPreview.desc;
    if(starNext) note=(info.family==='tree' ? '기본 수확량은 꼭 늘어요 · 황금 도토리는 수확마다 달라요' : '대박이면 강화비를 돌려받아요')+
      (s.money>=info.starDue ? ' · 별 강화(U)' : ' · 도토리 '+number(info.starDue-s.money)+'개 더');
    if(paying && info.level===4) note='Lv5에 강화 룰렛이 돌아요'+(s.money<due ? ' · 도토리 '+number(due-s.money)+'개 더 필요해요' : '');
    if(choice?.length && s.money<due) note='도토리 '+number(due-s.money)+'개 더 필요해요';
    label(hint,note); visible(hint,!!note);
    const versus=compareText(sim,info,paying?next:null);
    // (keepTogether: at 740×360 this line broke inside '(새로 짓기 20)' and started a line with '· 밟을 때'.)
    label(compare,keepTogether(versus)); visible(compare,!!versus);
    const stamp=choice?.length ? JSON.stringify(choice) : '';
    visible(branches,!!stamp);
    if(stamp!==branchId) {
      // A branch is picked: the sheet shows the new level from its top. On a 320×568 phone the cards sit below the
      // sheet's fold, so the pick was made scrolled down and left the new level's first lines above it (v2.1 review).
      if(branchId && !stamp) {body.scrollTop=0;previewKey=null;onBuildPreview?.(null,0);}
      branchId=stamp;
      branches.replaceChildren();
      for(const c of choice || []) branches.append(branchCard(c,()=>branch(c.key),info.family,info));
    }
    for(const card of branches.children) {
      const pressed=String(card.dataset.branch===previewKey);
      if(card.getAttribute('aria-pressed')!==pressed) card.setAttribute('aria-pressed',pressed);
    }
    // Only towers that pick a target can change it: trees, leaf traps and pulse fountains never aim.
    visible(targetBtn,aims(info));
    label(targetBtn,'겨냥 · '+(TARGETS[info.targetMode] || TARGETS.first));
    const tip=TARGET_TIPS[info.targetMode] || TARGET_TIPS.first;
    if(targetBtn.title!==tip) {targetBtn.title=tip;targetBtn.setAttribute('aria-description',tip);}
    label(sellBtn.firstChild,'꾹 눌러 팔기 · '+number(info.sellValue));
    const cost=starNext ? info.starDue : due;
    visible(upgradeBtn,info.level<5 || starNext);
    label(upgradeBtn,'강화 · '+number(cost));
    flag(upgradeBtn,'star',starNext);
    upgradeBtn.disabled=s.money<cost;
  }
  function buyUpgrade() {
    if(currentPlot()?.towerId!==towerId || !info) return;
    if(info.branchChoice?.length) branch(previewKey);
    else command({type:'upgrade',plotId});
  }
  root.inert=true;
  return {refresh,close,cancelSell,holdSell,selectAt,branch,cycle,buyUpgrade};
}
