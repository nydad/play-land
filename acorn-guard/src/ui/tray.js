import {art,button,el,flag,label,visible,number,meter,bar} from './dom.js';

const modes=['first','strong','close','last'];
const targets={first:'앞',strong:'강한',close:'가까운',last:'뒤'};
const badges=[['air','air','대공'],['detect','detect','탐지'],['armorGood','armor','갑옷에 강함']];

export function makeTray(root, getState, command, reject) {
  let plotId=null,towerId=null,options=[],info=null,mode='',hold=null,holdSource=null,branchId='',faceKey='';
  const heading=el('h2','ag-tray-title'), body=el('div','ag-tray-body');
  root.dataset.widget='';
  root.setAttribute('aria-label','초소 관리');
  root.append(heading,body);
  let slots=[],portrait,details,preview,hint,progress,branches,sellBtn,targetBtn;
  function cancelSell() {
    if(hold!==null) clearTimeout(hold);
    hold=holdSource=null;
    if(sellBtn) flag(sellBtn,'holding',false);
  }
  function currentPlot() {
    const s=getState();
    return s?.hero.padPlotId===plotId && s.plots.find(p=>p.id===plotId);
  }
  function holdSell(source) {
    const p=currentPlot();
    if(hold!==null || !info || !p || p.towerId!==towerId) return;
    const originalId=towerId,originalPlot=plotId;
    holdSource=source;
    flag(sellBtn,'holding',true);
    hold=setTimeout(()=>{
      cancelSell();
      if(originalPlot===plotId && currentPlot()?.towerId===originalId) command({type:'sell',plotId});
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
    if(currentPlot()?.towerId===towerId && info?.branchChoice?.some(c=>c.key===key)) command({type:'branch',plotId,branch:key});
  }
  function cycle() {
    if(!info || currentPlot()?.towerId!==towerId) return;
    const live=getState().towers.find(t=>t.id===towerId);
    if(live) command({type:'targetMode',plotId,mode:modes[(modes.indexOf(live.targetMode)+1)%modes.length]});
  }
  function close() {
    if(mode) {
      flag(root,'open',false);
      root.inert=true;
      cancelSell();
    }
    plotId=towerId=info=null; mode='';
  }
  function buildList() {
    body.replaceChildren();
    const row=el('div','ag-build-list');
    slots=options.map((o,index)=>{
      const b=button('',()=>buildAt(index),'ag-build-card');
      b.append(art(o.family),el('b','',o.name),el('small','ag-role',o.role));
      const flags=el('span','ag-badges');
      for(const [prop,id,text] of badges) if(o[prop]) {
        const tag=el('span','ag-badge'); tag.append(art(id),text); flags.append(tag);
      }
      const price=el('span','ag-price');
      price.append(art('acorn'),el('b','',number(o.cost)));
      const why=el('small','ag-reason');
      b.append(flags,price,why); row.append(b);
      b.setAttribute('aria-keyshortcuts',String(index+1));
      return {b,why,price};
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
    if(changed) {cancelSell(); body.scrollTop=0;}
    plotId=p.id; towerId=p.towerId; mode=nextMode;
    flag(root,'open',true);if(root.inert) root.inert=false;
    if(mode==='build') {
      info=null;options=sim.buildOptions(plotId);
      label(heading,'초소를 세워요');
      if(changed || slots.length!==options.length) buildList();
      options.forEach((o,i)=>{
        const slot=slots[i];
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
    label(heading,name+' · '+info.level+'단계 '+'★'.repeat(Math.max(0,Math.min(5,info.level))));
    const face=info.branchId || info.family;
    if(face!==faceKey) {portrait.replaceChildren(art(face));faceKey=face;}
    const attack=info.dps>0?'초당 피해 '+(Math.round(info.dps*10)/10)+(info.dpsNote?' · '+info.dpsNote:''):'';
    label(details.firstChild,[attack,info.utility].filter(Boolean).join(' · '));
    label(details.lastChild,'이번 판 피해 '+number(info.dmgDealt)+' · 처치 '+number(info.kills));
    const choice=info.branchChoice;
    let description='최고 단계예요';
    if(choice?.length) description='갈래를 골라요';
    else if(info.nextCost>0) {
      const pct=info.dps>0 && info.nextPreview?.dps>0 ? Math.round((info.nextPreview.dps/info.dps-1)*100) : 0;
      description='다음 단계 '+info.nextCost+'개'+(pct>0?' · 초당 피해 +'+pct+'%':'');
    }
    label(preview,description);
    const paying=!choice?.length && info.nextCost>0;
    visible(progress,paying);
    if(paying) bar(progress.firstChild,info.paid/info.nextCost);
    let note=paying ? (!info.armed && s.hero.armT<.8?'잠깐 서 있으면 강화가 시작돼요':s.money>0?'강화 중…':'도토리를 더 모아요') : '';
    if(paying) note+= ' · '+info.paid+'/'+info.nextCost;
    if(paying && info.nextPreview?.desc && !info.dps) note+=' · '+info.nextPreview.desc;
    label(hint,note); visible(hint,!!note);
    const stamp=choice?.map(c=>c.id+':'+c.cost).join('|') || '';
    visible(branches,!!stamp);
    if(stamp!==branchId) {
      branchId=stamp;
      branches.replaceChildren();
      for(const c of choice || []) {
        const b=button('',()=>branch(c.key),'ag-branch');
        b.setAttribute('aria-keyshortcuts',c.key==='A'?'Q':'E');
        b.append(art(c.id),el('b','',c.key+' · '+c.name),el('small','',c.desc),el('span','ag-branch-price','도토리 '+c.cost+'개'));
        branches.append(b);
      }
    }
    label(targetBtn,'겨냥 · '+(targets[info.targetMode] || targets.first));
    label(sellBtn.firstChild,'꾹 눌러 팔기 · '+number(info.sellValue));
  }
  root.inert=true;
  return {refresh,close,cancelSell,holdSell,buildAt,branch,cycle};
}
