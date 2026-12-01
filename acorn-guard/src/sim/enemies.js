import { ENEMIES, TIERS, TIER_TRAIT, PLATED, tierOf, tierShields, frostResistOf, blurredAt, storyHealth, bossScale } from '../data/enemies.js';
import { DT, HERO, ENDLESS, WAVE, STATUS, FLIGHT, DIFFICULTY, THREAT } from '../data/constants.js';
import { newId, dec, dist2, position } from './world.js';

export function waveHp(c,index,mod=c.waveById?.get(index)?.mod) {
  const endless = c.s.mode==='endless', exponent = endless ? index-ENDLESS.offset+ENDLESS.hpOffset : index-1;
  const swarm=mod==='swarm';
  return Math.min(ENDLESS.maxMultiplier,WAVE.growth ** Math.min(400,exponent) * c.data.TUNING.chapterHpMul[c.s.chapter-1]) * DIFFICULTY[c.s.difficulty].hp*(swarm?0.6:1);
}
function visitingBoss(c,wave) {
  return c.s.mode==='story' && c.data.WAVES &&
    wave!==c.data.WAVES.slice(0,c.s.chapter).reduce((n,w)=>n+w.length,0);
}
export function enemyHp(c,type,pathId,wave,elite=false,mod=c.waveById?.get(wave)?.mod,hpScale=1) {
  const a=ENEMIES[type], boss=!!a.boss;
  let mul = waveHp(c,wave,mod);
  if (boss) {
    // v2.1: a boss of an earlier chapter that returns mid-chapter uses returnBossHp (its own base HP scaled
    // to this chapter); the chapter's own boss and endless bosses keep bossHpMul.
    const own=!visitingBoss(c,wave);
    mul = bossScale(c.data.TUNING,c.s.chapter,own,type)*DIFFICULTY[c.s.difficulty].hp;
    if (c.s.mode==='endless') mul *= Math.min(ENDLESS.maxMultiplier,ENDLESS.bossGrowth ** Math.min(120,(wave-ENDLESS.offset)/ENDLESS.bossEvery));
  }
  // v2.1: a returning species wears the chapter's tier (colour in the view) and is tougher for it.
  const tier = boss ? 0 : tierOf(type,c.s.chapter);
  const campaign=c.s.mode==='story' && c.data.TUNING.roadFactor?.[pathId]!==undefined;
  const factor=campaign ? c.data.TUNING.roadFactor[pathId] : 1;
  const hp=campaign && !boss ? storyHealth(type,c.s.chapter,factor,mul,elite,WAVE.eliteHp) :
    a.hp*mul*factor*(elite ? WAVE.eliteHp : 1)*TIERS[tier].hp;
  return hp*hpScale;
}
// Only a transformation inherits a road distance. Direct combat fixtures can also
// place a body at a distance; the wave spawner releases all arrivals at distance zero.
// plated (v3.1.6 갑옷 변종): wears the PLATED armour and health; the entity (and its spawn event) carries `plated` only then.
// armor and pace (v3.1.4 burrow guards): extra armour on top of the species', and a speed factor kept on the private record.
export function spawn(c,type,pathId,wave,elite=false,d=0,lateral=0,origin='scheduled',fromId=null,hpScale=1,plated=false,armor=0,pace=1) {
  const a = ENEMIES[type], boss = !!a.boss;
  const tier=boss ? 0 : tierOf(type,c.s.chapter);
  const row=c.waveById.get(wave);
  const lanes=c.schedules?.get(row)?.lanes;
  if (fromId===null && d===0 && lanes?.has(pathId)) {
    lateral=lanes.get(pathId);
    lanes.set(pathId,-lateral);
  }
  const maxHp=enemyHp(c,type,pathId,wave,elite,row.mod,plated ? hpScale*PLATED.hp : hpScale), flying=a.traits.includes('flying');
  const e = { id:fromId ?? newId(c),type,wave,x:0,y:flying?FLIGHT.height:0,z:0,yaw:0,hp:maxHp,maxHp,armor:(plated ? a.armor+PLATED.armor : a.armor)+armor,size:a.size*(elite?WAVE.eliteSize:1),
    elite,boss,flying,hidden:a.traits.includes('hidden'),revealed:false,rolling:false,rushWarn:false,rush:false,frozen:0,stunned:0,slow:0,wet:0,poison:0,
    hitT:99,hitX:0,hitZ:0,pouch:0,ability:null,abilityT:0,pathId,d,spawnT:0,tier,bare:0,
    // Tier trait state (v2.1): a black animal starts shielded; angry and healing are set while they hold.
    shield:tierShields(TIERS[tier].trait),angry:false,healing:false,
    // New fields exist only where they are used: a plated body, and a 그림자 body's blur flag.
    ...(plated && { plated:true }),...(TIERS[tier].trait==='shadow' && { blur:false }) };
  const m = { segment:0, lateral, bossPace:boss && visitingBoss(c,wave) ? c.data.TUNING.returnBossSpeed?.[c.s.chapter-1]??1 : 1, pace, timer:0, timer2:0, threshold:0, charge:0, enrage:false, swoop:false, pouchCount:0,
    reveal:0, surfaceT:0, slows:[], knock:0, mark:0, markValue:0, heal:0, healSum:0, controlImmune:0, stopT:0, flinch:0, knockLog:[],
    pool:{stacks:0,dps:0,shred:0,melt:0,t:0,max:0,owner:null,clock:0,cut:0}, lastBy:'hero',lastTower:null, dead:false,
    species:a, route:c.paths.get(pathId), tierRow:TIERS[tier], hud:null, summonT:0, flanked:false };
  position(e,m.route,m);
  if (type==='moleking') m.timer=a.ability.burrow;
  c.mob.set(e,m); c.enemyById.set(e.id,e); c.s.enemies.push(e); c.grid.add(e);
  row.alive++;
  if (!c.seen.has(type)) { c.seen.add(type); c.emit('newEnemy',{enemy:type}); }
  // Told once per run like the first elite: the flag is written only when set and saved with the run record (a reload does not tell it again).
  if (plated && !c.s.run.platedSeen) { c.s.run.platedSeen=true; c.emit('newPlated',{enemy:type}); }
  if (fromId===null) c.emit('spawn',{id:e.id,enemy:type,pathId,x:e.x,z:e.z,elite,boss,origin,...(plated && { plated:true })});
  else c.emit('transform',{fromId,toIds:[e.id],enemy:type,pathId,x:e.x,z:e.z});
  if (elite && !c.s.run.seenElite) {
    c.s.run.seenElite=true;
    c.emit('newElite',{});
    // Persist the run flag even if this spawn was delayed past the wave checkpoint.
    c.emit('checkpoint',{kind:'wave'});
  }
  if (boss) {
    const hud = { id:e.id,type,hp:e.hp,maxHp:e.maxHp,phase:0 };
    m.hud = hud; c.s.bosses.push(hud); bossEvent(c,e,'intro',0);
  }
  if (type==='toad') c.emit('toad',{id:e.id});
  return e;
}
export function status(c,e,status,on) { c.events.push({type:'status',id:e.id,status,on}); }
function bossEvent(c,e,ability,r) {
  e.ability=ability; e.abilityT=1.2; c.emit('bossAbility',{id:e.id,ability,x:e.x,z:e.z,r});
}
// Ownership stays with the calling wave even if the boss dies before release.
const reinforcementGap=Math.ceil(0.25/DT);
export function queueReinforcements(c,wave,type,pathId,count,origin='summon') {
  if (count<=0) return;
  const row=c.waveById.get(wave), mouths=row.reinforcements??=new Map();
  const group={type,count,origin,next:null};
  const mouth=mouths.get(pathId);
  if (mouth) { mouth.tail.next=group; mouth.tail=group; }
  else mouths.set(pathId,{head:group,tail:group,ready:(c.burrowTick??c.tick??0)+reinforcementGap});
}
export function releaseReinforcements(c,row,occupied,fieldLimit=WAVE.fieldLimit) {
  const mouths=row.reinforcements;
  if (!mouths) return;
  const now=c.burrowTick??c.tick??0;
  for (const [path,mouth] of mouths) {
    if (c.s.enemies.length>=fieldLimit) break;
    if (now<mouth.ready || now<(c.reinforcementRelease?.get(path)??0) || occupied.has(path)) continue;
    const g=mouth.head;
    spawn(c,g.type,path,row.globalIndex,false,0,0,g.origin);
    occupied.add(path);
    (c.reinforcementRelease??=new Map()).set(path,now+reinforcementGap);
    if (--g.count===0) {
      mouth.head=g.next;
      if (!mouth.head) mouths.delete(path);
    }
  }
}
// The flank comes out of the burrow of the next open ground road after the boss's own.
function flank(c,e,a) {
  const roads=c.s.openPaths.filter(id=>!c.paths.get(id)?.air), at=roads.indexOf(e.pathId);
  if (roads.length<2) return;
  const pathId=roads[(at+1)%roads.length];
  bossEvent(c,e,'flank',0);
  queueReinforcements(c,e.wave,a.flank,pathId,a.flankCount);
  c.emit('flank',{by:e.id,enemy:a.flank,pathId,count:a.flankCount});
}
function summon(c,e,a) {
  bossEvent(c,e,'summon',0);
  queueReinforcements(c,e.wave,a.summon,e.pathId,a.count);
}
export function thresholds(c,e) {
  const m=c.mob.get(e), a=ENEMIES[e.type].ability, ratio=e.hp/e.maxHp;
  if (m.hud) m.hud.hp=e.hp;
  if (e.type==='snail' && !m.threshold && ratio<a.threshold) {
    m.threshold++; e.armor=0; status(c,e,'shellBreak',true);
  }
  if (e.type==='kingbeetle') {
    while (m.threshold<a.thresholds.length && ratio<=a.thresholds[m.threshold]) {
      e.armor=a.armor[m.threshold]; m.hud.phase=++m.threshold;
      bossEvent(c,e,'shell',0); status(c,e,'shellBreak',true);
      if (a.shock) warnStun(c,e,a.shock);
      if (!e.flying && ratio<=a.takeoffAt && a.thresholds[m.threshold-1]<=a.takeoffAt) {
        e.flying=true; e.y=FLIGHT.height; bossEvent(c,e,'takeoff',0); status(c,e,'fly',true);
      }
      summon(c,e,a);
    }
  }
  if (e.type==='bear' && !m.enrage && ratio<=a.enrageAt) {
    m.enrage=true; m.hud.phase=1; m.summonT=a.summonEvery;
    bossEvent(c,e,'enrage',0); status(c,e,'enrage',true);
  }
}
export function addSlow(m,amount,duration) {
  if (!amount || !duration) return;
  for (const slow of m.slows) if (slow.amount===amount) { slow.t=Math.max(slow.t,duration); return; }
  m.slows.push({amount,t:duration});
}
// The hero startles underground animals within HERO.reveal (they stay revealed revealLinger s after). v2.1: a leaf trap
// popping under a burrowed boss reveals it for TRAP.bossReveal s; the larger reveal wins.
export function reveal(c) {
  const nearby=c.grid.near(c.s.hero.x,c.s.hero.z,HERO.reveal,c.neighbors);
  for (let i=0;i<nearby.length;i++) {
    const m=c.mob.get(nearby[i]); m.reveal=Math.max(m.reveal,HERO.revealLinger);
  }
  const enemies=c.s.enemies;
  for (let i=0;i<enemies.length;i++) {
    const e=enemies[i], m=c.mob.get(e);
    const revealed=e.hidden && m.reveal>0;
    if (revealed!==e.revealed) { e.revealed=revealed; status(c,e,'revealed',revealed); }
    m.reveal=dec(m.reveal,DT);
  }
}
export function moveEnemies(c) {
  const chapterSpeed=c.data.TUNING.speedMul?.[c.s.chapter-1]??WAVE.speedMul;
  const speedMul=chapterSpeed*DIFFICULTY[c.s.difficulty].speed;
  const enemies=c.s.enemies, healers=c.healers, healed=c.healed;
  let healerCount=0, healedCount=0, needsSweep=false, modWave=-1, modRush=1;
  c.grid.clear();
  for (let i=0;i<enemies.length;i++) {
    const e=enemies[i], m=c.mob.get(e), a=m.species;
    m.knock=dec(m.knock,DT); m.mark=dec(m.mark,DT);
    if (e.bare && !(e.bare=dec(e.bare,DT))) status(c,e,'bare',false);
    // v2.1 mole beat: one beat on sim time for every digging animal on the map, so whole columns duck for `dig` s and
    // peek for `peek` s together (s.t is restored, so retries and reloads keep the phase). A trap pop throws one up for
    // its surfaceT. The mole king keeps its own cycle (it has no dig field).
    if (!e.boss && a.ability?.dig) {
      m.surfaceT=dec(m.surfaceT,DT);
      const cycle=a.ability.dig+a.ability.peek;
      const hidden=!m.surfaceT && (c.s.t%cycle)<a.ability.dig;
      if (hidden!==e.hidden) { e.hidden=hidden; status(c,e,hidden?'burrow':'surface',true); }
    }
    e.slow=0; m.heal=0;
    let kept=0;
    for (const slow of m.slows) {
      e.slow=Math.max(e.slow,slow.amount); slow.t=dec(slow.t,DT);
      if (slow.t) m.slows[kept++]=slow;
    }
    m.slows.length=kept;
    const trait=m.tierRow.trait;
    let speed=a.speed*m.tierRow.speed;
    if (trait==='enrage') {
      const angry=e.hp<e.maxHp*TIER_TRAIT.enrageAt;
      if (angry!==e.angry) { e.angry=angry; status(c,e,'enrage',angry); }
      if (angry) speed*=TIER_TRAIT.enrageSpeed;
    } else if (trait==='regen') {
      const healing=e.hitT>=TIER_TRAIT.regenAfter && e.hp<e.maxHp;
      if (healing) e.hp=Math.min(e.maxHp,e.hp+e.maxHp*TIER_TRAIT.regen*DT);
      e.healing=healing;
    } else if (trait==='shadow') {
      const blur=blurredAt(e.id,e.spawnT);
      if (blur!==e.blur) e.blur=blur;
    }
    if (e.type==='snail' && m.threshold) speed=a.ability.crackedSpeed;
    if (e.type==='glider') {
      const {interval,duration}=a.ability;
      const phase=(e.spawnT+DT+1e-9)%interval-(interval-duration);
      const flying=phase>=0;
      if (e.flying!==flying) { e.flying=flying; status(c,e,'fly',flying); }
      e.y=flying ? FLIGHT.height*Math.min(1,(phase+DT)/0.25,(duration-phase)/0.35) : 0;
    }
    if (e.type==='hedgehog') {
      const rolling=(e.spawnT+DT+1e-9)>=a.ability.interval && ((e.spawnT+DT+1e-9)%a.ability.interval)<a.ability.duration;
      if (rolling!==e.rolling) { e.rolling=rolling; status(c,e,'rolling',rolling); }
      if (rolling) speed*=a.ability.speedMul;
    }
    if (m.enrage || m.charge>0) speed*=a.ability.speedMul;
    const route=m.route, left=route.length-e.d;
    // Barn rush (from global wave rushFrom): flagged at warnDistance, ×rushSpeed for the last
    // rushDistance meters, once per animal. Bosses keep their pace.
    if (!e.boss && e.wave>=THREAT.rushFrom) {
      if (!e.rushWarn && left<=THREAT.warnDistance+1e-9) { e.rushWarn=true; c.emit('rushWarn',{id:e.id}); }
      if (!e.rush && left<=THREAT.rushDistance+1e-9) { e.rush=true; c.emit('rush',{id:e.id}); }
    }
    // A rush wave and the barn rush do not stack; the larger multiplier wins. Non-boss speed is capped.
    // The wave's modifier is looked up once per run of animals of the same wave, not once per animal.
    if (e.wave!==modWave) { modWave=e.wave; modRush=c.waveById.get(e.wave)?.mod==='rush'?THREAT.modRushSpeed:1; }
    const rush=Math.max(modRush,e.rush?THREAT.rushSpeed:1);
    const nominal=e.boss ? speed*speedMul*rush*m.bossPace : Math.min(THREAT.maxSpeed,speed*speedMul*rush*m.pace);
    if (!e.frozen && !e.stunned) {
      e.d=Math.min(route.length,e.d+DT*nominal*(1-Math.min(STATUS.maxSlow,e.slow)*frostResistOf(trait)));
      position(e,route,m);
    }
    // Knockback later in the tick can only move a body away from the door.
    if (e.d>=route.length || e.hp<=0) needsSweep=true;
    // Control recovery (D3): a thaw or a stun ending grants controlImmune s against both.
    m.controlImmune=dec(m.controlImmune,DT); m.flinch=dec(m.flinch,DT);
    if (e.frozen || e.stunned) m.stopT+=DT;
    if (e.frozen && !(e.frozen=dec(e.frozen,DT))) { status(c,e,'frozen',false); m.controlImmune=STATUS.controlImmune; }
    if (e.stunned && !(e.stunned=dec(e.stunned,DT))) { status(c,e,'stun',false); m.controlImmune=STATUS.controlImmune; }
    if (e.wet && !(e.wet=dec(e.wet,DT))) status(c,e,'wet',false);
    m.charge=dec(m.charge,DT); e.hitT=Math.min(99,e.hitT+DT); e.spawnT+=DT;
    e.abilityT=dec(e.abilityT,DT); if (!e.abilityT) e.ability=null;
    c.grid.add(e);
    if (e.type==='ladybug' && e.hp>0 && !e.frozen && !e.stunned) healers[healerCount++]=e;
  }
  healers.length=healerCount;
  // Each ladybug tends at most STATUS.healNeighbours wounded friends (grid order), bounding dense clusters
  // (D24). Healers scan an index of wounded animals only, so a healthy crowd costs nothing to skip; it is
  // filled in enemy order like the main grid, so the chosen friends are the same.
  if (healerCount) {
    const wounded=c.wounded;
    wounded.clear();
    for (let i=0;i<enemies.length;i++) {
      const e=enemies[i];
      if (e.hp>0 && e.hp<e.maxHp) wounded.add(e);
    }
    const a=ENEMIES.ladybug.ability;
    for (let i=0;i<healerCount;i++) {
      const e=healers[i];
      const friends=wounded.near(e.x,e.z,a.radius,c.neighbors,STATUS.healNeighbours,other=>other!==e);
      for (let j=0;j<friends.length;j++) {
        const other=friends[j], m=c.mob.get(other);
        if (!m.heal) healed[healedCount++]=other;
        m.heal=Math.max(m.heal,(other.boss?a.bossHeal:a.heal)*other.maxHp*DT);
      }
    }
  }
  healed.length=healedCount;
  for (let i=0;i<healedCount;i++) {
    const e=healed[i], m=c.mob.get(e);
    const amount=Math.min(e.maxHp-e.hp,m.heal); e.hp+=amount; m.healSum+=amount;
    if (m.hud) m.hud.hp=e.hp;
  }
  // A patient remembers healing from earlier ticks. Report in spawn order,
  // including patients that have moved out of reach since their last heal.
  if (c.tick%15===0) for (let i=0;i<enemies.length;i++) {
    const e=enemies[i], m=c.mob.get(e);
    if (m.healSum) { c.events.push({type:'heal',id:e.id,amount:m.healSum}); m.healSum=0; }
  }
  return needsSweep;
}
function warnStun(c,e,r) {
  const hud=c.mob.get(e).hud, remaining=1.5;
  const warning={x:e.x,z:e.z,r,remaining};
  (hud.stunWarnings??=[]).push(warning);
  c.emit('bossStunWarn',{id:e.id,...warning});
}
function advanceStuns(c,e,hud,dur) {
  const warnings=hud.stunWarnings;
  if (!warnings?.length) return;
  for (const w of warnings) {
    w.remaining=dec(w.remaining,DT);
    if (w.remaining>1e-9) continue;
    e.ability='roar'; e.abilityT=1.2;
    c.emit('bossAbility',{id:e.id,ability:'roar',x:w.x,z:w.z,r:w.r});
    const towerIds=[];
    for (const t of c.s.towers) if (dist2(t,w)<=w.r*w.r) {
      t.stunned=Math.max(t.stunned,dur);
      towerIds.push(t.id);
    }
    if (towerIds.length) c.emit('stun',{towerIds,dur,by:e.id});
  }
  while (warnings.length && warnings[0].remaining<=1e-9) warnings.shift();
}
function warnBurial(c,e,hud,remaining,radius,count) {
  if (remaining>ENEMIES[e.type].ability.warn+1e-9) return;
  if (!hud.burial) {
    const targets=c.s.towers.filter(t=>dist2(t,e)<=radius*radius)
      .sort((a,b)=>dist2(a,e)-dist2(b,e) || a.id-b.id).slice(0,count);
    hud.burial={towerIds:targets.map(t=>t.id),remaining};
  }
  hud.burial.remaining=Math.max(0,remaining);
}
function bury(c,e,hud,dur) {
  // Resolve the marked identities even if the boss has moved or a tower was sold and rebuilt.
  for (const t of c.s.towers) if (hud.burial?.towerIds.includes(t.id)) {
    t.disabled=Math.max(t.disabled,dur);
    c.emit('disable',{towerId:t.id,dur,by:e.id});
  }
  hud.burial=null;
}
export function abilities(c) {
  for (const hud of c.s.bosses) {
    const e=c.enemyById.get(hud.id);
    if (!e || e.hp<=0) continue;
    const a=ENEMIES[e.type].ability, m=c.mob.get(e);
    if (e.type==='moleking') {
      // v2.1: at half health the mole king sends a flank down another open road (once).
      if (!m.flanked && a.flankAt && e.hp<=e.maxHp*a.flankAt) { m.flanked=true; flank(c,e,a); }
      m.timer=dec(m.timer,DT);
      if (e.hidden) warnBurial(c,e,hud,m.timer,a.radius,a.bury);
      if (!m.timer) {
        e.hidden=!e.hidden;
        m.timer=e.hidden?a.burrow:a.surface; hud.phase=e.hidden?0:1;
        const name=e.hidden?'burrow':'surface'; bossEvent(c,e,name,0); status(c,e,name,true);
        if (!e.hidden) { bossEvent(c,e,'dig',a.radius); bury(c,e,hud,a.disable); summon(c,e,a); }
      }
      continue;
    }
    advanceStuns(c,e,hud,a.stun);
    m.timer+=DT; m.timer2+=DT;
    if (e.type==='boar' && m.timer>=a.interval-1e-9) {
      m.timer=0; m.charge=a.duration; warnStun(c,e,a.roarRadius); bossEvent(c,e,'charge',0); e.abilityT=a.duration;
    } else if (e.type==='crowking') {
      if (m.timer>=a.swoopEvery-1e-9) {
        m.timer=0; m.swoop=true; bossEvent(c,e,'swoop',a.radius);
        if (a.screechRadius) warnStun(c,e,a.screechRadius);
      }
      if (m.timer2>=a.summonEvery-1e-9) { m.timer2=0; summon(c,e,a); }
    } else if (e.type==='bear') {
      if (m.timer>=a.roarEvery-1e-9) { m.timer=0; warnStun(c,e,a.roarRadius); }
      warnBurial(c,e,hud,a.slamEvery-m.timer2,Infinity,a.slamCount);
      if (m.timer2>=a.slamEvery-1e-9) {
        m.timer2=0; bossEvent(c,e,'slam',0); bury(c,e,hud,a.disable);
        c.emit('explode',{x:e.x,z:e.z,r:a.roarRadius,kind:'bossSlam',power:1});
      }
      if (m.enrage && !(m.summonT=dec(m.summonT,DT))) { m.summonT=a.summonEvery; summon(c,e,a); }
    }
  }
}
export function removeEnemy(c,e) {
  c.grid.remove(e); c.enemyById.delete(e.id); c.waveById.get(e.wave).alive--; c.mob.get(e).dead=true;
  if (e.boss) c.s.bosses.splice(c.s.bosses.findIndex(b=>b.id===e.id),1);
}
