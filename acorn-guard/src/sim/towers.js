import { TOWERS, TOWER_ORDER, levelCost } from '../data/towers.js';
import { HERO, DT, PAD, STATUS, PERK_RULE, FLIGHT, NOMINAL_ENEMY_RADIUS, FEVER, LUCK } from '../data/constants.js';
import { stat } from './perks.js';
import { newId, addMoney, coverage, coversLane, dist2, walkable, dec, random } from './world.js';
import { giveStar } from './luck.js';

export function price(c,t) { return t.level < 5 ? Math.round(levelCost(t.type,t.level+1)*c.discount) : 0; }
const refundFor=(t,p)=>Math.floor((t.invested+p.paid)*Math.round(100*PAD.refund)/100);
const boostPrice=t=>Math.max(1,Math.round(t.invested*PAD.boostValuePerSecond));
const boostPhase=phase=>phase==='build' || phase==='wave' || phase==='countdown';
const canBoost=(level,rate)=>level===5 && rate>0;
const inBuildGrace=t=>t.level===1 && t.buildT<PAD.buildGrace-1e-9;
function branchCount(c,family,key) {
  return c.s.towers.filter(t=>t.type===family && t.branch===key).length;
}
export function model(c, family, level, key, stars=0) {
  const f = TOWERS[family], branch = level >= 4 ? f.branches[key] : null;
  const b = branch ? branch.levels[level-4] : f.levels[level-1];
  const get = (key,base) => stat(c,family,key,base);
  const scaledDamage = base => get('dmg',base)*(1+stars*LUCK.starDamage);
  const beam = b.beam, owls = b.owls;
  const damage = b.dmg ?? b.sting ?? owls?.dmg ?? beam?.base ?? 0;
  const detect=b.detect?get('detect',b.detect):0;
  return {
    id: branch?.id ?? null, dtype: branch?.dtype ?? f.dtype, air: branch?.air ?? f.air,
    dmg: scaledDamage(damage),
    rate: get('rate',b.rate ?? owls?.rate ?? (b.pulse ? 1/b.pulse : beam ? 4 : 0)),
    range: get('range',b.range ?? b.detect ?? 0), minRange: b.minRange ?? 0,
    splash: get('splash',b.splash ?? 0), knock: b.knock ?? 0, burst: b.burst ? { count: b.burst.count,
      dmg: scaledDamage(b.burst.dmg), splash: get('splash',b.burst.splash) } : null,
    slow: Math.min(STATUS.maxSlow,get('slow',b.slow ?? 0)), wet: b.wet ?? 0, pierce: b.pierce ?? 1,
    freezeEvery: b.freezeEvery ?? 0, freezeDur: b.freezeDur ?? 0, shots: b.shots ?? owls?.count ?? 1,
    bees: b.bees ? get('bees',b.bees) : 0, poison: scaledDamage(b.poison ?? 0), poisonMax: b.poisonMax ?? 0,
    shred: b.shred ?? 0, chains: b.chains ? get('chains',b.chains) : 1, jump: b.jump ?? 0, stun: b.stun ?? 0,
    detect: family==='lantern'?get('range',detect):detect, fear: b.fear ? Math.min(STATUS.maxSlow,get('slow',b.fear)) : 0,
    rangeBuff: b.rangeBuff ?? 0, dmgBuff: b.dmgBuff ?? 0,
    crit: damage ? Math.min(PERK_RULE.maxCrit,get('crit',STATUS.baseCrit+(b.crit ?? 0))) : 0,
    armorPierce: owls?.armorPierce ?? b.armorPierce ?? 0,
    beam: beam ? { ...beam, rampTime: beam.rampTime/get('rampSpeed',1) } : null,
    yield: Math.round(get('yield',b.yield ?? 0)), goldShare: b.goldShare ?? 0, direct: b.direct ?? false, waveBonus: b.waveBonus ?? 0,
  };
}
export function towerMemory(c,t) {
  let m = c.towerMem.get(t);
  if (!m) { m = { rev: -1, level: -1, cooldown: 0, pulses: 0, glow: 0, buffDamage: 0, buffRange: 0, chapterDamage: 0 }; c.towerMem.set(t,m); }
  if (m.rev !== c.revision || m.level !== t.level || m.stars !== t.stars) {
    m.base = model(c,t.type,t.level,t.branch,t.stars); m.rev = c.revision; m.level = t.level; m.stars=t.stars;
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
export function wake(c) {
  const consumeBoost=boostPhase(c.s.phase) && !c.replayCountdown;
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
  addMoney(c.s, p.paid-cost); t.invested += cost; p.paid = p.payCarry = 0;
  t.level++; t.branchId = t.level >= 4 ? TOWERS[t.type].branches[t.branch].id : null;
  t.buildT = 0; if (c.padId===p.id) c.s.hero.armT = 0; c.everUpgrade = true;
  c.emit('upgrade',{ plotId:p.id,towerId:t.id,level:t.level,branch:t.branch,branchId:t.branchId });
  if (random(c)<LUCK.starChance) giveStar(c,t);
}
export function reconcilePrices(c) {
  for (const t of c.s.towers) {
    const p = c.plotById.get(t.plotId), cost = price(c,t);
    if (cost > 0 && p.paid >= cost && (t.level !== 3 || t.branch)) upgrade(c,t,p,cost);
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
  let pad = null;
  for (const p of c.s.plots) if (p.open && onPad(c,p)) { pad = p; break; }
  if (!pad || c.padId !== pad.id) { h.padDwell = 0; h.armT = 0; h.padPlotId = null; c.sellHold = null; }
  c.padId = pad?.id ?? null;
  if (!pad) return;
  h.padDwell = Math.min(PAD.dwell,h.padDwell+DT);
  if (h.padDwell >= PAD.dwell-1e-9) h.padPlotId = pad.id;
  const t = c.towerById.get(pad.towerId);
  if (!t || h.speed >= PAD.still || c.sellHold === pad.id) { h.armT = 0; return; }
  if (h.armT < PAD.arm - 1e-9) { h.armT = Math.min(PAD.arm,h.armT+DT); return; }
  if (inBuildGrace(t) || (t.level===3 && !t.branch)) return;
  if (t.level===5) {
    if (c.replayCountdown || !boostPhase(c.s.phase) || !canBoost(t.level,towerMemory(c,t).base.rate)) return;
    const pricePerSecond=boostPrice(t);
    // Only sell whole acorns' worth of time. A full bank never discards paid time.
    const capacity=Math.floor((PAD.boostCap-t.overdrive)*pricePerSecond+1e-9);
    const amount=payFromPad(c,pad,pricePerSecond,capacity);
    if (amount) {
      t.overdrive=Math.min(PAD.boostCap,t.overdrive+amount/pricePerSecond);
      c.emit('boost',{towerId:t.id,t:t.overdrive});
    }
    return;
  }
  const cost = price(c,t);
  const amount=payFromPad(c,pad,cost,cost-pad.paid);
  if (amount) {
    pad.paid+=amount;
    c.emit('pay',{plotId:pad.id,amount,progress:pad.paid/cost});
  }
  if (pad.paid >= cost) upgrade(c,t,pad,cost);
}
function covers(c,plotId,family) {
  if (family==='tree') return true;
  const lanes=c.coverage.get(plotId);
  return !!lanes && c.s.openPaths.some(id=>lanes.get(id).families.includes(family));
}
export function options(c,plotId) {
  const p = c.plotById.get(plotId);
  return TOWER_ORDER.map(family => {
    const f = TOWERS[family], cost = levelCost(family,1);
    const locked = !c.s.unlocked.includes(family) || !p?.open;
    const limitReached = f.limit !== null && c.s.towers.filter(t=>t.type===family).length >= f.limit;
    return { family,name:f.name,role:f.role,cost,affordable:c.s.money>=cost,locked,limitReached,covers:covers(c,plotId,family),
      air:f.air,detect:!!f.levels[0].detect,armorGood:['blast','poison','elec','beam','pierce'].includes(f.dtype) };
  });
}
export function padCommand(c,cmd) {
  const p = c.plotById.get(cmd.plotId);
  if (!p) return 'badArg';
  if (!p.open || c.s.hero.padPlotId !== p.id) return 'notOnPad';
  const t = c.towerById.get(p.towerId);
  if (cmd.type === 'build') {
    if (t) return 'occupied';
    if (!TOWER_ORDER.includes(cmd.family)) return 'badArg';
    const o = options(c,p.id).find(o=>o.family===cmd.family);
    if (o.locked) return 'locked';
    if (o.limitReached) return 'limit';
    if (!o.affordable) return 'money';
    const tower = { id:newId(c),plotId:p.id,type:o.family,level:1,stars:0,branch:null,branchId:null,x:p.x,z:p.z,yaw:0,
      targetId:null,fireT:99,beams:[],stunned:0,disabled:0,wakeDwell:0,cheered:false,buffed:false,overdrive:0,
      range:0,targetMode:'first',dmgDealt:0,kills:0,invested:o.cost,buildT:0 };
    c.s.money -= o.cost; p.towerId = tower.id; c.s.hero.armT = 0;
    c.s.towers.push(tower); c.towerById.set(tower.id,tower); auras(c);
    c.emit('build',{plotId:p.id,towerId:tower.id,family:o.family}); return;
  }
  if (!t) return 'empty';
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
}
function describe(c,t,b,buffDamage=towerMemory(c,t).buffDamage) {
  const m = towerMemory(c,t), mult = 1+buffDamage;
  const shots = b.bees || b.shots;
  const dps = b.beam ? b.dmg*b.beam.mult*b.rate/4 : b.dmg*b.rate*shots;
  const extra = t.type === 'sling' || b.id === 'owl' ? 1+c.doubleShot : 1;
  // Expected hits on one stationary, nominal 0.5 m body at the center of the shell.
  // Shards land at a uniform distance in [0.35,1.35) primary splash radii.
  let shardDps=0;
  if (t.type==='cannon') {
    const chance=r=>Math.min(1,Math.max(0,((r+NOMINAL_ENEMY_RADIUS)/b.splash-FLIGHT.shardMinR)/FLIGHT.shardSpread));
    if (b.burst) shardDps+=b.rate*b.burst.count*b.burst.dmg*chance(b.burst.splash);
    if (c.special.shrapnel) shardDps+=b.rate*(PERK_RULE.shards+c.special.shrapnel-1)*b.dmg*PERK_RULE.shardDmg*
      chance(stat(c,t.type,'splash',FLIGHT.shrapnelSplash));
  }
  const mark=b.id==='sniper'||b.id==='owl'?(c.special.mark??0)*PERK_RULE.mark:0;
  const frozenHits=b.freezeEvery?Math.min(b.freezeEvery,Math.max(0,Math.ceil(b.freezeDur*b.rate-1e-9)-1)):0;
  const shatter=b.freezeEvery?frozenHits/b.freezeEvery:0;
  const vulnerability=1+mark+shatter*(c.special.shatter??0)*PERK_RULE.shatter;
  const damage = mult*((dps*extra+shardDps)*(1+b.crit)*vulnerability+(b.poison*b.poisonMax));
  const parts = [];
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
  if (b.yield) parts.push('웨이브마다 도토리 '+b.yield);
  if (b.waveBonus) parts.push('보너스 +'+Math.round(b.waveBonus*100)+'%');
  return { dps:Math.round(damage*10)/10,dpsNote:b.beam?'가열 최대':b.bees?'독 최대':'',utility:parts.join(' · ') };
}
function previewBranch(c,t,key,branch,cost) {
  const b=model(c,t.type,4,key,t.stars);
  const lamp=b.rate && bestLamp(c,t);
  const buff=lamp ? towerMemory(c,lamp).base : null;
  const range=b.rate ? b.range*(1+(buff?.rangeBuff??0)) : b.detect;
  const {dps,dpsNote,utility}=describe(c,t,b,buff?.dmgBuff??0);
  const splash=b.id==='freeze' ? range : b.splash;
  const shots=b.bees || b.shots;
  // Focused volleys share a target. Area attacks hit every body inside their radius.
  const targets=splash ? null : !b.rate ? 0 : b.id==='queen' ? shots : Math.max(b.chains,b.beam?.beams??1,b.pierce);
  let dpsTotal=targets===null ? null : dps*targets;
  if (b.chains>1 && targets!==null) dpsTotal=dps*(1-STATUS.chainFalloff**targets)/(1-STATUS.chainFalloff);
  if (b.id==='queen') {
    // Single-target DPS already includes every sting. Only the poison pool repeats per victim.
    dpsTotal=dps+(targets-1)*b.poison*b.poisonMax*(1+(buff?.dmgBuff??0));
  }
  return { key,id:branch.id,name:branch.name,desc:branch.desc,cost,count:branchCount(c,t.type,key),limit:branch.limit??null,
    range,targets,shots,chains:b.chains,beams:b.beam?.beams??0,splash,air:b.air,detect:b.detect,dtype:b.dtype,
    dps,dpsNote,utility,dpsTotal:dpsTotal===null?null:Math.round(dpsTotal*10)/10 };
}
export function info(c,id) {
  const t = c.towerById.get(id);
  if (!t) return null;
  const f = TOWERS[t.type], p = c.plotById.get(t.plotId), b = towerMemory(c,t).base, nextCost = price(c,t);
  const branch = t.branch ? f.branches[t.branch] : null;
  const choice = t.level === 3 && !branch;
  const boostable = canBoost(t.level,b.rate);
  let nextPreview = null;
  if (nextCost && !choice) {
    const n = describe(c,t,model(c,t.type,t.level+1,t.branch,t.stars));
    nextPreview = { dps:n.dps, desc:n.utility || ('초당 피해 '+n.dps) };
  }
  return { family:t.type,name:f.name,level:t.level,stars:t.stars,branchId:t.branchId,branchName:t.level>=4?branch.name:null,...describe(c,t,b),
    range:t.range,dmgDealt:t.dmgDealt,kills:t.kills,targetMode:t.targetMode,nextCost,paid:p.paid,
    overdrive:t.overdrive,boostable,boostCostPerSecond:boostable?boostPrice(t):null,
    armed:!inBuildGrace(t) && c.s.hero.padPlotId === p.id && c.s.hero.armT >= PAD.arm-1e-9,nextPreview,
    branchChoice:choice ? Object.entries(f.branches).map(([key,v])=>previewBranch(c,t,key,v,nextCost)) : null,
    sellValue:refundFor(t,p) };
}
export function recommend(c, needs=forecastNeeds(c)) {
  const s = c.s;
  const defenders=new Map(s.wave.preview.map(row=>[row.pathId,s.towers.filter(t=>
    towerMemory(c,t).base.rate>0 && c.coverage.get(t.plotId).get(row.pathId).families.includes(t.type))]));
  const upgrade = bestUpgrade(c,defenders);
  // Once a bend has a pair of defenders, finish a working tower before filling
  // the remaining pads. A missing counter or a newly opened lane comes first.
  if (upgrade && s.chapter<=2 && s.wave.preview.length && !needs.length &&
      [...defenders.values()].every(towers=>towers.length>=2))
    return upgrade.plotId;
  const available = s.unlocked.filter(f=>levelCost(f,1)<=s.money &&
    (TOWERS[f].limit===null || s.towers.filter(t=>t.type===f).length<TOWERS[f].limit));
  if (available.length) {
    let best = null, bestNeed = -1, bestNext = -1, bestTotal = -1, saving=false;
    for (const p of s.plots) if (p.open && !p.towerId) {
      if (!available.some(f=>covers(c,p.id,f))) continue;
      let next = 0, total = 0;
      for (const id of s.openPaths) {
        const len = c.coverage.get(p.id).get(id).length;
        total += len;
        if (defenders.has(id)) next += len/(s.chapter<=2 ? 1+defenders.get(id).length : 1);
      }
      let need = 0;
      for (const {row,trait} of needs) {
        const lane=c.coverage.get(p.id).get(row.pathId);
        const counters=lane.families.filter(f=>s.unlocked.includes(f) && countersTrait(f,trait));
        if (!counters.length) continue;
        if (!counters.some(f=>available.includes(f))) { saving=true; continue; }
        const hasPartner=trait==='hidden' && defenders.get(row.pathId).some(t=>
          dist2(p,t)<(t.range+TOWERS.lantern.levels[0].detect)**2);
        need+=lane.length*(trait==='hidden'?2:1)*(hasPartner?2:1);
      }
      if (need>bestNeed || (need===bestNeed && (next>bestNext || (next===bestNext && total>bestTotal)))) {
        best=p; bestNeed=need; bestNext=next; bestTotal=total;
      }
    }
    if (saving && bestNeed<=0 && s.towers.length) return null;
    if (best) return best.id;
  }
  return upgrade?.plotId ?? null;
}
function bestUpgrade(c,defenders) {
  const s=c.s;
  let best=null, bestNeed=-1;
  const need=new Map();
  if (s.openPaths.length>1) {
    // Give the newer front a working upgrade even when the original towers
    // have accumulated much more lifetime damage.
    for (const lane of defenders.values()) {
      const strength=lane.reduce((sum,t)=>sum+t.level,0);
      for (const t of lane) need.set(t.id,Math.max(need.get(t.id)??0,1/strength));
    }
  }
  for (const t of s.towers) {
    if (t.level===5 || price(c,t)-c.plotById.get(t.plotId).paid>s.money) continue;
    const priority=need.get(t.id)??0;
    if (priority>bestNeed || (priority===bestNeed && t.dmgDealt>best.dmgDealt)) {
      best=t; bestNeed=priority;
    }
  }
  return best;
}
function countersTrait(family,trait) {
  const f=TOWERS[family], base=f.levels[0];
  if (trait==='hidden') return !!base.detect;
  if (trait==='flying') return f.air;
  return !!(base.splash || base.pulse);
}
export function forecastNeeds(c) {
  const needs=[];
  for (const row of c.s.wave.preview) {
    for (const trait of ['hidden','flying','swarm']) {
      if (!(row.traits.includes(trait) || (trait==='flying' && row.air) ||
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
    for (const [id,path] of c.paths) row.set(id,{
      length:coverage(path,p.x,p.z),
      families:TOWER_ORDER.filter(f=>coversLane(path,p,TOWERS[f])),
    });
    c.coverage.set(p.id,row);
  }
}
export function coversThreat(c,t,pathId,trait) {
  const b=towerMemory(c,t).base;
  const splash=b.splash || b.burst || (t.type==='fountain' && !b.knock);
  const reach=trait==='hidden' ? b.detect : (trait==='swarm' ? splash : b.air && b.rate) ? t.range : 0;
  if (!reach) return false;
  const base=TOWERS[t.type].levels[0];
  if (reach===(base.detect??base.range)) return c.coverage.get(t.plotId).get(pathId).families.includes(t.type);
  return coverage(c.paths.get(pathId),t.x,t.z,reach+NOMINAL_ENEMY_RADIUS)>=2;
}
