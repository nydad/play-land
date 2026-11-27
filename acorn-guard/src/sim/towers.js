import { TOWERS, TOWER_ORDER, levelCost } from '../data/towers.js';
import { HERO, DT, PAD, STATUS, PERK_RULE, FLIGHT } from '../data/constants.js';
import { stat } from './perks.js';
import { coverage, dist2, walkable, dec } from './world.js';

export function price(c,t) { return t.level < 5 ? Math.round(levelCost(t.type,t.level+1)*c.discount) : 0; }
const refundFor=(t,p)=>Math.floor((t.invested+p.paid)*Math.round(100*PAD.refund)/100);
export function model(c, family, level, key) {
  const f = TOWERS[family], branch = level >= 4 ? f.branches[key] : null;
  const b = branch ? branch.levels[level-4] : f.levels[level-1];
  const get = (key,base) => stat(c,family,key,base);
  const beam = b.beam, owls = b.owls;
  const detect=b.detect?get('detect',b.detect):0;
  return {
    id: branch?.id ?? null, dtype: branch?.dtype ?? f.dtype, air: branch?.air ?? f.air,
    dmg: get('dmg',b.dmg ?? b.sting ?? owls?.dmg ?? beam?.base ?? 0),
    rate: get('rate',b.rate ?? owls?.rate ?? (b.pulse ? 1/b.pulse : beam ? 4 : 0)),
    range: get('range',b.range ?? b.detect ?? 0), minRange: b.minRange ?? 0,
    splash: get('splash',b.splash ?? 0), knock: b.knock ?? 0, burst: b.burst ? { count: b.burst.count,
      dmg: get('dmg',b.burst.dmg), splash: get('splash',b.burst.splash) } : null,
    slow: Math.min(STATUS.maxSlow,get('slow',b.slow ?? 0)), wet: b.wet ?? 0, pierce: b.pierce ?? 1,
    freezeEvery: b.freezeEvery ?? 0, freezeDur: b.freezeDur ?? 0, shots: b.shots ?? owls?.count ?? 1,
    bees: b.bees ? get('bees',b.bees) : 0, poison: get('dmg',b.poison ?? 0), poisonMax: b.poisonMax ?? 0,
    shred: b.shred ?? 0, chains: b.chains ? get('chains',b.chains) : 1, jump: b.jump ?? 0, stun: b.stun ?? 0,
    detect: family==='lantern'?get('range',detect):detect, fear: b.fear ? Math.min(STATUS.maxSlow,get('slow',b.fear)) : 0,
    rangeBuff: b.rangeBuff ?? 0, dmgBuff: b.dmgBuff ?? 0,
    crit: Math.min(PERK_RULE.maxCrit,get('crit',b.crit ?? 0)), armorPierce: owls?.armorPierce ?? b.armorPierce ?? 0,
    beam: beam ? { ...beam, rampTime: beam.rampTime/get('rampSpeed',1) } : null,
    yield: Math.round(get('yield',b.yield ?? 0)), goldShare: b.goldShare ?? 0, direct: b.direct ?? false, waveBonus: b.waveBonus ?? 0,
  };
}
export function towerMemory(c,t) {
  let m = c.towerMem.get(t);
  if (!m) { m = { rev: -1, level: -1, cooldown: 0, pulses: 0, glow: 0, buffDamage: 0, buffRange: 0, chapterDamage: 0 }; c.towerMem.set(t,m); }
  if (m.rev !== c.revision || m.level !== t.level) {
    m.base = model(c,t.type,t.level,t.branch); m.rev = c.revision; m.level = t.level;
  }
  return m;
}
export function auras(c) {
  const lamps = c.lamps;
  lamps.length = 0;
  for (const t of c.s.towers) if (t.type === 'lantern' && !t.stunned && !t.disabled) lamps.push(t);
  for (const t of c.s.towers) {
    const m = towerMemory(c,t);
    m.buffDamage = 0; m.buffRange = 0;
    for (const lamp of lamps) {
      if (lamp === t) continue;
      const b = towerMemory(c,lamp).base;
      if (dist2(t,lamp) <= b.detect ** 2) {
        m.buffRange = Math.max(m.buffRange,b.rangeBuff); m.buffDamage = Math.max(m.buffDamage,b.dmgBuff);
      }
    }
    t.cheered = dist2(t,c.s.hero) <= c.s.hero.auraR ** 2;
    t.buffed = !!(m.buffRange || m.buffDamage);
    t.range = t.type === 'lantern' && !m.base.rate ? m.base.detect : m.base.range*(1+m.buffRange);
  }
}
export function moveHero(c) {
  const h = c.s.hero, x = h.x, z = h.z;
  const dx = c.mx*c.walkSpeed*DT, dz = c.mz*c.walkSpeed*DT;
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
export function wake(c) {
  for (const t of c.s.towers) {
    t.buildT += DT; t.fireT += DT; t.overdrive = dec(t.overdrive,DT);
    const near = dist2(c.s.hero,t) <= HERO.wakeR**2;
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
  c.s.money += p.paid-cost; t.invested += cost; p.paid = p.payCarry = 0;
  t.level++; t.branchId = t.level >= 4 ? TOWERS[t.type].branches[t.branch].id : null;
  t.buildT = 0; if (c.padId===p.id) c.s.hero.armT = 0; c.everUpgrade = true;
  c.emit('upgrade',{ plotId:p.id,towerId:t.id,level:t.level,branch:t.branch,branchId:t.branchId });
}
export function reconcilePrices(c) {
  for (const t of c.s.towers) {
    const p = c.plotById.get(t.plotId), cost = price(c,t);
    if (cost > 0 && p.paid >= cost && (t.level !== 3 || t.branch)) upgrade(c,t,p,cost);
  }
}
export function pads(c) {
  const h = c.s.hero;
  let pad = null;
  for (const p of c.s.plots) if (p.open && (h.x-p.padX)**2+(h.z-p.padZ)**2 <= c.foot.padRadius**2) { pad = p; break; }
  if (!pad || c.padId !== pad.id) { h.padDwell = 0; h.armT = 0; h.padPlotId = null; }
  c.padId = pad?.id ?? null;
  if (!pad) return;
  h.padDwell = Math.min(PAD.dwell,h.padDwell+DT);
  if (h.padDwell >= PAD.dwell-1e-9) h.padPlotId = pad.id;
  const t = c.towerById.get(pad.towerId);
  if (!t || t.level === 5 || h.speed >= PAD.still) { h.armT = 0; return; }
  if (h.armT < PAD.arm - 1e-9) { h.armT = Math.min(PAD.arm,h.armT+DT); return; }
  if (t.level===3 && !t.branch) return;
  const cost = price(c,t);
  if (c.s.money && pad.paid < cost) {
    const total = pad.payCarry + DT*Math.max(cost*PAD.rate,PAD.minRate);
    const whole = Math.floor(total + 1e-9);
    pad.payCarry = Math.max(0,total-whole);
    const amount = Math.min(c.s.money,cost-pad.paid,whole);
    if (amount) {
      pad.paid += amount; c.s.money -= amount;
      c.emit('pay',{plotId:pad.id,amount,progress:pad.paid/cost});
    }
  }
  if (pad.paid >= cost) upgrade(c,t,pad,cost);
}
export function options(c,plotId) {
  const p = c.plotById.get(plotId);
  return TOWER_ORDER.map(family => {
    const f = TOWERS[family], cost = levelCost(family,1);
    const locked = !c.s.unlocked.includes(family) || !p?.open;
    const limitReached = f.limit !== null && c.s.towers.filter(t=>t.type===family).length >= f.limit;
    return { family,name:f.name,role:f.role,cost,affordable:c.s.money>=cost,locked,limitReached,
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
    const tower = { id:c.nextId++,plotId:p.id,type:o.family,level:1,branch:null,branchId:null,x:p.x,z:p.z,yaw:0,
      targetId:null,fireT:99,beams:[],stunned:0,disabled:0,wakeDwell:0,cheered:false,buffed:false,overdrive:0,
      range:0,targetMode:'first',dmgDealt:0,kills:0,invested:o.cost,buildT:0 };
    c.s.money -= o.cost; p.towerId = tower.id; c.s.hero.armT = 0;
    c.s.towers.push(tower); c.towerById.set(tower.id,tower); auras(c);
    c.emit('build',{plotId:p.id,towerId:tower.id,family:o.family}); return;
  }
  if (!t) return 'empty';
  if (cmd.type === 'sell') {
    const refund = refundFor(t,p);
    c.s.money += refund; p.paid = p.payCarry = 0; p.towerId = null; c.s.hero.armT = 0;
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
  t.branch = cmd.branch;
}
function describe(c,t,b) {
  const m = towerMemory(c,t), mult = 1+m.buffDamage;
  const shots = b.bees || b.shots;
  const dps = b.beam ? b.dmg*b.beam.mult*b.rate/4 : b.dmg*b.rate*shots;
  const extra = t.type === 'sling' || b.id === 'owl' ? 1+c.doubleShot : 1;
  // Expected hits on one stationary opponent at the center of the shell.
  // Shards land at a uniform distance in [0.35,1.35) primary splash radii.
  let shardDps=0;
  if (t.type==='cannon') {
    const chance=r=>Math.min(1,Math.max(0,(r/b.splash-FLIGHT.shardMinR)/FLIGHT.shardSpread));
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
  if (b.detect && t.type === 'lantern') parts.push('숨은 적 찾기 '+Number(b.detect.toFixed(1))+'m');
  if (b.rangeBuff) parts.push('사거리 +'+Math.round(b.rangeBuff*100)+'%');
  if (b.dmgBuff) parts.push('피해 +'+Math.round(b.dmgBuff*100)+'%');
  if (b.yield) parts.push('웨이브마다 도토리 '+b.yield);
  if (b.waveBonus) parts.push('보너스 +'+Math.round(b.waveBonus*100)+'%');
  return { dps:Math.round(damage*10)/10,dpsNote:b.beam?'가열 최대':b.bees?'독 최대':'',utility:parts.join(' · ') };
}
export function info(c,id) {
  const t = c.towerById.get(id);
  if (!t) return null;
  const f = TOWERS[t.type], p = c.plotById.get(t.plotId), b = towerMemory(c,t).base, nextCost = price(c,t);
  const branch = t.branch ? f.branches[t.branch] : null;
  const choice = t.level === 3 && !branch;
  let nextPreview = null;
  if (nextCost && !choice) {
    const n = describe(c,t,model(c,t.type,t.level+1,t.branch));
    nextPreview = { dps:n.dps, desc:n.utility || ('초당 피해 '+n.dps) };
  }
  return { family:t.type,name:f.name,level:t.level,branchId:t.branchId,branchName:t.level>=4?branch.name:null,...describe(c,t,b),
    range:t.range,dmgDealt:t.dmgDealt,kills:t.kills,targetMode:t.targetMode,nextCost,paid:p.paid,
    armed:c.s.hero.padPlotId === p.id && c.s.hero.armT >= PAD.arm-1e-9,nextPreview,
    branchChoice:choice ? Object.entries(f.branches).map(([key,v])=>({key,id:v.id,name:v.name,desc:v.desc,cost:nextCost})) : null,
    sellValue:refundFor(t,p) };
}
export function recommend(c) {
  const s = c.s;
  if (s.unlocked.some(f=>levelCost(f,1)<=s.money && (TOWERS[f].limit===null || s.towers.filter(t=>t.type===f).length<TOWERS[f].limit))) {
    let best = null, bestNext = -1, bestTotal = -1;
    for (const p of s.plots) if (p.open && !p.towerId) {
      let next = 0, total = 0;
      for (const id of s.openPaths) {
        const len = c.coverage.get(p.id).get(id);
        total += len;
        if (s.wave.preview.some(w=>w.pathId===id)) next += len;
      }
      if (next>bestNext || (next===bestNext && total>bestTotal)) { best=p; bestNext=next; bestTotal=total; }
    }
    if (best) return best.id;
  }
  let best = null;
  for (const t of s.towers) if (t.level < 5 && price(c,t)-c.plotById.get(t.plotId).paid <= s.money &&
    (!best || t.dmgDealt>best.dmgDealt || (t.dmgDealt===best.dmgDealt && t.id<best.id))) best=t;
  return best?.plotId ?? null;
}
export function prepareCoverage(c) {
  c.coverage = new Map();
  for (const p of c.data.MAP.plots) {
    const row = new Map();
    for (const [id,path] of c.paths) row.set(id,coverage(path,p.x,p.z));
    c.coverage.set(p.id,row);
  }
}
