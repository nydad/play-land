import {art,button,el,flag,label,visible,number,meter,bar,keepTogether} from './dom.js';
import {PAD,STAR} from '../data/constants.js';
import {TOWERS} from '../data/towers.js';
import {WAVES} from '../data/waves.js';
import {starGain,STAR_RESULT} from '../data/text.js';
import {roles,strongLine,weakLine,previewThreats,THREAT_LONG,THREAT_NAMES,recommendedBuild} from './counters.js';
import {byRoad,hillRange,road} from './briefing.js';

const modes=['first','strong','close','last'];
// Targeting ids stay; the words say what each one means (CONTRACT §20.13).
// D19 renames "last": it ranks by route distance, so it is the enemy furthest from the barn.
export const TARGETS={first:'곳간에 가까운 적',strong:'체력이 많은 적',close:'초소에 가까운 적',last:'곳간에서 먼 적'};
export const TARGET_TIPS={first:'곳간에 가장 가까운 적부터 쏴요',strong:'체력이 가장 많은 적부터 쏴요',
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
  const {lanes,branches,shared,best,length}=placement;
  const metres='약 '+Math.round(length)+'m', name=road(best).short;
  if (lanes.length===1) return name+'길 '+metres+(shared.length ? ' · 합류 포함' : '');
  const parts=[];
  if (branches.length && branches.length===lanes.length && shared.length===lanes.length)
    parts.push(shortRoads(lanes)+' 갈래·합류');
  else {
    if (branches.length) parts.push(shortRoads(branches)+' 갈래');
    if (shared.length) parts.push(shortRoads(shared)+' 합류');
  }
  parts.push('최장 '+name+' '+metres);
  return parts.join(' · ');
}
const HILL='언덕 터 · 사거리 +'+hillRange+'%';

function treeYield(level,key) {
  const f=TOWERS.tree, stats=level>=4 ? f.branches[key]?.levels[level-4] : f.levels[level-1];
  return stats?.yield ?? 0;
}
// "웨이브마다 +N · 본전 M웨이브" (§20.10): what this purchase adds per wave and how many
// waves repay it. The sim's numbers win; the data fallback ignores yield cards and chapter scale.
// source: { yieldPerWave (what this purchase adds), paybackWaves } from the sim, if it reports them.
export function treeLine(source,cost,fallbackIncome,wavesLeft=null) {
  const income=finite(source?.yieldPerWave) ? source.yieldPerWave : fallbackIncome;
  const head='웨이브마다 +'+number(Math.round(income));
  const reported=source && Object.hasOwn(source,'paybackWaves');
  const payback=finite(source?.paybackWaves) ? source.paybackWaves :
    !reported && income>0 && cost>0 ? cost/income : null;
  // D8: no payback (null) or more waves than the story has left means it cannot repay in this run.
  if((reported && payback==null) || (payback!=null && finite(wavesLeft) && payback>wavesLeft))
    return head+' · 이번 판 안에 본전 못 찾아요';
  return head+(payback!=null?' · 본전 '+number(Math.ceil(payback-1e-9))+'웨이브':'');
}
// Story waves still to start (the current one already paid its tree income).
function storyWavesLeft(s) {
  if(s.mode!=='story') return null;
  return Math.max(0,WAVES.reduce((n,w)=>n+w.length,0)-(s.wave.latest || 0));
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
    const added={yieldPerWave:c.yieldPerWave-(finite(base?.yieldPerWave)?base.yieldPerWave:0),paybackWaves:c.paybackWaves};
    const bonus=(c.utility||'').split(' · ').filter(part=>part.startsWith('보너스'));
    output=[treeLine(added,c.cost,0,base?.wavesLeft),...bonus].join(' · ');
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
function starChips(node,rolls,pending) {
  const shown=rolls.slice(0,Math.max(0,rolls.length-pending)),count={};
  for(const key of shown) count[key]=(count[key] ?? 0)+1;
  const chips=Object.keys(STAR_RESULT).filter(key=>count[key]).map(key=>key==='refund' ?
    STAR_RESULT.refund+' '+count.refund+'번' : starGain(key,count[key]*STAR.bonus[key]));
  const key=chips.join('|')+'|'+pending;
  if(node._agKey===key) return;
  node._agKey=key;
  node.replaceChildren(...chips.map(text=>el('span','',text)));
  if(pending>0) node.append(el('span','ag-star-wait','…'));
  node.title=chips.length ? '별 강화: '+chips.join(', ') : '';
}

// stars (v2.2): the star reels (ui/stars.js). Their panel reel sits over this sheet's title row; the sheet reports the
// tower it shows (shownTower) and keeps unlanded results out of its list (stars.pending).
export function makeTray(root, getState, command, reject, onBuildPreview, notify, stars=null) {
  let plotId=null,towerId=null,options=[],info=null,mode='',hold=null,holdSource=null,branchId='',faceKey='',roleKey='';
  const heading=el('h2','ag-tray-title'), body=el('div','ag-tray-body');
  // The title, a star upgrade badge (★2/5, Lv5 only) and the lucky stars (행운 ★★): two different stars, two looks.
  const headText=el('span'), starBadge=el('b','ag-starup-badge'), lucky=el('span','ag-lucky');
  let selectedFamily=null;
  const buildBtn=button('',()=>buildAt(options.findIndex(o=>o.family===selectedFamily)),'ag-build-confirm');
  heading.append(headText,starBadge,lucky,buildBtn);
  root.dataset.widget='';
  root.setAttribute('aria-label','초소 관리');
  root.append(heading,body);
  if(stars?.panel) root.append(stars.panel);
  let slots=[],portrait,details,roleLine,starRow,preview,hint,compare,progress,branches,sellBtn,targetBtn,upgradeBtn;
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
    if(hold!==null || !info || !p || p.towerId!==towerId) return;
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
  function buildAt(index) {
    const o=options[index],p=currentPlot();
    if(!o || !p || p.towerId!=null || o.misplaced) return;
    if(o.locked || o.limitReached || getState().money<o.cost) {
      reject(o.locked?'locked':o.limitReached?'limit':'money');
      return;
    }
    command({type:'build',plotId,family:o.family});
  }
  function branch(key) {
    const choice=info?.branchChoice?.find(c=>c.key===key);
    if(currentPlot()?.towerId===towerId && choice && !fullBranch(choice)) command({type:'branch',plotId,branch:key});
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
    body.replaceChildren();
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
      const b=button('',()=>{
        if(!currentPlot() || mode!=='build' || options[index].misplaced) return;
        selectedFamily=options[index].family;
        showSelection();
        previewOption(index);
      },'ag-build-card');
      const ribbon=el('span','ag-build-ribbon','추천');
      const role=el('small','ag-role',keepTogether(o.role));
      b.append(ribbon,art(o.family),el('b','',o.name),role);
      b.dataset.slot=String(index);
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
    body.append(row);
  }
  function showSelection() {
    const selected=options.find(o=>o.family===selectedFamily);
    label(headText,(selected?.name ?? '초소 짓기')+(currentPlot()?.high ? ' · '+HILL : ''));
    slots.forEach(({b},i)=>{
      const pressed=String(options[i].family===selectedFamily);
      if(b.getAttribute('aria-pressed')!==pressed) b.setAttribute('aria-pressed',pressed);
    });
    visible(buildBtn,!!selected);
    if(!selected) return;
    label(buildBtn,'짓기 · '+number(selected.cost));
    buildBtn.setAttribute('aria-label',selected.name+' 짓기 · 도토리 '+number(selected.cost)+'개');
    buildBtn.disabled=selected.locked || selected.limitReached || !selected.affordable;
  }
  function towerPanel() {
    body.replaceChildren();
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
    actions.append(upgradeBtn,targetBtn,sellBtn); body.append(summary,branches,actions);
    faceKey=branchId=roleKey='';
  }
  // The upgrade line: "강화 240 · 초당 피해 +56%" (§20.12), or the range/yield it buys.
  function upgradeText(info,next,tower,wavesLeft) {
    const remaining=Math.max(0,info.nextCost-info.paid);
    const nextDps=finite(next?.dps) ? next.dps : info.nextPreview?.dps;
    let gain='';
    if(info.family==='tree') {
      const level=tower?.level ?? info.level, key=tower?.branch;
      // next.yieldPerWave is the next level's whole income; the line shows what the upgrade adds.
      const added=finite(next?.yieldPerWave) && finite(info.yieldPerWave) ?
        {yieldPerWave:next.yieldPerWave-info.yieldPerWave,paybackWaves:next.paybackWaves} : null;
      gain=' · '+treeLine(added,info.nextCost,treeYield(level+1,key)-treeYield(level,key),info.wavesLeft ?? wavesLeft);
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
    const fresh=sim.buildOptions?.(plotId)?.find(o=>o.family===info.family)?.perHundred;
    const text='도토리 100당 초당 피해 '+per(Math.max(0,own))+(finite(fresh)?' (새로 짓기 '+per(fresh)+')':'')+(info.dpsNote?' · '+info.dpsNote:'');
    return next ? '강화하면 '+text : text;
  }
  function refresh(s,sim) {
    const p=s.plots.find(p=>p.id===s.hero.padPlotId);
    if(!p?.open) {close();return;}
    const nextMode=p.towerId==null?'build':'tower';
    const changed=mode!==nextMode || plotId!==p.id || towerId!==p.towerId;
    if(changed) {cancelSell();onBuildPreview?.(null,0);body.scrollTop=0;}
    plotId=p.id; towerId=p.towerId; mode=nextMode;
    visible(buildBtn,mode==='build');
    flag(root,'open',true);if(root.inert) root.inert=false;
    if(mode==='build') {
      info=null;options=sim.buildOptions(plotId);
      // v2.1 high ground: everything built here reaches HIGH_GROUND.range times as far.
      visible(starBadge,false);visible(lucky,false);
      flag(heading,'hill',!!p.high);
      if(changed || slots.length!==options.length) buildList();
      const recommended=recommendedBuild(options,s);
      if(changed || !options.some(o=>!o.misplaced && o.family===selectedFamily)) {
        const initial=options.find(o=>o.family===recommended) ?? options.find(o=>!o.misplaced && !o.locked && !o.limitReached);
        selectedFamily=initial?.family;
        if(initial) onBuildPreview?.(plotId,initial.range);
      }
      showSelection();
      options.forEach((o,i)=>{
        const slot=slots[i];
        if(o.family==='mirror') label(slot.role,mirrorAdvice(o.heatTime));
        visible(slot.ribbon,o.family===recommended);
        if(changed && o.family===recommended) {
          const row=slot.b.parentElement;
          const offset=slot.b.getBoundingClientRect().left-row.getBoundingClientRect().left;
          if(offset<0 || offset+slot.b.offsetWidth>row.clientWidth)
            row.scrollLeft+=offset-(row.clientWidth-slot.b.offsetWidth)/2;
        }
        // v2 orchards: an orchard plot offers only the tree card, a road plot never offers it.
        visible(slot.b,!o.misplaced);
        const tree=o.family==='tree';
        label(slot.income,tree?treeLine(o,o.cost,treeYield(1),storyWavesLeft(s)):'');visible(slot.income,tree);
        visible(slot.reach,o.covers===false);
        flag(slot.b,'short-reach',o.covers===false);
        const lanes=tree || o.covers===false ? '' : reachLine(o.placement);
        label(slot.lanes,lanes);visible(slot.lanes,!!lanes);
        const needs=o.locked || o.misplaced ? [] : o.answers ?? [];
        visible(slot.need,needs.length>0);
        const needWords=needs.length ? '지금 필요 · 다음 웨이브에 아직 아무도 못 막는 '+needs.map(t=>THREAT_NAMES[t] ?? t).join('·') : '';
        if(slot.need.title!==needWords) {slot.need.title=needWords;slot.need.setAttribute('aria-label',needWords);}
        const why=o.locked?'잠겨 있어요':o.limitReached?'더 못 세워요':!o.affordable?'도토리 '+number(Math.max(0,o.cost-s.money))+'개 더':'';
        label(slot.why,why); visible(slot.why,!!why);
        flag(slot.b,'unavailable',!!why);
        label(slot.price.lastChild,number(o.cost));
      });
      return;
    }
    info=sim.towerInfo(towerId);
    if(!info) {close();return;}
    if(changed) towerPanel();
    const name=(info.branchName || info.name)+(info.pendingBranch ? ' → '+info.pendingBranch : '');
    label(headText,name+' · '+info.level+'단계');
    // v2.2: star upgrades read ★n/5 on a badge of their own; lucky stars keep their gold '행운 ★'.
    const upgrades=info.level===5 && Number.isFinite(info.starLevel);
    visible(starBadge,upgrades);
    if(upgrades) {
      label(starBadge,'★'+info.starLevel+'/'+info.starMax);
      starBadge.title='별 강화 '+info.starLevel+'/'+info.starMax;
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
      utility=utility.replace(/웨이브마다 도토리 [\d.,]+/,'웨이브마다 도토리 '+number(Math.round(info.yieldPerWave)));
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
    // v2.2: after Lv5 come five star upgrades, each spinning a roulette, then the boost.
    const starNext=info.level===5 && info.starCost!=null;
    let description=info.boostable?'가속 버튼으로 10초씩 빨라져요':'최고 단계예요';
    if(choice?.length) description='갈래를 골라요';
    else if(info.nextCost>0) description=upgradeText(info,next,s.towers.find(t=>t.id===towerId),storyWavesLeft(s));
    else if(starNext) description='일반 70% · 초소 특성 27% · 세 칸 일치 대박 3%';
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
    if(starNext) note=starGain(STAR.traits[info.family],STAR.bonus[STAR.traits[info.family]])+
      (s.money>=info.starDue ? ' · 별 강화(U)' : ' · 도토리 '+number(info.starDue-s.money)+'개 더');
    if(info.boostable) note='가속 '+Math.ceil(info.overdrive)+'/'+PAD.boostCap+'초 · 1초에 도토리 '+info.boostCostPerSecond+'개';
    label(hint,note); visible(hint,!!note);
    const versus=compareText(sim,info,paying?next:null);
    // (keepTogether: at 740×360 this line broke inside '(새로 짓기 20)' and started a line with '· 밟을 때'.)
    label(compare,keepTogether(versus)); visible(compare,!!versus);
    const stamp=choice?.length ? JSON.stringify(choice) : '';
    visible(branches,!!stamp);
    if(stamp!==branchId) {
      // A branch is picked: the sheet shows the new level from its top. On a 320×568 phone the cards sit below the
      // sheet's fold, so the pick was made scrolled down and left the new level's first lines above it (v2.1 review).
      if(branchId && !stamp) body.scrollTop=0;
      branchId=stamp;
      branches.replaceChildren();
      for(const c of choice || []) branches.append(branchCard(c,()=>branch(c.key),info.family,info));
    }
    // Only towers that pick a target can change it: trees, leaf traps and pulse fountains never aim.
    visible(targetBtn,aims(info));
    label(targetBtn,'겨냥 · '+(TARGETS[info.targetMode] || TARGETS.first));
    const tip=TARGET_TIPS[info.targetMode] || TARGET_TIPS.first;
    if(targetBtn.title!==tip) {targetBtn.title=tip;targetBtn.setAttribute('aria-description',tip);}
    label(sellBtn.firstChild,'꾹 눌러 팔기 · '+number(info.sellValue));
    // The button pays the rest of the next level, or 10 s of Lv5 boost.
    // Still choosing only while the branch cards are up: a branch picked while short of acorns waits
    // at Lv3 for this button (it used to hide both the cards and the button).
    // A boost sells only what still fits under the cap (as the sim does), and only while it can run.
    // v2.2: at Lv5 the button buys the next star ("별 강화 ★3 · 500"), after ★5 the boost.
    const choosing=!!choice?.length, boost=info.level===5 && info.boostable;
    const seconds=boost ? Math.min(10,PAD.boostCap-info.overdrive) : 0;
    const cost=starNext ? info.starDue : boost ? Math.ceil(seconds*info.boostCostPerSecond) : due;
    visible(upgradeBtn,!choosing && (info.level<5 || starNext || boost));
    label(upgradeBtn,(starNext ? '별 강화 ★'+(info.starLevel+1)+' · ' : boost ? '가속 '+Math.ceil(seconds)+'초 · ' : '강화 · ')+number(cost));
    flag(upgradeBtn,'star',starNext);
    upgradeBtn.disabled=s.money<cost || (boost && (seconds<=1e-9 || !info.boostNow));
  }
  // The tower the open sheet shows, for the star reel (null while the sheet is closed or shows an empty plot).
  function shownTower() {
    return mode==='tower' && root.classList.contains('open') ? towerId : null;
  }
  function buyUpgrade() {
    if(currentPlot()?.towerId===towerId) command({type:'upgrade',plotId});
  }
  root.inert=true;
  return {refresh,close,cancelSell,holdSell,buildAt,branch,cycle,buyUpgrade,shownTower};
}
