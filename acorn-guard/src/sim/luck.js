import { DT, FEVER, LUCK, STAR, feverKills } from '../data/constants.js';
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
// What a tower's results add up to (shares of a stat; crit and slow are added fractions). Refunds add nothing.
export function starBonus(ups=NO_STARS) {
  const bonus={dmg:0,rate:0,range:0,crit:0,slow:0,yield:0};
  for (const key of ups) if (key!=='refund' && Object.hasOwn(STAR.bonus,key)) bonus[key]=(bonus[key]??0)+STAR.bonus[key];
  return bonus;
}
function weightedSymbol(c,pool) {
  const total=pool.reduce((n,key)=>n+STAR.weights[key],0);
  let roll=random(c)*total;
  for (const key of pool) if ((roll-=STAR.weights[key])<0) return key;
  return pool[pool.length-1];
}
export function spinStar(c,family) {
  const roll=random(c);
  if (roll>=STAR.normalChance && roll<1-STAR.jackpotChance) return {result:STAR.traits[family],jackpot:false};
  return {result:weightedSymbol(c,ordinaryPool(family)),jackpot:roll>=1-STAR.jackpotChance};
}
