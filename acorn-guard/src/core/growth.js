import { coverageIntervals, extendPath } from './board.js';
import { deriveStats } from './combat.js';
import { buildStrips } from './machine.js';

const findId=(list,id)=>list.find(item=>item.id===id);
const starsAt=(level,rules)=>String(BigInt(level)/BigInt(rules.stars.levelsPerStar));
export const TARGET_MODES=['first','last','strong','close'];

export function plotPoint(s,plotId) {
  const plot=findId(s.path.plots,plotId),unit=s.path.segments[0].endU;
  return {xU:plot.x*unit,zU:plot.z*unit};
}

export function starOffer(t,rules) {
  if (BigInt(t.chosenStars)>=BigInt(t.stars)) return null;
  const star=BigInt(t.chosenStars)+1n, def=rules.families[t.family];
  const choices=star===1n?[def.branches.A.id,def.branches.B.id]:
    star===2n?def.starPairs[0]:star===3n?def.starPairs[1]:rules.stars.repeatPairs[t.family];
  return {key:t.id+'/'+star,star:String(star),choices:[...choices]};
}

function applyChoice(t,offer,cardId) {
  if (offer.star==='1') t.branch=cardId===offer.choices[0]?'A':'B';
  else {
    const owned=findId(t.traits,cardId);
    if (owned) owned.count=String(BigInt(owned.count)+1n);
    else { t.traits.push({id:cardId,count:'1'}); t.traits.sort((a,b)=>a.id<b.id?-1:1); }
  }
  t.chosenStars=offer.star;
}

export function legalPlacements(s,cardId) {
  if (!['prep','wave'].includes(s.phase) || !findId(s.hand,cardId)) return [];
  return s.path.plots.filter(p=>p.towerId===null).map(p=>p.id);
}

export function towerView(t,s,rules) {
  const stats=deriveStats(t,s,rules);
  const {attackOrdinal,...visible}=t;
  return {...visible,point:plotPoint(s,t.plotId),stats,starOffer:starOffer(t,rules),
    branchId:t.branch?rules.families[t.family].branches[t.branch].id:null};
}

function firingIntervals(path,point,stats) {
  let intervals=coverageIntervals(path,point,stats.rangeU);
  if (!stats.minRangeU) return intervals;
  // Squared grid distances are integral. The exact minimum range can fire.
  const inside=coverageIntervals(path,point,Math.sqrt(stats.minRangeU**2-1));
  for (const [lo,hi] of inside) {
    intervals=intervals.flatMap(([a,b])=>{
      if (hi<a || lo>b) return [[a,b]];
      const remaining=[];
      if (a<lo) remaining.push([a,lo-1]);
      if (b>hi) remaining.push([hi+1,b]);
      return remaining;
    });
  }
  return intervals;
}

export function towerInfo(s,id,rules) {
  const t=findId(s.towers,id);
  if (!t) return null;
  const view=towerView(t,s,rules);
  const intervals=firingIntervals(s.path,view.point,view.stats);
  const choicePreview=(view.starOffer?.choices??[]).map(cardId=>{
    const projected=structuredClone(t);
    applyChoice(projected,view.starOffer,cardId);
    const towers=s.towers.map(tower=>tower.id===id?projected:tower);
    return {cardId,stats:deriveStats(projected,{...s,towers},rules)};
  });
  const versus=Object.fromEntries(['tank','other'].map(tag=>{
    const {damageM,poisonDpsM}=deriveStats(t,s,rules,tag);
    return [tag,{damageM,poisonDpsM}];
  }));
  return {...view,towerId:id,intervals,choicePreview,versus};
}

export function validateGrowth(s,type,p,rules) {
  if (type==='choosePath') {
    if (p.pathRevision!==s.path.revision) return 'stalePath';
    return s.wave.cursor<s.wave.schedule.length || s.wave.pendingChildren.length || s.enemies.length ||
      s.projectiles.length || s.effects.length?'boardBusy':null;
  }
  if (type==='editReel') {
    const {minActive,maxActive}=rules.machine;
    return p.active.length===3 && p.active.every(col=>Array.isArray(col) && col.length>=minActive &&
      col.length<=maxActive && new Set(col).size===col.length && col.every(f=>rules.familyOrder.includes(f)))?null:'invalidStrip';
  }
  if (type==='place') {
    if (!findId(s.hand,p.cardId)) return 'missingCard';
    if (p.pathRevision!==s.path.revision) return 'stalePath';
    const plot=findId(s.path.plots,p.plotId);
    if (!plot) return 'invalidPlot';
    return plot.towerId===null?null:'occupied';
  }
  if (type==='merge') {
    const fromCard=p.source.kind==='card', source=findId(fromCard?s.hand:s.towers,p.source.id);
    if (!source) return fromCard?'missingCard':'missingTower';
    const target=findId(s.towers,p.targetTowerId);
    if (!target) return 'missingTower';
    if (source===target) return 'sameTarget';
    return source.family===target.family?null:'familyMismatch';
  }
  const t=findId(s.towers,p.towerId);
  if (!t) return 'missingTower';
  if (type==='feed') return BigInt(s.seeds[t.family])<BigInt(p.levels)*BigInt(rules.stars.seedsPerLevel)?'insufficientSeeds':null;
  if (type==='setTarget') return t.targetMode===p.mode?'noChange':null;
  const offer=starOffer(t,rules);
  if (!offer) return 'noStarChoice';
  if (offer.key!==p.choiceKey) return 'staleChoice';
  return offer.choices.includes(p.cardId)?null:'invalidChoice';
}

function announceOffer(t,ctx) {
  const next=starOffer(t,ctx.rules);
  if (next) ctx.emit('starOffered',{towerId:t.id,choiceKey:next.key,star:next.star,choices:next.choices});
}

export function applyGrowth(s,type,p,ctx) {
  const {rules,emit}=ctx;
  if (type==='choosePath') {
    emit('pathExtended',extendPath(s.path,p.shape,rules.path));
    return;
  }
  if (type==='editReel') {
    const m=s.machine,weights=p.active.map(col=>Object.fromEntries(rules.familyOrder.map(f=>[f,col.includes(f)?rules.machine.activeWeight:0])));
    const changed=weights.some((row,r)=>rules.familyOrder.some(f=>row[f]!==m.weights[r][f]));
    if (changed) { m.weights=weights; m.strips=buildStrips(weights,rules); m.stripRevision++; }
    emit('reelsEdited',{changed,stripRevision:m.stripRevision,weights:m.weights,strips:m.strips});
    return;
  }
  if (type==='place') {
    const [card]=s.hand.splice(s.hand.findIndex(c=>c.id===p.cardId),1);
    const {plotId}=p,plot=findId(s.path.plots,plotId),{family,level}=card,id=ctx.nextId(),stars=starsAt(level,rules);
    const t={id,plotId,family,level,stars,chosenStars:'0',branch:null,traits:[],targetMode:'first',
      readyAt:s.run.combatTick+1,disabledUntil:0,attackOrdinal:0,targetId:null,beams:[],kills:'0',damageM:'0'};
    s.towers.push(t);
    plot.towerId=id;
    emit('towerPlaced',{towerId:id,cardId:card.id,plotId,point:plotPoint(s,plotId),family,level,stars});
    announceOffer(t,ctx);
    return;
  }
  const t=findId(s.towers,p.towerId??p.targetTowerId),towerId=t.id,point=plotPoint(s,t.plotId);
  if (type==='setTarget') {
    t.targetMode=p.mode;
    emit('targetChanged',{towerId,mode:p.mode});
    return;
  }
  if (type==='chooseStar') {
    const offer=starOffer(t,rules);
    applyChoice(t,offer,p.cardId);
    emit('starChosen',{towerId,point,family:t.family,star:offer.star,cardId:p.cardId,branch:t.branch});
    announceOffer(t,ctx);
    return;
  }
  const before=starOffer(t,rules);
  const payload={towerId,plotId:t.plotId,point,family:t.family,fromLevel:t.level,fromStars:t.stars};
  let levels;
  if (type==='merge') {
    const fromCard=p.source.kind==='card',list=fromCard?s.hand:s.towers;
    const [item]=list.splice(list.findIndex(entry=>entry.id===p.source.id),1);
    levels=BigInt(item.level);
    if (!fromCard) findId(s.path.plots,item.plotId).towerId=null;
    Object.assign(payload,{sourceKind:p.source.kind,sourceId:item.id,sourcePlotId:fromCard?null:item.plotId,
      sourcePoint:fromCard?null:plotPoint(s,item.plotId)});
  } else {
    levels=BigInt(p.levels);
    const spent=levels*BigInt(rules.stars.seedsPerLevel);
    s.seeds[t.family]=String(BigInt(s.seeds[t.family])-spent);
    payload.spent=String(spent);
  }
  t.level=String(BigInt(t.level)+levels);
  t.stars=starsAt(t.level,rules);
  emit(type==='merge'?'towerMerged':'seedsFed',{...payload,toLevel:t.level,toStars:t.stars});
  if (!before) announceOffer(t,ctx);
}
