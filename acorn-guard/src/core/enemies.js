import { nextHpScaleQ } from '../content/waves.js';
import { dist2, roundDiv, samplePath, towerPoint } from './board.js';

const BP=10000n;
const spawnOrder=(a,b)=>a.at-b.at || a.group-b.group || a.index-b.index;
const pointOf=(s,e)=>samplePath(s.path,e.remainingU).point;
const due=(age,period)=>age>0 && period>0 && age%period===0;
export const emptyPoison=()=>({stacks:0,dpsM:'0',until:0,nextAt:0,ownerId:null});

function spawn(s,ctx,row) {
  const {rules}=ctx, {type,elite,marked,origin}=row, def=rules.enemies[type];
  const tier=def.boss ? 0 : Math.min(rules.tiers.length-1,Math.max(0,s.wave.act-def.debutAct));
  const band=rules.tiers[tier], tick=s.run.combatTick, scale=rules.endless;
  let basis=BigInt(scale.hpBaseQ);
  if (def.boss) {
    for (let w=1;w<scale.bossDebut[type];w++) basis=BigInt(nextHpScaleQ(basis,scale));
  }
  const eliteHp=elite ? BigInt(rules.combat.elite.hpBp) : BP;
  const maxHpM=String(roundDiv(BigInt(def.baseHpM)*BigInt(s.wave.hpScaleQ)*BigInt(band.hpBp)*eliteHp,basis*BP*BP));
  const radiusU=elite ? Number(roundDiv(BigInt(def.radiusU)*BigInt(rules.combat.elite.radiusBp),BP)) : def.radiusU;
  const traits=[...def.traits];
  if ((elite || def.boss) && !traits.includes('tank')) traits.push('tank');
  const e={id:ctx.nextId(),type,wave:s.wave.number,origin,elite,boss:def.boss,tier,tierTrait:band.trait,
    traits,remainingU:row.u??s.path.lengthU,moveCarry:0,hpM:maxHpM,maxHpM,armorM:String(def.armorM),
    radiusU,spawnTick:tick,lastHitTick:tick,lastSourceId:null,marked,trialState:marked?'open':'none',
    status:{wetUntil:0,slowBp:0,slowUntil:0,frozenUntil:0,stunUntil:0,immuneUntil:0,knockUntil:0,
      revealed:false,shield:band.trait==='shield',shellBroken:false,enraged:false,chargeUntil:0,knockHistory:[],poison:emptyPoison()}};
  s.enemies.push(e);
  ctx.emit('enemySpawned',{id:e.id,type,wave:e.wave,point:pointOf(s,e),u:e.remainingU,tier,elite,boss:e.boss,
    marked,origin,hpM:maxHpM,maxHpM});
}

export function spawnDue(s,ctx) {
  const w=s.wave, rows=[];
  while (w.cursor<w.schedule.length && w.schedule[w.cursor].at<=w.tick) rows.push(w.schedule[w.cursor++]);
  let kept=0;
  for (const child of w.pendingChildren) {
    if (child.at<=w.tick) rows.push(child);
    else w.pendingChildren[kept++]=child;
  }
  w.pendingChildren.length=kept;
  for (const row of rows.sort(spawnOrder)) spawn(s,ctx,row);
}

function children(s,type,count,origin,u) {
  const w=s.wave, group=w.schedule.reduce((last,row)=>Math.max(last,row.group),-1)+1;
  for (let index=0;index<count;index++) {
    w.pendingChildren.push({at:w.tick+1,group,index,type,elite:false,marked:false,origin,u});
  }
}

export function statusEvent(s,ctx,e,status,on,until=null) {
  ctx.emit('statusChanged',{id:e.id,status,on,until,point:pointOf(s,e)});
}

function bossEvent(s,ctx,e,action,affectedTowerIds=[]) {
  ctx.emit('bossActed',{id:e.id,type:e.type,action,point:pointOf(s,e),affectedTowerIds});
}

export function thresholds(s,ctx,e) {
  const {ability:a}=ctx.rules.enemies[e.type], st=e.status;
  const hp=BigInt(e.hpM)*BP, max=BigInt(e.maxHpM);
  if (a.shellBreakAtBp && !st.shellBroken && hp<=max*BigInt(a.shellBreakAtBp)) {
    st.shellBroken=true; e.armorM='0'; statusEvent(s,ctx,e,'shellBroken',true);
  }
  if (a.enrageAtBp && !st.enraged && hp<=max*BigInt(a.enrageAtBp)) {
    st.enraged=true; bossEvent(s,ctx,e,'enrage'); statusEvent(s,ctx,e,'enraged',true);
  }
}

export function rolling(e,tick,rules) {
  const a=rules.enemies[e.type].ability, age=tick-e.spawnTick;
  return !!a.rollEveryTicks && age>=a.rollEveryTicks && age%a.rollEveryTicks<a.rollTicks;
}

export function enemySpeed(e,tick,rules) {
  const st=e.status, def=rules.enemies[e.type], a=def.ability;
  if (st.frozenUntil>tick || st.stunUntil>tick) return 0;
  let n=BigInt(st.shellBroken ? a.crackedSpeedUPerSec : def.speedUPerSec)*BigInt(rules.tiers[e.tier].speedBp);
  let d=BP;
  if (st.enraged) { n*=BigInt(a.enrageSpeedBp??rules.combat.tier.enrageSpeedBp); d*=BP; }
  if (rolling(e,tick,rules)) { n*=BigInt(a.rollSpeedBp); d*=BP; }
  if (st.chargeUntil>tick) { n*=BigInt(a.chargeSpeedBp??a.swoopSpeedBp); d*=BP; }
  if (st.slowUntil>tick) { n*=BP-BigInt(st.slowBp); d*=BP; }
  return Number(roundDiv(n,d));
}

function heal(s,ctx,e,bp,divisor=1) {
  const hp=BigInt(e.hpM), max=BigInt(e.maxHpM);
  const amount=roundDiv(max*BigInt(bp),BP*BigInt(divisor)), applied=amount<max-hp ? amount : max-hp;
  if (applied<=0n) return;
  e.hpM=String(hp+applied);
  ctx.emit('healed',{id:e.id,point:pointOf(s,e),amountM:String(applied),hpM:e.hpM});
}

function expire(s,ctx,e) {
  const tick=s.run.combatTick, st=e.status, rules=ctx.rules.combat.status;
  for (const name of ['wet','slow','frozen','stun']) {
    if (st[name+'Until']!==tick) continue;
    st[name+'Until']=0;
    if (name==='slow') st.slowBp=0;
    if (name==='frozen' || name==='stun') st.immuneUntil=tick+rules.controlImmuneTicks;
    statusEvent(s,ctx,e,name,false);
  }
  for (const key of ['immuneUntil','chargeUntil','knockUntil']) if (st[key]===tick) st[key]=0;
  if (st.knockHistory.length && tick-st.knockHistory[0].tick>=rules.bossKnockWindowTicks) {
    st.knockHistory=st.knockHistory.filter(h=>tick-h.tick<rules.bossKnockWindowTicks);
  }
}

export function updateEnemies(s,ctx,grid) {
  const tick=s.run.combatTick, {rules}=ctx, tier=rules.combat.tier;
  const healers=[];
  for (const e of s.enemies) {
    expire(s,ctx,e);
    const a=rules.enemies[e.type].ability, age=tick-e.spawnTick;
    if (e.tierTrait==='regen' && e.hpM!==e.maxHpM && tick-e.lastHitTick>=tier.regenAfterTicks) {
      heal(s,ctx,e,tier.regenPerSecondBp,rules.combat.ticksPerSecond);
    }
    if (a.rollEveryTicks && rolling(e,tick,rules)!==rolling(e,tick-1,rules)) {
      const on=rolling(e,tick,rules);
      statusEvent(s,ctx,e,'rolling',on,on?tick+a.rollTicks:null);
    }
    if (due(age,a.healEveryTicks) && !e.status.frozenUntil && !e.status.stunUntil) healers.push(e);
  }
  if (healers.length) {
    grid.clear();
    for (const e of s.enemies) if (e.hpM!==e.maxHpM) grid.add(e,pointOf(s,e));
    for (const e of healers) {
      const a=rules.enemies[e.type].ability, center=pointOf(s,e);
      const wounded=grid.near(center,a.healRadiusU).filter(v=>v!==e && v.hpM!==v.maxHpM);
      wounded.sort((a,b)=>dist2(center,grid.points.get(a.id))-dist2(center,grid.points.get(b.id)) || a.id-b.id);
      for (const v of wounded.slice(0,a.healLimit)) heal(s,ctx,v,v.boss?a.bossHealBp:a.healBp);
    }
  }
  for (const e of s.enemies) {
    if (e.tierTrait==='enrage') {
      const angry=BigInt(e.hpM)*BP<BigInt(e.maxHpM)*BigInt(tier.enrageAtBp);
      if (angry!==e.status.enraged) { e.status.enraged=angry; statusEvent(s,ctx,e,'enraged',angry); }
    }
  }
  for (const e of s.enemies) if (e.boss) bossAbilities(s,ctx,e);
}

function bossAbilities(s,ctx,e) {
  const a=ctx.rules.enemies[e.type].ability, tick=s.run.combatTick, age=tick-e.spawnTick;
  function disable(action,towers,duration) {
    for (const t of towers) {
      t.disabledUntil=Math.max(t.disabledUntil,tick+duration);
      t.targetId=null; t.beams=[];
    }
    bossEvent(s,ctx,e,action,towers.map(t=>t.id).sort((a,b)=>a-b));
  }
  if (due(age,a.roarEveryTicks)) {
    const p=pointOf(s,e);
    disable('roar',s.towers.filter(t=>dist2(towerPoint(t,s),p)<=a.roarRadiusU**2),a.roarDisableTicks);
    if (a.chargeTicks) { e.status.chargeUntil=tick+a.chargeTicks; bossEvent(s,ctx,e,'charge'); }
  }
  if (due(age,a.swoopEveryTicks)) { e.status.chargeUntil=tick+a.swoopTicks; bossEvent(s,ctx,e,'swoop'); }
  if (due(age,a.slamEveryTicks)) {
    const p=pointOf(s,e), towers=s.towers.map(t=>({t,d:dist2(towerPoint(t,s),p)}));
    towers.sort((a,b)=>a.d-b.d || a.t.id-b.t.id);
    disable('slam',towers.slice(0,a.slamCount).map(v=>v.t),a.slamDisableTicks);
  }
  if (due(age,a.summonEveryTicks) && (!a.enrageAtBp || e.status.enraged)) {
    bossEvent(s,ctx,e,'summon');
    children(s,a.summonType,a.summonCount,'summon',null);
  }
}

export function moveEnemies(s,ctx,grid) {
  grid.clear();
  const tick=s.run.combatTick, hz=ctx.rules.combat.ticksPerSecond;
  for (const e of s.enemies) {
    const speed=enemySpeed(e,tick,ctx.rules);
    e.moveCarry+=speed;
    e.remainingU=Math.max(0,e.remainingU-Math.floor(e.moveCarry/hz));
    e.moveCarry%=hz;
    grid.add(e,pointOf(s,e));
  }
}

export function finishEnemies(s,ctx) {
  const lineU=s.wave.judgement?.lineU;
  function mark(e,state) {
    if (e.trialState!=='open') return;
    ctx.onTrialMark(e,state);
    e.trialState=state;
  }
  let kept=0;
  for (const e of s.enemies) {
    if (e.hpM!=='0') { s.enemies[kept++]=e; continue; }
    ctx.onKilled(e,e.lastSourceId);
    const a=ctx.rules.enemies[e.type].ability;
    if (a.childCount) children(s,a.childType,a.childCount,'transform',e.remainingU);
    mark(e,e.remainingU>=lineU?'stopped':'missed');
  }
  s.enemies.length=kept;
  for (const e of s.enemies) if (e.remainingU<lineU) mark(e,'missed');
  kept=0;
  for (const e of s.enemies) {
    if (!e.remainingU && s.barn.acorns>0) ctx.onLeak(e);
    else s.enemies[kept++]=e;
  }
  s.enemies.length=kept;
}
