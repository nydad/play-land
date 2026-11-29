import { DAMAGE, DT, HERO, HONEY, STATUS, PERK_RULE as R, ULT, FLIGHT, CRATE, ENDLESS, FEVER, RALLY, LOGROLL } from '../data/constants.js';
import { markBonus, shrapnelCount, towerMemory } from './towers.js';
import { addSlow, status, thresholds } from './enemies.js';
import { TIERS, TIER_TRAIT } from '../data/enemies.js';
import { newId, random, dist2, position, dec } from './world.js';
import { stat } from './perks.js';
import { matchupOf, huntable } from './roles.js';
import { chapterSkills } from '../data/chapters.js';
import { BURROW } from '../data/map.js';
import { SLING_PIERCE } from '../data/towers.js';

export function charge(c,amount) {
  const h=c.s.hero;
  if (h.casting || !chapterSkills(c.s,c.data.CHAPTERS).includes('ult')) return;
  h.ult=Math.min(1,h.ult+amount);
  if (h.ult===1 && !h.ultReady) { h.ultReady=true; c.emit('ultReady',{}); }
}
function select(c,source,r,mode,air,min=0,owl=false,exclude=null,secondary=false) {
  let best=null, bestScore=Number.MAX_VALUE, bestPriority=-1;
  for (const e of c.grid.near(source.x,source.z,r,c.targets)) {
    if (e.hp<=0 || (!air && e.flying) || (!secondary && e.hidden && !e.revealed) || exclude?.includes(e.id)) continue;
    const d2=dist2(source,e);
    if (min && d2<Math.max(0,min-e.size)**2) continue;
    const left=c.paths.get(e.pathId).length-e.d;
    const score=mode==='close'?d2:mode==='strong'?-e.maxHp:mode==='last'?-left:left;
    const priority=Number(owl && (e.hidden||e.flying));
    if (priority>bestPriority || (priority===bestPriority && (score<bestScore || (score===bestScore && e.id<best.id)))) {
      best=e; bestScore=score; bestPriority=priority;
    }
  }
  return best;
}
export function payload(c,owner,family,branchId,dmg,dtype,air,by='tower') {
  // Public projectile.payload is the fire-time snapshot. Only the receiving
  // enemy's vulnerabilities, defenses and remaining HP are read on impact.
  return { owner,family,branchId,dmg,dtype,air,by,crit:false,armorPierce:0,splash:0,knock:0,wet:0,slow:0,freeze:0,stun:0,
    poison:0,poisonMax:0,shred:0,melt:0,hunt:0,mark:0,burst:null,shards:0,pierce:1,stagger:0,staggerT:0,flinch:0,castId:0,
    wetShock:(c.special.wetShock??0)*R.wetShock,
    shatter:(c.special.shatter??0)*R.shatter,bossHunter:(c.special.bossHunter??0)*R.bossHunter };
}
function towerPayload(c,t,b) {
  const mult=1+towerMemory(c,t).buffDamage;
  const p=payload(c,t.id,t.type,b.id,b.dmg*mult,b.dtype,b.air);
  p.crit=b.crit>0 && random(c)<b.crit; p.armorPierce=b.armorPierce;
  p.splash=b.splash; p.knock=b.knock; p.wet=b.wet; p.slow=b.slow; p.stun=b.stun;
  p.poison=b.poison*mult; p.poisonMax=b.poisonMax; p.shred=b.shred; p.melt=b.melt; p.localPlague=!!b.special.plague;
  p.hunt=b.special.hunt && b.hunt ? {...b.hunt,mul:b.hunt.mul+0.5} : b.hunt;
  p.pierce=b.pierce; p.wetShock+=b.wetShock; p.mark=markBonus(c,b);
  if (b.burst) p.burst={...b.burst,dmg:b.burst.dmg*mult};
  if (t.type==='cannon') {
    p.shards=shrapnelCount(c,b); p.shardSplash=b.shardSplash;
  }
  return p;
}
// v2 third round: a hornet's poison also melts the animal (`melt`): while poisoned it takes that
// much more damage from every source.
export function poison(c,e,stacks,dps,max,shred,owner,melt=0,localPlague=false) {
  const pool=c.mob.get(e).pool;
  pool.max=Math.max(pool.max,max); pool.stacks=Math.min(pool.max,pool.stacks+stacks);
  pool.dps=Math.max(pool.dps,dps); pool.shred=Math.max(pool.shred,shred); pool.melt=Math.max(pool.melt,melt);
  pool.owner=owner; pool.localPlague=localPlague; pool.t=STATUS.poisonTime; e.poison=pool.stacks;
}
const slowFor=(e,amount)=>e.boss?amount*STATUS.bossSlow:amount;
// Seconds a new freeze/stun/flinch may still hold the animal: a stop starts with its first
// application and ends no later than start + the longest single duration applied to it (D3).
// m.stopT counts the stop's elapsed seconds in moveEnemies (not the tick counter, which saturates).
// v2.1 blue tier: freezes and stuns last TIER_TRAIT.frostResist as long (slows are cut where they apply).
const frostResist=e=>TIERS[e.tier??0].trait==='frost' ? TIER_TRAIT.frostResist : 1;
function stopFor(c,e,m,duration) {
  if ((!e.frozen && !e.stunned) || !Number.isFinite(m.stopT)) m.stopT=0;
  return Math.max(0,duration-m.stopT);
}
// A boss can be knocked back at most bossKnockCap m within any bossKnockWindow s (D3).
function bossKnockAllowance(c,m) {
  m.knockLog??=[];
  const window=Math.round(STATUS.bossKnockWindow/DT);
  let keep=0, used=0;
  for (const row of m.knockLog) if (c.tick-row.tick<window) { m.knockLog[keep++]=row; used+=row.d; }
  m.knockLog.length=keep;
  return Math.max(0,STATUS.bossKnockCap-used);
}
export function hit(c,e,p,x,z,scale=1,area=p.splash>0 || p.dtype==='elec' || p.dtype==='beam') {
  if (e.hp<=0) return;
  // v2.1 black tier: the first hit on a shielded animal does nothing but break the shield.
  if (e.shield) { e.shield=false; e.hitT=0; c.emit('shieldBreak',{id:e.id,x:e.x,z:e.z}); return; }
  const m=c.mob.get(e), table=DAMAGE[p.dtype];
  const vuln=(m.mark>0?m.markValue:0)+m.pool.melt+(e.frozen?p.shatter:0)+(e.wet && p.dtype==='elec'?STATUS.wetShock+p.wetShock:0)+(e.boss?p.bossHunter:0);
  const cover=area && e.hidden && !e.revealed ? STATUS.hiddenAreaDamage : 1;
  const base=p.dmg*scale*cover*(e.boss && p.by==='ult' ? ULT.bossDamage : 1);
  // Archetype matchups (§20.D D1) come before armor: e.g. armored takes phys ×0.5, runners blast ×0.6.
  // Fourth round: branch specials hunt their prey (`hunt: { mul, tags }`).
  const prey=p.hunt && huntable(e,p.hunt.tags) ? p.hunt.mul : 1, affinity=(e.rolling?table.rolling:1)*matchupOf(e,p.dtype);
  const raw=base*(p.crit?STATUS.critMul:1)*(1+vuln)*affinity*prey;
  // Third round: say it once per tower family and animal when the matchup leaves little.
  if (affinity<=STATUS.resistNote && p.by==='tower') {
    const seen=(c.resistSeen??={})[p.family]??=new Set();
    if (!seen.has(e.type)) { seen.add(e.type); c.emit('resist',{family:p.family,enemy:e.type}); }
  }
  const armor=Math.max(0,e.armor-m.pool.shred*m.pool.stacks)*(1-p.armorPierce);
  const net=Math.max(raw*table.floor,raw-armor*table.armor);
  const dust=e.dusty && area && p.dtype!=='beam' ? BURROW.areaDamage : 1;
  let dmg=Math.min(e.hp,Math.round(net*dust*10)/10), capped=false;
  // One barrage removes at most ULT.bossCap of a boss's max HP in total, before HP, stats or thresholds.
  // A cone still falling after the next cast began keeps its own cast's ledger; an unknown cast has none left.
  if (p.by==='ult' && e.boss && p.castId) {
    const ledger=c.ultLedger?.castId===p.castId ? c.ultLedger : c.prevUltLedger?.castId===p.castId ? c.prevUltLedger : null;
    const used=ledger ? ledger.dealt.get(e.id)??0 : ULT.bossCap*e.maxHp;
    const left=Math.max(0,Math.floor((ULT.bossCap*e.maxHp-used)*10+1e-6)/10);
    if (dmg>left) { dmg=left; capped=true; }
    ledger?.dealt.set(e.id,used+dmg);
  }
  e.hp=Math.max(0,e.hp-dmg);
  if (p.by==='dot') c.emit('dot',{id:e.id,dmg,dtype:p.dtype});
  else {
    e.hitT=0; e.hitX=e.x-x; e.hitZ=e.z-z;
    c.emit('hit',{id:e.id,dmg,dtype:p.dtype,crit:p.crit,blocked:net<raw||capped,resist:affinity<=STATUS.resistMark,x:e.x,y:e.y,z:e.z,big:dmg>=50||p.crit,by:p.by});
  }
  const t=c.towerById.get(p.owner);
  if (t) {
    t.dmgDealt+=dmg;
    const tm=towerMemory(c,t), stats=c.s.stats.chapterStats;
    tm.chapterDamage+=dmg;
    if (stats.mvp?.towerId===t.id) stats.mvp.dmgDealt=tm.chapterDamage;
    else if (!stats.mvp || tm.chapterDamage>stats.mvp.dmgDealt ||
      (tm.chapterDamage===stats.mvp.dmgDealt && t.id<stats.mvp.towerId)) {
      stats.mvp={towerId:t.id,family:t.type,dmgDealt:tm.chapterDamage};
    }
  }
  c.s.stats.dmgDealt+=dmg; c.s.stats.chapterStats.dmgDealt+=dmg;
  if (p.by!=='ult' && !c.s.hero.casting && (p.owner==='hero'||typeof p.owner==='number')) {
    const cost=c.data.TUNING.ultCost;
    const chapterCost=Array.isArray(cost)?cost[c.s.chapter-1]:cost;
    charge(c,dmg*c.ultCharge/(chapterCost*c.s.wave.hpMul));
  }
  m.lastBy=p.by; m.lastTower=typeof p.owner==='number'?p.owner:null;
  if (p.poison) poison(c,e,1,p.poison,p.poisonMax,p.shred,p.owner,p.melt,p.localPlague);
  if (e.boss || e.type==='snail') thresholds(c,e);
  if (!e.hp) { c.deaths.push(e); return; }
  if (p.wet) {
    if (!e.wet) status(c,e,'wet',true);
    const slow=e.dusty?0:slowFor(e,p.slow);
    e.wet=Math.max(e.wet,p.wet); addSlow(m,slow,p.wet); e.slow=Math.max(e.slow,slow);
  }
  // Control recovery (D3): a fresh freeze or stun needs the last one to have worn off controlImmune s ago,
  // and one stop (overlapping freezes and stuns) never outlasts its longest single application, so
  // staggered freeze fountains or coils cannot hold an animal in place.
  if (p.mark) { m.markValue=m.mark?Math.max(m.markValue,p.mark):p.mark; m.mark=R.markTime; }
  if (e.dusty) return;
  if (p.freeze) {
    if (e.boss) { addSlow(m,STATUS.bossFreeze,p.freeze); e.slow=Math.max(e.slow,STATUS.bossFreeze); }
    else if (e.frozen || !m.controlImmune) {
      const time=stopFor(c,e,m,p.freeze*frostResist(e));
      if (time>0) { if (!e.frozen) status(c,e,'frozen',true); e.frozen=Math.max(e.frozen,time); }
    }
  }
  // Hero throws stagger (bosses take half) and, once evolved, make crowned animals flinch.
  if (p.stagger) {
    const amount=p.stagger*(e.boss?HERO.bossStagger:1);
    addSlow(m,amount,p.staggerT); e.slow=Math.max(e.slow,amount);
  }
  // The evolved flinch is a 0.4 s stop after resistance (bosses are not reduced), 4 s per target.
  if (p.flinch && (e.elite || e.boss) && !m.flinch && (e.stunned || !m.controlImmune)) {
    const time=stopFor(c,e,m,p.flinch);
    if (time>0) { if (!e.stunned) status(c,e,'stun',true); e.stunned=Math.max(e.stunned,time); m.flinch=HERO.flinchCooldown; }
  }
  if (p.stun && (e.stunned || !m.controlImmune)) {
    const time=stopFor(c,e,m,p.stun*(e.boss?STATUS.bossControl:1)*frostResist(e));
    if (time>0) { if (!e.stunned) status(c,e,'stun',true); e.stunned=Math.max(e.stunned,time); }
  }
  if (p.knock && !e.flying && !m.knock) {
    const ox=e.x, oz=e.z;
    const route=c.paths.get(e.pathId), floor=route.spawnD+(route.burrow && !e.boss ? BURROW.dust : 0);
    let distance=Math.min(e.d-floor,p.knock*(e.boss?STATUS.bossControl:1));
    if (e.boss) distance=Math.min(distance,bossKnockAllowance(c,m));
    if (distance>0) {
      if (e.boss) m.knockLog.push({tick:c.tick,d:distance});
      e.d-=distance; position(e,c.paths.get(e.pathId),m); c.grid.moved(e,ox,oz);
      m.knock=STATUS.knockImmune; c.emit('knock',{id:e.id,dist:distance});
    }
  }
}
function launch(c,kind,source,target,p,height=1.1) {
  const tx=target.x, ty=target.id!=null?target.y+target.size*0.6:0.12, tz=target.z;
  const q={ id:newId(c),kind,x:source.x,y:height,z:source.z,vx:0,vy:0,vz:0,targetId:target.id??null,owner:p.owner,payload:p };
  const ballistic=kind==='chestnut'||kind==='mortar'||kind==='spike'||kind==='ultCone';
  // Lobbed shells land where the target stood at launch (no lead).
  const m={ age:0,tx,ty,tz,sx:q.x,sy:q.y,sz:q.z,ballistic,life:Math.max(DT,Math.hypot(tx-q.x,ty-q.y,tz-q.z)/FLIGHT.speed[kind]),
    reach:0 };
  c.shotMem.set(q,m); c.s.projectiles.push(q);
  c.emit('shot',{owner:p.owner,family:p.family,branchId:p.branchId,kind,x:q.x,y:q.y,z:q.z,tx,ty,tz,targetId:q.targetId});
  return m;
}
export function areaHit(c,x,z,p,kind,all=false) {
  c.emit('explode',{x,z,r:p.splash,kind,power:Math.min(1,0.2+p.dmg/300)});
  for (const e of c.grid.near(x,z,p.splash,c.area)) if (all||!e.flying) hit(c,e,p,x,z);
}
function shards(c,q,m,p,count,dmg,r,impactKind) {
  const phase=random(c)*Math.PI*2;
  for (let i=0;i<count;i++) {
    const angle=phase+2*Math.PI*i/count, radius=(FLIGHT.shardMinR+random(c)*FLIGHT.shardSpread)*p.splash;
    const part={...p,dmg,splash:r,knock:0,burst:null,shards:0};
    launch(c,'spike',q,{x:m.tx+Math.cos(angle)*radius,z:m.tz+Math.sin(angle)*radius},part,0.65).impactKind=impactKind;
  }
}
function impact(c,q,m) {
  const p=q.payload;
  if (p.splash) {
    const kind=q.kind==='ultCone'?'ult':m.impactKind??q.kind;
    areaHit(c,m.tx,m.tz,p,kind,q.kind==='ultCone');
    if (p.burst) shards(c,q,m,p,p.burst.count,p.burst.dmg,p.burst.splash,'spike');
    if (p.shards) shards(c,q,m,p,p.shards,p.dmg*R.shardDmg,p.shardSplash,'shrapnel');
    return;
  }
  const e=c.enemyById.get(q.targetId);
  if (e && e.hp>0 && (p.air||!e.flying)) {
    hit(c,e,p,m.sx,m.sz);
    if (p.family==='sling') {
      let next=null, best=Infinity;
      for (const other of c.grid.near(e.x,e.z,SLING_PIERCE.distance,c.area)) {
        if (other===e || other.hp<=0 || other.pathId!==e.pathId || other.d>=e.d ||
          e.d-other.d>SLING_PIERCE.distance || other.hidden && !other.revealed || !p.air && other.flying) continue;
        const d2=dist2(e,other);
        if (d2<=SLING_PIERCE.distance**2 && (d2<best || d2===best && other.id<next.id)) { best=d2; next=other; }
      }
      if (next) hit(c,next,p,e.x,e.z,SLING_PIERCE.damage);
    }
  }
  if (q.kind==='jet' && p.pierce>1) {
    const dx=m.tx-m.sx,dz=m.tz-m.sz,len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len,candidates=[];
    const jetRadius=0.2;
    for (const other of c.grid.near(m.sx,m.sz,m.reach,c.area)) {
      if (other===e||other.flying||other.hp<=0) continue;
      const dx=other.x-m.sx,dz=other.z-m.sz,along=dx*ux+dz*uz;
      const nearest=Math.min(m.reach,Math.max(0,along));
      if ((dx-nearest*ux)**2+(dz-nearest*uz)**2 <= (other.size+jetRadius)**2) candidates.push({other,along});
    }
    candidates.sort((a,b)=>a.along-b.along || a.other.id-b.other.id);
    for (let i=0;i<Math.min(p.pierce-1,candidates.length);i++) hit(c,candidates[i].other,p,m.sx,m.sz,1,true);
  }
}
export function projectiles(c) {
  const list=c.s.projectiles;
  let keep=0;
  for (let i=0;i<list.length;i++) {
    const q=list[i], m=c.shotMem.get(q); m.age+=DT;
    const ox=q.x,oy=q.y,oz=q.z;
    let arrived=false;
    if (m.ballistic) {
      const f=Math.min(1,m.age/m.life);
      q.x=m.sx+(m.tx-m.sx)*f; q.z=m.sz+(m.tz-m.sz)*f;
      q.y=m.sy+(m.ty-m.sy)*f+4*f*(1-f)*(q.kind==='ultCone'?0:q.kind==='mortar'?3:1);
      arrived=f>=1;
    } else {
      let e=c.enemyById.get(q.targetId);
      if (q.targetId!==null && (!e || e.hp<=0 || (e.flying && !q.payload.air))) {
        e=select(c,q,FLIGHT.retarget,'close',q.payload.air); q.targetId=e?.id??null;
      }
      if (e) { m.tx=e.x; m.ty=e.y+e.size*0.6; m.tz=e.z; }
      const dx=m.tx-q.x,dy=m.ty-q.y,dz=m.tz-q.z,l=Math.hypot(dx,dy,dz);
      const f=l?Math.min(1,DT*FLIGHT.speed[q.kind]/l):1;
      q.x+=dx*f; q.y+=dy*f; q.z+=dz*f; arrived=f>=1;
    }
    q.vx=(q.x-ox)/DT; q.vy=(q.y-oy)/DT; q.vz=(q.z-oz)/DT;
    if (arrived) impact(c,q,m);
    else if (m.age<FLIGHT.life) list[keep++]=q;
  }
  list.length=keep;
}
function lightning(c,t,b,p,first) {
  const points=[[t.x,1.2,t.z]], used=c.chainIds;
  used.length=0;
  let e=first,scale=1;
  for (let i=0;e && i<b.chains;i++) {
    points.push([e.x,e.y+e.size,e.z]); used.push(e.id);
    if (p.splash) {
      for (const other of c.grid.near(e.x,e.z,p.splash,c.area)) hit(c,other,p,t.x,t.z,scale);
    } else hit(c,e,p,t.x,t.z,scale);
    scale*=STATUS.chainFalloff;
    if (i+1<b.chains) e=select(c,e,b.jump,'close',true,0,false,used,true);
  }
  c.emit('chain',{points,kind:b.id??'shroom'});
}
// Half the width of a sunbeam (m): what counts as standing in the ray.
const BEAM_WIDTH=0.3;
function beams(c,t,b,p,first,elapsed) {
  const used=c.chainIds, previous=t.beams, next=[], targets=[];
  used.length=0;
  // Choose every ray's target first: a body one ray aims at is never also scorched by another ray's reach.
  for (let i=0,e=first;i<b.beam.beams && e;i++) {
    targets.push(e); used.push(e.id);
    if (i+1<b.beam.beams) e=select(c,t,t.range,t.targetMode,true,0,false,used,true);
  }
  const struck=new Set(used);
  targets.forEach((e,i)=>{
    // v3.1 (owner: "거울은 도저히 언제써야할지 모르겠네"): the heat belongs to the ray, not to the animal. It keeps
    // climbing while the mirror keeps shining, so a horde no longer resets it body by body; it is lost only
    // when the mirror has nothing left to light.
    const old=previous[i];
    const heat=old ? Math.min(1,old.heat+elapsed/b.beam.rampTime) : 0;
    const scale=(1+heat*(b.beam.mult-1))/4;
    // The ray runs on through the file behind its target to the end of the mirror's reach (x, z: where it
    // ends, for the view) and scorches what stands in it for `pierce` of its heat, once per body.
    const dx=e.x-t.x, dz=e.z-t.z, len=Math.hypot(dx,dz) || 1, ux=dx/len, uz=dz/len, reach=Math.max(len,t.range);
    next.push({targetId:e.id,heat,x:t.x+ux*reach,z:t.z+uz*reach});
    if (e.hp>0) hit(c,e,p,t.x,t.z,scale);
    if (!(b.beam.pierce>0)) return;
    const row=[];
    for (const other of c.grid.near(t.x,t.z,reach,c.area)) {
      if (struck.has(other.id) || other.hp<=0 || (other.hidden && !other.revealed)) continue;
      const ox=other.x-t.x, oz=other.z-t.z, along=ox*ux+oz*uz;
      if (along>0 && along<=reach && (ox-along*ux)**2+(oz-along*uz)**2 <= (other.size+BEAM_WIDTH)**2) row.push({other,along});
    }
    row.sort((a,b)=>a.along-b.along || a.other.id-b.other.id);
    for (const {other} of row) { struck.add(other.id); if (other.hp>0) hit(c,other,p,t.x,t.z,scale*b.beam.pierce); }
  });
  t.beams=next;
}
function queenTargets(c,t,b,first) {
  const targets=[first], used=c.chainIds;
  used.length=0;
  while (targets.length<b.bees) {
    used.push(targets.at(-1).id);
    const next=select(c,t,t.range,t.targetMode,b.air,b.minRange,false,used);
    if (!next) break;
    targets.push(next);
  }
  return targets;
}
function fire(c,t,b,e,elapsed) {
  const m=towerMemory(c,t), p=towerPayload(c,t,b);
  if (t.type==='fountain' && b.id!=='jet') {
    m.pulses++; if (b.freezeEvery && m.pulses%b.freezeEvery===0) p.freeze=b.freezeDur;
    c.emit('pulse',{towerId:t.id,x:t.x,z:t.z,r:t.range,kind:b.id??'fountain'});
    for (const other of c.grid.near(t.x,t.z,t.range,c.area)) if (!other.flying) hit(c,other,p,t.x,t.z,1,true);
  } else if (t.type==='shroom') lightning(c,t,b,p,e);
  else if (b.beam) beams(c,t,b,p,e,elapsed);
  else {
    let kind=b.id;
    if (t.type==='hive') kind=b.id==='hornet'?'hornet':'bee';
    if (t.type==='sling'&&!kind) kind='pinecone';
    if (t.type==='cannon' && kind!=='mortar') kind='chestnut';
    const shots=b.bees||b.shots;
    const swarm=b.id==='queen'?queenTargets(c,t,b,e):null;
    for (let i=0;i<shots;i++) {
      const part=i?{...p,crit:b.crit>0 && random(c)<b.crit}:p;
      launch(c,kind,t,swarm?swarm[i%swarm.length]:e,part).reach=t.range;
      if ((t.type==='sling'||kind==='owl') && c.doubleShot && random(c)<c.doubleShot) {
        launch(c,kind,t,e,{...part,crit:b.crit>0 && random(c)<b.crit});
      }
    }
  }
}
export function act(c) {
  const h=c.s.hero;
  c.heroCooldown-=DT;
  if (c.heroCooldown<=1e-9) {
    const e=select(c,h,HERO.range,'first',true);
    if (e) {
      const stage=h.stage??0, p=heroPayload(c);
      p.stagger=stage>=1?HERO.staggerEvolved:HERO.stagger; p.staggerT=HERO.staggerTime;
      p.flinch=stage>=3?HERO.flinch:0;
      p.crit=random(c)<c.heroCrit;
      launch(c,'pinecone',h,e,p,0.8); h.throwT=0;
      // Evolution 2: a second animal in reach takes its own pinecone (own crit roll).
      const second=stage>=2 ? select(c,h,HERO.range,'first',true,0,false,[e.id]) : null;
      if (second) launch(c,'pinecone',h,second,{...p,crit:random(c)<c.heroCrit},0.8);
      if (!h.moving) h.yaw=Math.atan2(e.x-h.x,e.z-h.z);
      c.heroCooldown=Math.max(-DT,c.heroCooldown)+1/HERO.rate;
    } else c.heroCooldown=0;
  }
  for (const t of c.s.towers) {
    const m=towerMemory(c,t), b=m.base;
    if (t.stunned || t.disabled) { t.targetId=null; t.beams.length=0; continue; }
    if (t.type==='lantern' && (m.glow-=DT)<=0) {
      c.emit('pulse',{towerId:t.id,x:t.x,z:t.z,r:b.detect,kind:'lantern'}); m.glow=1;
    }
    if (!b.rate) continue;
    // The rally horn adds to the hero's own cheer (v2.1).
    const speed=(1+(t.cheered?c.cheer:0)+(c.s.hero.rallyT>0?RALLY.rate:0))*(t.overdrive?1+CRATE.rate:1)*(c.s.fever.t?FEVER.rate:1);
    // Cooldown is measured in attack cycles, so aura changes apply immediately.
    m.cooldown-=DT*b.rate*speed;
    if (m.cooldown>1e-9) continue;
    // A self-centered water pulse needs no target lock; even a hidden ground
    // animal can be inside it. Jets still acquire a visible primary target.
    const pulse=t.type==='fountain' && b.id!=='jet';
    const e=select(c,t,t.range,t.targetMode,b.air,b.minRange,b.id==='owl',null,pulse);
    t.targetId=e && (!pulse || !e.hidden || e.revealed)?e.id:null;
    if (!e) { t.beams.length=0; m.cooldown=0; continue; }
    t.yaw=Math.atan2(e.x-t.x,e.z-t.z);
    fire(c,t,b,e,t.fireT); t.fireT=0;
    m.cooldown=Math.max(-DT*b.rate*speed,m.cooldown)+1;
  }
}
export function dots(c) {
  for (const e of c.s.enemies) if (e.hp>0 && e.poison) {
    const pool=c.mob.get(e).pool;
    pool.clock+=DT; pool.t=Math.max(0,pool.t-DT);
    if (pool.clock>=STATUS.dotPeriod-1e-9) {
      pool.clock=0;
      hit(c,e,payload(c,pool.owner,'hive',null,pool.dps*pool.stacks*STATUS.dotPeriod,'poison',true,'dot'),e.x,e.z);
    }
    if (pool.t<=1e-9 && e.hp>0) { pool.t=pool.max=pool.dps=pool.shred=pool.melt=pool.stacks=pool.clock=e.poison=0; pool.owner=null; pool.localPlague=false; }
  }
}
export function startUlt(c) {
  const h=c.s.hero;
  if (!h.ultReady) return 'notReady';
  const near=c.grid.near(h.x,h.z,ULT.range,c.neighbors);
  let target=h,best=0;
  for (const e of near) if (e.hp>0) {
    const group=c.grid.near(e.x,e.z,ULT.splash,c.area);
    let count=0;
    for (const other of group) if (other.hp>0) count++;
    if (count>best || (count===best && e.id<target.id)) { best=count; target=e; }
  }
  const baseDamage=ULT.dmg+ULT.waveDmg*Math.min(c.s.wave.latest,ENDLESS.maxRewardIndex);
  c.castSeq=(c.castSeq??0)+1; c.prevUltLedger=c.ultLedger??null; c.ultLedger={castId:c.castSeq,dealt:new Map()};
  c.cast={id:c.castSeq,x:target.x,z:target.z,fired:0,crateCharge:0,dmg:baseDamage*c.s.wave.hpMul};
  h.casting=ULT.duration; h.ult=0; h.ultReady=false;
  c.emit('ult',{x:target.x,z:target.z,r:ULT.splash});
}
export function finishCast(c) {
  c.s.hero.casting=0;
  if (c.cast?.crateCharge) charge(c,c.cast.crateCharge);
  c.cast=null;
}
export function barrage(c) {
  const h=c.s.hero, cast=c.cast;
  if (!h.casting || !cast) return;
  // Last impact lands before the end of the cast.
  const due=Math.min(ULT.count,1+Math.floor((ULT.duration-h.casting)/(ULT.duration-0.23)*(ULT.count-1)+1e-8));
  while (cast.fired<due) {
    const a=random(c)*Math.PI*2,r=Math.sqrt(random(c))*ULT.splash*0.7;
    const x=cast.x+r*Math.cos(a),z=cast.z+r*Math.sin(a);
    const p=payload(c,'hero','hero',null,cast.dmg,'blast',true,'ult'); p.splash=ULT.splash; p.knock=ULT.knock; p.castId=cast.id;
    launch(c,'ultCone',{x,z},{x,z},p,5.6); cast.fired++;
  }
}

// ---- Hero controller (v1.2) ----
export function heroDamage(c) {
  const h=c.s.hero;
  return stat(c,'heroStat','dmg',HERO.dmg*(1+HERO.levelDmg*(h.level-1))*HERO.chapterDmg**(Math.max(1,c.s.chapter)-1));
}
function heroPayload(c) { return payload(c,'hero','hero',null,heroDamage(c),'phys',true,'hero'); }
export function honeyRadius(c) {
  return ((c.s.hero.stage??0)>=4?HONEY.evolvedRadius:HONEY.radius)*(c.honeyR??1);
}
export function honeyTime(c) { return (c.s.hero.stage??0)>=4?HONEY.evolvedTime:HONEY.time; }
export function honeyCooldown(c) { return Math.max(HONEY.minCooldown,HONEY.cooldown*(c.honeyCd??1)); }
const honeySlow=e=>HONEY.slow*(e.boss?HONEY.bossSlow:1);
// A boss in reach first, then a requested live target in reach, then the densest group (ties: lower id).
export function honeyCenter(c,targetId) {
  const h=c.s.hero, r=honeyRadius(c), inReach=e=>e && e.hp>0 && dist2(e,h)<=(HONEY.reach+e.size)**2;
  let boss=null;
  for (const hud of c.s.bosses) {
    const e=c.enemyById.get(hud.id);
    if (inReach(e) && (!boss || dist2(e,h)<dist2(boss,h))) boss=e;
  }
  if (boss) return boss;
  const wanted=targetId===undefined?null:c.enemyById.get(targetId);
  if (inReach(wanted)) return wanted;
  let best=null, bestCount=0;
  for (const e of c.grid.near(h.x,h.z,HONEY.reach,c.neighbors)) {
    if (e.hp<=0) continue;
    let count=0;
    for (const other of c.grid.near(e.x,e.z,r,c.area)) if (other.hp>0) count++;
    if (count>bestCount || (count===bestCount && best && e.id<best.id)) { best=e; bestCount=count; }
  }
  return best;
}
// v2.1 log roll. The nearest ground road within LOGROLL.reach of the hero, and where on it the hero stands.
function roadBeside(c) {
  const h=c.s.hero;
  let best=null;
  for (const id of c.s.openPaths) {
    const route=c.paths.get(id);
    if (!route || route.air) continue;
    for (const g of route.segments) {
      const t=Math.max(0,Math.min(g.end-g.start,(h.x-g.x)*g.dx+(h.z-g.z)*g.dz));
      const d=Math.hypot(g.x+g.dx*t-h.x,g.z+g.dz*t-h.z);
      if (d<=LOGROLL.reach && (!best || d<best.dist-1e-9)) best={pathId:id,at:g.start+t,dist:d};
    }
  }
  return best;
}
export function startLogRoll(c) {
  const h=c.s.hero;
  if (h.logCd>1e-9) return 'cooldown';
  const road=roadBeside(c);
  if (!road) return 'noRoad';
  const end=Math.max(c.paths.get(road.pathId).spawnD,road.at-LOGROLL.length);
  const log={id:newId(c),pathId:road.pathId,d:road.at,end,x:0,z:0,yaw:0};
  const mem={segment:0,hit:new Set(),
    dmg:(LOGROLL.dmg+LOGROLL.waveDmg*Math.min(c.s.wave.latest,ENDLESS.maxRewardIndex))*c.s.wave.hpMul};
  position(log,c.paths.get(log.pathId),mem);
  (c.logMem??=new WeakMap()).set(log,mem);
  c.s.logs.push(log);
  h.logCd=h.logCdMax=LOGROLL.cooldown;
  c.emit('logRoll',{id:log.id,pathId:log.pathId,x:log.x,z:log.z,length:log.d-log.end});
}
// The log rolls against the animals' march; whoever it reaches is crushed once and thrown back.
export function logs(c) {
  const list=c.s.logs;
  if (!list?.length) return;
  let keep=0;
  for (const log of list) {
    const mem=c.logMem.get(log), from=log.d;
    log.d=Math.max(log.end,log.d-LOGROLL.speed*DT);
    position(log,c.paths.get(log.pathId),mem);
    for (const e of c.s.enemies) {
      if (e.pathId!==log.pathId || e.hp<=0 || e.flying || (e.hidden && !e.revealed) || mem.hit.has(e.id)) continue;
      if (e.d<log.d-LOGROLL.width || e.d>from+LOGROLL.width) continue;
      mem.hit.add(e.id);
      const p=payload(c,'hero','hero',null,mem.dmg*(e.boss?LOGROLL.bossDamage:1),'crush',false,'log');
      p.knock=LOGROLL.knock;
      c.emit('logHit',{id:log.id,enemyId:e.id,x:e.x,z:e.z});
      hit(c,e,p,log.x,log.z);
      if (mem.hit.size===LOGROLL.maxHits) break;
    }
    const broken=mem.hit.size===LOGROLL.maxHits;
    if (!broken && log.d>log.end+1e-9) list[keep++]=log;
    else c.emit('logEnd',{id:log.id,x:log.x,z:log.z,broken});
  }
  list.length=keep;
}
// v2.1 rally horn: all towers faster for a while, every stunned or disabled tower awake.
export function rallyTime(c) { return ((c.s.hero.stage??0)>=3?RALLY.evolvedTime:RALLY.time)*(c.rallyT??1); }
export function rallyCooldown(c) { return Math.max(RALLY.minCooldown,RALLY.cooldown*(c.rallyCd??1)); }
export function startRally(c) {
  const h=c.s.hero;
  if (h.rallyCd>1e-9) return 'cooldown';
  h.rallyT=rallyTime(c); h.rallyCd=h.rallyCdMax=rallyCooldown(c);
  let woke=0;
  for (const t of c.s.towers) if (t.stunned || t.disabled) {
    t.stunned=t.disabled=0; t.wakeDwell=0; woke++; c.emit('wake',{towerId:t.id,what:'rally'});
  }
  c.emit('rally',{time:h.rallyT,woke});
}
export function startHoney(c,cmd) {
  const h=c.s.hero;
  if (cmd.targetId!==undefined && !(Number.isSafeInteger(cmd.targetId) && cmd.targetId>0)) return 'badArg';
  if (h.honeyCd>1e-9) return 'cooldown';
  const center=honeyCenter(c,cmd.targetId), x=center?.x??h.x, z=center?.z??h.z;
  const r=honeyRadius(c), time=honeyTime(c);
  const p=heroPayload(c); p.dmg*=HONEY.dmg;
  const victims=c.grid.near(x,z,r,c.area).filter(e=>e.hp>0);
  let boss=false, slowed=0;
  for (const e of victims) {
    const amount=e.dusty?0:honeySlow(e);
    if (amount) slowed++;
    addSlow(c.mob.get(e),amount,HONEY.linger); e.slow=Math.max(e.slow,amount);
    boss||=e.boss;
    hit(c,e,p,x,z,1,true);
  }
  c.s.pools.push({id:newId(c),x,z,r,t:time,dur:time});
  h.honeyCd=h.honeyCdMax=honeyCooldown(c);
  // effective: a boss affected or at least three animals slowed (D11 measurement).
  c.emit('honey',{x,z,r,hits:victims.length,boss,effective:boss || slowed>=3});
}
// The puddle keeps slowing animals that walk in: while inside and HONEY.linger s after.
export function honeyPools(c) {
  const pools=c.s.pools;
  if (!pools?.length) return;
  let keep=0;
  for (const pool of pools) {
    for (const e of c.grid.near(pool.x,pool.z,pool.r,c.area)) if (e.hp>0 && !e.dusty) addSlow(c.mob.get(e),honeySlow(e),HONEY.linger);
    pool.t=dec(pool.t,DT);
    if (pool.t) pools[keep++]=pool;
  }
  pools.length=keep;
}
