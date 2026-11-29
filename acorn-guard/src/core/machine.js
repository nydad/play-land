import { RULESET } from '../content/index.js';
import { buildStrips as buildContentStrips } from '../content/machine.js';
import { openStream, uniform } from './rng.js';

export const byFamily=(rules,value)=>Object.fromEntries(rules.familyOrder.map(f=>[f,value]));
const mod=(value,n)=>(value%n+n)%n;

export function buildStrips(weights,rules=RULESET) {
  return buildContentStrips(weights,rules.familyOrder);
}

export function activeFamilies(machine,rules) {
  return rules.familyOrder.filter(f=>machine.weights.some(row=>row[f]>0));
}

export function readBoard(strips,stops) {
  const at=(r,offset)=>strips[r][mod(stops[r]+offset,strips[r].length)];
  return {grid:stops.map((_,r)=>[at(r,0),at(r,1),at(r,2)]),
    top:stops.map((_,r)=>at(r,-1)),bottom:stops.map((_,r)=>at(r,3))};
}

export function evaluateBoard(grid,pity,active,rules=RULESET) {
  const lines=[], seedDelta=byFamily(rules,0), nextPity={...pity}, guaranteed=[];
  const successful=new Set(), used=new Set();
  let nearCells=[];
  for (const [lineId,cells] of rules.machine.lines.entries()) {
    const values=cells.map(([r,j])=>grid[r][j]);
    if (values[0]===values[1] && values[0]===values[2]) {
      const family=values[0];
      lines.push({lineId,family,cells:cells.map(c=>[...c])});
      successful.add(family);
      for (const [r,j] of cells) used.add(3*r+j);
    } else if (!nearCells.length && !lines.length) {
      nearCells=cells.filter((_,i)=>values.some((v,k)=>k!==i && v===values[i])).map(c=>[...c]);
    }
  }
  for (let r=0;r<3;r++) for (let j=0;j<3;j++) if (!used.has(3*r+j)) seedDelta[grid[r][j]]++;
  for (const f of rules.familyOrder) {
    if (!active.includes(f)) continue;
    if (successful.has(f)) nextPity[f]=0;
    else if (++nextPity[f]>=rules.machine.pityThreshold) { nextPity[f]=0; guaranteed.push(f); }
  }
  const count=lines.length;
  return {lines,seedDelta,guaranteed,nextPity,nearCells:count?[]:nearCells,celebration:count===8?3:Math.min(2,count)};
}

export function spinPrices(m,rules) {
  const spinPrice=BigInt(m.spinCount)*BigInt(rules.machine.spinStep);
  const holdPrice=BigInt(rules.machine.holdCost);
  return {spinPrice:String(spinPrice),holdPrice:String(holdPrice),price:String(spinPrice+(m.heldReel===null?0n:holdPrice))};
}

export function resetMachine(m) {
  Object.assign(m,{stops:[0,0,0],heldReel:null,nudgeUsed:false,spinCount:0,offer:null,revealLeft:0});
}

export function createMachine(rules) {
  const weights=structuredClone(rules.machine.initialWeights);
  const m={stripRevision:0,weights,strips:buildStrips(weights,rules),pity:byFamily(rules,0)};
  resetMachine(m);
  return m;
}

export function boardResult(m,rules,grid) {
  const active=activeFamilies(m,rules);
  if (m.offer?.state!=='claimed') return evaluateBoard(grid,m.pity,active,rules);
  // After a claim, a reset gauge without a line identifies the guaranteed card.
  const prior={...m.pity};
  for (const f of active) prior[f]=(prior[f] || rules.machine.pityThreshold)-1;
  return evaluateBoard(grid,prior,active,rules);
}

export function validateMachine(s,type,p,rules) {
  const m=s.machine;
  if (type==='spin') {
    if (m.revealLeft) return 'revealBusy';
    if (m.offer?.state==='open') return 'offerOpen';
    return BigInt(s.wallet.acorns)<BigInt(spinPrices(m,rules).price)?'insufficientAcorns':null;
  }
  if (m.offer?.id!==p.offerId) return 'staleOffer';
  if (type==='hold') {
    if (m.offer.state==='open') return 'offerOpen';
    if (p.on===(m.heldReel===p.reel)) return 'noChange';
    return p.on && m.heldReel!==null?'holdOccupied':null;
  }
  if (m.offer.state!=='open') return 'offerClosed';
  if (m.revealLeft) return 'revealBusy';
  return type==='nudge' && m.nudgeUsed?'nudgeUsed':null;
}

export function previewNudge(s,p,rules) {
  const reason=validateMachine(s,'nudge',p,rules);
  if (reason) return {ok:false,reason};
  const m=s.machine,stops=[...m.stops];
  stops[p.reel]=mod(stops[p.reel]-p.dir,m.strips[p.reel].length);
  const board=readBoard(m.strips,stops);
  return {ok:true,offerId:p.offerId,reel:p.reel,dir:p.dir,stops,...board,newColumn:board.grid[p.reel],
    evaluation:boardResult(m,rules,board.grid)};
}

export function giveCard(s,family,source,sourceId,ctx) {
  const card={id:ctx.nextId(),family,level:'1',source,sourceId};
  s.hand.push(card);
  return card;
}

export function claimOffer(s,automatic,ctx) {
  const m=s.machine,offerId=m.offer.id,receiptId='offer/'+offerId;
  if (m.offer.state!=='open' || s.progress.receiptIds.includes(receiptId)) throw Error('duplicateOffer');
  const {lines,seedDelta,guaranteed,nextPity}=boardResult(m,ctx.rules,readBoard(m.strips,m.stops).grid);
  const cards=lines.map(({family})=>giveCard(s,family,'line',receiptId,ctx));
  for (const f of guaranteed) cards.push(giveCard(s,f,'pity',receiptId,ctx));
  for (const f of ctx.rules.familyOrder) s.seeds[f]=String(BigInt(s.seeds[f])+BigInt(seedDelta[f]));
  m.pity=nextPity;
  m.offer.state='claimed';
  s.progress.receiptIds.push(receiptId);
  ctx.emit('supplyClaimed',{offerId,automatic,lines,cards,seedDelta,nextPity,receiptId});
}

export function applyMachine(s,type,p,ctx) {
  const {rules,emit}=ctx,m=s.machine;
  if (type==='claim') return claimOffer(s,false,ctx);
  if (type==='hold') {
    m.heldReel=p.on?p.reel:null;
    emit('holdChanged',{...p,price:spinPrices(m,rules).price});
    return;
  }
  if (type==='nudge') {
    const {ok,...preview}=previewNudge(s,p,rules);
    m.stops=preview.stops;
    m.nudgeUsed=true;
    if (s.phase==='wave') m.revealLeft=rules.machine.revealPulses;
    emit('boardNudged',preview);
    return;
  }
  const ordinal=m.spinCount,heldReel=m.heldReel,cost=spinPrices(m,rules).price;
  s.rng.slot=openStream(s.run.seed,'slot',s.wave.number,ordinal);
  m.stops=m.strips.map((strip,r)=>{
    const sampled=uniform(s.rng.slot,strip.length);
    return heldReel===r?m.stops[r]:sampled;
  });
  s.wallet.acorns=String(BigInt(s.wallet.acorns)-BigInt(cost));
  m.spinCount++;
  m.heldReel=null;
  m.offer={id:ctx.nextId(),wave:s.wave.number,ordinal,stripRevision:m.stripRevision,state:'open'};
  if (s.phase==='wave') m.revealLeft=rules.machine.revealPulses;
  const board=readBoard(m.strips,m.stops);
  emit('spinOpened',{offerId:m.offer.id,ordinal,stripRevision:m.stripRevision,heldReel,cost,walletAfter:s.wallet.acorns,
    stops:m.stops,...board,evaluation:boardResult(m,rules,board.grid)});
}

export function enumerateOdds(m,rules) {
  const options=m.strips.map((strip,r)=>strip.map((_,stop)=>[0,1,2].map(j=>strip[(stop+j)%strip.length]))
    .filter((_,stop)=>m.heldReel!==r || stop===m.stops[r]));
  const denominator=options.reduce((n,row)=>n*row.length,1);
  const cellCounts=options.map(columns=>{
    const counts=[0,1,2].map(()=>byFamily(rules,0));
    for (const col of columns) col.forEach((f,j)=>counts[j][f]+=denominator/columns.length);
    return counts;
  });
  const lineHistogram=Array(9).fill(0),atLeastOneLine=byFamily(rules,0),atLeastOneCard=byFamily(rules,0);
  const active=activeFamilies(m,rules);
  for (const a of options[0]) for (const b of options[1]) for (const c of options[2]) {
    const grid=[a,b,c],hits=new Set();
    let count=0;
    for (const cells of rules.machine.lines) {
      const [[r,j],[r1,j1],[r2,j2]]=cells,f=grid[r][j];
      if (grid[r1][j1]===f && grid[r2][j2]===f) {count++; hits.add(f);}
    }
    lineHistogram[count]++;
    for (const f of hits) atLeastOneLine[f]++;
    for (const f of active) if (hits.has(f) || m.pity[f]+1>=rules.machine.pityThreshold) atLeastOneCard[f]++;
  }
  return {stripRevision:m.stripRevision,heldReel:m.heldReel,denominator,cellCounts,lineHistogram,
    atLeastOneLine,atLeastOneCard,price:spinPrices(m,rules).price};
}
