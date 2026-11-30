import { DT, FEVER, LUCK, STAR, PERK_RULE, STATUS, feverKills } from '../data/constants.js';
import { TOWERS } from '../data/towers.js';
import { dec, random } from './world.js';

export function startFever(c) {
  const fever=c.s.fever;
  fever.gauge=0;
  fever.t=FEVER.duration;
  c.emit('fever',{on:true,dur:FEVER.duration});
}

// The gauge needs FEVER.kills[chapter-1] kills and cannot refill while fever runs.
export function killFever(c) {
  c.feverGrace=FEVER.grace;
  const fever=c.s.fever;
  if (fever.t) return;
  fever.gauge=Math.min(1,fever.gauge+1/feverKills(c.s.chapter));
  if (fever.gauge>=1-1e-9) startFever(c);
}

export function tickFever(c) {
  const fever=c.s.fever;
  if (fever.t && !(fever.t=dec(fever.t,DT))) c.emit('fever',{on:false});
  if (c.feverGrace) c.feverGrace=dec(c.feverGrace,DT);
  else fever.gauge=Math.max(0,fever.gauge-FEVER.decay*DT);
}

// Stars multiply damage, so only towers that deal damage can carry one.
export function canStar(c,tower,base) {
  return tower.stars<LUCK.maxStars && base.rate>0 && base.dmg>0;
}
export function giveStar(c,tower) {
  if (tower.stars>=LUCK.maxStars) return;
  tower.stars++;
  c.emit('luckyUpgrade',{towerId:tower.id,stars:tower.stars});
}

// ---- v2.2 star upgrades (별 강화) ----
// A tower's star results, oldest first (towers restored from an older save, or made by hand, have none).
const NO_STARS=Object.freeze([]);
export const starUps=tower=>tower.starUps ?? NO_STARS;
const ordinaryPool=family=>STAR.pools[TOWERS[family]?.kind] ?? STAR.pools.attack;
// The displayed reel and the allowed results in a checkpoint share the same symbols.
export const starPool=family=>[...ordinaryPool(family),STAR.traits[family]];
// Legacy saves used plain symbols. New rolls also carry their growth step and jackpot strength.
export const towerRolls=t=>t.levelRoll ? [t.levelRoll,...starUps(t)] : starUps(t);
export const symbolOf=roll=>typeof roll==='string' ? roll : roll.result;
export const strengthOf=roll=>roll.jackpot ? STAR.jackpotStrength : 1;
export function starBonus(ups=NO_STARS) {
  const bonus={steps:0,dmg:0,rate:0,range:0,crit:0,slow:0,yield:0};
  for (const roll of ups) {
    const key=symbolOf(roll);
    if (typeof roll!=='string') bonus.steps++;
    if (key!=='refund') bonus[key]=(bonus[key]??0)+strengthOf(roll)*STAR.bonus[key];
  }
  return bonus;
}
function weightedSymbol(c,pool) {
  const total=pool.reduce((n,key)=>n+STAR.weights[key],0);
  let roll=random(c)*total;
  for (const key of pool) if ((roll-=STAR.weights[key])<0) return key;
  return pool[pool.length-1];
}
// Pass only a family to sample the unadjusted distribution. A purchase supplies its tower and run.
export function spinStar(c,family,tower=null,base=null) {
  const draw=random(c), trait=STAR.traits[family];
  const pity=tower ? (c.s.run.starPity??={jackpotIn:STAR.firstJackpotBy,streaks:[]}) : null;
  const sameTower=row=>row.id===tower.id && row.plotId===tower.plotId && row.type===family;
  const streak=pity?.streaks.find(sameTower)?.count ?? 0;
  const traitDue=streak===STAR.ordinaryLimit;
  const jackpot=c.data?.jackpots!==false && (pity?.jackpotIn===1 || (!traitDue && draw>=1-STAR.jackpotChance));
  let result=trait;
  if (!traitDue && (jackpot || draw<STAR.normalChance)) {
    const strength=jackpot ? STAR.jackpotStrength : 1;
    const pool=ordinaryPool(family).filter(key=>{
      if (key==='refund') return !jackpot;
      if (base && key==='crit') return base.crit+strength*STAR.bonus.crit<=PERK_RULE.maxCrit+1e-9;
      if (base && key==='slow') return base.slow+strength*STAR.bonus.slow<=STATUS.maxSlow+1e-9;
      return true;
    });
    result=weightedSymbol(c,pool);
  }
  if (pity) {
    pity.jackpotIn=jackpot ? 0 : Math.max(0,pity.jackpotIn-1);
    // Keep streaks for sold towers only while a retry checkpoint could bring them back.
    const reachable=[...c.s.towers,...(c.cp.wave?.towers??[]),...(c.cp.chapter?.towers??[])];
    pity.streaks=pity.streaks.filter(row=>!sameTower(row) && reachable.some(t=>t.id===row.id && t.plotId===row.plotId && t.type===row.type));
    if (!jackpot && result!==trait) pity.streaks.push({id:tower.id,plotId:tower.plotId,type:family,count:streak+1});
  }
  return {result,jackpot};
}
