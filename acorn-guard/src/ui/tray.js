import {art,button,el,flag,label,visible,number,meter,bar} from './dom.js';
import {TOWERS} from '../data/towers.js';
import {WAVES} from '../data/waves.js';
import {roles,strongLine,weakLine,previewThreats,THREAT_LONG,recommendedBuild} from './counters.js';
import {createRoulette} from './roulette.js';
import {TRAIT_BY_ID} from '../data/tower-traits.js';

const modes=['first','strong','close','last'];
// Targeting ids stay; the words say what each one means (CONTRACT §20.13).
// D19 renames "last": it ranks by route distance, so it is the enemy furthest from the barn.
export const TARGETS={first:'곳간 앞 적',strong:'체력 큰 적',close:'초소 곁 적',last:'곳간에서 먼 적'};
export const TARGET_TIPS={first:'곳간에 가장 가까운 적부터 쏴요',strong:'체력이 가장 큰 적부터 쏴요',
  close:'초소에 가장 가까운 적부터 쏴요',last:'곳간까지 길이 가장 많이 남은 적부터 쏴요'};
const damageNames={phys:'물리',pierce:'관통',blast:'폭발',frost:'냉기',poison:'독',elec:'전기',beam:'햇살'};
const fullBranch=c=>c.limit!=null && c.count>=c.limit;
// Fountains pulse around themselves (only the jet aims); trees and plain lanterns deal no damage.
const aims=info=>info.dps>0 && !(info.family==='fountain' && info.branchId!=='jet');
const decimal=value=>Number(value.toFixed(1));
const finite=v=>typeof v==='number' && Number.isFinite(v);
const per=v=>v>=10 ? String(Math.round(v)) : String(decimal(v));

function treeYield(level,key) {
  const f=TOWERS.tree, stats=level>=4 ? f.branches[key]?.levels[Math.min(level,5)-4] : f.levels[level-1];
  return Math.round((stats?.yield ?? 0)*(1+0.06*Math.max(0,level-5)));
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
  const words=[r.strong.length && '잘 잡는 적: '+r.strong.map(t=>THREAT_LONG[t]).join(', '),
    r.weak.length && '못 잡는 적: '+r.weak.map(t=>THREAT_LONG[t]).join(', ')].filter(Boolean).join(' / ');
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
  const traits=[damage && (c.air?'대공':'지상'),c.detect && '탐지',damage && damageNames[c.dtype]].filter(Boolean);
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
  b.append(art(c.id),el('b','',c.name),el('small','ag-branch-desc',c.desc),chips,matchups,el('span','ag-branch-output',output),price);
  // The branch that answers this chapter's coming threats on this tower's lanes (sim branchAdvice).
  if(c.recommended) b.append(el('span','ag-build-ribbon ag-branch-ribbon','추천'));
  return b;
}

export function makeTray(root, getState, command, reject, onBuildPreview, notify, rouletteOptions={}) {
  let plotId=null,towerId=null,options=[],info=null,mode='',hold=null,holdSource=null,branchId='',faceKey='',roleKey='';
  const heading=el('h2','ag-tray-title'), body=el('div','ag-tray-body');
  root.dataset.widget='';
  root.setAttribute('aria-label','초소 관리');
  root.append(heading,body);
  const offerHost=el('div');
  const roulette=createRoulette(root,{...rouletteOptions,offerHost,onPick});
  let slots=[],portrait,details,roleLine,traitLine,preview,hint,compare,progress,branches,sellBtn,targetBtn,upgradeBtn;
  let traitKey='';
  // v3: sites are entered by walking up to them, so the panel waits for the hero to slow down beside one
  // (or to stay in reach for a moment) and never flashes while he runs along a row of posts.
  let reachPlot=null,reachSince=0,shownPlot=null;
  function plotInHand(s) {
    const id=s?.hero.padPlotId ?? null;
    if(id==null) {reachPlot=shownPlot=null;return null;}
    if(id!==reachPlot) {reachPlot=id;reachSince=performance.now();}
    if(shownPlot!==id && (!(s.hero.speed>2.8) || performance.now()-reachSince>650)) shownPlot=id;
    return shownPlot===id ? id : null;
  }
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
  function currentTower() {
    if(!info || currentPlot()?.towerId!==towerId) return null;
    return getState().towers.find(t=>t.id===towerId);
  }
  function onPick(offerId,traitId) {
    const tower=currentTower();
    if(!tower?.traitOffer || tower.traitOffer.offerId!==offerId) {reject('noOffer');return false;}
    return command({type:'pickTrait',plotId,towerId,offerId,traitId}) ?? false;
  }
  // What the level bought, as "초당 피해 12 → 25": the panel's own numbers before and after the upgrade.
  function statChange(before,after) {
    if(!before || !after || before.towerId!==after.towerId) return null;
    const one=v=>v>=100 ? number(Math.round(v)) : String(decimal(v));
    if(after.dps>0 && before.dps>0 && after.dps!==before.dps) return {label:'초당 피해',from:one(before.dps),to:one(after.dps)};
    if(after.family==='tree' && finite(after.yieldPerWave) && finite(before.yieldPerWave) && after.yieldPerWave!==before.yieldPerWave)
      return {label:'웨이브마다 도토리',from:one(before.yieldPerWave),to:one(after.yieldPerWave)};
    if(finite(after.range) && finite(before.range) && after.range-before.range>0.05)
      return {label:'사거리',from:decimal(before.range)+'m',to:decimal(after.range)+'m'};
    return null;
  }
  function playUpgradeRoll(event,sim) {
    const s=getState();
    const skipped=()=>{if(event.deferred) rouletteOptions.onReveal?.(event);return Promise.resolve();};
    // The wheel turns at roulette points only; a plain upgrade just celebrates on the post.
    if(!event.point || s?.hero.padPlotId!==event.plotId) return skipped();
    const before=info && towerId===event.towerId ? {...info,towerId} : null;
    if(sim) refresh(s,sim);
    if(towerId!==event.towerId || !currentTower()) return skipped();
    return roulette.play(event,info,{stat:statChange(before,{...info,towerId})});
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
    if(!o || !p || p.towerId!=null) return;
    if(o.locked || o.limitReached || getState().money<o.cost) {
      reject(o.locked?'locked':o.limitReached?'limit':'money');
      return;
    }
    command({type:'build',plotId,family:o.family});
  }
  function branch(key) {
    const choice=info?.branchChoice?.find(c=>c.key===key);
    const tower=currentTower();
    if(tower && !tower.traitOffer && tower.level===info.level && choice && !fullBranch(choice))
      command({type:'branch',plotId,branch:key,towerId,expectedLevel:info.level});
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
      roulette.hide();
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
      const base=TOWERS[options[index].family].levels[0];
      onBuildPreview?.(plotId,base.detect ?? base.range ?? 0);
    }
    row.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch') return;
      const card=document.elementFromPoint(e.clientX,e.clientY)?.closest('.ag-build-card');
      if(card && row.contains(card)) previewOption(Number(card.dataset.slot));
      else onBuildPreview?.(null,0);
    });
    slots=options.map((o,index)=>{
      const b=button('',()=>buildAt(index),'ag-build-card');
      const ribbon=el('span','ag-build-ribbon','추천');
      b.append(ribbon,art(o.family),el('b','',o.name),el('small','ag-role',o.role));
      b.dataset.slot=String(index);
      const showReach=()=>previewOption(index);
      const hideReach=()=>onBuildPreview?.(null,0);
      for(const event of ['pointerenter','pointerdown','focus']) b.addEventListener(event,showReach);
      for(const event of ['pointerleave','pointercancel','blur']) b.addEventListener(event,hideReach);
      b.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse') hideReach();});
      const chips=el('span','ag-roles');
      const words=o.family==='tree' ? '' : roleChips(chips,o.family,o);
      if(words) b.setAttribute('aria-description',words);
      const income=el('small','ag-income');
      const price=el('span','ag-price');
      price.append(art('acorn'),el('b','',number(o.cost)));
      const why=el('small','ag-reason');
      const reach=el('small','ag-reach-warning','길에 안 닿아요');
      b.append(chips,income,reach,price,why); row.append(b);
      b.setAttribute('aria-keyshortcuts',String(index+1));
      return {b,why,price,reach,ribbon,income,chips};
    });
    body.append(row);
  }
  function towerPanel() {
    body.replaceChildren();
    const summary=el('div','ag-tower-summary');
    portrait=el('span','ag-tower-portrait');
    details=el('div','ag-tower-stats');
    roleLine=el('span','ag-roles');
    traitLine=el('span','ag-tower-traits');
    traitLine.setAttribute('aria-label','초소 특성');
    details.append(el('b'),el('span'),roleLine,traitLine);
    const next=el('div','ag-upgrade');
    preview=el('b'); hint=el('small');progress=meter();compare=el('small','ag-compare');
    next.append(preview,progress,hint,compare);summary.append(portrait,details,next);
    branches=el('div','ag-branches');
    const actions=el('div','ag-tower-actions');
    // v2: upgrades are bought with this button (or U); standing on the pad no longer spends acorns.
    upgradeBtn=button('',buyUpgrade,'ag-upgrade');
    upgradeBtn.append(el('b'),el('small'));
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
    actions.append(upgradeBtn,targetBtn,sellBtn); body.append(summary,offerHost,branches,actions);
    faceKey=branchId=roleKey=traitKey='';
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
    const hand=plotInHand(s);
    const p=hand==null ? null : s.plots.find(p=>p.id===hand);
    if(!p?.open) {close();return;}
    const nextMode=p.towerId==null?'build':'tower';
    const changed=mode!==nextMode || plotId!==p.id || towerId!==p.towerId;
    if(changed) {roulette.hide();cancelSell();onBuildPreview?.(null,0);body.scrollTop=0;}
    plotId=p.id; towerId=p.towerId; mode=nextMode;
    flag(root,'open',true);if(root.inert) root.inert=false;
    if(mode==='build') {
      info=null;options=sim.buildOptions(plotId);
      label(heading,'초소를 세워요');
      if(changed || slots.length!==options.length) buildList();
      const recommended=recommendedBuild(options,s);
      options.forEach((o,i)=>{
        const slot=slots[i];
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
        const why=o.locked?'잠겨 있어요':o.limitReached?'더 못 세워요':!o.affordable?'도토리 '+number(Math.max(0,o.cost-s.money))+'개 더':'';
        label(slot.why,why); visible(slot.why,!!why);
        flag(slot.b,'unavailable',!!why);
        if(slot.b.getAttribute('aria-disabled')!==String(!!why)) slot.b.setAttribute('aria-disabled',String(!!why));
        label(slot.price.lastChild,number(o.cost));
      });
      return;
    }
    info=sim.towerInfo(towerId);
    if(!info) {close();return;}
    if(changed) towerPanel();
    const name=(info.branchName || info.name)+(info.pendingBranch ? ' → '+info.pendingBranch : '');
    const stars=info.stars ? ' · 행운 '+'★'.repeat(info.stars) : '';
    label(heading,name+' · '+info.level+'단계'+stars);
    const face=info.branchId || info.family;
    if(face!==faceKey) {portrait.replaceChildren(art(face));faceKey=face;}
    const attack=info.dps>0?'초당 피해 '+(Math.round(info.dps*10)/10)+(info.dpsNote?' · '+info.dpsNote:''):'';
    // The sim's utility text names the raw data yield; the cards and the upgrade line use the
    // chapter-scaled yieldPerWave (§20.10, D8), so the panel says the same number.
    let utility=info.utility || '';
    if(info.family==='tree' && finite(info.yieldPerWave))
      utility=utility.replace(/웨이브마다 도토리 [\d.,]+/,'웨이브마다 도토리 '+number(Math.round(info.yieldPerWave)));
    label(details.firstChild,[attack,utility].filter(Boolean).join(' · '));
    label(details.children[1],'이번 판 피해 '+number(info.dmgDealt)+' · 처치 '+number(info.kills));
    const roleStamp=info.family+'|'+info.branchId+'|'+(info.strong||'')+'|'+(info.weak||'');
    if(roleStamp!==roleKey) {
      roleKey=roleStamp;
      if(info.family==='tree') {roleLine.replaceChildren();roleLine.title='';}
      else roleChips(roleLine,info.family,info);
      visible(roleLine,info.family!=='tree');
    }
    const traits=info.traits || [];
    const traitStamp=traits.map(t=>t.id+'='+t.stacks).join('|');
    if(traitStamp!==traitKey) {
      traitKey=traitStamp;
      // The chip says what the trait does ("공격 속도 +20% ×2"); its name is the tooltip.
      traitLine.replaceChildren(...traits.map(t=>{
        const chip=el('span','ag-trait-chip',(TRAIT_BY_ID.get(t.id)?.short ?? t.name)+(t.stacks>1 ? ' ×'+t.stacks : ''));
        chip.title=t.name+' · '+t.desc;
        return chip;
      }));
    }
    visible(traitLine,traits.length>0);
    roulette.showOffer(info);
    const choice=info.traitOffer ? null : info.branchChoice;
    const next=info.next && typeof info.next==='object' ? info.next : null;
    let description='';
    if(choice?.length) description='갈래를 골라요';
    else if(info.nextCost>0) description=upgradeText(info,next,s.towers.find(t=>t.id===towerId),storyWavesLeft(s));
    label(preview,description);
    visible(preview.parentElement,!info.traitOffer);
    const paying=!info.traitOffer && !choice?.length && info.nextCost>0;
    visible(progress,paying);
    if(paying) bar(progress.firstChild,info.paid/info.nextCost);
    // v2: upgrades are bought with the button; the note says what is still missing.
    const due=Math.max(0,info.nextCost-info.paid);
    let note=paying ? (s.money>=due ? '강화 버튼(U)을 눌러요' : '도토리 '+number(due-s.money)+'개 더 모아요') : '';
    if(paying) note+= ' · '+info.paid+'/'+info.nextCost;
    if(paying && info.nextPreview?.desc && !info.dps && info.family!=='tree') note+=' · '+info.nextPreview.desc;
    label(hint,note); visible(hint,!!note);
    const versus=compareText(sim,info,paying?next:null);
    label(compare,versus); visible(compare,!!versus);
    const stamp=choice?.length ? JSON.stringify(choice) : '';
    visible(branches,!!stamp);
    if(stamp!==branchId) {
      branchId=stamp;
      branches.replaceChildren();
      for(const c of choice || []) branches.append(branchCard(c,()=>branch(c.key),info.family,info));
    }
    // Only towers that pick a target can change it: trees, plain lanterns and pulse fountains never aim.
    visible(targetBtn,aims(info));
    label(targetBtn,'겨냥 · '+(TARGETS[info.targetMode] || TARGETS.first));
    const tip=TARGET_TIPS[info.targetMode] || TARGET_TIPS.first;
    if(targetBtn.title!==tip) {targetBtn.title=tip;targetBtn.setAttribute('aria-description',tip);}
    label(sellBtn.firstChild,'꾹 눌러 팔기 · '+number(info.sellValue));
    visible(upgradeBtn,paying);
    label(upgradeBtn.firstChild,'강화 · '+number(due));
    // The wheel turns when the post reaches a roulette point (Lv3, Lv5, Lv7, ...).
    label(upgradeBtn.lastChild,info.rouletteIn===1 ? '룰렛이 돌아요!' : info.rouletteIn===2 ? '다음 강화에 룰렛' : '');
    flag(upgradeBtn,'ag-upgrade-roll',info.rouletteIn===1);
    upgradeBtn.disabled=!paying || s.money<due;
  }
  function buyUpgrade() {
    const tower=currentTower();
    if(!tower || roulette.skip()) return;
    if(tower.traitOffer) {reject('pickTrait');return;}
    if(tower.level===info.level && !upgradeBtn.hidden)
      command({type:'upgrade',plotId,towerId,expectedLevel:info.level});
  }
  root.inert=true;
  return {refresh,close,cancelSell,holdSell,buildAt,branch,cycle,buyUpgrade,playUpgradeRoll,pickTraitAt:roulette.pickAt,
    rouletteActive:roulette.active,rouletteTime:roulette.timeScale,skipRoulette:roulette.skip,dismissRoulette:()=>{if(roulette.active()) roulette.hide();}};
}
