import { DT, FEVER, LUCK, STAR, SLOT, SKILL_CHAPTER, PERK_RULE, STATUS, ENDLESS, feverKills } from '../data/constants.js';
import { TOWERS } from '../data/towers.js';
import { dec, random } from './world.js';
import { refresh } from './perks.js';

// A crate's big fever lasts SLOT.tiers' big multiple; the gauge's own fever is FEVER.duration long.
export function startFever(c,duration=FEVER.duration) {
  const fever=c.s.fever;
  fever.gauge=0;
  fever.t=duration;
  c.emit('fever',{on:true,dur:duration});
}

// The gauge needs FEVER.kills[chapter-1] kills and cannot refill while fever runs.
// share: what the kill counts for (3.5.0 a 지렁이's piece: its share of the worm, economy.deaths).
export function killFever(c,share=1) {
  if (c.rules?.fever===false) return;
  c.feverGrace=FEVER.grace;
  const fever=c.s.fever;
  if (fever.t) return;
  fever.gauge=Math.min(1,fever.gauge+share/feverKills(c.s.chapter));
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
  return c.rules?.lucky!==false && tower.stars<LUCK.maxStars && base.rate>0 && base.dmg>0;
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
// 3.4.0: a 'guard' support (the scarecrow) rolls from its own pool, which has no 'slow'.
const ordinaryPool=family=>{ const f=TOWERS[family]; return STAR.pools[f?.support==='guard' ? 'guard' : f?.kind] ?? STAR.pools.attack; };
// The displayed reel and the allowed results in a checkpoint share the same symbols.
export const starPool=family=>[...ordinaryPool(family),STAR.traits[family]];
// Legacy saves used plain symbols. New rolls also carry their growth step and jackpot strength.
export const towerRolls=t=>t.levelRoll ? [t.levelRoll,...starUps(t)] : starUps(t);
export const symbolOf=roll=>typeof roll==='string' ? roll : roll.result;
export const strengthOf=roll=>roll.jackpot ? STAR.jackpotStrength : 1;
export function starBonus(ups=NO_STARS) {
  const bonus={steps:0,dmg:0,rate:0,range:0,crit:0,slow:0};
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
  const pity=tower ? (c.s.run.starPity??={jackpotIn:STAR.firstJackpotBy}) : null;
  const streak=tower?.ordinary??0;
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
    tower.ordinary=!jackpot && result!==trait ? streak+1 : 0;
  }
  return {result,jackpot};
}

// ---- 3.0.9 supply slot machine (보급 슬롯머신): run-wide buffs ----
// c.s.buffs: dmg (a fraction added to every tower's damage), rate (added to attack speed), range (metres added to every
// tower's reach) and cheap (how many more paid upgrades cost SLOT.cheapOff less). They last the whole run, are captured in
// every checkpoint (a lost wave takes back what the wave brought) and reach the towers through perks.js refresh().
export const BUFF_KEYS=Object.freeze(['dmg','rate','range','cheap']);
export const noBuffs=()=>({dmg:0,rate:0,range:0,cheap:0});
const tidy=n=>Math.round(n*1e6)/1e6;
export const buffRoom=(c,key)=>tidy(SLOT.cap[key]-(c.s.buffs?.[key]??0));
// Adds up to `amount` (the cap trims it); returns what was really added.
export function addBuff(c,key,amount) {
  const applied=Math.min(amount,buffRoom(c,key));
  if (!(applied>0)) return 0;
  const buffs=c.s.buffs??=noBuffs();
  buffs[key]=tidy(buffs[key]+applied);
  refresh(c);
  return applied;
}
// One paid upgrade used one charge of the discount.
export function spendCheap(c) {
  const buffs=c.s.buffs;
  if (!(buffs?.cheap>0)) return;
  buffs.cheap--; refresh(c);
}
// The symbols a crate can land on in this stage, in table order: capped buffs leave, the barrage joins with its skill.
export const slotSymbols=c=>SLOT.symbols.filter(key=>key==='ult' ? c.s.chapter>=SKILL_CHAPTER.ult : !(key in SLOT.cap) || buffRoom(c,key)>0);
// 3.6.0 진짜 보급 슬롯: is the new table (SLOT.tiers, the pity, the capped purse) on? From story stage SLOT.storyFrom and endless wave
// SLOT.endlessFrom (the wave the run stands at), never on a jackpot-free board. Off it the slot is 3.6.0's (SLOT.legacyTiers), so stages 1-2 and
// the recorded endless waves 1-24 (tests/endless-forest.test.mjs) play as they did. (s.mode is 'story' or 'endless'; a bare test context has none.)
export const slotRule=c=>c.data?.jackpots!==false &&
  (c.s.mode==='endless' ? c.s.wave.latest-ENDLESS.offset>=SLOT.endlessFrom : c.s.chapter>=SLOT.storyFrom);
// Two draws, always in this order: the tier, then the symbol (a jackpot ignores its symbol draw, but still takes it, so every
// later roll keeps its place in the stream). The reel is what the slot spins through, the jackpot symbol last.
// 3.6.0 under slotRule: the first crate opened makes s.slotPity {jackpotIn: SLOT.firstJackpotBy}; the crate that finds jackpotIn 1 is a
// 777 whatever its tier draw said (both draws are still taken), and any 777, drawn or given, sets it to 0 for the rest of the run. It rides the
// checkpoints with the buffs (checkpoint.js capture, settleBoard, restore), not the run record as STAR's starPity does: a star is kept for good
// (settleBoard commits it), but a lost wave takes back what a crate paid (its buffs, fever and rain), so it takes back the pity that crate spent
// too. A 777 the run keeps spends it for good; one a retry takes back is promised again, and a retry and a reload agree.
// 3.7.0 a pulled crate (economy.js pullCrate): `force` is the tier it lands on and `floor` the least it lands on (a normal one comes up to it),
// both after the drawn tier and the pity's; the pity reads the tier it lands on, so a forced 777 spends it. Both draws are still taken.
export function rollSlot(c,{floor=null,force=null}={}) {
  const rule=slotRule(c), tiers=rule ? SLOT.tiers : SLOT.legacyTiers, symbols=slotSymbols(c);
  const pity=rule ? (c.s.slotPity??={jackpotIn:SLOT.firstJackpotBy}) : null;
  let draw=random(c)*tiers.reduce((n,t)=>n+t.weight,0), tier=tiers[tiers.length-1];
  for (const t of tiers) if ((draw-=t.weight)<0) { tier=t; break; }
  if (pity?.jackpotIn===1) tier=tiers.find(t=>t.id==='jackpot');
  if (force) tier=tiers.find(t=>t.id===force) ?? tier;
  else if (floor && tiers.indexOf(tier)<tiers.findIndex(t=>t.id===floor)) tier=tiers.find(t=>t.id===floor);
  if (pity) pity.jackpotIn=tier.id==='jackpot' ? 0 : Math.max(0,pity.jackpotIn-1);
  draw=random(c)*symbols.reduce((n,key)=>n+SLOT.weights[key],0);
  let symbol=symbols[symbols.length-1];
  for (const key of symbols) if ((draw-=SLOT.weights[key])<0) { symbol=key; break; }
  return {tier:tier.id,mul:tier.mul,symbol:tier.id==='jackpot' ? 'jackpot' : symbol,reel:[...symbols,'jackpot']};
}
