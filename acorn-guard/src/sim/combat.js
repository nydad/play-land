import { DAMAGE, DT, HERO, STATUS, PERK_RULE as R, ULT, FLIGHT, CRATE, ENDLESS, FEVER } from '../data/constants.js';
import { towerMemory } from './towers.js';
import { addSlow, status, thresholds } from './enemies.js';
import { newId, random, dist2, position } from './world.js';
import { stat } from './perks.js';

export function charge(c,amount) {
  const h=c.s.hero;
  if (h.casting) return;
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
    poison:0,poisonMax:0,shred:0,mark:0,burst:null,shards:0,pierce:1,wetShock:(c.special.wetShock??0)*R.wetShock,
    shatter:(c.special.shatter??0)*R.shatter,bossHunter:(c.special.bossHunter??0)*R.bossHunter };
}
function towerPayload(c,t,b) {
  const mult=1+towerMemory(c,t).buffDamage;
  const p=payload(c,t.id,t.type,b.id,b.dmg*mult,b.dtype,b.air);
  p.crit=b.crit>0 && random(c)<b.crit; p.armorPierce=b.armorPierce;
  p.splash=b.splash; p.knock=b.knock; p.wet=b.wet; p.slow=b.slow; p.stun=b.stun;
  p.poison=b.poison*mult; p.poisonMax=b.poisonMax; p.shred=b.shred; p.pierce=b.pierce;
  if (b.burst) p.burst={...b.burst,dmg:b.burst.dmg*mult};
  if (t.type==='cannon' && c.special.shrapnel) {
    p.shards=R.shards+c.special.shrapnel-1; p.shardSplash=stat(c,t.type,'splash',FLIGHT.shrapnelSplash);
  }
  if (b.id==='owl'||b.id==='sniper') p.mark=(c.special.mark??0)*R.mark;
  return p;
}
export function poison(c,e,stacks,dps,max,shred,owner) {
  const pool=c.mob.get(e).pool;
  pool.max=Math.max(pool.max,max); pool.stacks=Math.min(pool.max,pool.stacks+stacks);
  pool.dps=Math.max(pool.dps,dps); pool.shred=Math.max(pool.shred,shred);
  pool.owner=owner; pool.t=STATUS.poisonTime; e.poison=pool.stacks;
}
export function hit(c,e,p,x,z,scale=1,area=p.splash>0 || p.dtype==='elec' || p.dtype==='beam') {
  if (e.hp<=0) return;
  const m=c.mob.get(e), table=DAMAGE[p.dtype];
  const vuln=(m.mark>0?m.markValue:0)+(e.frozen?p.shatter:0)+(e.wet && p.dtype==='elec'?STATUS.wetShock+p.wetShock:0)+(e.boss?p.bossHunter:0);
  const cover=area && e.hidden && !e.revealed ? STATUS.hiddenAreaDamage : 1;
  const base=p.dmg*scale*cover*(e.boss && p.by==='ult' ? ULT.bossDamage : 1);
  const raw=base*(p.crit?STATUS.critMul:1)*(1+vuln)*(e.rolling?table.rolling:1);
  const armor=Math.max(0,e.armor-m.pool.shred*m.pool.stacks)*(1-p.armorPierce);
  const net=Math.max(raw*table.floor,raw-armor*table.armor);
  const dmg=Math.min(e.hp,Math.round(net*10)/10);
  e.hp=Math.max(0,e.hp-dmg);
  if (p.by==='dot') c.emit('dot',{id:e.id,dmg,dtype:p.dtype});
  else {
    e.hitT=0; e.hitX=e.x-x; e.hitZ=e.z-z;
    c.emit('hit',{id:e.id,dmg,dtype:p.dtype,crit:p.crit,blocked:net<raw,x:e.x,y:e.y,z:e.z,big:dmg>=50||p.crit});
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
  if (p.poison) poison(c,e,1,p.poison,p.poisonMax,p.shred,p.owner);
  if (e.boss || e.type==='snail') thresholds(c,e);
  if (!e.hp) { c.deaths.push(e); return; }
  if (p.wet) {
    if (!e.wet) status(c,e,'wet',true);
    e.wet=Math.max(e.wet,p.wet); addSlow(m,p.slow,p.wet); e.slow=Math.max(e.slow,p.slow);
  }
  if (p.freeze) {
    if (e.boss) { addSlow(m,STATUS.bossFreeze,p.freeze); e.slow=Math.max(e.slow,STATUS.bossFreeze); }
    else { if (!e.frozen) status(c,e,'frozen',true); e.frozen=Math.max(e.frozen,p.freeze); }
  }
  if (p.stun) {
    if (!e.stunned) status(c,e,'stun',true);
    e.stunned=Math.max(e.stunned,p.stun*(e.boss?STATUS.bossControl:1));
  }
  if (p.mark) { m.markValue=m.mark?Math.max(m.markValue,p.mark):p.mark; m.mark=R.markTime; }
  if (p.knock && !e.flying && !m.knock) {
    const ox=e.x, oz=e.z, distance=Math.min(e.d,p.knock*(e.boss?STATUS.bossControl:1));
    e.d-=distance; position(e,c.paths.get(e.pathId),m); c.grid.moved(e,ox,oz);
    m.knock=STATUS.knockImmune; c.emit('knock',{id:e.id,dist:distance});
  }
}
function launch(c,kind,source,target,p,height=1.1) {
  const tx=target.x, ty=target.id!=null?target.y+target.size*0.6:0.12, tz=target.z;
  const q={ id:newId(c),kind,x:source.x,y:height,z:source.z,vx:0,vy:0,vz:0,targetId:target.id??null,owner:p.owner,payload:p };
  const ballistic=kind==='chestnut'||kind==='mortar'||kind==='spike'||kind==='ultCone';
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
  if (e && e.hp>0 && (p.air||!e.flying)) hit(c,e,p,m.sx,m.sz);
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
function beams(c,t,b,p,first,elapsed) {
  const used=c.chainIds, previous=t.beams, next=[];
  used.length=0;
  let e=first;
  for (let i=0;i<b.beam.beams && e;i++) {
    const old=previous.find(v=>v.targetId===e.id);
    const heat=old ? Math.min(1,old.heat+elapsed/b.beam.rampTime) : 0;
    next.push({targetId:e.id,heat}); used.push(e.id);
    hit(c,e,p,t.x,t.z,(1+heat*(b.beam.mult-1))/4);
    if (i+1<b.beam.beams) e=select(c,t,t.range,t.targetMode,true,0,false,used,true);
  }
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
      const p=payload(c,'hero','hero',null,stat(c,'heroStat','dmg',HERO.dmg*(1+HERO.levelDmg*(h.level-1))),'phys',true,'hero');
      p.crit=random(c)<c.heroCrit;
      launch(c,'pinecone',h,e,p,0.8); h.throwT=0;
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
    const speed=(1+(t.cheered?c.cheer:0))*(t.overdrive?1+CRATE.rate:1)*(c.s.fever.t?FEVER.rate:1);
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
    if (pool.t<=1e-9 && e.hp>0) { pool.t=pool.max=pool.dps=pool.shred=pool.stacks=pool.clock=e.poison=0; pool.owner=null; }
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
  c.cast={x:target.x,z:target.z,fired:0,crateCharge:0,dmg:baseDamage*c.s.wave.hpMul};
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
    const p=payload(c,'hero','hero',null,cast.dmg,'blast',true,'ult'); p.splash=ULT.splash; p.knock=ULT.knock;
    launch(c,'ultCone',{x,z},{x,z},p,5.6); cast.fired++;
  }
}

