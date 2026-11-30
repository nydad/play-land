import { TOWERS, TOWER_ORDER, levelCost, towerRoles } from '../data/towers.js';
import { HERO, DT, PAD, STATUS, PERK_RULE, FLIGHT, NOMINAL_ENEMY_RADIUS, FEVER, LUCK, COIN, ENDLESS, WAVE, HIGH_GROUND, STAR } from '../data/constants.js';
import { treeYield } from './economy.js';
import { stat } from './perks.js';
import { newId, addMoney, bump, coverage, dist2, walkable, dec, random, reachOf, NOMINAL_REACH, COVERED } from './world.js';
import { canStar, giveStar, starUps, towerRolls, symbolOf, strengthOf, starPool, starBonus, spinStar } from './luck.js';
import { starLine } from '../data/text.js';
import { ENEMIES } from '../data/enemies.js';
import { enemyHp } from './enemies.js';
import { groupCount, firstGlobal } from './waves.js';
import { threatsOf } from './roles.js';
import { mergeAt, rankOpening, lengthInRange, measurePlacement } from './world.js';

export function price(c,t) { return t.level < 5 ? Math.round(levelCost(t.type,t.level+1)*c.discount) : 0; }
// What the next level still costs after the pad payment (0 at Lv5).
export const due=(c,t)=>Math.max(0,price(c,t)-c.plotById.get(t.plotId).paid);
// Prices after the fifth use the previous whole-acorn purchase price.
export function starPrice(c,t) {
  const n=starUps(t).length;
  if (t.level!==5 || (t.type==='tree' && n>=STAR.max)) return 0;
  let cost=Math.round(levelCost(t.type,5)*STAR.priceMul[Math.min(n,STAR.max-1)]*c.discount);
  for (let i=STAR.max;i<=n;i++) cost=Math.round(cost*STAR.laterPrice);
  return cost;
}
// A family's role answer to a threat tag: a strength counts 1, a weakness only wastes shots (−¼).
const roleSign=(r,tag)=>r.strong.includes(tag)?1:r.weak.includes(tag)?-0.25:0;
// Only the current forecast and its preview have known modifiers.
function forecastGroup(c,g,index) {
  const w=c.s.wave, next=index===w.next;
  if (c.forecastCache?.wave!==w || c.forecastCache.latest!==w.latest)
    c.forecastCache={wave:w,latest:w.latest,byIndex:new Map()};
  const cache=c.forecastCache.byIndex;
  let rows=cache.get(index);
  if (!rows) cache.set(index,rows=new WeakMap());
  if (rows.has(g)) return rows.get(g);
  const mod=next ? w.nextMod : c.waveById?.get(index)?.mod;
  const lane=next ? w.nextSurge : index===w.latest ? w.surge : null;
  const hp=enemyHp(c,g.enemy,g.path,index,g.elite,mod,g.hpScale)*groupCount(c,g,mod,c.s.chapter,lane);
  rows.set(g,hp);
  return hp;
}
const refundFor=(t,p)=>Math.floor((t.invested+p.paid)*Math.round(100*PAD.refund)/100);
const canSwap=(c,t)=>t && c.s.hero.swapTowerId===t.id && c.s.hero.padPlotId===t.plotId && t.level===1 && !starUps(t).length;
const inBuildGrace=(c,t)=>t.level===1 && (t.buildT<PAD.buildGrace-1e-9 || canSwap(c,t));
function branchCount(c,family,key) {
  return c.s.towers.filter(t=>t.type===family && t.branch===key).length;
}
// v2.1: `reach` is the plot's range factor (HIGH_GROUND.range on high ground): attack range, trap reach
// and pulse radius all grow with it.
export const plotReach=(c,plotId)=>c.plotById.get(plotId)?.high ? HIGH_GROUND.range : 1;
const rangeOf=(c,family,range,reach)=>stat(c,family,'range',range??0)*reach;
// ups (v2.2): the tower's star upgrade results; their shares add to the lucky stars' damage and multiply rate, range
// and yield after the cards, and their crit and slow add after the cards' caps are taken.
export function model(c, family, level, key, stars=0, reach=1, ups=undefined, nextSteps=0) {
  const f = TOWERS[family], branch = level >= 4 ? f.branches[key] : null;
  const b = branch ? branch.levels[level-4] : f.levels[level-1];
  const get = (key,base) => stat(c,family,key,base);
  const up = starBonus(ups);
  const growth=STAR.growth**(up.steps+nextSteps);
  const scaledDamage = base => get('dmg',base)*(1+stars*LUCK.starDamage+up.dmg)*(f.kind==='attack' ? growth : 1);
  const beam = b.beam;
  const damage = b.dmg ?? b.sting ?? beam?.base ?? 0;
  return {
    id: branch?.id ?? null, dtype: branch?.dtype ?? f.dtype, air: branch?.air ?? f.air,
    dmg: scaledDamage(damage),
    rate: get('rate',b.rate ?? (b.pulse ? 1/b.pulse : beam ? 4 : 0))*(1+up.rate),
    range: rangeOf(c,family,b.range,reach)*(1+up.range), minRange: b.minRange ?? 0,
    splash: get('splash',b.splash ?? 0)+(up.blastRadius??0), knock: b.knock ?? 0, burst: b.burst ? { count: b.burst.count,
      dmg: scaledDamage(b.burst.dmg), splash: get('splash',b.burst.splash) } : null,
    slow: Math.min(STATUS.maxSlow,get('slow',b.slow ?? 0)+up.slow), wet: (b.wet??0)*growth+(up.wetTime??0), pierce: b.pierce ?? 1,
    freezeEvery: b.freezeEvery ?? 0, freezeDur: b.freezeDur ?? 0, shots: b.shots ?? 1,
    bees: b.bees ? get('bees',b.bees)+(up.swarmSize??0) : 0, poison: scaledDamage(b.poison ?? 0), poisonMax: b.poisonMax ?? 0,
    shred: b.shred ?? 0, melt: b.melt ?? 0, hunt: b.hunt && up.preyDamage ? {...b.hunt,mul:b.hunt.mul+up.preyDamage} : b.hunt ?? null,
    chains: b.chains ? get('chains',b.chains)+(up.chainTargets??0) : 1, jump: b.jump ?? 0, stun: b.stun ?? 0,
    // v2.1 leaf trap: the stock on the road (cards add whole traps), pop radius, surfacing and bare times.
    traps: b.traps ? Math.max(1,Math.round(get('traps',b.traps)))+(up.trapStock??0) : 0, pop: b.pop ?? 0, surface: b.surface ?? 0, bare: b.bare ?? 0,
    crit: damage ? Math.min(PERK_RULE.maxCrit,get('crit',STATUS.baseCrit+(b.crit ?? 0))+up.crit) : 0,
    armorPierce: b.armorPierce ?? 0,
    beam: beam ? { ...beam, rampTime: beam.rampTime/(get('rampSpeed',1)*(1+(up.beamHeat??0))) } : null,
    yield: Math.round(get('yield',b.yield ?? 0)*(1+up.yield)*growth), goldShare: b.goldShare ?? 0, direct: b.direct ?? false, waveBonus: (b.waveBonus??0)+(up.clearReward??0),
  };
}
export function towerMemory(c,t) {
  let m = c.towerMem.get(t);
  if (!m) { m = { rev: -1, level: -1, cooldown: 0, pulses: 0, chapterDamage: 0 }; c.towerMem.set(t,m); }
  const ups = starUps(t);
  if (m.rev !== c.revision || m.level !== t.level || m.stars !== t.stars || m.levelRoll !== t.levelRoll || m.ups !== ups || m.upCount !== ups.length) {
    m.base = model(c,t.type,t.level,t.branch,t.stars,plotReach(c,t.plotId),towerRolls(t)); m.levelRoll=t.levelRoll; m.rev = c.revision; m.level = t.level; m.stars=t.stars;
    m.ups = ups; m.upCount = ups.length;
  }
  return m;
}
export function auras(c) {
  for (const t of c.s.towers) {
    t.cheered = dist2(t,c.s.hero) <= c.s.hero.auraR ** 2;
    t.range = towerMemory(c,t).base.range;
  }
}
export function moveHero(c) {
  const h = c.s.hero, x = h.x, z = h.z;
  const step = c.walkSpeed*DT*(c.s.fever.t ? FEVER.speed : 1);
  const dx = c.mx*step, dz = c.mz*step;
  if (dx || dz) {
    if (walkable(c,x+dx,z+dz)) { h.x += dx; h.z += dz; }
    else {
      if (dx && walkable(c,x+dx,z)) h.x += dx;
      if (dz && walkable(c,h.x,z+dz)) h.z += dz;
    }
  }
  h.speed = Math.hypot(h.x-x,h.z-z)/DT;
  h.moving = h.speed > 1e-6;
  if (h.moving) h.yaw = Math.atan2(h.x-x,h.z-z);
  h.throwT += DT;
}
function onPad(c,p) {
  return p && (c.s.hero.x-p.padX)**2+(c.s.hero.z-p.padZ)**2 <= c.foot.padRadius**2;
}
// v2.1.1: with nearTowers (the game's setting) the hero is at the open plot whose centre is nearest within
// FOOTPRINT.nearRadius, so walking up to a tower or an empty plot from any side opens it; the pads are gone from
// the field and no longer count (a bot then stands inside the ring, bot.js). Without nearTowers (the measurement
// tools) only the pad counts, as before.
function plotAt(c) {
  if (c.nearTowers) {
    const h=c.s.hero, r2=c.foot.nearRadius**2;
    let near=null, best=Infinity;
    for (const p of c.s.plots) {
      if (!p.open) continue;
      const d=(h.x-p.x)**2+(h.z-p.z)**2;
      if (d<=r2 && d<best) { near=p; best=d; }
    }
    return near;
  }
  for (const p of c.s.plots) if (p.open && onPad(c,p)) return p;
  return null;
}
// v2.1.1: building beside the plot lets the hero stand on it, and the new tower would then hold him inside its
// footprint (walkable() refuses every step). Step him just outside it, straight out from the centre, or towards
// the plot's pad (open ground for every plot) when that spot is blocked or he stands on the centre.
function clearOfTower(c,p) {
  const h=c.s.hero, r=c.foot.tower+c.foot.hero;
  const dx=h.x-p.x, dz=h.z-p.z, d=Math.hypot(dx,dz);
  if (d>=r) return;
  const out=r+1e-3;
  let x=p.x+dx/d*out, z=p.z+dz/d*out;
  if (!(d>1e-6) || !walkable(c,x,z)) {
    const px=p.padX-p.x, pz=p.padZ-p.z, pd=Math.hypot(px,pz);
    x=p.x+px/pd*out; z=p.z+pz/pd*out;
  }
  h.x=x; h.z=z;
}
export function wake(c) {
  const phase=c.s.phase;
  const consumeBoost=!c.replayCountdown && (phase==='build' || phase==='wave' || phase==='countdown');
  for (const t of c.s.towers) {
    if (!c.replayCountdown) t.buildT += DT;
    t.fireT += DT;
    if (consumeBoost) t.overdrive = dec(t.overdrive,DT);
    const near = (t.stunned || t.disabled) && (dist2(c.s.hero,t) <= HERO.wakeR**2 || onPad(c,c.plotById.get(t.plotId)));
    if (near && t.stunned > 0) { t.stunned = 0; c.emit('wake',{towerId:t.id,what:'stun'}); }
    t.stunned = dec(t.stunned,DT);
    t.wakeDwell = near && t.disabled ? Math.min(HERO.wakeTime,t.wakeDwell+DT) : 0;
    if (t.disabled && t.wakeDwell >= HERO.wakeTime-1e-9) {
      t.disabled = 0; t.wakeDwell = 0; c.emit('wake',{towerId:t.id,what:'disable'});
    }
    t.disabled = dec(t.disabled,DT);
  }
}
function upgrade(c,t,p,cost) {
  if (c.s.hero.swapTowerId===t.id) c.s.hero.swapTowerId=undefined;
  addMoney(c.s, p.paid-cost); p.paid = p.payCarry = 0;
  t.level++; t.branchId = t.level >= 4 ? TOWERS[t.type].branches[t.branch].id : null;
  t.buildT = 0; if (c.padId===p.id) c.s.hero.armT = 0; c.everUpgrade = true;
  c.emit('upgrade',{ plotId:p.id,towerId:t.id,level:t.level,branch:t.branch,branchId:t.branchId });
  // The roll always happens (replays stay aligned); only damaging towers can keep a star.
  if (random(c)<LUCK.starChance && canStar(c,t,towerMemory(c,t).base)) giveStar(c,t);
  if (t.level===5) applySpin(c,t,p,cost,true);
  else bump(t,'invested',cost);
}
function star(c,t,p,cost) {
  addMoney(c.s,p.paid-cost);
  p.paid=p.payCarry=0;
  t.buildT=0;
  if (c.padId===p.id) c.s.hero.armT=0;
  c.everUpgrade=true;
  applySpin(c,t,p,cost,false);
}

function statValue(c,b,key) {
  switch (key) {
    case 'yield': return yieldPerWave(c,b);
    case 'crit': case 'slow': return 100*b[key];
    case 'preyDamage': return b.hunt.mul;
    case 'blastRadius': return b.splash;
    case 'clearReward': return 100*b.waveBonus;
    case 'trapStock': return b.traps;
    case 'wetTime': return b.wet;
    case 'swarmSize': return b.bees;
    case 'chainTargets': return b.chains;
    case 'beamHeat': return b.beam.rampTime;
    default: return b[key];
  }
}

function applySpin(c,t,p,cost,levelUp) {
  const before=towerMemory(c,t).base, roll=spinStar(c,t.type,t,before), {result,jackpot}=roll;
  if (levelUp) t.levelRoll=roll;
  else t.starUps=[...starUps(t),roll];
  const after=towerMemory(c,t).base;
  t.range=after.range;
  const refund=jackpot ? cost : result==='refund' ? Math.floor(cost*STAR.bonus.refund) : 0;
  if (refund) addMoney(c.s,refund);
  bump(t,'invested',cost-refund);
  const family=TOWERS[t.type];
  const change=key=>({key,before:statValue(c,before,key),after:statValue(c,after,key)});
  const growth=change(family.kind==='attack' ? 'dmg' : family.kind==='support' ? 'wetTime' : 'yield');
  const pending=c.s.run.starReceipts??=[];
  const sequence=(c.s.run.starSequence??0)+1; c.s.run.starSequence=sequence;
  const receipt={receipt:sequence,towerId:t.id,plotId:p.id,name:family.branches[t.branch].name,x:t.x,z:t.z,
    star:starUps(t).length,result,jackpot,reel:starPool(t.type),cost,refund,growth,
    effect:result==='refund' ? null : change(result),amount:result==='refund' ? refund : strengthOf(roll)*STAR.bonus[result]};
  pending.push(receipt); c.settleBoard();
  c.emit('starRoll',receipt);
}
export function reconcilePrices(c) {
  for (const t of c.s.towers) {
    const p = c.plotById.get(t.plotId), cost = price(c,t) || starPrice(c,t);
    if (cost > 0 && p.paid >= cost && (t.level !== 3 || t.branch)) (t.level===5 ? star : upgrade)(c,t,p,cost);
  }
}
function payFromPad(c,pad,price,remaining) {
  if (!c.s.money || remaining<=0) return 0;
  const total=pad.payCarry+DT*Math.max(price*PAD.rate,PAD.minRate);
  const whole=Math.floor(total+1e-9);
  pad.payCarry=Math.max(0,total-whole);
  const amount=Math.min(c.s.money,remaining,whole);
  c.s.money-=amount;
  return amount;
}
export function pads(c,autoBuild) {
  const h = c.s.hero;
  const pad = plotAt(c);
  if (!pad || c.padId !== pad.id) {
    h.padDwell = 0; h.armT = 0; h.padPlotId = null; h.swapTowerId = undefined; c.sellHold = null; h.soldHere = undefined;
  }
  c.padId = pad?.id ?? null;
  if (!pad) return;
  // v2.1.1: beside a plot the sheet waits until the hero slows down (PAD.nearSlow), or lingers (PAD.passDwell).
  const rate = c.nearTowers && h.padPlotId !== pad.id && h.speed >= PAD.nearSlow ? PAD.dwell/PAD.passDwell : 1;
  h.padDwell = Math.min(PAD.dwell,h.padDwell+DT*rate);
  if (h.padDwell >= PAD.dwell-1e-9) h.padPlotId = pad.id;
  const t = c.towerById.get(pad.towerId);
  if ((!t && (!autoBuild || h.soldHere)) || h.speed >= PAD.still || c.sellHold === pad.id) { h.armT = 0; return; }
  if (h.armT < PAD.arm - 1e-9) {
    h.armT = Math.min(PAD.arm,h.armT+DT);
    if (t || h.armT < PAD.arm - 1e-9) return;
  }
  if (!t) {
    buildWhileStopped(c,pad);
    return;
  }
  if (inBuildGrace(c,t) || (t.level===3 && !t.branch)) return;
  if (c.manualUpgrade) return; // v2: the `upgrade` command pays instead
  const next=price(c,t) || starPrice(c,t);
  if (!next) return;
  const amount=payFromPad(c,pad,next,next-pad.paid);
  if (amount) {
    pad.paid+=amount;
    c.emit('pay',{plotId:pad.id,amount,progress:pad.paid/next});
  }
  if (pad.paid >= next) (t.level===5 ? star : upgrade)(c,t,pad,next);
}
function lv1Reach(c,p,family) {
  const f=TOWERS[family], base=f.levels[0];
  return {range:rangeOf(c,family,base.range,reachOf(p)),minRange:base.minRange??0,air:f.air};
}
// Length is the best individual route; roads that share a stretch never add its length together.
const noReach=Object.freeze({lanes:Object.freeze([]),branches:Object.freeze([]),shared:Object.freeze([]),best:null,length:0,unique:0});
function plotCoverage(c,p,b) {
  if (!p || !b.range) return noReach;
  const open=c.s.openPaths;
  if (c.placementPaths!==open) {
    c.placementPaths=open;
    c.placementCache=new Map();
  }
  const key=[p.id,b.range,b.minRange,b.air].join('|');
  const cached=c.placementCache.get(key);
  if (cached) return cached;
  const result=measurePlacement(c.paths,open,p,b);
  c.placementCache.set(key,result);
  return result;
}
// v2 orchards: on a map with orchard plots, acorn trees grow only there and nothing else does.
const orchardOf=(c,plotId)=>{
  c.orchards??=new Map(c.data.MAP.plots.map(p=>[p.id,!!p.orchard]));
  c.hasOrchards??=c.data.MAP.plots.some(p=>p.orchard);
  return c.orchards.get(plotId)??false;
};
function siteAllows(c,p,family) {
  const orchard=orchardOf(c,p.id);
  return !c.hasOrchards || (family==='tree')===orchard;
}
function buildLength(c,p,family,lane) {
  return siteAllows(c,p,family) ? lengthInRange(c.paths.get(lane),p,lv1Reach(c,p,family)) : 0;
}
function towerCovers(c,t,lane) {
  const m=towerMemory(c,t);
  if (m.coverBase!==m.base) { m.coverBase=m.base; m.covered=new Map(); }
  if (!m.covered.has(lane)) m.covered.set(lane,lengthInRange(c.paths.get(lane),t,m.base)>=COVERED);
  return m.covered.get(lane);
}
export function options(c,plotId) {
  const p = c.plotById.get(plotId), orchard = orchardOf(c,plotId);
  const current=c.towerById.get(p?.towerId), swap=canSwap(c,current);
  const budget=c.s.money+(swap ? current.invested : 0);
  // v2.1 answers: the threats of the next wave nobody answers yet on a road this card reaches from here.
  // The marker sends the player to a pad for such a threat; the ribbon and the todo line name the card.
  const open = p?.open ? [...forecastNeeds(c),...forecastNeeds(c,['armored'])] : [];
  const s=c.s;
  if (p?.open) {
    const key=s.chapter+'/'+s.wave.latestIndex+'/'+s.mode+'/'+c.revision+'/'+s.towers.map(t=>t.id+':'+t.level+(t.branch??'')+':'+t.range).join(',');
    if (c.fitCache?.key!==key) c.fitCache={key,rows:new Map()};
  }
  return TOWER_ORDER.map(family => {
    const f = TOWERS[family], cost = levelCost(family,1);
    const misplaced = c.hasOrchards && (family==='tree') !== orchard;
    const locked = !c.s.unlocked.includes(family) || !p?.open || misplaced;
    const limitReached = f.limit !== null && c.s.towers.filter(t=>t.type===family && !(swap && t===current)).length >= f.limit;
    // perHundred: Lv1 damage per second per 100 acorns, comparable with towerInfo().next.gainPerHundred.
    const b = model(c,family,1,null,0,plotReach(c,plotId)), dps = estimate(c,family,b).dps;
    const roles = towerRoles(family);
    // lanes (v2.1): the open roads this family reaches from this plot, for the "닿는 길" chips.
    const placement=plotCoverage(c,p,b), lanes=placement.lanes;
    const answers = [...new Set(open.filter(n=>lanes.includes(n.row.pathId) && countersTrait(family,n.trait)).map(n=>n.trait))];
    const row = { family,name:f.name,role:f.role,cost,affordable:budget>=cost,shortfall:Math.max(0,cost-budget),locked,limitReached,covers:family==='tree'||lanes.length>0,
      orchard,misplaced,lanes:[...lanes],placement,range:b.range,answers,high:!!p?.high,
      air:f.air,traps:b.traps,armorGood:['blast','poison','elec','beam','pierce'].includes(f.dtype),
      kind:roles.kind,support:roles.support,strong:roles.strong,weak:roles.weak,
      dps,perHundred:per100(dps,cost),fit:p?.open?fitFor(c,p,family,lanes):0 };
    if (b.beam) row.heatTime=b.beam.rampTime;
    if (family === 'tree') {
      row.yieldPerWave = yieldPerWave(c,b);
      row.paybackWaves = payback(cost,row.yieldPerWave);
      row.wavesLeft=wavesLeft(c);
    }
    return row;
  });
}
const attacking=o=>o.kind==='attack';
// The "추천" ribbon. The first defender is the cheapest attacking tower that reaches the lane (the
// chapter 1 lesson's sling), not the splash answer to the next wave. After that, the ribbon follows
// the next wave's threats that no built tower answers yet, so it teaches building wide for roles.
export function recommendedBuild(options,s) {
  const usable=options.filter(o=>!o.locked && !o.limitReached && o.covers!==false);
  const defenders=s.towers.filter(t=>t.type!=='tree' && t.type!=='fountain');
  if(!defenders.length) {
    const first=usable.filter(o=>attacking(o) && o.affordable).sort((a,b)=>a.cost-b.cost)[0];
    if(first) return first.family;
  }
  // v2.1: a card that answers a threat nobody answers yet on a road it reaches from this pad (sim: answers)
  // takes the ribbon. The marker and the todo line send the player here for that threat; the ribbon used to
  // weigh the whole village instead, and a newcomer answered "떼로 와요" on the west road with three hives.
  const urgent={hidden:8,flying:4,swarm:4,fast:4,armored:2};
  const weight=o=>(o.answers ?? []).reduce((sum,trait)=>sum+(urgent[trait] ?? 0),0);
  const answer=usable.filter(o=>weight(o)>0).sort((a,b)=>weight(b)-weight(a) || Number(b.affordable)-Number(a.affordable) || a.cost-b.cost)[0];
  if(answer) return answer.family;
  const threats=new Set(s.wave.preview.flatMap(row=>row.threats ?? row.traits));
  if (s.wave.nextMod==='swarm') threats.add('swarm');
  const covered=new Set(s.towers.flatMap(t=>towerRoles(t.type,t.level,t.branch).strong));
  // v2.1: the next wave's moles count only for a card that reaches their road from this pad (a leaf trap card on a
  // north pad took the ribbon while the moles walked in from the east).
  const moleRoads=new Set(s.wave.preview.filter(row=>(row.threats ?? row.traits).includes('hidden')).map(row=>row.pathId));
  const nearMoles=o=>!Array.isArray(o.lanes) || o.lanes.some(id=>moleRoads.has(id));
  let best=null,bestScore=-Infinity;
  for(const o of usable) {
    // fit (sim): how this family answers the threats still coming on the lanes this plot reaches,
    // after the towers that already answer them there. The next wave adds a nudge.
    let score=Number(o.affordable)*2 + Number(attacking(o)) + 8*(Number.isFinite(o.fit) ? o.fit : 0);
    for(const threat of threats) {
      if(threat==='hidden' && !nearMoles(o)) continue;
      const open=!covered.has(threat);
      if(o.strong.includes(threat)) score+=(open ? 3 : 0.5)*(threat==='hidden' && open ? 2 : 1);
      if(o.weak.includes(threat)) score-=open ? 1 : 0.25;
    }
    if(score>bestScore) {best=o;bestScore=score;}
  }
  return best?.family ?? options.find(o=>!o.locked && !o.limitReached)?.family;
}

function buildWhileStopped(c,p) {
  const s=c.s;
  let family=p.selectedFamily;
  if (!family) {
    // Waiting at an empty site with an empty wallet needs no forecast or placement calculations.
    if (!s.unlocked.some(f=>s.money>=levelCost(f,1) && siteAllows(c,p,f) && buildable(s,f))) return;
    family=recommendedBuild(options(c,p.id),s);
  }
  if (family && buildable(s,family) && s.money>=levelCost(family,1)) buildTower(c,p,family,true);
}
function buildTower(c,p,family,swappable,refund=0) {
  const cost=levelCost(family,1);
  const tower = { id:newId(c),plotId:p.id,type:family,level:1,stars:0,starUps:[],branch:null,branchId:null,x:p.x,z:p.z,yaw:0,
    targetId:null,fireT:99,beams:[],stunned:0,disabled:0,wakeDwell:0,cheered:false,overdrive:0,
    range:0,targetMode:TOWERS[family].target ?? 'first',dmgDealt:0,kills:0,invested:cost,buildT:0 };
  addMoney(c.s,refund-cost); p.towerId=tower.id; p.selectedFamily=undefined; c.s.hero.armT=0;
  c.s.hero.swapTowerId=swappable ? tower.id : undefined;
  c.s.towers.push(tower); c.towerById.set(tower.id,tower); auras(c);
  if (c.nearTowers) clearOfTower(c,p);
  c.emit('build',{plotId:p.id,towerId:tower.id,family});
}
function removeTower(c,p,t,refund) {
  c.sellHold=null; p.paid=p.payCarry=0; p.towerId=null; c.s.hero.armT=0; c.s.hero.swapTowerId=undefined;
  c.towerById.delete(t.id); c.s.towers.splice(c.s.towers.indexOf(t),1);
  // The sold tower's leaf traps leave the road with it.
  let keep=0;
  for (const q of c.s.traps) if (q.owner!==t.id) c.s.traps[keep++]=q;
  c.s.traps.length=keep;
  if (t.levelRoll || t.starUps?.length) {c.settleBoard(); c.emit('checkpoint',{kind:'wave'});}
  c.emit('sell',{plotId:p.id,refund});
}
export function padCommand(c,cmd) {
  const p = c.plotById.get(cmd.plotId);
  if (!p) return 'badArg';
  if (!p.open || c.s.hero.padPlotId !== p.id) return 'notOnPad';
  const t = c.towerById.get(p.towerId);
  if (cmd.type==='build' || cmd.type==='select') {
    const select=cmd.type==='select', family=cmd.family;
    if (t && !(select && canSwap(c,t))) return 'occupied';
    if (!TOWER_ORDER.includes(family)) return 'badArg';
    if (!c.s.unlocked.includes(family) || !siteAllows(c,p,family)) return 'locked';
    if (t?.type===family) return;
    if (!buildable(c.s,family)) return 'limit';
    if (select && !t) {
      p.selectedFamily=family; c.s.hero.soldHere=undefined; return;
    }
    const refund=t?.invested ?? 0;
    if (c.s.money+refund<levelCost(family,1)) return 'money';
    if (t) removeTower(c,p,t,refund);
    buildTower(c,p,family,select,refund); return;
  }
  if (!t) return 'empty';
  if (cmd.type === 'holdSell') {
    if (cmd.on !== true) return 'badArg';
    c.sellHold = p.id; c.s.hero.armT = 0;
    return;
  }
  if (cmd.type === 'sell') {
    const refund = refundFor(t,p);
    addMoney(c.s,refund); removeTower(c,p,t,refund); auras(c);
    c.s.hero.soldHere=true; return;
  }
  if (cmd.type === 'upgrade') {
    if (t.level===3 && !t.branch) return 'branch';
    const cost=price(c,t) || starPrice(c,t), due=Math.max(0,cost-p.paid);
    if (!cost) return 'maxed';
    if (c.s.money<due) return 'money';
    c.s.money-=due; p.paid+=due; c.emit('pay',{plotId:p.id,amount:due,progress:1});
    (t.level===5 ? star : upgrade)(c,t,p,cost); return;
  }
  if (cmd.type === 'targetMode') {
    if (!['first','strong','close','last'].includes(cmd.mode)) return 'badArg';
    t.targetMode = cmd.mode; c.emit('targetMode',{towerId:t.id,mode:cmd.mode}); return;
  }
  if (cmd.branch !== 'A' && cmd.branch !== 'B') return 'badArg';
  if (t.level !== 3) return 'notLv3';
  if (t.branch) return 'hasBranch';
  const limit=TOWERS[t.type].branches[cmd.branch].limit;
  if (limit!=null && branchCount(c,t.type,cmd.branch)>=limit) return 'limit';
  const cost=price(c,t), remaining=Math.max(0,cost-p.paid);
  if (c.s.money<remaining) return 'money';
  t.branch=cmd.branch;
  upgrade(c,t,p,cost);
}
// Panel economics (§20.D D17): DPS per 100 acorns on one stationary target (the panel's dps: mirror
// at full heat, a shared poison pool once). Compare a new build's perHundred with an upgrade's
// gainPerHundred (marginal ΔDPS per 100 acorns of its price).
const per100=(dps,acorns)=>acorns>0 ? Math.round(dps/acorns*1000)/10 : 0;
// Expected acorns per wave: gold pieces are worth COIN.goldMul, markets add their share of the clear bonus.
function yieldPerWave(c,b) {
  if (!b.yield) return 0;
  const harvest=treeYield(c,b)*(1+b.goldShare*(COIN.goldMul-1));
  const clear=COIN.waveBase+COIN.waveStep*Math.min(c.s.wave.next??c.s.wave.latest,ENDLESS.maxRewardIndex);
  return Math.round((harvest+b.waveBonus*clear)*10)/10;
}
export function payback(cost,next,current=0) {
  const tenths=Math.round(next*10)-Math.round(current*10);
  return tenths>0 ? Math.ceil(cost*10/tenths) : null;
}
function wavesLeft(c) {
  if (c.s.mode==='endless') return null;
  const total=c.data.WAVES.reduce((n,w)=>n+w.length,0);
  return Math.max(0,total-c.s.wave.latest);
}
// A family's panel DPS for an unbuilt tower (no stars).
function estimate(c,family,b) { return describe(c,{type:family},b); }
function describe(c,t,b) {
  const m = t.id!==undefined ? towerMemory(c,t) : { base:null };
  const dps=panelDps(c,t.type,b);
  const parts = [];
  if (t.type === 'trap') {
    if (b.bare) parts.push('큰 적 발밑에 깔아요 · 뒤집히면 '+b.bare+'초 동안 갑옷이 안 통해요');
    else if (b.pop) parts.push('덫 '+b.traps+'개까지 · 한 번에 '+b.pop+'m 안을 모두 튕겨요');
    else parts.push('덫 '+b.traps+'개까지 · 퐁 '+b.stun+'초');
    if (b === m.base) parts.push('길에 깔린 덫 '+c.s.traps.filter(q=>q.owner===t.id).length+'개');
  }
  if (b.melt) parts.push('독 맞은 적이 받는 피해 +'+Math.round(b.melt*100)+'%');
  if (b.yield) parts.push('웨이브마다 도토리 '+Math.round(yieldPerWave(c,b)));
  if (b.waveBonus) parts.push('보너스 +'+Math.round(b.waveBonus*100)+'%');
  return { dps,dpsNote:b.beam?'가열 최대':b.bees?'독 최대':t.type==='trap'?'밟을 때':'',utility:parts.join(' · ') };
}
function panelDps(c,family,b) {
  const shots = b.bees || b.shots;
  const dps = b.beam ? b.dmg*b.beam.mult*b.rate/4 : b.dmg*b.rate*shots;
  // A second sling shot, or a leaf trap that springs again (v2.1).
  const extra = family === 'sling' || family === 'trap' ? 1+c.doubleShot : 1;
  // Expected hits on one stationary, nominal 0.5 m body at the center of the shell.
  // Shards land at a uniform distance in [0.35,1.35) primary splash radii.
  let shardDps=0;
  if (family==='cannon') {
    const chance=r=>Math.min(1,Math.max(0,((r+NOMINAL_ENEMY_RADIUS)/b.splash-FLIGHT.shardMinR)/FLIGHT.shardSpread));
    if (b.burst) shardDps+=b.rate*b.burst.count*b.burst.dmg*chance(b.burst.splash);
    if (c.special.shrapnel) shardDps+=b.rate*(PERK_RULE.shards+c.special.shrapnel-1)*b.dmg*PERK_RULE.shardDmg*
      chance(stat(c,family,'splash',FLIGHT.shrapnelSplash));
  }
  const mark=b.id==='sniper'||family==='trap'?(c.special.mark??0)*PERK_RULE.mark:0;
  const frozenHits=b.freezeEvery?Math.min(b.freezeEvery,Math.max(0,Math.ceil(b.freezeDur*b.rate-1e-9)-1)):0;
  const shatter=b.freezeEvery?frozenHits/b.freezeEvery:0;
  const vulnerability=1+mark+shatter*(c.special.shatter??0)*PERK_RULE.shatter;
  const damage = (dps*extra+shardDps)*(1+b.crit)*vulnerability+(b.poison*b.poisonMax);
  return Math.round(damage*10)/10;
}
export function buildPerHundred(c,plotId,family) {
  const b=model(c,family,1,null,0,plotReach(c,plotId));
  return per100(panelDps(c,family,b),levelCost(family,1));
}
// v2 branch advice: weigh the threats still to come this chapter on the lanes this tower reaches
// (story: the remaining waves' groups at tuned counts and HP; endless: the preview) and recommend the
// branch whose strong/weak role tags answer them best. null when the branches tie (within 10 %).
const SWARM_WEIGHT=4;
export function threatWeights(c,t) {
  const b=towerMemory(c,t).base;
  return laneWeights(c,roadForecast(c,t,b));
}
// Upgrades can reach just beyond the current circle, so branch advice looks one metre farther.
function roadForecast(c,t,b) {
  const reach={...b,range:b.range+1};
  return id=>lengthInRange(c.paths.get(id),t,reach)>=COVERED;
}
function laneWeights(c,reachesLane,lanes=null) {
  const s=c.s, weights=Object.create(null);
  const reaches=new Map();
  const covers=path=>{
    if (!reaches.has(path)) reaches.set(path,reachesLane(path));
    return reaches.get(path);
  };
  const add=(type,path,health,elite)=>{
    const a=ENEMIES[type];
    if (!a || a.traits.includes('event') || !covers(path)) return;
    // v2: the damage a lane needs per second is HP × speed (a fast animal spends less time in reach),
    // so slow armoured bodies no longer outweigh the runners that actually reach the barn.
    const hp=health*a.speed;
    for (const tag of threatsOf({type,elite})) {
      // A swarm is many small bodies: it costs a single-target tower far more than its HP says.
      const w=tag==='swarm' ? hp*SWARM_WEIGHT : hp;
      weights[tag]=(weights[tag]??0)+w;
      if (lanes) { lanes[path]??=Object.create(null); lanes[path][tag]=(lanes[path][tag]??0)+w; }
    }
  };
  if (s.mode==='story') {
    const waves=c.data.WAVES[s.chapter-1]??[];
    const first=firstGlobal(c);
    for (let i=Math.max(0,s.wave.latestIndex);i<waves.length;i++) for (const g of waves[i].groups) {
      add(g.enemy,g.path,forecastGroup(c,g,first+i),g.elite);
    }
  } else for (const row of s.wave.preview) for (const enemy of row.enemies)
    add(enemy,row.pathId,enemyHp(c,enemy,row.pathId,s.wave.next??s.wave.latest)*10,false);
  return weights;
}
// How well a family fits a plot for the rest of the chapter: (strong − ¼ weak threat HP) / all threat
// HP on the lanes its Lv1 reaches, in [−0.25, 1]. Cached; the tray ribbon and the bots read it.
// A threat already answered on a lane counts less for each tower that answers it there, so the
// ribbon spreads roles instead of stacking the same tower.
function fitFor(c,p,family,roads) {
  const s=c.s;
  const id=p.id+'/'+family;
  if (!c.fitCache.rows.has(id)) {
    let fit=0;
    if (roads.length) {
      const lanes=Object.create(null);
      const w=laneWeights(c,id=>roads.includes(id),lanes);
      const total=Object.values(w).reduce((a,v)=>a+v,0), r=towerRoles(family);
      let score=0;
      for (const [path,tags] of Object.entries(lanes)) for (const [tag,hp] of Object.entries(tags)) {
        const sign=roleSign(r,tag);
        if (!sign) continue;
        const answered=sign>0 ? s.towers.filter(t=>coversThreat(c,t,path,tag,true)).length : 0;
        score+=sign*hp/(1+answered);
      }
      if (total) fit=score/total;
    }
    c.fitCache.rows.set(id,Math.round(fit*100)/100);
  }
  return c.fitCache.rows.get(id);
}
// v2.1: the advice reads each road the tower reaches. A threat that other branched towers on that road
// already answer counts half as much per answering tower, so a road does not fill up with one branch
// (with every sling advised 'rapid' against the crows of all four roads, nothing was left for the bear),
// and crowned elites and bosses count double: a boss that reaches the barn ends the run.
const TANK_WEIGHT=2, ANSWERED=0.5;
export function branchAdvice(c,t) {
  const f=TOWERS[t.type];
  if (t.level!==3 || t.branch || f.kind==='economy') return null;
  const b=towerMemory(c,t).base, lanes=Object.create(null);
  laneWeights(c,roadForecast(c,t,b),lanes);
  const need=Object.create(null);
  let total=0;
  for (const [path,tags] of Object.entries(lanes)) for (const [tag,hp] of Object.entries(tags)) {
    const others=c.s.towers.filter(o=>o!==t && o.level>=4 && coversThreat(c,o,path,tag,true)).length;
    const w=hp*(tag==='tank'?TANK_WEIGHT:1);
    need[tag]=(need[tag]??0)+w*ANSWERED**others;
    total+=w;
  }
  if (!total) return null;
  const score=key=>{
    const r=towerRoles(t.type,4,key);
    return r.strong.reduce((n,tag)=>n+(need[tag]??0),0)-r.weak.reduce((n,tag)=>n+(need[tag]??0),0);
  };
  // A branch at its limit (eight snipers a run) is never advised: the other one is.
  const full=key=>{ const limit=f.branches[key].limit; return limit!=null && branchCount(c,t.type,key)>=limit; };
  if (full('A') || full('B')) return full('A') ? (full('B') ? null : 'B') : 'A';
  const [a,b2]=['A','B'].map(score);
  if (Math.abs(a-b2)<0.1*total) return null;
  return a>b2?'A':'B';
}
function previewBranch(c,t,key,branch,cost,advice=null) {
  const b=model(c,t.type,4,key,t.stars,plotReach(c,t.plotId));
  const range=b.range;
  const {dps,dpsNote,utility}=describe(c,t,b);
  // The carpet trap tosses everyone within its pop radius: an area card.
  const splash=b.id==='freeze' ? range : b.splash || b.pop;
  const shots=b.bees || b.shots;
  // Focused volleys share a target. Area attacks hit every body inside their radius.
  const targets=splash ? null : !b.rate ? 0 : b.id==='queen' ? shots : Math.max(b.chains,b.beam?.beams??1,b.pierce);
  let dpsTotal=targets===null ? null : dps*targets;
  if (b.chains>1 && targets!==null) dpsTotal=dps*(1-STATUS.chainFalloff**targets)/(1-STATUS.chainFalloff);
  if (b.id==='queen') {
    // Single-target DPS already includes every sting. Only the poison pool repeats per victim.
    dpsTotal=dps+(targets-1)*b.poison*b.poisonMax;
  }
  const roles=towerRoles(t.type,4,key), base=towerMemory(c,t).base, now=describe(c,t,base);
  const before=now.dps, total=dps;
  const row={ key,id:branch.id,name:branch.name,desc:branch.desc,cost,count:branchCount(c,t.type,key),limit:branch.limit??null,
    range,targets,shots,chains:b.chains,beams:b.beam?.beams??0,splash,air:b.air,traps:b.traps,dtype:b.dtype,
    dps,dpsNote,utility,dpsTotal:dpsTotal===null?null:Math.round(dpsTotal*10)/10,
    strong:roles.strong,weak:roles.weak,dpsGain:before>0 ? Math.round((total-before)/before*1000)/1000 : null,
    perHundred:per100(total,t.invested+cost),gainPerHundred:per100(total-before,cost),recommended:advice===key };
  if (t.type==='tree') {
    row.yieldPerWave=yieldPerWave(c,b);
    row.paybackWaves=payback(cost,row.yieldPerWave,yieldPerWave(c,base));
  }
  return row;
}
function nextModel(c,t) {
  return model(c,t.type,t.level+1,t.branch,t.stars,plotReach(c,t.plotId),undefined,t.level===4 ? 1 : 0);
}
const dpsGain=(before,after)=>before>0 ? Math.round((after-before)/before*1000)/1000 : null;
export function towerTag(c,id) {
  const t=c.towerById.get(id);
  if (!t) return null;
  const p=c.plotById.get(t.plotId), base=towerMemory(c,t).base;
  const branchPending=t.level===3 && !t.branch, nextCost=price(c,t), cost=starPrice(c,t);
  const row={family:t.type,level:t.level,branchPending,nextCost,paid:p.paid,
    starLevel:starUps(t).length,starMax:t.type==='tree' ? STAR.max : null,starCost:cost||null,starDue:cost ? Math.max(0,cost-p.paid) : null,
    dps:panelDps(c,t.type,base),next:null};
  if (t.type==='tree') row.yieldPerWave=yieldPerWave(c,base);
  if (nextCost && !branchPending) {
    const nb=nextModel(c,t), dps=panelDps(c,t.type,nb);
    row.next={dps,dpsGain:dpsGain(row.dps,dps)};
    if (t.type==='tree') row.next.yieldPerWave=yieldPerWave(c,nb);
  }
  return row;
}
export function info(c,id) {
  const t = c.towerById.get(id);
  if (!t) return null;
  const f = TOWERS[t.type], p = c.plotById.get(t.plotId), b = towerMemory(c,t).base, nextCost = price(c,t);
  const branch = t.branch ? f.branches[t.branch] : null;
  const choice = t.level === 3 && !branch;
  const now = describe(c,t,b), invested = t.invested;
  let nextPreview = null, next = null;
  if (nextCost && !choice) {
    const nb = nextModel(c,t), n = describe(c,t,nb);
    nextPreview = { dps:n.dps, desc:n.utility || ('초당 피해 '+n.dps) };
    next = upgradeRow(c,t,b,nb,now,n,nextCost);
  }
  const roles = towerRoles(t.type,t.level,t.branch);
  const placement=plotCoverage(c,p,b);
  const row = { family:t.type,name:f.name,level:t.level,stars:t.stars,branchId:t.branchId,branchName:t.level>=4?branch.name:null,pendingBranch:t.level===3 && branch ? branch.name : null,...now,
    kind:roles.kind,support:roles.support,strong:roles.strong,weak:roles.weak,perHundred:per100(now.dps,invested),
    range:b.range,dmgDealt:t.dmgDealt,kills:t.kills,targetMode:t.targetMode,nextCost,paid:p.paid,due:due(c,t),
    lanes:[...placement.lanes],placement,
    high:!!p.high,
    overdrive:t.overdrive,
    ...starInfo(c,t,p),
    armed:!inBuildGrace(c,t) && c.s.hero.padPlotId === p.id && c.s.hero.armT >= PAD.arm-1e-9,nextPreview,next,
    branchChoice:choice ? (advice=>Object.entries(f.branches).map(([key,v])=>previewBranch(c,t,key,v,nextCost,advice)))(branchAdvice(c,t)) : null,
    sellValue:refundFor(t,p) };
  if (b.beam) row.heatTime=b.beam.rampTime;
  if (t.type === 'tree') {
    row.yieldPerWave = yieldPerWave(c,b); row.wavesLeft = wavesLeft(c);
    if (row.starCost) {
      const floor=model(c,t.type,5,t.branch,t.stars,plotReach(c,t.plotId),towerRolls(t),1);
      row.nextStarYield=yieldPerWave(c,floor);
    }
    row.paybackWaves=next?.paybackWaves ?? (row.starCost ? payback(row.starCost,row.nextStarYield,row.yieldPerWave) : null);
  }
  return row;
}
// v2.2 star upgrades in the panel: how many (of STAR.max), the next one's price and what is still due, the reel the
// next spin uses (null below Lv5), the results kept so far, what they add up to and a line naming them
// ('공격 +40% · 속도 +15% · 돌려받기 1번'; '' before the first star).
function starInfo(c,t,p) {
  const ups=starUps(t), cost=starPrice(c,t), rolls=towerRolls(t), bonus=starBonus(rolls);
  return { starLevel:ups.length,starMax:t.type==='tree' ? STAR.max : null,starCost:cost||null,starDue:cost ? Math.max(0,cost-p.paid) : null,
    starPool:t.level===5 ? [...starPool(t.type)] : null,starRolls:[...rolls],starBonus:bonus,
    starLine:starLine(bonus,rolls.filter(roll=>symbolOf(roll)==='refund').length) };
}
// What the next level buys: absolute values, gains, and the marginal damage per 100 acorns spent
// (compare with buildOptions().perHundred of a new Lv1 tower).
function upgradeRow(c,t,b,nb,now,n,cost) {
  const range = nb.range;
  const total = n.dps, before = now.dps;
  const row = { level:t.level+1,cost,dps:n.dps,dpsGain:dpsGain(before,total),
    range:Math.round(range*100)/100,rangeGain:Math.round((range-t.range)*100)/100,
    perHundred:per100(total,t.invested+cost),gainPerHundred:per100(total-before,cost),utility:n.utility };
  if (t.type === 'tree') {
    row.yieldPerWave = yieldPerWave(c,nb);
    row.paybackWaves = payback(cost,row.yieldPerWave,yieldPerWave(c,b));
  }
  return row;
}
// v1.2 opening: before the first tower, recommend the open plot whose Lv1 tower (best affordable
// attacking family) covers the most lane, range including a nominal body; ties go toward the
// middle of the lane, then plot order.
export function firstPlot(c) {
  const s=c.s, open=s.openPaths.map(id=>c.paths.get(id));
  const families=s.unlocked.filter(f=>TOWERS[f].kind==='attack' && levelCost(f,1)<=s.money && buildable(s,f));
  return rankOpening(s.plots.filter(p=>p.open && !p.towerId && !orchardOf(c,p.id)),open,families,
    (p,f)=>plotCoverage(c,p,lv1Reach(c,p,f)));
}
// The open plot that best covers a road (or a sky lane) for an affordable air attacker. v2.1: flyers
// follow the roads, so this is the pad beside the road they slipped through on.
export function skyPlot(c,pathId) {
  const s=c.s, route=c.paths.get(pathId);
  if (!route) return null;
  const fams=s.unlocked.filter(f=>TOWERS[f].air && TOWERS[f].kind==='attack' && levelCost(f,1)<=s.money && buildable(s,f));
  let best=null, bestLength=0;
  for (const p of s.plots) if (p.open && !p.towerId && !orchardOf(c,p.id)) for (const f of fams) {
    const anti=c.data.MAP.plots.find(m=>m.id===p.id)?.antiAir ? 1.5 : 1;
    const reached=buildLength(c,p,f,pathId);
    if (reached<COVERED) continue;
    const length=reached*anti;
    if (length>bestLength) { best=p; bestLength=length; }
  }
  return best;
}
export const recentAirLeak=c=>c.airLeak && c.s.t-c.airLeak.t<15 ? c.airLeak : null;
// The marker is read by the todo line, the UI (every 200 ms) and the probe bots within one step:
// work it out once per step (sim time), command and wallet.
export function recommend(c) {
  const key=c.s.t+'/'+c.commands+'/'+c.s.money;
  if (c.recommendMemo?.key!==key) c.recommendMemo={key,id:advise(c,forecastNeeds(c))};
  return c.recommendMemo.id;
}
// A family the player has unlocked and may still build (its limit).
const buildable=(s,f)=>s.unlocked.includes(f) && (TOWERS[f].limit===null || s.towers.filter(t=>t.type===f).length<TOWERS[f].limit);
// An open pad where such a tower answers this need on its road.
const answers=(c,p,n)=>p.open && !p.towerId && c.s.unlocked.some(f=>
  buildable(c.s,f) && countersTrait(f,n.trait) && buildLength(c,p,f,n.row.pathId)>=COVERED);
// Needs with no such pad left: only selling a tower beside that road makes room (todo.js says so).
export const unanswerable=(c,needs)=>needs.filter(n=>!c.s.plots.some(p=>answers(c,p,n)));
function advise(c, all) {
  const s = c.s;
  // v2.1: a need no open pad can answer no longer sends the marker to some other road's pad (a newcomer
  // with a full north road put seven towers on the east road while the moles walked in from the north).
  const stuck=unanswerable(c,all), needs=stuck.length ? all.filter(n=>!stuck.includes(n)) : all;
  if (!s.towers.length && s.mode==='story' && s.chapter===1) {
    const first=firstPlot(c);
    if (first) return first.id;
  }
  // v2: a crow just got through. Point at the plot under its sky lane.
  const air=recentAirLeak(c), sky=air && skyPlot(c,air.path);
  if (sky) return sky.id;
  const defenders=new Map(s.wave.preview.map(row=>[row.pathId,s.towers.filter(t=>
    towerMemory(c,t).base.rate>0 && towerCovers(c,t,row.pathId))]));
  // Set up the newly opened east bend before sending the player back north.
  // v2.1: a leaf trap and an attacker whose circles overlap on the road work as a pair: the trap throws the moles up
  // into the attacker's reach.
  if (s.mode==='story' && s.chapter===2 && s.wave.latestIndex<=2 && c.paths.has('E')) {
    const hidden=needs.some(n=>n.row.pathId==='E' && n.trait==='hidden');
    const trap=s.towers.find(t=>t.type==='trap' && coversThreat(c,t,'E','hidden'));
    const guard=s.towers.filter(t=>t.type!=='tree' && t.type!=='trap' && towerCovers(c,t,'E'));
    if (hidden || guard.length<2) {
      const family=hidden?'trap':guard.some(t=>t.type==='cannon')?'sling':'cannon';
      if (s.money<levelCost(family,1)) return null;
      let best=null, score=0;
      for (const p of s.plots) if (p.open && !p.towerId && p.chapter===2 && buildable(s,family)) {
        const length=buildLength(c,p,family,'E');
        if (length<COVERED) continue;
        const reach=lv1Reach(c,p,family).range;
        const partner=hidden ? guard : trap?[trap]:[];
        const overlap=partner.some(t=>dist2(p,t)<(reach+t.range)**2);
        const weight=length*(overlap?2:1);
        if (weight>score) { best=p; score=weight; }
      }
      if (best) return best.id;
    }
  }
  const need=towerNeeds(c), armour=forecastNeeds(c,['armored']);
  // v2.1 tall before wide, road by road. Once every road on the forecast has a pair of defenders and
  // nothing coming lacks an answer (a missing counter, armour included, still comes first: only a new
  // tower answers it), the marker follows the front: the open road with the most threat still to come
  // per defender level. Its towers grow to an average of GROW.full levels, also while the next level
  // still has to be saved for; after that the front gets one more tower.
  // (v2 grew the whole village to GROW.full and never looked at which road was thin: the hint
  // follower held the new east road of chapter 2 with two towers. Before that the marker offered a
  // new pad during every wave, and the same follower ended the chapter with 25 towers at Lv3.)
  const guards=s.towers.filter(t=>towerMemory(c,t).base.rate>0);
  const lane=id=>guards.filter(t=>towerCovers(c,t,id));
  const forecast=defenders.size ? [...defenders.values()] : s.openPaths.map(lane);
  if (forecast.length && !needs.length && !armour.length && forecast.every(towers=>towers.length>=2)) {
    const grove=s.wave.preview.length ? orchardPlot(c)?.id ?? treeUpgrade(c)?.plotId : null;
    if (grove) return grove;
    const pressure=lanePressure(c);
    let front=null, most=0, towers=[];
    for (const id of s.openPaths) {
      const here=lane(id), weight=(pressure.get(id)??0)/(here.reduce((sum,t)=>sum+t.level,0)||0.5);
      if (weight>most) { front=id; most=weight; towers=here; }
    }
    if (front) {
      const levels=towers.reduce((sum,t)=>sum+t.level,0);
      if (towers.length>=2 && levels<GROW.full*towers.length) {
        const grow=bestUpgrade(c,need,new Map([[front,towers]]),towers);
        if (grow) return grow.plotId;
      }
      // One more tower on the front, where the most of that road is in reach; the player may still be
      // saving for it.
      let best=null, reach=0;
      for (const p of s.plots) if (p.open && !p.towerId) {
        const length=c.coverage.get(p.id).get(front);
        if (length>reach && s.unlocked.some(f=>TOWERS[f].kind==='attack' && buildable(s,f) && buildLength(c,p,f,front)>=COVERED)) {
          best=p; reach=length;
        }
      }
      if (best) return best.id;
      // The front is full: grow whatever stands, anywhere.
      const grow=bestUpgrade(c,need,new Map(s.openPaths.map(id=>[id,lane(id)])));
      if (grow) return grow.plotId;
    }
  }
  const available = s.unlocked.filter(f=>levelCost(f,1)<=s.money && buildable(s,f));
  if (available.length) {
    let best = null, bestNeed = -1, bestNext = -1, bestTotal = -1, saving=false;
    for (const p of s.plots) if (p.open && !p.towerId) {
      let total=-1;
      for (const f of available) if (siteAllows(c,p,f)) {
        const placement=plotCoverage(c,p,lv1Reach(c,p,f));
        if (f==='tree' || placement.lanes.length) total=Math.max(total,placement.unique);
      }
      if (total<0) continue;
      let next = 0;
      for (const id of s.openPaths) {
        const len = c.coverage.get(p.id).get(id);
        if (defenders.has(id)) next += len/(s.chapter<=2 ? 1+defenders.get(id).length : 1);
      }
      let need = 0;
      // An armoured row without an answer points at a pad that can hold one on its lane (half weight,
      // and never a reason to save up: the cannon is always cheap).
      for (const {row,trait} of [...needs,...armour]) {
        const counters=s.unlocked.filter(f=>buildable(s,f) && countersTrait(f,trait) && buildLength(c,p,f,row.pathId)>=COVERED);
        if (!counters.length) continue;
        if (!counters.some(f=>available.includes(f))) { saving||=trait!=='armored'; continue; }
        // A modeled attack can reach a road outside the generic scoring radius.
        const length=Math.max(c.coverage.get(p.id).get(row.pathId),COVERED);
        if (trait==='armored') { need+=length/2; continue; }
        const hasPartner=trait==='hidden' && defenders.get(row.pathId).some(t=>
          dist2(p,t)<(t.range+lv1Reach(c,p,'trap').range)**2);
        need+=length*(trait==='hidden'?2:1)*(hasPartner?2:1);
      }
      if (need>bestNeed || (need===bestNeed && (next>bestNext || (next===bestNext && total>bestTotal)))) {
        best=p; bestNeed=need; bestNext=next; bestTotal=total;
      }
    }
    if (saving && bestNeed<=0 && s.towers.length) return null;
    if (best) return best.id;
  }
  return bestUpgrade(c,need)?.plotId ?? null;
}
// Raw HP still to come this chapter on each lane (story: the remaining waves at tuned counts).
export function lanePressure(c) {
  const s=c.s, key=s.chapter+'/'+s.wave.latestIndex+'/'+s.mode;
  if (c.pressureCache?.key===key) return c.pressureCache.map;
  const map=new Map(), ch=s.chapter-1;
  if (s.mode==='story') {
    const waves=c.data.WAVES[ch]??[], first=firstGlobal(c);
    for (let i=Math.max(0,s.wave.latestIndex);i<waves.length;i++) for (const g of waves[i].groups) {
      const a=ENEMIES[g.enemy];
      if (!a || a.traits.includes('event')) continue;
      map.set(g.path,(map.get(g.path)??0)+forecastGroup(c,g,first+i));
    }
  } else for (const row of s.wave.preview) map.set(row.pathId,1);
  c.pressureCache={key,map};
  return map;
}
// Upgrade need per tower id: the threat share still to come on its most pressed lane per defender
// level there (the next wave's surge lane counts double). Empty with a single open lane.
export function towerNeeds(c) {
  const s=c.s, need=new Map();
  if (s.openPaths.length>1) {
    // v2: grow the towers of the lane with the most threat still to come per defender level, so
    // a newly opened or piled-up road gets its upgrades before the old front.
    const pressure=lanePressure(c), total=[...pressure.values()].reduce((a,b)=>a+b,0)||1;
    for (const id of s.openPaths) {
      const share=(pressure.get(id)??0)/total;
      if (!share) continue;
      const lane=s.towers.filter(t=>towerMemory(c,t).base.rate>0 && towerCovers(c,t,id));
      const strength=lane.reduce((sum,t)=>sum+t.level,0)||1;
      for (const t of lane) need.set(t.id,Math.max(need.get(t.id)??0,share/strength));
    }
    // The surge lane of the next wave counts double.
    if (s.wave.nextMod==='surge' && s.wave.nextSurge)
      for (const t of s.towers) if (towerCovers(c,t,s.wave.nextSurge))
        need.set(t.id,(need.get(t.id)??0)*2);
  }
  return need;
}
// v2 growth advice (recommend). Trees are what keep later chapters' wallets full.
const GROW={
  full:4,        // mean defender level on the front road at which it gets another tower (measured: Lv4 beats Lv2/Lv3 targets in chapters 1-2)
  treeEarly:4,   // tree levels come first only in a chapter's first waves (invest early, defend late)
  treeBarn:0.9,  // ... and while the barn is at least this full
  treeWaves:8,   // ... and when the level repays itself within this many waves of harvest
  treeLevel1:3,  // chapter 1 trees stop here
};
// Recommend the nearest open orchard once three defenders cover the opening.
function orchardPlot(c) {
  const s=c.s;
  if (s.mode!=='story' || s.money<levelCost('tree',1) ||
      !buildable(s,'tree') || s.towers.length<3 || s.wave.latest<2) return null;
  let best=null;
  for (const p of s.plots) if (p.open && !p.towerId && orchardOf(c,p.id) && (!best || dist2(p,s.hero)<dist2(best,s.hero))) best=p;
  return best;
}
// Early in a story chapter with a healthy barn: the tree whose affordable next level repays itself
// soonest, within GROW.treeWaves of harvest.
function treeUpgrade(c) {
  const s=c.s;
  if (s.mode!=='story' || s.wave.latestIndex>=GROW.treeEarly || s.barn.hp<GROW.treeBarn*s.barn.maxHp) return null;
  let best=null, bestWaves=Math.min(GROW.treeWaves,wavesLeft(c))+1e-9;
  for (const t of s.towers) {
    if (t.type!=='tree' || t.level>=(s.chapter===1 ? GROW.treeLevel1 : 5) || due(c,t)>s.money) continue;
    const row=info(c,t.id), rows=row.branchChoice ?? [row.next];
    for (const r of rows) if (r?.paybackWaves!=null && r.paybackWaves<bestWaves) { best=t; bestWaves=r.paybackWaves; }
  }
  return best;
}
// The attacker to grow: the most needed (towerNeeds `need`), then the one that has dealt the most
// damage. With `defenders` (lane → its towers) it is saving advice: it also counts towers the player
// cannot pay for yet, and weighs the need by how well the tower answers what is coming (growthFit).
function bestUpgrade(c,need,defenders=null,among=c.s.towers) {
  const s=c.s, saving=!!defenders;
  let best=null, bestNeed=-1;
  for (const t of among) {
    if (t.level===5 || (!saving && due(c,t)>s.money)) continue;
    if (saving && (t.type==='tree' || !(towerMemory(c,t).base.rate>0) || t.disabled)) continue;
    // One open lane has no towerNeeds: every tower then weighs the same before its fit.
    const base=need.size ? need.get(t.id)??0 : 1;
    const priority=saving && base ? base*growthFit(c,t,defenders) : base;
    if (priority>bestNeed || (priority===bestNeed && t.dmgDealt>best.dmgDealt)) {
      best=t; bestNeed=priority;
    }
  }
  return best;
}
// How well a tower's role answers what is coming on the lanes it reaches: the next wave's threat
// tags (weight 0.6) and the threat HP still to come this chapter (0.4). 1 with no strength or
// weakness in play, up to 2 when all of it is a strength, down to 0.75 for a weakness.
// Cached per wave, perk revision and tower state (the advice is read several times a second).
function growthFit(c,t,defenders) {
  const s=c.s, key=s.chapter+'/'+s.wave.next+'/'+s.mode+'/'+c.revision, row=t.id+'/'+t.level+'/'+t.branch+'/'+t.range;
  if (c.growthCache?.key!==key) c.growthCache={key,rows:new Map()};
  const cached=c.growthCache.rows.get(row);
  if (cached!==undefined) return cached;
  const r=towerRoles(t.type,Math.max(4,t.level),t.branch);
  const w=threatWeights(c,t), total=Object.values(w).reduce((a,v)=>a+v,0);
  let rest=0, next=0, tags=0;
  for (const [tag,hp] of Object.entries(w)) rest+=roleSign(r,tag)*hp;
  for (const lane of s.wave.preview) {
    if (!defenders.get(lane.pathId)?.includes(t)) continue;
    for (const tag of lane.threats ?? lane.traits) { next+=roleSign(r,tag); tags++; }
  }
  const fit=1+0.4*(total ? rest/total : 0)+0.6*(tags ? next/tags : 0);
  c.growthCache.rows.set(row,fit);
  return fit;
}
// Hints and recommendations read the role table (§20.1): a family counters a threat it lists as
// strong; flying ones need an air-capable attacker. v2.1: 'hidden' is an ordinary strength (the leaf trap's).
function countersTrait(family,trait) {
  const f=TOWERS[family];
  if (trait==='flying') return f.air && f.kind==='attack' && !f.weak.includes('flying');
  return f.strong.includes(trait);
}
export function forecastNeeds(c, traits=['hidden','flying','swarm','fast']) {
  const needs=[];
  for (const row of c.s.wave.preview) {
    for (const trait of traits) {
      // Shared threat classification (§20.D D10): preview rows carry threatsOf() tags.
      const threats=row.threats ?? row.traits;
      if (!(threats.includes(trait) || (trait==='flying' && row.air) ||
          (trait==='swarm' && c.s.wave.nextMod==='swarm'))) continue;
      if (!c.s.towers.some(t=>coversThreat(c,t,row.pathId,trait))) needs.push({row,trait});
    }
  }
  return needs;
}
export function prepareCoverage(c) {
  c.coverage = new Map();
  for (const p of c.data.MAP.plots) {
    const row = new Map();
    for (const [id,path] of c.paths) row.set(id,coverage(path,p.x,p.z,NOMINAL_REACH*reachOf(p)));
    c.coverage.set(p.id,row);
  }
}
// own (v2.2): only on the road's own branch, before it meets another open road. The plot fit and the branch advice
// ask whether a road already has an answer of its own: a tower by the stem where the roads have merged faces every
// road's animals at once and does not stand in for any one road's.
export function coversThreat(c,t,pathId,trait,own=false) {
  const b=towerMemory(c,t).base, roles=towerRoles(t.type,t.level,t.branch);
  const strong=b.rate>0 && roles.strong.includes(trait);
  const air=b.air && b.rate>0 && !roles.weak.includes('flying');
  if (!(trait==='flying' ? air : strong)) return false;
  const end=own ? mergeAt(c.paths,pathId,c.s.openPaths) : Infinity;
  return lengthInRange(c.paths.get(pathId),t,b,end)>=COVERED;
}
