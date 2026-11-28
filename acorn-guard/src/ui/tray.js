import {art,button,el,flag,label,visible,number,meter,bar} from './dom.js';
import {PAD} from '../data/constants.js';
import {TOWERS} from '../data/towers.js';

const modes=['first','strong','close','last'];
const targets={first:'앞',strong:'강한',close:'가까운',last:'뒤'};
const badges=[['air','air','대공'],['detect','detect','탐지'],['armorGood','armor','갑옷에 강함']];
const damageNames={phys:'물리',pierce:'관통',blast:'폭발',frost:'냉기',poison:'독',elec:'전기',beam:'햇살'};
const fullBranch=c=>c.limit!=null && c.count>=c.limit;
const decimal=value=>Number(value.toFixed(1));

function recommendedBuild(options,wave) {
  const traits=new Set(wave.preview.flatMap(route=>route.traits));
  if(wave.preview.some(route=>route.air)) traits.add('flying');
  if(wave.nextMod==='swarm') traits.add('swarm');
  let best=null,bestScore=-1;
  for(const o of options) {
    if(o.locked || o.limitReached || o.covers===false) continue;
    const base=TOWERS[o.family].levels[0];
    const score=Number(traits.has('hidden') && o.detect)*8 + Number(traits.has('flying') && o.air)*4
      + Number(traits.has('armored') && o.armorGood)*4 + Number(traits.has('swarm') && !!(base.splash || base.pulse))*4
      + Number(o.affordable)*2 + Number(o.family!=='tree' && o.family!=='lantern');
    if(score>bestScore) {best=o;bestScore=score;}
  }
  return best?.family;
}

function branchCard(c,choose) {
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
  }
  const price=el('span','ag-branch-price','도토리 '+number(c.cost)+'개');
  if(c.limit!=null) price.append(el('strong','ag-branch-limit',c.count+'/'+c.limit+(b.disabled?' · 자리가 다 찼어요':'')));
  b.append(art(c.id),el('b','',c.name),el('small','ag-branch-desc',c.desc),chips,el('span','ag-branch-output',output),price);
  return b;
}

export function makeTray(root, getState, command, reject, onBuildPreview) {
  let plotId=null,towerId=null,options=[],info=null,mode='',hold=null,holdSource=null,branchId='',faceKey='';
  const heading=el('h2','ag-tray-title'), body=el('div','ag-tray-body');
  root.dataset.widget='';
  root.setAttribute('aria-label','초소 관리');
  root.append(heading,body);
  let slots=[],portrait,details,preview,hint,progress,branches,sellBtn,targetBtn;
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
    if(!o || !p || p.towerId!=null) return;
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
    if(!info || currentPlot()?.towerId!==towerId) return;
    const live=getState().towers.find(t=>t.id===towerId);
    if(live) command({type:'targetMode',plotId,mode:modes[(modes.indexOf(live.targetMode)+1)%modes.length]});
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
      const flags=el('span','ag-badges');
      for(const [prop,id,text] of badges) if(o[prop]) {
        const tag=el('span','ag-badge'); tag.append(art(id),text); flags.append(tag);
      }
      const price=el('span','ag-price');
      price.append(art('acorn'),el('b','',number(o.cost)));
      const why=el('small','ag-reason');
      const reach=el('small','ag-reach-warning','길에 안 닿아요');
      b.append(flags,reach,price,why); row.append(b);
      b.setAttribute('aria-keyshortcuts',String(index+1));
      return {b,why,price,reach,ribbon};
    });
    body.append(row);
  }
  function towerPanel() {
    body.replaceChildren();
    const summary=el('div','ag-tower-summary');
    portrait=el('span','ag-tower-portrait');
    details=el('div','ag-tower-stats');
    details.append(el('b'),el('span'));
    const next=el('div','ag-upgrade');
    preview=el('b'); hint=el('small');progress=meter();
    next.append(preview,progress,hint);summary.append(portrait,details,next);
    branches=el('div','ag-branches');
    const actions=el('div','ag-tower-actions');
    targetBtn=button('',cycle);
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
    actions.append(targetBtn,sellBtn); body.append(summary,branches,actions);
    faceKey=branchId='';
  }
  function refresh(s,sim) {
    const p=s.plots.find(p=>p.id===s.hero.padPlotId);
    if(!p?.open) {close();return;}
    const nextMode=p.towerId==null?'build':'tower';
    const changed=mode!==nextMode || plotId!==p.id || towerId!==p.towerId;
    if(changed) {cancelSell();onBuildPreview?.(null,0);body.scrollTop=0;}
    plotId=p.id; towerId=p.towerId; mode=nextMode;
    flag(root,'open',true);if(root.inert) root.inert=false;
    if(mode==='build') {
      info=null;options=sim.buildOptions(plotId);
      label(heading,'초소를 세워요');
      if(changed || slots.length!==options.length) buildList();
      const recommended=recommendedBuild(options,s.wave);
      options.forEach((o,i)=>{
        const slot=slots[i];
        visible(slot.ribbon,o.family===recommended);
        if(changed && o.family===recommended) {
          const row=slot.b.parentElement;
          const offset=slot.b.getBoundingClientRect().left-row.getBoundingClientRect().left;
          if(offset<0 || offset+slot.b.offsetWidth>row.clientWidth)
            row.scrollLeft+=offset-(row.clientWidth-slot.b.offsetWidth)/2;
        }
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
    const name=info.branchName || info.name;
    const stars=info.stars ? ' · 행운 '+'★'.repeat(info.stars) : '';
    label(heading,name+' · '+info.level+'단계'+stars);
    const face=info.branchId || info.family;
    if(face!==faceKey) {portrait.replaceChildren(art(face));faceKey=face;}
    const attack=info.dps>0?'초당 피해 '+(Math.round(info.dps*10)/10)+(info.dpsNote?' · '+info.dpsNote:''):'';
    label(details.firstChild,[attack,info.utility].filter(Boolean).join(' · '));
    label(details.lastChild,'이번 판 피해 '+number(info.dmgDealt)+' · 처치 '+number(info.kills));
    const choice=info.branchChoice;
    let description=info.boostable?'서 있으면 도토리로 가속':'최고 단계예요';
    if(choice?.length) description='갈래를 골라요';
    else if(info.nextCost>0) {
      const pct=info.dps>0 && info.nextPreview?.dps>0 ? Math.round((info.nextPreview.dps/info.dps-1)*100) : 0;
      description='다음 단계 '+info.nextCost+'개'+(pct>0?' · 초당 피해 +'+pct+'%':'');
    }
    label(preview,description);
    const paying=!choice?.length && info.nextCost>0;
    visible(progress,paying);
    if(paying) bar(progress.firstChild,info.paid/info.nextCost);
    let note=paying ? (!info.armed && s.hero.armT<PAD.arm?'잠깐 서 있으면 강화가 시작돼요':s.money>0?'강화 중…':'도토리를 더 모아요') : '';
    if(paying) note+= ' · '+info.paid+'/'+info.nextCost;
    if(paying && info.nextPreview?.desc && !info.dps) note+=' · '+info.nextPreview.desc;
    if(info.boostable) note='가속 '+Math.ceil(info.overdrive)+'/'+PAD.boostCap+'초 · 1초에 도토리 '+info.boostCostPerSecond+'개';
    label(hint,note); visible(hint,!!note);
    const stamp=choice?.length ? JSON.stringify(choice) : '';
    visible(branches,!!stamp);
    if(stamp!==branchId) {
      branchId=stamp;
      branches.replaceChildren();
      for(const c of choice || []) branches.append(branchCard(c,()=>branch(c.key)));
    }
    label(targetBtn,'겨냥 · '+(targets[info.targetMode] || targets.first));
    label(sellBtn.firstChild,'꾹 눌러 팔기 · '+number(info.sellValue));
  }
  root.inert=true;
  return {refresh,close,cancelSell,holdSell,buildAt,branch,cycle};
}
