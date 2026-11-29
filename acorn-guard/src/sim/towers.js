import { TOWERS, TOWER_ORDER, SLING_PIERCE, levelCost, towerRoles } from '../data/towers.js';
import { TOWER_TRAITS } from '../data/tower-traits.js';
import { HERO, DT, PAD, STATUS, PERK_RULE, FLIGHT, NOMINAL_ENEMY_RADIUS, FEVER, LUCK, COIN, WAVE, HIGH_GROUND } from '../data/constants.js';
import { treeScale, wavePurse } from './economy.js';
import { addModifier, stat } from './perks.js';
import { newId, addMoney, coverage, coversLane, dist2, walkable, dec, random } from './world.js';
import { canStar, giveStar } from './luck.js';
import { ENEMIES } from '../data/enemies.js';
import { threatsOf } from './roles.js';

const traitsById=new Map(TOWER_TRAITS.map(trait=>[trait.id,trait]));
const PITY_LIMIT=4;
const guaranteeIn=t=>PITY_LIMIT+1-t.rollPity;
// v3.1 (owner: "매 강화마다 있는거말고 포인트별로"): the roulette turns only when a post reaches a roulette
// point (Lv3, Lv5, Lv7, ... every second level), and there it always decides a trait: the wheel shows the
// traits this post can still take and stops on one (one time in ten on 대박: two traits at once).
export const roulettePoint=level=>level>=3 && level%2===1;
const JACKPOT=0.1;
export function price(c,t) { return levelCost(t.type,t.level+1,c.discount); }
// What the next level still costs after the pad payment.
export const due=(c,t)=>Math.max(0,price(c,t)-c.plotById.get(t.plotId).paid);
// A family's role answer to a threat tag: a strength counts 1, a weakness only wastes shots (−¼).
const roleSign=(r,tag)=>r.strong.includes(tag)?1:r.weak.includes(tag)?-0.25:0;
// Raw HP of a wave group at the chapter's tuning (bosses at their own scale).
function groupHp(c,a,count,elite) {
  const tuning=c.data.TUNING, ch=c.s.chapter-1;
  return a.boss ? a.hp*(tuning.bossHpMul?.[ch]??1) : a.hp*(tuning.chapterHpMul?.[ch]??1)*count*(elite?WAVE.eliteHp:1);
}
const refundFor=(t,p)=>Math.floor((t.invested+p.paid)*Math.round(100*PAD.refund)/100);
const inBuildGrace=t=>t.level===1 && t.buildT<PAD.buildGrace-1e-9;
function branchCount(c,family,key) {
  return c.s.towers.filter(t=>t.type===family && t.branch===key).length;
}
// v2.1: `reach` is the plot's range factor (HIGH_GROUND.range on high ground): attack range, detection
// and pulse radius all grow with it.
export const plotReach=(c,plotId)=>c.plotById.get(plotId)?.high ? HIGH_GROUND.range : 1;
export function shrapnelCount(c,b) {
  const stacks=(c.special.shrapnel??0)+Number(!!b.special.shrapnel);
  return stacks ? PERK_RULE.shards+stacks-1 : 0;
}
export const markBonus=(c,b)=>b.id==='sniper'||b.id==='owl' ? ((c.special.mark??0)+Number(!!b.special.mark))*PERK_RULE.mark : 0;
export function model(c, family, level, key, stars=0, reach=1, traits=[]) {
  const f = TOWERS[family], branch = level >= 4 ? f.branches[key] : null;
  const k = Math.max(0,level-5), b = branch ? branch.levels[Math.min(level,5)-4] : f.levels[level-1];
  const local={}, special={};
  for (const {id,stacks} of traits) {
    const trait=traitsById.get(id);
    if (!trait || trait.family!==family || (trait.branch && (!branch || trait.branch!==key))) continue;
    if (trait.effect.special) special[trait.effect.special]=true;
    else addModifier(local,trait.effect,stacks);
  }
  const get = (key,base) => stat(c,family,key,base,local);
  const scaledDamage = base => get('dmg',base*(1+0.15*k))*(1+stars*LUCK.starDamage);
  const beam = b.beam, owls = b.owls;
  const damage = b.dmg ?? b.sting ?? owls?.dmg ?? beam?.base ?? 0;
  const dmg=scaledDamage(damage);
  const detect=b.detect?get('detect',b.detect)*reach:0;
  return {
    id: branch?.id ?? null, dtype: branch?.dtype ?? f.dtype, air: branch?.air ?? f.air,
    dmg, special,
    rate: get('rate',b.rate ?? owls?.rate ?? (b.pulse ? 1/b.pulse : beam ? 4 : 0)),
    range: get('range',b.range ?? b.detect ?? 0)*reach, minRange: b.minRange ?? 0,
    splash: get('splash',b.splash ?? 0), shardSplash: get('splash',FLIGHT.shrapnelSplash), knock: b.knock ?? 0, burst: b.burst ? { count: b.burst.count,
      dmg: scaledDamage(b.burst.dmg), splash: get('splash',b.burst.splash) } : null,
    slow: Math.min(STATUS.maxSlow,get('slow',b.slow ?? 0)), wet: get('wet',b.wet ?? 0), pierce: b.pierce ?? 1,
    freezeEvery: b.freezeEvery ?? 0, freezeDur: b.freezeDur ?? 0, shots: b.shots ?? owls?.count ?? 1,
    bees: b.bees ? get('bees',b.bees) : 0, poison: get('poison',scaledDamage(b.poison ?? 0)), poisonMax: b.poisonMax ?? 0,
    shred: b.shred ?? 0, melt: b.melt ?? 0, hunt: b.hunt ?? null, chains: b.chains ? get('chains',b.chains) : 1, jump: b.jump ?? 0, stun: b.stun ?? 0,
    wetShock: get('wetShock',0),
    detect: family==='lantern'?get('range',detect):detect, fear: b.fear ? Math.min(STATUS.maxSlow,get('fear',get('slow',b.fear))) : 0,
    rangeBuff: b.rangeBuff ?? 0, dmgBuff: get('dmgBuff',(b.dmgBuff ?? 0)+(branch?.id==='bell' ? 0.03*k : 0)),
    crit: damage ? Math.min(PERK_RULE.maxCrit,get('crit',STATUS.baseCrit+(b.crit ?? 0))) : 0,
    armorPierce: owls?.armorPierce ?? b.armorPierce ?? 0,
    beam: beam ? { ...beam, base:dmg, rampTime: beam.rampTime/get('rampSpeed',1) } : null,
    yield: Math.round(get('yield',(b.yield ?? 0)*(1+0.06*k))), goldShare: get('goldShare',b.goldShare ?? 0),
    direct: b.direct ?? false, waveBonus: get('waveBonus',b.waveBonus ?? 0),
  };
}
export function towerMemory(c,t) {
  let m = c.towerMem.get(t);
  if (!m) {
    t.traits??=[]; t.rollPity??=0; t.traitOffer??=null;
    m = { rev: -1, level: -1, cooldown: 0, pulses: 0, glow: 0, buffDamage: 0, buffRange: 0, chapterDamage: 0 }; c.towerMem.set(t,m);
  }
  if (m.rev !== c.revision || m.level !== t.level || m.stars !== t.stars || m.traits !== t.traits) {
    t.model = m.base = model(c,t.type,t.level,t.branch,t.stars,plotReach(c,t.plotId),t.traits);
    m.rev = c.revision; m.level = t.level; m.stars=t.stars; m.traits=t.traits;
  }
  return m;
}
function bestLamp(c,t) {
  let source=null, range=0, damage=0;
  for (const lamp of c.lamps) {
    if (lamp===t || !lamp.buffR || dist2(t,lamp)>lamp.buffR**2) continue;
    const b=towerMemory(c,lamp).base;
    if (b.rangeBuff>range || (b.rangeBuff===range && b.dmgBuff>damage)) {
      source=lamp; range=b.rangeBuff; damage=b.dmgBuff;
    }
  }
  return source;
}
export function auras(c) {
  const lamps = c.lamps;
  lamps.length = 0;
  for (const t of c.s.towers) if (t.type === 'lantern') {
    const m = towerMemory(c,t);
    m.buffCount = 0;
    t.detect = m.base.detect;
    t.buffR = (m.base.rangeBuff || m.base.dmgBuff) && !t.stunned && !t.disabled ? 2*t.detect : 0;
    if (!t.stunned && !t.disabled) lamps.push(t);
  }
  for (const t of c.s.towers) {
    const m = towerMemory(c,t);
    m.buffDamage = 0; m.buffRange = 0;
    const source=m.base.rate>0 ? bestLamp(c,t) : null;
    if (source) {
      const b=towerMemory(c,source).base;
      m.buffRange=b.rangeBuff; m.buffDamage=b.dmgBuff;
    }
    t.cheered = dist2(t,c.s.hero) <= c.s.hero.auraR ** 2;
    t.buffed = source !== null;
    if (source) towerMemory(c,source).buffCount++;
    t.range = t.type === 'lantern' && !m.base.rate ? m.base.detect : m.base.range*(1+m.buffRange);
  }
}
// v3: a post can rise where the hero stands (he builds by walking onto the site). Slide him out of it,
// straight away from its middle, or toward the site's standing spot when that way is blocked.
function leavePost(c) {
  const h=c.s.hero, need=c.foot.hero+c.foot.tower;
  for (const t of c.s.towers) {
    const ox=h.x-t.x, oz=h.z-t.z, d=Math.hypot(ox,oz);
    if (d>=need) continue;
    const p=c.plotById.get(t.plotId);
    let ux=d>1e-3 ? ox/d : 0, uz=d>1e-3 ? oz/d : 0;
    const tx=t.x+ux*(need+0.02), tz=t.z+uz*(need+0.02);
    if (!(ux || uz) || !walkable(c,tx,tz)) {
      const sx=p.padX-h.x, sz=p.padZ-h.z, n=Math.hypot(sx,sz) || 1;
      ux=sx/n; uz=sz/n;
    }
    const push=Math.min(need-d+0.02,8*DT);
    h.x+=ux*push; h.z+=uz*push;
    return;
  }
}
export function moveHero(c) {
  leavePost(c);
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
// v3: a site is entered by walking up to it: the hero is at the open site whose centre is nearest, within
// PAD.reach. The site already held keeps a small edge (PAD.slack) so two neighbours never flicker. Every
// site's standing spot (`pad`, where bots stop) is nearer its own centre than any other (validator).
function siteScore(c,p) {
  const centre=Math.hypot(c.s.hero.x-p.x,c.s.hero.z-p.z);
  return centre>PAD.reach ? Infinity : centre-(p.id===c.padId ? PAD.slack : 0);
}
export function wake(c) {
  // Let any overdrive carried by an older tower run out.
  const phase=c.s.phase, consumeBoost=!c.replayCountdown && (phase==='build' || phase==='wave' || phase==='countdown');
  for (const t of c.s.towers) {
    if (!c.replayCountdown) t.buildT += DT;
    t.fireT += DT;
    if (consumeBoost && t.overdrive) t.overdrive = dec(t.overdrive,DT);
    const near = (t.stunned || t.disabled) && (dist2(c.s.hero,t) <= HERO.wakeR**2 || siteScore(c,c.plotById.get(t.plotId)??{x:1e9,z:1e9})<Infinity);
    if (near && t.stunned > 0) { t.stunned = 0; c.emit('wake',{towerId:t.id,what:'stun'}); }
    t.stunned = dec(t.stunned,DT);
    t.wakeDwell = near && t.disabled ? Math.min(HERO.wakeTime,t.wakeDwell+DT) : 0;
    if (t.disabled && t.wakeDwell >= HERO.wakeTime-1e-9) {
      t.disabled = 0; t.wakeDwell = 0; c.emit('wake',{towerId:t.id,what:'disable'});
    }
    t.disabled = dec(t.disabled,DT);
  }
}
const stacksOf=(t,id)=>t.traits.find(row=>row.id===id)?.stacks ?? 0;
function traitRow(id,stacks) {
  const {name,desc}=traitsById.get(id);
  return {id,name,desc,stacks};
}
function offerInfo(t) {
  if (!t.traitOffer) return null;
  const {offerId,options}=t.traitOffer;
  return {offerId,options:options.map(id=>traitRow(id,stacksOf(t,id)+1))};
}
function grantTrait(t,id) {
  const stacks=stacksOf(t,id)+1;
  t.traits=stacks===1 ? [...t.traits,{id,stacks}] : t.traits.map(row=>row.id===id ? {id,stacks} : row);
  return traitRow(id,stacks);
}
const statCaps={crit:PERK_RULE.maxCrit,slow:STATUS.maxSlow,fear:STATUS.maxSlow};
function traitPool(c,t) {
  const b=towerMemory(c,t).base;
  return TOWER_TRAITS.filter(({id,family,branch,max,effect})=>family===t.type && (!branch || branch===t.branch) &&
    stacksOf(t,id)<max && (statCaps[effect.stat]===undefined || b[effect.stat]<statCaps[effect.stat]));
}
// Upgrades until the wheel turns for this post (1: the next one), or null when it has every trait.
function rouletteIn(c,t) {
  if (t.traitOffer || !traitPool(c,t).length) return null;
  return roulettePoint(t.level+1) ? 1 : roulettePoint(t.level+2) ? 2 : 3;
}
function drawTraits(c,t) {
  const pool=traitPool(c,t);
  const ids=[];
  while (pool.length && ids.length<2) {
    const i=pool.length===1 ? 0 : Math.floor(random(c)*pool.length);
    ids.push(pool.splice(i,1)[0].id);
  }
  return ids;
}
function rollUpgrade(c,t) {
  const p=c.plotById.get(t.plotId), cost=price(c,t);
  addMoney(c.s,p.paid-cost); p.paid = p.payCarry = 0;
  t.level++; t.branchId = t.level >= 4 ? TOWERS[t.type].branches[t.branch].id : null;
  t.buildT = 0; if (c.padId===p.id) c.s.hero.armT = 0; c.everUpgrade = true;
  c.emit('upgrade',{ plotId:p.id,towerId:t.id,level:t.level,branch:t.branch,branchId:t.branchId });
  // One luck draw per upgrade, whether or not the wheel turns (keeps the luck sequence steady).
  const roll=random(c);
  let grade='normal', refund=0, granted=[], wheel=[];
  if (t.rollPity>=PITY_LIMIT) {
    // The earlier rule, kept for posts that somehow went four plain upgrades without a turn (with a point
    // every second level that does not happen in play): a trait for certain, as a choice between two.
    grade=roll<0.97 ? 'trait' : 'jackpot';
    const ids=drawTraits(c,t);
    if (grade==='trait' && ids.length===2) t.traitOffer={offerId:newId(c),options:ids};
    else {
      granted=ids.map(id=>grantTrait(t,id));
      const missing=(grade==='jackpot' ? 2 : 1)-ids.length;
      refund=Math.floor(cost*missing/10);
      addMoney(c.s,refund);
    }
  } else if (roulettePoint(t.level)) {
    wheel=traitPool(c,t).map(row=>row.id);
    if (wheel.length) {
      const jackpot=wheel.length>1 && roll>=1-JACKPOT, ids=drawTraits(c,t);
      grade=jackpot ? 'jackpot' : 'trait';
      granted=(jackpot ? ids : ids.slice(0,1)).map(id=>grantTrait(t,id));
    }
  }
  t.rollPity=grade==='normal' && !roulettePoint(t.level) ? t.rollPity+1 : 0;
  t.invested+=cost-refund;
  // `point`: the wheel turns for this upgrade (the view and the UI stay quiet for plain ones). `wheel` lists
  // the traits it showed, in data order.
  c.emit('upgradeRoll',{towerId:t.id,plotId:p.id,level:t.level,grade,symbols:grade==='normal'?'up':grade,
    point:grade!=='normal',wheel,pity:t.rollPity,guaranteeIn:guaranteeIn(t),offer:offerInfo(t),granted,refund});
  // The independent lucky-star draw still happens on every completed upgrade.
  if (random(c)<LUCK.starChance && canStar(c,t,towerMemory(c,t).base)) giveStar(c,t);
  auras(c);
}
function buyUpgrade(c,t,p) {
  const remaining=due(c,t);
  if (c.s.money<remaining) return 'money';
  c.s.money-=remaining; p.paid+=remaining;
  c.emit('pay',{plotId:p.id,amount:remaining,progress:1});
  rollUpgrade(c,t);
}
export function reconcilePrices(c) {
  for (const t of c.s.towers) {
    if (!t.traitOffer && (t.level !== 3 || t.branch) && due(c,t)===0) rollUpgrade(c,t);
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
export function pads(c) {
  const h = c.s.hero;
  let pad = null, best = Infinity;
  for (const p of c.s.plots) {
    if (!p.open) continue;
    const score=siteScore(c,p);
    if (score<best) { best=score; pad=p; }
  }
  if (!pad || c.padId !== pad.id) { h.padDwell = 0; h.armT = 0; h.padPlotId = null; c.sellHold = null; }
  c.padId = pad?.id ?? null;
  if (!pad) return;
  h.padDwell = Math.min(PAD.dwell,h.padDwell+DT);
  if (h.padDwell >= PAD.dwell-1e-9) h.padPlotId = pad.id;
  const t = c.towerById.get(pad.towerId);
  if (!t || t.traitOffer || h.speed >= PAD.still || c.sellHold === pad.id) { h.armT = 0; return; }
  if (h.armT < PAD.arm - 1e-9) { h.armT = Math.min(PAD.arm,h.armT+DT); return; }
  if (inBuildGrace(t) || (t.level===3 && !t.branch)) return;
  if (c.manualUpgrade) return; // v2: the `upgrade` command pays instead
  const cost = price(c,t);
  const amount=payFromPad(c,pad,cost,cost-pad.paid);
  if (amount) {
    pad.paid+=amount;
    c.emit('pay',{plotId:pad.id,amount,progress:pad.paid/cost});
  }
  if (pad.paid >= cost) rollUpgrade(c,t);
}
function covers(c,plotId,family) {
  if (family==='tree') return true;
  const lanes=c.coverage.get(plotId);
  return !!lanes && c.s.openPaths.some(id=>lanes.get(id).has(family));
}
// v2 orchards: on a map with orchard plots, acorn trees grow only there and nothing else does.
const orchardOf=(c,plotId)=>{
  c.orchards??=new Map(c.data.MAP.plots.map(p=>[p.id,!!p.orchard]));
  c.hasOrchards??=c.data.MAP.plots.some(p=>p.orchard);
  return c.orchards.get(plotId)??false;
};
export function options(c,plotId) {
  const p = c.plotById.get(plotId), orchard = orchardOf(c,plotId);
  return TOWER_ORDER.map(family => {
    const f = TOWERS[family], cost = levelCost(family,1);
    const misplaced = c.hasOrchards && (family==='tree') !== orchard;
    const locked = !c.s.unlocked.includes(family) || !p?.open || misplaced;
    const limitReached = f.limit !== null && c.s.towers.filter(t=>t.type===family).length >= f.limit;
    // perHundred: Lv1 damage per second per 100 acorns, comparable with towerInfo().next.gainPerHundred.
    const b = model(c,family,1,null,0,plotReach(c,plotId)), dps = estimate(c,family,b).dps;
    const roles = towerRoles(family);
    // lanes (v2.1): the open roads this family reaches from this plot, for the "닿는 길" chips.
    const lanes = family==='tree' || !p ? [] : (c.s.openPaths??[]).filter(id=>c.coverage.get(plotId).get(id).has(family));
    const row = { family,name:f.name,role:f.role,cost,affordable:c.s.money>=cost,locked,limitReached,covers:covers(c,plotId,family),
      orchard,misplaced,lanes,high:!!p?.high,
      air:f.air,detect:!!f.levels[0].detect,armorGood:['blast','poison','elec','beam','pierce'].includes(f.dtype),
      kind:roles.kind,support:roles.support,strong:roles.strong,weak:roles.weak,
      dps,perHundred:per100(dps,cost),fit:p?.open?fitFor(c,p,family):0 };
    if (family === 'tree') {
      row.yieldPerWave = yieldPerWave(c,b);
      row.paybackWaves = payback(c,cost,row.yieldPerWave);
    }
    return row;
  });
}
export function padCommand(c,cmd) {
  const picking=cmd.type==='pickTrait';
  const plotId=picking && cmd.plotId===undefined ? c.s.hero.padPlotId : cmd.plotId;
  const p = c.plotById.get(plotId);
  if (picking && plotId==null) return 'noOffer';
  if (!p) return 'badArg';
  if (!p.open || c.s.hero.padPlotId !== p.id) return picking ? 'noOffer' : 'notOnPad';
  const t = c.towerById.get(p.towerId);
  if (picking) {
    if (!t?.traitOffer) return 'noOffer';
    if (!Number.isSafeInteger(cmd.offerId) || typeof cmd.traitId!=='string') return 'badArg';
    if (cmd.offerId!==t.traitOffer.offerId || (cmd.towerId!==undefined && cmd.towerId!==t.id)) return 'noOffer';
    if (!t.traitOffer.options.includes(cmd.traitId)) return 'badArg';
    const {id,name,stacks}=grantTrait(t,cmd.traitId);
    t.traitOffer=null; auras(c); c.fitCache=null;
    c.emit('traitChosen',{towerId:t.id,traitId:id,name,stacks}); return;
  }
  if (cmd.type === 'build') {
    if (t) return 'occupied';
    if (!TOWER_ORDER.includes(cmd.family)) return 'badArg';
    const o = options(c,p.id).find(o=>o.family===cmd.family);
    if (o.locked) return 'locked';
    if (o.limitReached) return 'limit';
    if (!o.affordable) return 'money';
    const tower = { id:newId(c),plotId:p.id,type:o.family,level:1,stars:0,branch:null,branchId:null,x:p.x,z:p.z,yaw:0,
      targetId:null,fireT:99,beams:[],stunned:0,disabled:0,wakeDwell:0,cheered:false,buffed:false,overdrive:0,
      range:0,targetMode:'first',dmgDealt:0,kills:0,invested:o.cost,buildT:0,traits:[],rollPity:0,traitOffer:null };
    c.s.money -= o.cost; p.towerId = tower.id; c.s.hero.armT = 0;
    c.s.towers.push(tower); c.towerById.set(tower.id,tower); auras(c);
    c.emit('build',{plotId:p.id,towerId:tower.id,family:o.family}); return;
  }
  if (!t) return 'empty';
  if (cmd.type==='upgrade' || cmd.type==='branch') {
    if (t.traitOffer) return 'pickTrait';
    if ((cmd.towerId!==undefined && cmd.towerId!==t.id) ||
        (cmd.expectedLevel!==undefined && cmd.expectedLevel!==t.level)) return 'badArg';
  }
  if (cmd.type === 'holdSell') {
    if (cmd.on !== true) return 'badArg';
    c.sellHold = p.id; c.s.hero.armT = 0;
    return;
  }
  if (cmd.type === 'sell') {
    const refund = refundFor(t,p);
    c.sellHold = null;
    addMoney(c.s, refund); p.paid = p.payCarry = 0; p.towerId = null; c.s.hero.armT = 0;
    c.towerById.delete(t.id); c.s.towers.splice(c.s.towers.indexOf(t),1); auras(c);
    c.emit('sell',{plotId:p.id,refund}); return;
  }
  if (cmd.type === 'upgrade') {
    if (t.level===3 && !t.branch) return 'branch';
    return buyUpgrade(c,t,p);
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
  t.branch = cmd.branch;
  // An affordable branch card buys Lv4 immediately. Otherwise the branch stays reserved.
  if (c.manualUpgrade) buyUpgrade(c,t,p);
}
// Panel economics (§20.D D17): DPS per 100 acorns on one stationary target (the panel's dps: mirror
// at full heat, a shared poison pool once). Compare a new build's perHundred with an upgrade's
// gainPerHundred (marginal ΔDPS per 100 acorns of its price).
const per100=(dps,acorns)=>acorns>0 ? Math.round(dps/acorns*1000)/10 : 0;
// Expected acorns per wave: gold pieces are worth COIN.goldMul, markets add their share of the clear bonus.
// The clear bonus counts only the two strongest markets, so a market adds what it lifts that pair by over
// the other trees (t: the tree itself, left out of the pair; undefined for an unbuilt tree).
function yieldPerWave(c,b,t) {
  if (!b.yield) return 0;
  let value=b.yield*treeScale(c)*(1+b.goldShare*(COIN.goldMul-1));
  if (b.waveBonus) {
    const others=c.s.towers.filter(o=>o.type==='tree' && o!==t).map(o=>towerMemory(c,o).base.waveBonus);
    const pair=list=>{ const [a=0,b2=0]=[...list].sort((x,y)=>y-x); return a+b2; };
    const share=pair([...others,b.waveBonus])-pair(others);
    value+=share*wavePurse(c,c.s.wave.next??c.s.wave.latest);
  }
  return Math.round(value*10)/10;
}
// Waves of harvest that repay a purchase; null when it cannot repay within the story waves left (D8).
function payback(c,cost,gain) {
  if (!(gain>0)) return null;
  const waves=Math.round(cost/gain*10)/10, left=wavesLeft(c);
  return left!==null && waves>left ? null : waves;
}
function wavesLeft(c) {
  if (c.s.mode==='endless') return null;
  const total=c.data.WAVES.reduce((n,w)=>n+w.length,0);
  return Math.max(0,total-c.s.wave.latest);
}
// A family's panel DPS for an unbuilt tower (no lantern buff, no stars).
function estimate(c,family,b) { return describe(c,{type:family},b,0); }
function describe(c,t,b,buffDamage=towerMemory(c,t).buffDamage) {
  const m = t.id!==undefined ? towerMemory(c,t) : { base:null, buffCount:0 }, mult = 1+buffDamage;
  const shots = b.bees || b.shots;
  const dps = b.beam ? b.dmg*b.beam.mult*b.rate/4 : b.dmg*b.rate*shots;
  const extra = t.type === 'sling' || b.id === 'owl' ? 1+c.doubleShot : 1;
  // Expected hits on one stationary, nominal 0.5 m body at the center of the shell.
  // Shards land at a uniform distance in [0.35,1.35) primary splash radii.
  let shardDps=0;
  if (t.type==='cannon') {
    const chance=r=>Math.min(1,Math.max(0,((r+NOMINAL_ENEMY_RADIUS)/b.splash-FLIGHT.shardMinR)/FLIGHT.shardSpread));
    if (b.burst) shardDps+=b.rate*b.burst.count*b.burst.dmg*chance(b.burst.splash);
    shardDps+=b.rate*shrapnelCount(c,b)*b.dmg*PERK_RULE.shardDmg*chance(b.shardSplash);
  }
  const mark=markBonus(c,b);
  const frozenHits=b.freezeEvery?Math.min(b.freezeEvery,Math.max(0,Math.ceil(b.freezeDur*b.rate-1e-9)-1)):0;
  const shatter=b.freezeEvery?frozenHits/b.freezeEvery:0;
  const vulnerability=1+mark+shatter*(c.special.shatter??0)*PERK_RULE.shatter;
  const damage = mult*((dps*extra+shardDps)*(1+b.crit)*vulnerability+(b.poison*b.poisonMax));
  const dpsPrimary=Math.round(damage*10)/10;
  const fileDps=t.type==='sling' ? Math.round(dpsPrimary*(1+SLING_PIERCE.damage)*10)/10 : null;
  const parts = [];
  if (t.type==='sling') parts.push('표적 뒤 '+SLING_PIERCE.distance+'m 안 한 마리에 피해 50%');
  if (b.shred) parts.push('독이 한 겹 쌓일 때마다 갑옷 -'+b.shred);
  if (b.beam?.pierce>0) parts.push('빛줄기에 걸린 뒤쪽 적도 피해 '+Math.round(b.beam.pierce*100)+'%');
  if (t.type === 'lantern') {
    parts.push('숨은 적 찾기 '+Number(b.detect.toFixed(1))+'m');
    const current = b === m.base;
    if (b.id === 'owl') parts.push('부엉이 '+b.shots+'마리가 공격해요');
    else if (current && !m.buffCount) parts.push('닿는 초소 없음');
    else {
      const neighbors = current ? '곁 초소 '+m.buffCount+'곳 ' : '';
      if (b.rangeBuff) parts.push(neighbors+'사거리 +'+Math.round(b.rangeBuff*100)+'%');
      if (b.dmgBuff) parts.push('피해 +'+Math.round(b.dmgBuff*100)+'%');
    }
  }
  if (b.melt) parts.push('독 맞은 적이 받는 피해 +'+Math.round(b.melt*100)+'%');
  // The chapter-scaled expected harvest (§20.10, D8), the same number as yieldPerWave on every row.
  if (b.yield) parts.push('웨이브마다 도토리 '+Math.round(yieldPerWave(c,b,t.id!==undefined?t:undefined)));
  if (b.waveBonus) parts.push('보너스 +'+Math.round(b.waveBonus*100)+'%');
  return { dps:dpsPrimary,fileDps,dpsNote:fileDps!=null?'관통 시 합계 '+fileDps:b.beam?'가열 최대':b.bees?'독 최대':'',utility:parts.join(' · ') };
}
// v2 branch advice: weigh the threats still to come this chapter on the lanes this tower reaches
// (story: the remaining waves' groups at tuned counts and HP; endless: the preview) and recommend the
// branch whose strong/weak role tags answer them best. null when the branches tie (within 10 %).
const SWARM_WEIGHT=4;
export function threatWeights(c,t) {
  const b=towerMemory(c,t).base;
  return laneWeights(c,t.x,t.z,(t.range||b.range||b.detect||0)+NOMINAL_ENEMY_RADIUS,b.air,!!b.detect);
}
function laneWeights(c,x,z,reach,air,detect,lanes=null) {
  const s=c.s, weights=Object.create(null), tuning=c.data.TUNING, ch=s.chapter-1;
  const reaches=new Map();
  const covers=path=>{
    if (!reaches.has(path)) {
      const route=c.paths.get(path);
      reaches.set(path,!!route && (!route.air || air || detect) && coverage(route,x,z,reach)>=2);
    }
    return reaches.get(path);
  };
  const add=(type,path,count,elite)=>{
    const a=ENEMIES[type];
    if (!a || a.traits.includes('event') || !covers(path)) return;
    // v2: the damage a lane needs per second is HP × speed (a fast animal spends less time in reach),
    // so slow armoured bodies no longer outweigh the runners that actually reach the barn.
    const hp=groupHp(c,a,count,elite)*a.speed;
    for (const tag of threatsOf({type,elite})) {
      // A swarm is many small bodies: it costs a single-target tower far more than its HP says.
      const w=tag==='swarm' ? hp*SWARM_WEIGHT : hp;
      weights[tag]=(weights[tag]??0)+w;
      if (lanes) { lanes[path]??=Object.create(null); lanes[path][tag]=(lanes[path][tag]??0)+w; }
    }
  };
  if (s.mode==='story') {
    const waves=c.data.WAVES[s.chapter-1]??[];
    for (let i=Math.max(0,s.wave.latestIndex);i<waves.length;i++) for (const g of waves[i].groups) {
      const boss=!!ENEMIES[g.enemy]?.boss;
      add(g.enemy,g.path,boss?1:Math.max(1,Math.round(g.count*(tuning.countMul?.[ch]??1))),g.elite);
    }
  } else for (const row of s.wave.preview) for (const enemy of row.enemies) add(enemy,row.pathId,10,false);
  return weights;
}
// How well a family fits a plot for the rest of the chapter: (strong − ¼ weak threat HP) / all threat
// HP on the lanes its Lv1 reaches, in [−0.25, 1]. Cached; the tray ribbon and the bots read it.
// A threat already answered on a lane counts less for each tower that answers it there, so the
// ribbon spreads roles instead of stacking the same tower.
function fitFor(c,p,family) {
  const s=c.s;
  const key=c.revision+'/'+s.chapter+'/'+s.wave.latestIndex+'/'+s.mode+'/'+s.towers.map(t=>t.id+':'+t.level+(t.branch??'')).join(',');
  if (c.fitCache?.key!==key) c.fitCache={key,rows:new Map()};
  const id=p.id+'/'+family;
  if (!c.fitCache.rows.has(id)) {
    const f=TOWERS[family], b=f.levels[0];
    let fit=0;
    if (f.kind!=='economy') {
      const lanes=Object.create(null);
      const reach=(b.range??b.detect??0)*plotReach(c,p.id)+NOMINAL_ENEMY_RADIUS;
      const w=laneWeights(c,p.x,p.z,reach,f.air,!!b.detect,lanes);
      const total=Object.values(w).reduce((a,v)=>a+v,0), r=towerRoles(family);
      let score=0;
      for (const [path,tags] of Object.entries(lanes)) for (const [tag,hp] of Object.entries(tags)) {
        const sign=roleSign(r,tag);
        if (!sign) continue;
        const answered=sign>0 ? nearbyAnswers(c,p,reach,path,tag) : 0;
        score+=sign*hp/(1+answered);
      }
      if (total) fit=score/total;
    }
    c.fitCache.rows.set(id,Math.round(fit*100)/100);
  }
  return c.fitCache.rows.get(id);
}
// A distant counter still gets a shot at the same animals. Count it once, and give each
// counter on the same stretch full weight when deciding which role is missing here.
function nearbyAnswers(c,subject,reach,pathId,tag,branched=false) {
  const spans=[];
  coverage(c.paths.get(pathId),subject.x,subject.z,reach,spans);
  let nearby=0, distant=false;
  for (const t of c.s.towers) {
    if (t===subject || (branched && t.level<4)) continue;
    const other=[];
    if (!coversThreat(c,t,pathId,tag,other)) continue;
    if (sharedReach(spans,[other])>=2) nearby++;
    else distant=true;
  }
  return nearby+(distant?0.5:0);
}
const TANK_WEIGHT=2, ANSWERED=0.5;
export function branchAdvice(c,t) {
  const f=TOWERS[t.type];
  if (t.level!==3 || t.branch || f.kind==='economy') return null;
  const b=towerMemory(c,t).base, lanes=Object.create(null);
  const reach=(t.range||b.range||b.detect||0)+NOMINAL_ENEMY_RADIUS;
  laneWeights(c,t.x,t.z,reach,b.air,!!b.detect,lanes);
  const need=Object.create(null);
  let total=0;
  for (const [path,tags] of Object.entries(lanes)) for (const [tag,hp] of Object.entries(tags)) {
    const others=nearbyAnswers(c,t,reach,path,tag,true);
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
  const b=model(c,t.type,4,key,t.stars,plotReach(c,t.plotId),t.traits);
  const lamp=b.rate && bestLamp(c,t);
  const buff=lamp ? towerMemory(c,lamp).base : null;
  const range=b.rate ? b.range*(1+(buff?.rangeBuff??0)) : b.detect;
  const {dps,fileDps,dpsNote,utility}=describe(c,t,b,buff?.dmgBuff??0);
  const splash=b.id==='freeze' ? range : b.splash;
  const shots=b.bees || b.shots;
  // Focused volleys share a target. Area attacks hit every body inside their radius.
  const targets=splash ? null : !b.rate ? 0 : t.type==='sling' ? 2 : b.id==='queen' ? shots : Math.max(b.chains,b.beam?.beams??1,b.pierce);
  let dpsTotal=targets===null ? null : dps*targets;
  if (t.type==='sling') dpsTotal=fileDps;
  if (b.chains>1 && targets!==null) dpsTotal=dps*(1-STATUS.chainFalloff**targets)/(1-STATUS.chainFalloff);
  if (b.id==='queen') {
    // Single-target DPS already includes every sting. Only the poison pool repeats per victim.
    dpsTotal=dps+(targets-1)*b.poison*b.poisonMax*(1+(buff?.dmgBuff??0));
  }
  const roles=towerRoles(t.type,4,key), base=towerMemory(c,t).base, now=describe(c,t,base);
  const before=now.dps, total=dps;
  const row={ key,id:branch.id,name:branch.name,desc:branch.desc,cost,count:branchCount(c,t.type,key),limit:branch.limit??null,
    range,targets,shots,chains:b.chains,beams:b.beam?.beams??0,splash,air:b.air,detect:b.detect,dtype:b.dtype,
    dps,dpsNote:fileDps!=null?'관통 포함':dpsNote,utility,dpsTotal:dpsTotal===null?null:Math.round(dpsTotal*10)/10,
    strong:roles.strong,weak:roles.weak,dpsGain:before>0 ? Math.round((total-before)/before*1000)/1000 : null,
    perHundred:per100(total,t.invested+cost),gainPerHundred:per100(total-before,cost),recommended:advice===key };
  if (t.type==='tree') {
    row.yieldPerWave=yieldPerWave(c,b,t);
    row.paybackWaves=payback(c,cost,row.yieldPerWave-yieldPerWave(c,base,t));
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
    const nb = model(c,t.type,t.level+1,t.branch,t.stars,plotReach(c,t.plotId),t.traits), n = describe(c,t,nb);
    nextPreview = { dps:n.dps, desc:n.utility || ('초당 피해 '+n.dps) };
    next = upgradeRow(c,t,b,nb,now,n,nextCost);
  }
  const roles = towerRoles(t.type,t.level,t.branch);
  const row = { family:t.type,name:f.name,level:t.level,stars:t.stars,branchId:t.branchId,branchName:t.level>=4?branch.name:null,pendingBranch:t.level===3 && branch ? branch.name : null,...now,
    kind:roles.kind,support:roles.support,strong:roles.strong,weak:roles.weak,perHundred:per100(now.dps,invested),
    range:t.range,dmgDealt:t.dmgDealt,kills:t.kills,targetMode:t.targetMode,nextCost,paid:p.paid,due:due(c,t),
    lanes:t.type==='tree' ? [] : (c.s.openPaths??[]).filter(id=>coverage(c.paths.get(id),t.x,t.z,(t.range||t.detect||0)+NOMINAL_ENEMY_RADIUS)>=2),
    high:!!p.high,
    traits:t.traits.map(({id,stacks})=>traitRow(id,stacks)),rollPity:t.rollPity,guaranteeIn:guaranteeIn(t),rouletteIn:rouletteIn(c,t),
    traitOffer:offerInfo(t),formStars:Math.max(0,t.level-5),
    armed:!t.traitOffer && !inBuildGrace(t) && c.s.hero.padPlotId === p.id && c.s.hero.armT >= PAD.arm-1e-9,nextPreview,next,
    branchChoice:choice ? (advice=>Object.entries(f.branches).map(([key,v])=>previewBranch(c,t,key,v,nextCost,advice)))(branchAdvice(c,t)) : null,
    sellValue:refundFor(t,p) };
  if (t.type === 'tree') {
    row.yieldPerWave = yieldPerWave(c,b,t); row.wavesLeft = wavesLeft(c);
    row.paybackWaves = next ? next.paybackWaves : null;
  }
  return row;
}
// What the next level buys: absolute values, gains, and the marginal damage per 100 acorns spent
// (compare with buildOptions().perHundred of a new Lv1 tower).
function upgradeRow(c,t,b,nb,now,n,cost) {
  const range = nb.rate ? nb.range*(1+towerMemory(c,t).buffRange) : nb.detect;
  const total = n.dps, before = now.dps;
  const row = { level:t.level+1,cost,dps:n.dps,dpsGain:before>0 ? Math.round((total-before)/before*1000)/1000 : null,
    range:Math.round(range*100)/100,rangeGain:Math.round((range-t.range)*100)/100,
    perHundred:per100(total,t.invested+cost),gainPerHundred:per100(total-before,cost),utility:n.utility };
  if (t.type === 'tree') {
    row.yieldPerWave = yieldPerWave(c,nb,t);
    row.paybackWaves = payback(c,cost,row.yieldPerWave-yieldPerWave(c,b,t));
  }
  return row;
}
// v1.2 opening: before the first tower, recommend the open plot whose Lv1 tower (best affordable
// attacking family) covers the most lane, range including a nominal body; ties go toward the
// middle of the lane, then plot order.
export function firstPlot(c) {
  const s=c.s, open=s.openPaths.map(id=>c.paths.get(id));
  const families=s.unlocked.filter(f=>TOWERS[f].kind==='attack' && levelCost(f,1)<=s.money);
  let best=null, bestLength=0, bestMiddle=0;
  for (const p of s.plots) if (p.open && !p.towerId && !orchardOf(c,p.id)) {
    let length=0, middle=Number.MAX_VALUE;
    for (const family of families) {
      const b=TOWERS[family].levels[0], reach=(b.range??0)*plotReach(c,p.id)+NOMINAL_ENEMY_RADIUS;
      let sum=0;
      for (const route of open) if (!route.air || TOWERS[family].air) {
        const meters=coverage(route,p.x,p.z,reach);
        if (meters>=2) sum+=meters;
      }
      length=Math.max(length,sum);
    }
    if (length<2) continue;
    for (const route of open) if (!route.air) middle=Math.min(middle,Math.abs(laneSpot(route,p)-(route.spawnD+route.length)/2));
    if (length>bestLength+1e-6 || (Math.abs(length-bestLength)<=1e-6 && middle<bestMiddle-1e-6)) {
      best=p; bestLength=length; bestMiddle=middle;
    }
  }
  return best;
}
// Route distance of the lane point nearest to (x, z).
function laneSpot(route,{x,z}) {
  let best=Number.MAX_VALUE, at=0;
  for (const seg of route.segments) {
    const t=Math.max(0,Math.min(seg.end-seg.start,(x-seg.x)*seg.dx+(z-seg.z)*seg.dz));
    const d=(seg.x+seg.dx*t-x)**2+(seg.z+seg.dz*t-z)**2;
    if (d<best) { best=d; at=seg.start+t; }
  }
  return at;
}
// Measure the actual reach of the garrison on each open stretch, including separate passes at a fold.
function overlap(spans,start,end) {
  let length=0;
  for (const [lo,hi] of spans) length+=Math.max(0,Math.min(end,hi)-Math.max(start,lo));
  return length;
}
function roadDefence(c,route,airOnly=false) {
  const guards=new Map(), lights=[], changes=new Map([[route.length,0]]);
  for (const t of c.s.towers) {
    const b=towerMemory(c,t).base, spans=[];
    if (!airOnly && b.detect) {
      const lit=[];
      if (coverage(route,t.x,t.z,b.detect+NOMINAL_ENEMY_RADIUS,lit)>=2) lights.push(lit);
    }
    if (!b.rate || ((airOnly || route.air) && !b.air) ||
        coverage(route,t.x,t.z,t.range+NOMINAL_ENEMY_RADIUS,spans)<2) continue;
    guards.set(t,spans);
    for (const [lo,hi] of spans) {
      changes.set(lo,(changes.get(lo)??0)+t.level);
      changes.set(hi,(changes.get(hi)??0)-t.level);
    }
  }
  const stretches=[];
  let start=route.spawnD,strength=0;
  for (const [end,delta] of [...changes].sort((a,b)=>a[0]-b[0])) {
    if (end>start) stretches.push({start,end,strength});
    start=end; strength+=delta;
  }
  return {guards,lights,stretches};
}
function exposedLength(road,spans) {
  let value=0;
  for (const {start,end,strength} of road.stretches) value+=overlap(spans,start,end)/(1+strength);
  return value;
}
function sharedReach(spans,partners) {
  let best=0;
  for (const other of partners) {
    let length=0;
    for (const [lo,hi] of spans) length+=overlap(other,lo,hi);
    best=Math.max(best,length);
  }
  return best;
}
const openDefences=c=>new Map(c.s.openPaths.map(id=>[id,roadDefence(c,c.paths.get(id))]));
// After a flying leak, prefer uncovered stretches of the same open road.
export function skyPlot(c,pathId) {
  const s=c.s, route=c.paths.get(pathId);
  if (!route) return null;
  const road=roadDefence(c,route,true);
  const fams=s.unlocked.filter(f=>TOWERS[f].air && TOWERS[f].kind==='attack' && levelCost(f,1)<=s.money);
  let best=null, bestLength=0;
  for (const p of s.plots) if (p.open && !p.towerId && !orchardOf(c,p.id)) for (const f of fams) {
    const spans=[];
    if (!coversLane(route,p,TOWERS[f],spans)) continue;
    const length=exposedLength(road,spans);
    if (length>bestLength) { best=p; bestLength=length; }
  }
  return best;
}
export const recentAirLeak=c=>c.airLeak && c.s.t-c.airLeak.t<15 ? c.airLeak : null;
// The marker is read by the todo line, the UI (every 200 ms) and the probe bots within one step:
// work it out once per step (sim time), command and wallet.
export function recommend(c) {
  const key=c.s.gen+'/'+c.s.t+'/'+c.commands+'/'+c.s.money;
  if (c.recommendMemo?.key!==key) c.recommendMemo={key,id:advise(c)};
  return c.recommendMemo.id;
}
function advise(c) {
  const s = c.s;
  if (!s.towers.length && s.mode==='story' && s.chapter===1) {
    const first=firstPlot(c);
    if (first) return first.id;
  }
  const air=recentAirLeak(c), sky=air && skyPlot(c,air.path);
  if (sky) return sky.id;
  const roads=openDefences(c), need=towerNeeds(c,roads);
  const missing=forecastNeeds(c,['hidden','flying','swarm','fast','armored'],roads);
  // A garrison near the barn still helps, but a new fold needs attackers of its own before saving for growth.
  const fronts=s.wave.preview.map(({pathId})=>{
    const route=c.paths.get(pathId), prior=c.data.MAP.burrows?.find(b=>b.pathId===pathId && b.chapter===s.chapter-1);
    const end=s.mode==='story' ? prior?.spawnD ?? route.length : route.length;
    return [...roads.get(pathId).guards].filter(([,spans])=>overlap(spans,route.spawnD,end)>=2).map(([t])=>t);
  });
  if (fronts.length && !missing.length && fronts.every(towers=>towers.length>=2)) {
    const grove=orchardPlot(c)?.id ?? treeUpgrade(c)?.plotId;
    if (grove) return grove;
    if (fronts.some(towers=>towers.reduce((sum,t)=>sum+t.level,0)<GROW.full*towers.length)) {
      const grow=bestUpgrade(c,need,s.chapter>1);
      if (grow) return grow.plotId;
    }
  }
  const families=s.unlocked.filter(f=>TOWERS[f].limit===null || s.towers.filter(t=>t.type===f).length<TOWERS[f].limit);
  const forecast=new Set(s.wave.preview.map(row=>row.pathId));
  let best=null, bestNeed=-1, bestReach=-1, saving=false;
  for (const p of s.plots) if (p.open && !p.towerId) {
    const orchard=orchardOf(c,p.id);
    for (const f of families) {
      if (c.hasOrchards && (orchard || f==='tree')) continue; // Orchard investments have their own advice above.
      const affordable=levelCost(f,1)<=s.money;
      let fits=false, counter=0, reach=0;
      for (const [id,road] of roads) {
        const spans=c.coverage.get(p.id).get(id).get(f);
        if (!spans) continue;
        fits=true;
        const length=exposedLength(road,spans);
        reach+=length*(forecast.has(id)?2:1);
        for (const {row,trait,needsAttack} of missing) {
          if (row.pathId!==id || !(needsAttack ? TOWERS[f].kind==='attack' : countersTrait(f,trait))) continue;
          if (trait==='hidden') {
            // Detection only helps where an attacker can shoot the revealed animal on the road.
            const shared=sharedReach(spans,needsAttack ? road.lights : road.guards.values());
            counter+=needsAttack || road.guards.size ? shared : length;
          } else counter+=trait==='armored' ? length/2 : length;
          if (!affordable && counter>0 && trait!=='armored') saving=true;
        }
      }
      if (fits && affordable && (counter>bestNeed || (counter===bestNeed && reach>bestReach))) {
        best=p; bestNeed=counter; bestReach=reach;
      }
    }
  }
  if (saving && bestNeed<=0 && s.towers.length) return null;
  return best?.id ?? bestUpgrade(c,need)?.plotId ?? bestUpgrade(c,need,true)?.plotId ?? null;
}
// Raw HP still to come this chapter on each lane (story: the remaining waves at tuned counts).
export function lanePressure(c) {
  const s=c.s, key=s.chapter+'/'+s.wave.latestIndex+'/'+s.mode;
  if (c.pressureCache?.key===key) return c.pressureCache.map;
  const map=new Map(), tuning=c.data.TUNING, ch=s.chapter-1;
  if (s.mode==='story') {
    const waves=c.data.WAVES[ch]??[];
    for (let i=Math.max(0,s.wave.latestIndex);i<waves.length;i++) for (const g of waves[i].groups) {
      const a=ENEMIES[g.enemy];
      if (!a || a.traits.includes('event')) continue;
      map.set(g.path,(map.get(g.path)??0)+groupHp(c,a,g.count*(tuning.countMul?.[ch]??1),g.elite));
    }
  } else for (const row of s.wave.preview) map.set(row.pathId,1);
  c.pressureCache={key,map};
  return map;
}
// A level is most useful where its tower covers a long, lightly defended stretch and counters the forecast.
export function towerNeeds(c,roads=openDefences(c)) {
  const need=new Map(), pressure=lanePressure(c), total=[...pressure.values()].reduce((a,b)=>a+b,0)||1;
  for (const [id,road] of roads) {
    const share=(pressure.get(id)??0)/total;
    if (!share) continue;
    for (const [t,spans] of road.guards) {
      const value=share*exposedLength(road,spans)*growthFit(c,t,roads);
      need.set(t.id,(need.get(t.id)??0)+value);
    }
  }
  return need;
}
// v2 growth advice (recommend). Trees are what keep later chapters' wallets full.
const GROW={
  full:4,        // mean defender level per lane at which new pads come back into the advice
  trees:2,       // one tree per chapter, at most this many
  treeEarly:4,   // tree levels come first only in a chapter's first waves (invest early, defend late)
  treeBarn:0.9,  // ... and while the barn is at least this full
  treeWaves:8,   // ... and when the level repays itself within this many waves of harvest
  treeLevel1:3,  // chapter 1 trees stop here
};
// The open tree plot nearest the hero while a story run has fewer trees than its chapter (at most
// GROW.trees), at least three attackers and the acorns for a sapling.
function orchardPlot(c) {
  const s=c.s;
  if (s.mode!=='story' || !s.unlocked.includes('tree') || s.money<levelCost('tree',1)) return null;
  const trees=s.towers.filter(t=>t.type==='tree').length;
  if (trees>=Math.min(s.chapter,GROW.trees) || s.towers.length-trees<3 || s.wave.latest<2) return null;
  let best=null;
  for (const p of s.plots) if (p.open && !p.towerId && orchardOf(c,p.id) && (!best || dist2(p,s.hero)<dist2(best,s.hero))) best=p;
  return best;
}
// Early in a story chapter with a healthy barn: the tree whose affordable next level repays itself
// soonest, within GROW.treeWaves of harvest.
function treeUpgrade(c) {
  const s=c.s;
  if (s.mode!=='story' || s.wave.latestIndex>=GROW.treeEarly || s.barn.hp<GROW.treeBarn*s.barn.maxHp) return null;
  let best=null, bestWaves=GROW.treeWaves+1e-9;
  for (const t of s.towers) {
    if (t.type!=='tree' || t.traitOffer || (s.chapter===1 && t.level>=GROW.treeLevel1) || due(c,t)>s.money) continue;
    const row=info(c,t.id), rows=row.branchChoice ?? [row.next];
    for (const r of rows) if (r?.paybackWaves!=null && r.paybackWaves<bestWaves) { best=t; bestWaves=r.paybackWaves; }
  }
  return best;
}
// Saving advice can point at an unaffordable level. A pending trait can be picked immediately.
function bestUpgrade(c,need,saving=false) {
  const s=c.s;
  let best=null, bestNeed=-1;
  for (const t of s.towers) {
    if (!t.traitOffer && !saving && due(c,t)>s.money) continue;
    if (saving && (!need.has(t.id) || t.disabled)) continue;
    const priority=need.get(t.id)??0;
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
function growthFit(c,t,roads) {
  const s=c.s, key=s.gen+'/'+s.chapter+'/'+s.wave.next+'/'+s.mode+'/'+c.revision, row=t.id+'/'+t.level+'/'+t.branch+'/'+t.range;
  if (c.growthCache?.key!==key) c.growthCache={key,rows:new Map()};
  const cached=c.growthCache.rows.get(row);
  if (cached!==undefined) return cached;
  const r=towerRoles(t.type,t.level,t.branch);
  const w=threatWeights(c,t), total=Object.values(w).reduce((a,v)=>a+v,0);
  let rest=0, next=0, tags=0;
  for (const [tag,hp] of Object.entries(w)) rest+=roleSign(r,tag)*hp;
  for (const lane of s.wave.preview) {
    if (!roads.get(lane.pathId)?.guards.has(t)) continue;
    for (const tag of lane.threats ?? lane.traits) { next+=roleSign(r,tag); tags++; }
  }
  const fit=1+0.4*(total ? rest/total : 0)+0.6*(tags ? next/tags : 0);
  c.growthCache.rows.set(row,fit);
  return fit;
}
// Hints and recommendations read the role table (§20.1): a family counters a threat it lists as
// strong. Hidden animals need a detector; flying ones need an air-capable attacker.
function countersTrait(family,trait) {
  const f=TOWERS[family], base=f.levels[0];
  if (trait==='hidden') return !!base.detect;
  if (trait==='flying') return f.air && f.kind==='attack' && !f.weak.includes('flying');
  return f.strong.includes(trait);
}
export function forecastNeeds(c, traits=['hidden','flying','swarm','fast'],roads) {
  const needs=[];
  for (const row of c.s.wave.preview) {
    for (const trait of traits) {
      // Shared threat classification (§20.D D10): preview rows carry threatsOf() tags.
      const threats=row.threats ?? row.traits;
      if (!(threats.includes(trait) || (trait==='flying' && row.air) ||
          (trait==='swarm' && c.s.wave.nextMod==='swarm'))) continue;
      if (trait==='hidden') {
        const road=roads?.get(row.pathId) ?? roadDefence(c,c.paths.get(row.pathId));
        if (!road.lights.some(lit=>sharedReach(lit,road.guards.values())>=2))
          needs.push({row,trait,needsAttack:road.lights.length>0});
      } else if (!c.s.towers.some(t=>coversThreat(c,t,row.pathId,trait))) needs.push({row,trait});
    }
  }
  return needs;
}
export function prepareCoverage(c) {
  c.coverage = new Map();
  for (const p of c.data.MAP.plots) {
    const row = new Map();
    for (const [id,path] of c.paths) {
      const families=new Map();
      for (const f of TOWER_ORDER) {
        const spans=[];
        if (coversLane(path,p,TOWERS[f],spans)) families.set(f,spans);
      }
      row.set(id,families);
    }
    c.coverage.set(p.id,row);
  }
}
export function coversThreat(c,t,pathId,trait,spans) {
  const b=towerMemory(c,t).base, roles=towerRoles(t.type,t.level,t.branch);
  const strong=b.rate>0 && roles.strong.includes(trait);
  const air=b.air && b.rate>0 && !roles.weak.includes('flying');
  const reach=trait==='hidden' ? b.detect : (trait==='flying' ? air : strong) ? t.range : 0;
  const route=c.paths.get(pathId);
  if (!reach || (route.air && !air && trait!=='hidden')) return false;
  return coverage(route,t.x,t.z,reach+NOMINAL_ENEMY_RADIUS,spans)>=2;
}
