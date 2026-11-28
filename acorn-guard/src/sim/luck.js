import { DT, FEVER, LUCK, feverKills } from '../data/constants.js';
import { dec } from './world.js';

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
