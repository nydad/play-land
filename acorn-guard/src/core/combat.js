import { dist2, roundDiv, samplePath, towerPoint } from './board.js';
import { emptyPoison, rolling, statusEvent, thresholds } from './enemies.js';

const BP=10000n;
const byId=(a,b)=>a.id-b.id;

function baseStats(tower,rules) {
  const family=rules.families[tower.family], patch=family.branches[tower.branch];
  const stats={...family.base,...patch?.set};
  for (const [key,value] of Object.entries(patch?.add??{})) stats[key]+=value;
  let growth=BP+BigInt(rules.stars.levelDamageBp)*(BigInt(tower.level)-1n);
  const bonus={tank:0n,other:0n};
  for (const {id,count} of tower.traits) {
    const {op,field,value}=rules.stars.traits[id], v=BigInt(value);
    if (op==='bonusVsTag') bonus[field]+=v*BigInt(count);
    else if (field==='damageBp') growth+=v*BigInt(count);
    else if (op==='add') stats[field]+=value;
    else if (op==='set') stats[field]=value;
    else if (op==='mulBp') stats[field]=Number(roundDiv(BigInt(stats[field])*v,BP));
  }
  stats.periodTicks=Math.max(1,stats.periodTicks);
  return {stats,growth,bonus};
}

const scaled=(base,growth,aura)=>roundDiv(BigInt(base)*growth*(BP+BigInt(aura)),BP*BP);

function auraAt(tower,observation,rules) {
  let range=0, damage=0;
  if (tower.family!=='lantern') {
    let p;
    for (const lamp of observation.towers) {
      if (lamp.family!=='lantern' || lamp.disabledUntil>observation.run.combatTick) continue;
      p??=towerPoint(tower,observation);
      const b=baseStats(lamp,rules).stats;
      if (dist2(p,towerPoint(lamp,observation))>b.detectU**2) continue;
      range=Math.max(range,b.allyRangeBp); damage=Math.max(damage,b.allyDamageBp);
    }
  }
  return {range,damage};
}

// The optional tag also supplies the tank/other damage previews in towerInfo.
export function deriveStats(tower,observation,rules,tag=null) {
  const {stats,growth,bonus}=baseStats(tower,rules);
  const aura=auraAt(tower,observation,rules), factor=growth+(bonus[tag]??0n);
  stats.rangeU=Number(roundDiv(BigInt(stats.rangeU)*(BP+BigInt(aura.range)),BP));
  stats.damageM=String(scaled(stats.damageM,factor,aura.damage));
  stats.poisonDpsM=String(scaled(stats.poisonDpsM,factor,aura.damage));
  return stats;
}

// The public attack stores effective untagged stats. Recover the fire-time
// lantern bonus from that snapshot, even when the lamp or shooter is gone.
function targetPower(q,e,rules) {
  if (!q.traits.some(t=>rules.stars.traits[t.id].op==='bonusVsTag')) return q.stats;
  const {stats,growth,bonus}=baseStats(q,rules), extra=bonus[e.traits.includes('tank')?'tank':'other'];
  if (!extra) return q.stats;
  let aura=0;
  if (scaled(stats.damageM,growth,0)!==BigInt(q.stats.damageM)) {
    const lamp=rules.families.lantern;
    for (const patch of [null,...Object.values(lamp.branches)]) {
      const bp=(patch?.set.allyDamageBp??lamp.base.allyDamageBp)+(patch?.add.allyDamageBp??0);
      if (scaled(stats.damageM,growth,bp)===BigInt(q.stats.damageM)) { aura=bp; break; }
    }
  }
  return {damageM:scaled(stats.damageM,growth+extra,aura),poisonDpsM:scaled(stats.poisonDpsM,growth+extra,aura)};
}

function visible(e) { return !e.traits.includes('hidden') || e.status.revealed; }
function legal(e,b,from,point) {
  return (b.air || !e.traits.includes('flying')) && (visible(e) || b.pattern==='pulse') &&
    (!b.minRangeU || dist2(from,point)>=Math.max(0,b.minRangeU-e.radiusU)**2);
}
function candidates(grid,from,b,mode) {
  return grid.near(from,b.rangeU).filter(e=>legal(e,b,from,grid.points.get(e.id))).sort((a,c)=>{
    let order=0;
    if (mode==='close') order=dist2(from,grid.points.get(a.id))-dist2(from,grid.points.get(c.id));
    else if (mode==='strong') {
      const hpA=BigInt(a.maxHpM), hpC=BigInt(c.maxHpM);
      order=hpA===hpC ? 0 : hpA>hpC ? -1 : 1;
    } else if (mode==='last') order=c.remainingU-a.remainingU;
    return order || a.remainingU-c.remainingU || a.id-c.id;
  });
}

export function revealEnemies(s,ctx,grid) {
  const lit=new Set();
  for (const t of s.towers) {
    if (t.family!=='lantern' || t.disabledUntil>s.run.combatTick) continue;
    const {detectU}=baseStats(t,ctx.rules).stats;
    for (const e of grid.near(towerPoint(t,s),detectU)) if (e.traits.includes('hidden')) lit.add(e.id);
  }
  for (const e of s.enemies) {
    const on=lit.has(e.id);
    if (on!==e.status.revealed) { e.status.revealed=on; statusEvent(s,ctx,e,'revealed',on); }
  }
}

function reload(s,b,combat) {
  const rate=s.hero.rallyUntil>s.run.combatTick ? combat.rally.rateBp : combat.bp;
  return Math.max(1,Number(roundDiv(BigInt(b.periodTicks)*BP,rate)));
}

export function fireTowers(s,ctx,grid) {
  const {rules}=ctx, c=rules.combat, tick=s.run.combatTick;
  for (const t of s.towers) {
    if (t.disabledUntil>tick) { t.beams.length=0; t.targetId=null; continue; }
    if (t.readyAt>tick && !t.beams.length) continue;
    const b=deriveStats(t,s,rules), from=towerPoint(t,s);
    const targets=candidates(grid,from,b,t.targetMode);
    if (t.beams.length) {
      const ids=new Set(targets.map(e=>e.id));
      t.beams=t.beams.filter(v=>ids.has(v.targetId));
    }
    if (t.readyAt>tick) continue;
    const first=targets[0];
    t.targetId=first && visible(first) ? first.id : null;
    if (!first) continue;
    t.attackOrdinal++;
    t.readyAt=tick+reload(s,b,c);
    const kind=b.pattern, ballistic=kind==='blast', homing=kind==='homing';
    const shots=ballistic || homing ? b.count : 1;
    const queen=rules.families[t.family].branches[t.branch]?.id==='queen';
    if (kind==='beam') {
      t.beams=targets.slice(0,b.count).map(e=>{
        const prev=t.beams.find(v=>v.targetId===e.id);
        return {targetId:e.id,heatTicks:prev ? Math.min(b.rampTicks,prev.heatTicks+b.periodTicks) : 0};
      });
    }
    for (let i=0;i<shots;i++) {
      const target=queen ? targets[i%targets.length] : first;
      const aim=kind==='pulse' ? from : grid.points.get(target.id);
      let dueAt=tick;
      if (homing || ballistic) {
        const speed=ballistic ? c.blastSpeedUPerSec : t.family==='hive' ? c.hiveSpeedUPerSec : c.homingSpeedUPerSec;
        const length=Math.ceil(Math.sqrt(dist2(from,aim)));
        dueAt+=Math.max(1,Math.ceil(length*c.ticksPerSecond/speed));
      }
      const q={id:ctx.nextId(),ownerId:t.id,family:t.family,branch:t.branch,targetId:visible(target)?target.id:null,
        from:{...from},aim:{...aim},firedAt:tick,dueAt,kind,stats:{...b},level:t.level,traits:t.traits.map(v=>({...v})),
        crit:b.critBp>0 && ctx.uniformCombat(c.bp)<b.critBp,ordinal:t.attackOrdinal};
      s.projectiles.push(q);
      ctx.emit('attackFired',{attackId:q.id,ownerId:t.id,family:t.family,branch:t.branch,kind,targetId:q.targetId,
        from:{...from},aim:{...aim},dueAt});
    }
  }
}

function knock(s,ctx,grid,e,amount) {
  const tick=s.run.combatTick, st=e.status, c=ctx.rules.combat.status;
  if (e.traits.includes('flying') || (!e.boss && st.knockUntil>tick)) return;
  if (e.boss) {
    const used=st.knockHistory.reduce((sum,row)=>sum+row.amountU,0);
    amount=Math.min(Number(roundDiv(BigInt(amount)*BigInt(c.bossKnockBp),BP)),c.bossKnockCapU-used);
  }
  const fromU=e.remainingU, toU=Math.min(fromU+amount,s.path.lengthU);
  if (toU<=fromU) return;
  if (e.boss) st.knockHistory.push({tick,amountU:toU-fromU});
  else st.knockUntil=tick+c.knockImmuneTicks;
  e.remainingU=toU;
  const point=samplePath(s.path,toU).point;
  grid.moved(e,point); ctx.emit('knocked',{id:e.id,fromU,toU,point});
}

function duration(s,ctx,e,status,ticks) {
  if (!ticks) return;
  const tick=s.run.combatTick, st=e.status, key=status+'Until';
  const wasOn=st[key]>tick;
  st[key]=Math.max(st[key],tick+ticks);
  if (!wasOn) statusEvent(s,ctx,e,status,true,st[key]);
}

function hardStop(s,ctx,e,name,ticks,frost) {
  const st=e.status, tick=s.run.combatTick;
  if (st.immuneUntil>tick || st[name+'Until']>tick) return;
  const otherUntil=name==='frozen' ? st.stunUntil : st.frozenUntil;
  if (otherUntil>tick) {
    // As in the original control clock, overlapping stops run from the first
    // application. A coil followed by a fountain cannot add two full stops.
    const families=ctx.rules.families;
    const otherTicks=name==='frozen' ? families.shroom.branches.B.set.stunTicks : families.fountain.branches.A.set.freezeTicks;
    const started=otherUntil-Number(roundDiv(BigInt(otherTicks)*frost,BP));
    ticks=Math.max(0,started+ticks-tick);
  }
  duration(s,ctx,e,name,ticks);
}

function applyStatus(s,ctx,e,q,power) {
  const b=q.stats, st=e.status, tick=s.run.combatTick, c=ctx.rules.combat;
  const frost=e.tierTrait==='frost' ? BigInt(c.tier.frostResistBp) : BP;
  if (b.poisonMax && BigInt(power.poisonDpsM)>0n) {
    const pool=st.poison, first=pool.stacks===0;
    // A stronger hive may be merged away before the next dose. Stacks alone
    // cannot represent an active pool's remembered maximum after one dose.
    const cap=Math.max(pool.maxStacks??pool.stacks,b.poisonMax);
    pool.stacks=Math.min(cap,pool.stacks+1);
    if (cap>pool.stacks && cap>ctx.rules.families.hive.base.poisonMax) pool.maxStacks=cap;
    else delete pool.maxStacks;
    if (BigInt(pool.dpsM)<BigInt(power.poisonDpsM)) pool.dpsM=String(power.poisonDpsM);
    pool.ownerId=q.ownerId; pool.until=tick+c.status.poisonTicks;
    if (first) { pool.nextAt=tick+c.status.poisonPeriodTicks; statusEvent(s,ctx,e,'poison',true,pool.until); }
  }
  if (b.wetTicks) {
    duration(s,ctx,e,'wet',b.wetTicks);
    const bp=Number(roundDiv(BigInt(b.slowBp)*frost*(e.boss?BigInt(c.status.bossSlowBp):BP),BP*BP));
    if (bp) {
      st.slowBp=Math.min(c.status.maxSlowBp,Math.max(st.slowBp,bp));
      duration(s,ctx,e,'slow',b.wetTicks);
    }
  }
  const freeze=b.freezeEvery && q.ordinal%b.freezeEvery===0 ? b.freezeTicks : 0;
  if (freeze && e.boss) {
    st.slowBp=Math.max(st.slowBp,c.status.bossFreezeSlowBp);
    duration(s,ctx,e,'slow',freeze);
  } else if (freeze) {
    hardStop(s,ctx,e,'frozen',Number(roundDiv(BigInt(freeze)*frost,BP)),frost);
  }
  if (b.stunTicks) {
    const time=Number(roundDiv(BigInt(b.stunTicks)*frost*(e.boss?BigInt(c.status.bossStunBp):BP),BP*BP));
    hardStop(s,ctx,e,'stun',time,frost);
  }
}

// Ratios remain integers through affinity, rolling and armor mitigation. Each
// recipient rounds exactly once, including chain/beam falloff and poison ticks.
function hit(s,ctx,grid,e,{sourceId,attackId,by,dtype,crit,power,n,d,area,knockU,q}) {
  if (e.hpM==='0') return;
  const tick=s.run.combatTick, st=e.status, c=ctx.rules.combat;
  const payload={id:e.id,sourceId,attackId,by,dtype,point:grid.points.get(e.id),damageM:'0',hpM:e.hpM,crit,blocked:false};
  e.lastHitTick=tick;
  if (st.shield) {
    payload.blocked=true; ctx.emit('hit',payload);
    st.shield=false; statusEvent(s,ctx,e,'shield',false); return;
  }
  n*=BigInt(power.damageM);
  function multiply(bp) { n*=BigInt(bp); d*=BP; }
  if (crit) multiply(c.critMulBp);
  if (dtype==='elec' && st.wetUntil>tick) multiply(c.wetShockBp);
  if (area && !visible(e)) multiply(c.hiddenAreaDamageBp);
  for (const tag of e.traits) {
    const affinity=c.matchupBp[tag]?.[dtype];
    if (affinity!==undefined) multiply(affinity);
  }
  // The old threat classification also includes hedgehogs in the fast archetype.
  if (e.traits.includes('rolling') && !e.traits.includes('fast') && c.matchupBp.fast?.[dtype]!==undefined)
    multiply(c.matchupBp.fast[dtype]);
  const row=c.damage[dtype];
  if (rolling(e,tick,ctx.rules)) multiply(row.rollingBp);
  const floor=n*BigInt(row.floorBp), afterArmor=n*BP-BigInt(e.armorM)*BigInt(row.armorBp)*d;
  const net=floor>afterArmor ? floor : afterArmor;
  const hp=BigInt(e.hpM), raw=roundDiv(net,d*BP), dealt=raw<hp ? raw : hp;
  e.hpM=String(hp-dealt); e.lastSourceId=sourceId;
  const owner=s.towers.find(t=>t.id===sourceId);
  if (owner) owner.damageM=String(BigInt(owner.damageM)+dealt);
  Object.assign(payload,{damageM:String(dealt),hpM:e.hpM,blocked:net<n*BP});
  ctx.emit('hit',payload);
  if (e.hpM==='0') return;
  if (e.boss || e.type==='snail') thresholds(s,ctx,e);
  if (q) applyStatus(s,ctx,e,q,power);
  if (knockU) knock(s,ctx,grid,e,knockU);
}

export function rollLogs(s,ctx,grid) {
  const c=ctx.rules.combat, logRule=c.logRoll;
  let kept=0;
  for (const log of s.effects) {
    const from=log.u;
    log.moveCarry+=logRule.speedUPerSec;
    log.u=Math.min(log.endU,from+Math.floor(log.moveCarry/c.ticksPerSecond));
    log.moveCarry%=c.ticksPerSecond;
    for (const e of s.enemies) {
      if (e.hpM==='0' || e.traits.includes('flying') || !visible(e) || log.hitIds.includes(e.id)) continue;
      if (e.remainingU<from-logRule.widthU || e.remainingU>log.u+logRule.widthU) continue;
      log.hitIds.push(e.id);
      hit(s,ctx,grid,e,{sourceId:null,attackId:null,by:'log',dtype:logRule.dtype,crit:false,power:log,
        n:e.boss?BigInt(logRule.bossDamageBp):BP,d:BP,area:false,knockU:logRule.knockU});
    }
    if (log.u<log.endU) s.effects[kept++]=log;
    else ctx.emit('logEnded',{id:log.id,u:log.u,point:samplePath(s.path,log.u).point});
  }
  s.effects.length=kept;
}

function resolve(s,ctx,grid,q,byEnemy) {
  const b=q.stats, first=byEnemy.get(q.targetId), kind=q.kind;
  const hits=[], points=[];
  let center=q.aim, radiusU=0;
  if (kind==='blast' || kind==='pulse') {
    radiusU=kind==='blast' ? b.radiusU : b.rangeU;
    center=kind==='blast' ? q.aim : q.from;
    const victims=grid.near(center,radiusU).filter(e=>b.air || !e.traits.includes('flying')).sort(byId);
    for (const e of victims) hits.push({e,n:1n,d:1n});
  } else if (kind==='beam') {
    const tower=s.towers.find(t=>t.id===q.ownerId);
    for (const beam of tower.beams) {
      const e=byEnemy.get(beam.targetId);
      if (!e || e.hpM==='0') continue;
      const ramp=BigInt(b.rampTicks);
      hits.push({e,n:BP*ramp+BigInt(beam.heatTicks)*(BigInt(b.heatMaxBp)-BP),d:BP*ramp});
    }
    hits.sort((a,b)=>a.e.id-b.e.id);
  } else if (first && first.hpM!=='0') {
    center=grid.points.get(first.id);
    let e=first, n=1n, d=1n;
    const used=new Set();
    while (e) {
      hits.push({e,n,d}); used.add(e.id);
      if (kind!=='chain' || hits.length>=b.count) break;
      const p=grid.points.get(e.id);
      const near=grid.near(p,b.jumpU).filter(v=>!used.has(v.id) && visible(v) && !v.traits.includes('flying'));
      near.sort((a,b)=>dist2(p,grid.points.get(a.id))-dist2(p,grid.points.get(b.id)) || a.id-b.id);
      e=near[0];
      n*=BigInt(ctx.rules.combat.chainFalloffBp); d*=BP;
    }
  }
  for (const {e} of hits) points.push({...grid.points.get(e.id)});
  ctx.emit('attackResolved',{attackId:q.id,ownerId:q.ownerId,kind,point:{...center},points,
    targetIds:hits.map(v=>v.e.id),radiusU});
  for (const {e,n,d} of hits) hit(s,ctx,grid,e,{sourceId:q.ownerId,attackId:q.id,by:'tower',
    dtype:b.dtype,crit:q.crit,power:targetPower(q,e,ctx.rules),n,d,area:kind==='pulse'||kind==='blast',knockU:b.knockU,q});
}

export function resolveAttacks(s,ctx,grid) {
  const byEnemy=new Map(s.enemies.map(e=>[e.id,e])), tick=s.run.combatTick;
  let kept=0;
  for (const q of s.projectiles) {
    if (q.dueAt<=tick) resolve(s,ctx,grid,q,byEnemy);
    else s.projectiles[kept++]=q;
  }
  s.projectiles.length=kept;
  const c=ctx.rules.combat;
  for (const e of s.enemies) {
    const pool=e.status.poison;
    if (e.hpM==='0' || !pool.stacks) continue;
    if (pool.nextAt===tick) {
      hit(s,ctx,grid,e,{sourceId:pool.ownerId,attackId:null,by:'dot',dtype:'poison',crit:false,
        power:{damageM:pool.dpsM},n:BigInt(pool.stacks)*BigInt(c.status.poisonPeriodTicks),d:BigInt(c.ticksPerSecond),area:false});
      pool.nextAt+=c.status.poisonPeriodTicks;
    }
    if (pool.until===tick) { e.status.poison=emptyPoison(); statusEvent(s,ctx,e,'poison',false); }
  }
}
