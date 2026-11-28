import { DT, FEVER, LUCK } from '../data/constants.js';
import { dec } from './world.js';

export function startFever(c) {
  const fever=c.s.fever;
  fever.gauge=0;
  fever.t=FEVER.duration;
  c.emit('fever',{on:true,dur:FEVER.duration});
}

export function killFever(c) {
  c.feverGrace=FEVER.grace;
  const fever=c.s.fever;
  fever.gauge=Math.min(1,fever.gauge+1/FEVER.kills);
  if (fever.gauge>=1-1e-9) startFever(c);
}

export function tickFever(c) {
  const fever=c.s.fever;
  if (fever.t && !(fever.t=dec(fever.t,DT))) c.emit('fever',{on:false});
  if (c.feverGrace) c.feverGrace=dec(c.feverGrace,DT);
  else fever.gauge=Math.max(0,fever.gauge-FEVER.decay*DT);
}

export function giveStar(c,tower) {
  if (tower.stars>=LUCK.maxStars) return;
  tower.stars++;
  c.emit('luckyUpgrade',{towerId:tower.id,stars:tower.stars});
}
