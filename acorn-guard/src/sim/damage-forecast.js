import { DAMAGE, DIFFICULTY, DT, FLIGHT, PERK_RULE, ROAR, STATUS, THREAT, WAVE } from '../data/constants.js';
import { ENEMIES, TIERS, PLATED, tierOf, blurredAt } from '../data/enemies.js';
import { omenArmor } from '../data/omens.js';
import { TOWERS } from '../data/towers.js';
import { enemyHp, leaderPace, wormCut } from './enemies.js';
import { omenFx } from './omen.js';
import { stat } from './perks.js';
import { towerMemory } from './towers.js';
import { matchupOf, preyMul, softening } from './roles.js';
import { dist2, sampleRoute } from './world.js';
import { firstGlobal, scheduledGroups, waveSpec } from './waves.js';
import { liveBoard, movingBoard } from './forest.js';
import { strengthOf } from '../data/campaigns.js';
import { digSpot } from './guests.js';
import { markBonus } from './hunt.js';
import { dustFrom } from './dust.js';
import { crowdOrder, defaultAim } from './feel.js';

// Price a volley at representative moments in the authored traffic. Sampling the same clock on
// every road lets simultaneous files meet on the trunk. No simulation steps, RNG or live enemies.
const samples=32;
function traffic(c,index,mod,surge,champions) {
  const stage=c.s.chapter, tuning=c.data.TUNING;
  // 3.3.0: the groups come back with the schedule: a wave's visitor squad is the last of them (slot.g indexes this list).
  const {schedule,groups}=scheduledGroups(c,waveSpec(c,index).groups,index-firstGlobal(c),mod,surge,champions);
  // v3.1.8 겨울 징조: 질풍 quickens the animals (not a leader) and 서릿발 puts frost armour on the species it names, as in the live wave.
  // 3.2.0: the rules of the wave being priced (`index`), so the breather's forecast of wave 4 already holds the twist: 철갑 눈 (armour on the
  // armoured, data/omens.js omenArmor), and the health rules (하늘 안개, 떼 지은 밤, 풍년) come through enemyHp.
  const omen=omenFx(c,index), gale=omen?.speed ?? 1;
  // v3.2.0: a leader walks at its pace (leaderPace, the lifts and LEADER_PACE) and, while it lives, its wave's animals at ROAR.mult. The price assumes the leader
  // lives through the wave: a volley that kills it early finds the animals slower than priced, never faster. The last stand is not priced (it needs the health).
  const roar=groups.some(g=>ENEMIES[g.enemy].boss) ? ROAR.mult : 1;
  // 3.5.0 오소리: a badger file stops at its road's dig spot (guests.digSpot, on the board of the wave priced) and stands there `digTime` s, then
  // breaks out under the barn: digAt is the spot (Infinity for every other file) and breachAt the age at which it is gone from the road.
  // 3.8.0: on a 2부 board, the stage's dealt heads (liveBoard).
  const board=movingBoard(c) ? liveBoard(c,index) : c;
  const weight=new Map();   // 6.0.0 a horde's own health (sim/dust.js weighs its slots, not its group)
  if (c.v6) for (const slot of schedule) if (slot.horde) weight.set(slot.g,slot.hpScale);
  const files=groups.map((g,gi)=>{
    const a=ENEMIES[g.enemy], route=c.paths.get(g.path), tier=TIERS[tierOf(g.enemy,strengthOf(c.s))];
    // The armour of one body of this file, with its omen armour (a leader has none): `armor0` as it is, `armor1` in its plated variant.
    const wear=base=>base+(a.boss ? 0 : omenArmor(omen,g.enemy,base));
    // A hare's leaps and pauses average to about 1.2 times its pace (ENEMIES.hare.ability); the other animals walk at theirs.
    const hop=a.ability.leap ? (a.ability.air*a.ability.leap+(a.ability.interval-a.ability.air)*a.ability.rest)/a.ability.interval : 1;
    const speed=a.speed*hop*tier.speed*(tuning.speedMul?.[stage-1]??WAVE.speedMul)*DIFFICULTY[c.s.difficulty].speed;
    const pace=a.boss?speed*leaderPace(c,g.enemy,index):Math.min(THREAT.maxSpeed,speed*(mod==='rush'?THREAT.modRushSpeed:1)*gale*roar);
    const digAt=g.enemy==='badger' ? digSpot(board,g.path).d : Infinity;
    // 3.5.0 지렁이: the hit that cuts a whole one (sim/enemies.js wormCut, the plain worm of the wave priced).
    return {type:g.enemy,route,animal:a,flying:a.traits.includes('flying'),shadow:tier.trait==='shadow',
      slots:[],speed:pace,...(c.v6 && g.horde && {from:dustFrom(c,g,route)}),digAt,breachAt:digAt<Infinity ? digAt/pace+a.ability.digTime : Infinity,cut:g.enemy==='worm' ? wormCut(c,index,0,mod) : Infinity,
      armor0:wear(a.armor),armor1:wear(a.armor+PLATED.armor),
      hp:enemyHp(c,g.enemy,g.path,index,false,mod,weight.get(gi) ?? g.hpScale),eliteHp:enemyHp(c,g.enemy,g.path,index,true,mod,weight.get(gi) ?? g.hpScale)};
  });
  // Shared runner spacing applies across files at the same mouth. Physical burrows also
  // release at most one body per tick. An ordinary queue can pass a waiting runner queue.
  const roads=new Map();
  for (const slot of schedule.sort((a,b)=>a.at-b.at)) {
    let queues=roads.get(slot.path);
    if (!queues) roads.set(slot.path,queues=new Map());
    const runner=slot.enemy==='weasel' && !!groups[slot.g].minInterval;
    if (!queues.has(runner)) queues.set(runner,{slots:[],cursor:0,ready:0});
    queues.get(runner).slots.push(slot);
  }
  for (const [path,queues] of roads) {
    let mouth=0;
    for (;;) {
      let earliest=Infinity, next=null;
      for (const queue of queues.values()) {
        const slot=queue.slots[queue.cursor];
        if (!slot) continue;
        const tick=Math.max(mouth,queue.ready,Math.ceil(slot.at/DT-1e-9));
        if (tick<earliest) { earliest=tick; next=queue; }
      }
      if (!next) break;
      const slot=next.slots[next.cursor++];
      files[slot.g].slots.push({at:earliest*DT,elite:slot.elite,plated:slot.plated,j:slot.j});
      if (slot.enemy==='weasel') next.ready=earliest+Math.ceil((groups[slot.g].minInterval??0)/DT);
      mouth=earliest+Number(c.mouthIds.has(path));
    }
  }
  for (const file of files) file.anyElite=file.slots.some(slot=>slot.elite);
  return files.filter(g=>g.slots.length);
}

function passing(plot,reach,group) {
  const {route,animal,speed}=group;
  if (!speed) {
    const distance=Math.hypot(route.points[0][0]-plot.x,route.points[0][1]-plot.z);
    if (distance>reach+animal.size*(group.anyElite?WAVE.eliteSize:1)) return null;
    return {...group,enter:0,exit:group.slots.at(-1).at-group.slots[0].at+10};
  }
  let enter=Infinity, exit=-Infinity;
  for (const s of route.segments) {
    const dx=plot.x-s.x,dz=plot.z-s.z,along=dx*s.dx+dz*s.dz;
    const radius=reach+animal.size*(group.anyElite ? WAVE.eliteSize : 1);
    const half=Math.sqrt(radius**2-(dx*s.dz-dz*s.dx)**2);
    const lo=Math.max(0,along-half), hi=Math.min(s.end-s.start,along+half);
    if (hi>=lo) { enter=Math.min(enter,s.start+lo); exit=Math.max(exit,s.start+hi); }
  }
  if (group.from>0) enter=Math.max(enter,group.from);   // 6.0.0 a horde in its dust is not there to be hit (sim/dust.js)
  if (!(exit>enter) || enter>group.digAt) return null;
  // 3.5.0 오소리: a plot that reaches its dig spot meets it there until it breaks out (`digTime` s more); one that reaches the road only past the
  // spot never meets it (above).
  return {...group,enter:enter/speed,exit:exit<group.digAt ? exit/speed : group.breachAt};
}
// 3.5.0 (sim/guests.js): does this model hold a 고라니 (a slow, a wetting pulse, a toss or a coil's stun, a freeze)?
const holds=b=>!!(b.slow || b.wet || b.stun || b.freezeEvery);
// A 고라니 is priced in full where it is held: the candidate itself holds it, or a built tower that holds reaches it. A 청개구리 wears the colour of the
// last family that hit it, so the candidate lands in full on the share of the hits there that come from another family: 3.5.0 review, by the rates
// of the built towers that reach it (the candidate's own family and the candidate itself against the others; a fast sling beside a slow cannon
// mostly follows its own shots and lands at its share), not in full wherever any other family reaches it.
const heldAt=(c,e,b)=>holds(b) || c.s.towers.some(t=>{ const base=towerMemory(c,t).base; return holds(base) && dist2(t,e)<=base.range**2; });
function mixedAt(c,e,plot,family,b) {
  let own=b.rate, other=0;
  for (const t of c.s.towers) {
    if (t.plotId===plot.id) continue;
    const base=towerMemory(c,t).base;
    if (base.rate>0 && dist2(t,e)<=base.range**2) { if (t.type===family) own+=base.rate; else other+=base.rate; }
  }
  return other/(own+other);
}
// 3.5.0 review: what the guest terms above read of the board (expectedDps keys its rows by it when the wave holds a 고라니 or a 청개구리 file: a
// build, a sale, an upgrade or a branch moves no c.revision).
const boardSign=c=>c.s.towers.map(t=>t.id+':'+t.type+':'+t.level+(t.branch??'')+':'+t.stars+':'+t.range).join(',');
// 6.0.0: and the lenses, which share an animal (`crowd`, volley): one more or one less changes what the next one is worth.
const lensSign=c=>{ let sign=''; for (const t of c.s.towers) if (t.type==='mirror' && t.branch && towerMemory(c,t).base.crowd) sign+=t.id+':'+t.range+','; return sign; };
function bodiesAt(c,files,t,plot,b,mode,secondaryReach,family) {
  const bodies=[];
  for (const g of files) {
    for (const slot of g.slots) {
      const age=t-slot.at;
      if (age>g.exit || age>g.breachAt) continue;
      if (age<g.enter || bodies.length>=WAVE.fieldLimit) break;
      const elite=slot.elite, d=Math.min(age*g.speed,g.digAt);
      const e=sampleRoute(g.route,d,{});
      const distance=Math.sqrt(dist2(plot,e)), size=g.animal.size*(elite?WAVE.eliteSize:1);
      if (distance>secondaryReach+size) continue;
      const primary=distance<=b.range+size && distance>=b.minRange-size;
      // v3.1.6: a plated body has PLATED.hp times the health and PLATED.armor more armour; a blurred 그림자 body cannot be aimed at.
      // 3.5.0 쇠똥구리: its snowball is health on top (it takes every hit first), as big as the metres walked to here make it (sim/guests.js grow):
      // near the barn the card meets the big body.
      const ball=g.type==='dungBeetle' ? 1+Math.min(g.animal.ability.max,g.animal.ability.start+g.animal.ability.grow*d) : 1;
      const hp=(elite?g.eliteHp:g.hp)*(slot.plated?PLATED.hp:1)*ball, blurred=g.shadow && blurredAt(slot.j,age);
      const burrow=g.type==='mole' && t%(g.animal.ability.dig+g.animal.ability.peek)<g.animal.ability.dig;
      const glide=g.type==='glider' && age%g.animal.ability.interval>=g.animal.ability.interval-g.animal.ability.duration;
      Object.assign(e,{primary,hidden:burrow,blurred,type:g.type,elite,flying:g.flying || glide,size,hp,maxHp:hp,
        armor:slot.plated ? g.armor1 : g.armor0,distance,
        left:g.route.length-d,seconds:g.speed ? g.exit-g.enter : Infinity,speed:g.speed,age,group:g});
      if (g.type==='waterDeer') e.held=heldAt(c,e,b); else if (g.type==='treeFrog') e.mixed=mixedAt(c,e,plot,family,b);
      e.score=mode==='strong' ? -hp : mode==='close' ? distance : mode==='last' ? -e.left : e.left;
      bodies.push(e);
    }
  }
  if (mode==='crowd') crowdOrder(c,bodies,b);
  return bodies.sort((a,b)=>a.score-b.score);
}

// Expected HP removed, including crits and each body's remaining HP within this volley.
// Poison ticks use their own damage type and cannot crit or inherit a sting's prey multiplier.
function damage(c,b,e,amount,dot=false) {
  const type=dot?'poison':b.dtype, table=DAMAGE[type];
  const prey=dot ? 1 : preyMul(e,b.hunt,e.group.animal.boss);
  const rolling=e.group.animal.ability;
  const roll=e.type==='hedgehog' && e.age>=rolling.interval && e.age%rolling.interval<rolling.duration;
  // v3.1.7: the hedgehog king keeps a curl every curlEvery s (from the first one at that age); only lightning goes through it.
  const curled=e.type==='hedgeking' && type!=='elec' && e.age>=rolling.curlEvery && e.age%rolling.curlEvery<rolling.curl;
  // 3.5.0 the guests' share (sim/guests.js guardMul): a free 고라니 takes `guard`; a 청개구리 `take`, in full on the share of the hits from another
  // family (bodiesAt's flag and share).
  const guest=e.type==='waterDeer' ? (e.held ? 1 : rolling.guard) : e.type==='treeFrog' ? rolling.take+(1-rolling.take)*e.mixed : 1;
  // 3.6.0: and the endless forest's leader marks (sim/hunt.js markBonus), as the hit itself counts them.
  const soft=c.v6?.match, match=matchupOf(e,type,soft), share=softening(soft,match,prey)*(b.airShare!==undefined && e.flying ? b.airShare : 1);
  const raw=amount*match*share*prey*guest*(roll?table.rolling:1)*(curled?rolling.curlGuard:1)*(1+b.melt+
    (e.group.animal.boss?(c.special.bossHunter??0)*PERK_RULE.bossHunter+markBonus(c.s):0));
  const armor=e.armor*(1-b.armorPierce)*table.armor;
  // 3.5.0 지렁이: a direct hit of wormCut or more only cuts it in two (sim/enemies.js splitWorm): a tower that one-shots it needs 1+2+4
  // hits, a splash or a chain 3 volleys (split all, split all, the quarters), so such a hit takes that share of the worm.
  if (e.type==='worm' && !dot && Math.max(raw*table.floor,raw-armor)>=e.group.cut) return Math.min(e.hp,e.maxHp/(b.splash>0 || b.chains>1 || b.beam ? 3 : 7));
  const net=x=>Math.min(e.hp,Math.max(x*table.floor,x-armor));
  return dot ? net(raw) : (1-b.crit)*net(raw)+b.crit*net(raw*STATUS.critMul);
}
// A stationary nominal target at the shell centre is a special case of this same shard annulus.
// Integrate the arc that covers a body at each of four radii (uniform radius, uniform angle).
function shardChance(offset,radius,scatter) {
  if (!offset) return Math.max(0,Math.min(1,(radius/scatter-FLIGHT.shardMinR)/FLIGHT.shardSpread));
  let chance=0;
  for (let i=0;i<4;i++) {
    const r=scatter*(FLIGHT.shardMinR+(i+0.5)*FLIGHT.shardSpread/4);
    const cosine=(offset**2+r*r-radius**2)/(2*offset*r);
    chance+=Math.acos(Math.max(-1,Math.min(1,cosine)))/(4*Math.PI);
  }
  return chance;
}
function volley(c,plot,family,b,bodies) {
  const groundPulse=family==='fountain' && b.id!=='jet', trap=family==='trap';
  const inReach=bodies.filter(e=>e.primary && (b.air || !e.flying) && ((!e.hidden && !e.blurred) || trap || groundPulse));
  // 6.0.0 AIR_SHARE: such a tower shoots at a flyer only when nothing walks in its reach (combat.actTower).
  const walking=b.airShare ? inReach.filter(e=>!e.flying) : null, targets=walking?.length ? walking : inReach;
  const first=targets[0];
  if (!first) return 0;
  let sum=0;
  const area=b.splash>0 || family==='shroom' || b.beam || groundPulse;
  const deal=(e,amount,chance=1)=>{
    const removed=damage(c,b,e,amount*(e.hidden && area ? STATUS.hiddenAreaDamage : 1))*chance;
    sum+=removed; e.hp-=removed;
  };
  if (family==='cannon') {
    const flight=first.distance/FLIGHT.speed[b.id==='mortar'?'mortar':'chestnut'];
    const shell=c.v6?.match.shell;
    let met=0;
    for (const e of bodies) if (!e.flying || b.airShare) {
      // Ballistic shells land where the front animal stood at launch.
      const at=sampleRoute(e.group.route,Math.min(e.group.route.length,e.group.digAt,e.group.route.length-e.left+flight*e.speed),{});
      const offset=Math.sqrt(dist2(at,first));
      if (offset<=b.splash+e.size) deal(e,shell && met++>=shell.full ? b.dmg*shell.rest : b.dmg);
      if (b.burst && e.hp>0) {
        const chance=shardChance(offset,b.burst.splash+e.size,b.splash);
        for (let i=0;i<b.burst.count;i++) deal(e,b.burst.dmg,chance);
      }
      if (c.special.shrapnel && e.hp>0) {
        const chance=shardChance(offset,stat(c,family,'splash',FLIGHT.shrapnelSplash)+e.size,b.splash);
        for (let i=0;i<PERK_RULE.shards+c.special.shrapnel-1;i++) deal(e,b.dmg*PERK_RULE.shardDmg,chance);
      }
    }
  } else if (b.airBurst) {
    // 3.4.0 the dandelion: the puff flies to the first flyer in reach (sky first, combat.actTower), else the first animal, and bursts
    // there over every body around it, flyers and ground alike (combat.areaHit). A seednet's grounding is not priced.
    const at=targets.find(e=>e.flying) ?? first;
    for (const e of bodies) if (dist2(e,at)<=(b.splash+e.size)**2) deal(e,b.dmg);
  } else if (family==='shroom') {
    const reachable=bodies.filter(e=>e.type!=='glider' || !e.flying);
    let e=first;
    const used=new Set();
    for (let i=0;e && i<b.chains;i++) {
      used.add(e);
      const amount=b.dmg*STATUS.chainFalloff**i;
      if (b.splash) {
        for (const other of reachable) if (dist2(e,other)<=(b.splash+other.size)**2) deal(other,amount);
      } else deal(e,amount);
      let next=null, nearest=Infinity;
      for (const other of reachable) if (!used.has(other) && other.hp>0) {
        const d=dist2(e,other);
        if (d<nearest && d<=(b.jump+other.size)**2) { nearest=d; next=other; }
      }
      e=next;
    }
  } else if (b.beam) {
    // 6.0.0 `crowd`: the lenses that already reach the first animal take the full shares, the one asked about gets the next.
    const ahead=b.crowd ? c.s.towers.reduce((n,t)=>n+(t.branch && t.plotId!==plot.id && towerMemory(c,t).base.crowd && dist2(t,first)<=t.range**2 ? 1 : 0),0) : 0, crowd=b.crowd ? b.crowd[Math.min(ahead,b.crowd.length-1)] : 1;
    const beams=[first,...bodies.filter(e=>e!==first && e.primary)].slice(0,b.beam.beams);
    for (const e of beams) {
      const cold=damage(c,b,e,b.dmg/4*crowd);
      const lock=Math.min(e.seconds,e.hp/Math.max(0.001,cold*b.rate));
      // The first tick is cold. A long lock spends half the ramp at partial heat.
      const ramp=b.beam.rampTime, time=Math.max(0,lock-1/b.rate);
      const heat=time<=ramp ? time/(2*ramp) : 1-ramp/(2*time);
      deal(e,b.dmg/4*(1+heat*(b.beam.mult-1))*crowd);
    }
  } else if (b.bees) {
    const n=b.id==='queen'?Math.min(b.bees,targets.length):1;
    for (let i=0;i<n;i++) {
      const e=targets[i], stings=Math.ceil((b.bees-i)/n);
      for (let j=0;j<stings;j++) deal(e,b.dmg);
      if (e.hp<=0) continue;
      const volleys=Math.max(1,Math.min(e.seconds*b.rate,e.maxHp/Math.max(1,e.maxHp-e.hp)));
      const stacks=Math.min(b.poisonMax,stings*(1+volleys)/2);
      sum+=damage(c,b,e,b.poison*stacks/b.rate,true);
    }
  } else if (family==='scarecrow') {
    // 3.4.0 the rattle (combat.js): every visible body in reach takes it, flyers too.
    for (const e of targets) deal(e,b.dmg);
  } else if (groundPulse || b.pop) {
    const victims=groundPulse?targets:bodies;
    for (const e of victims) if ((!e.flying || b.airShare) && (groundPulse || dist2(e,first)<=(b.pop+e.size)**2)) deal(e,b.dmg);
  } else if (b.pierce>1) {
    deal(first,b.dmg);
    const dx=(first.x-plot.x)/(first.distance||1),dz=(first.z-plot.z)/(first.distance||1);
    const pierced=[];
    for (const e of bodies) if (!e.flying && e!==first) {
      const x=e.x-plot.x,z=e.z-plot.z,along=x*dx+z*dz;
      const nearest=Math.min(b.range,Math.max(0,along));
      if ((x-nearest*dx)**2+(z-nearest*dz)**2<=(e.size+0.2)**2) pierced.push({e,along});
    }
    pierced.sort((a,b)=>a.along-b.along);
    for (const {e} of pierced.slice(0,b.pierce-1)) deal(e,b.dmg);
  } else {
    let e=first;
    for (let i=0;e && i<b.shots;i++) {
      deal(e,b.dmg);
      if (e.hp<=0) e=targets.find(other=>other.hp>0 && dist2(other,e)<=(FLIGHT.retarget+other.size)**2);
    }
  }
  const extra=family==='sling' ? 1+c.doubleShot : trap ? 1/(1-c.doubleShot) : 1;
  return sum*Math.min(b.rate,1/DT)*extra;
}
function forecast(c,plot,family,b,groups,mode) {
  // The primary must be in reach. Arcs and shell fragments can continue into the next file outside it.
  const shardRadius=Math.max(b.burst?.splash??0,c.special.shrapnel && family==='cannon' ? stat(c,family,'splash',FLIGHT.shrapnelSplash) : 0);
  const scatter=shardRadius ? (FLIGHT.shardMinR+FLIGHT.shardSpread)*b.splash+shardRadius : 0;
  const secondaryReach=b.range+Math.max(b.splash,b.pop,scatter,(b.chains-1)*b.jump,b.pierce>1?0.2:0);
  const files=groups.map(g=>passing(plot,secondaryReach,g)).filter(Boolean);
  const windows=[];
  for (const g of files) {
    let window=null;
    for (const {at} of g.slots) {
      const lo=at+g.enter, hi=at+g.exit;
      if (window && lo<=window[1]) window[1]=hi;
      else windows.push(window=[lo,hi]);
    }
  }
  windows.sort((a,b)=>a[0]-b[0]);
  const merged=[];
  for (const w of windows) {
    const last=merged.at(-1);
    if (last && w[0]<=last[1]) last[1]=Math.max(last[1],w[1]); else merged.push(w);
  }
  const span=merged.reduce((s,[lo,hi])=>s+hi-lo,0);
  if (!span) return 0;
  let sum=0, active=0, index=0, offset=0;
  for (let i=0;i<samples;i++) {
    const at=span*(i+0.5)/samples;
    while (index+1<merged.length && at-offset>merged[index][1]-merged[index][0]) {
      offset+=merged[index][1]-merged[index][0]; index++;
    }
    const bodies=bodiesAt(c,files,merged[index][0]+at-offset,plot,b,mode,secondaryReach,family);
    // A card cannot help while only flyers or buried animals pass its plot. Their time
    // counts in the forecast.
    if (bodies.some(e=>e.primary)) { sum+=volley(c,plot,family,b,bodies); active++; }
  }
  return active ? Math.round(sum/active*10)/10 : 0;
}

export function expectedDps(c,plot,family,b,variant='build',base=null,mode=c.v6 ? defaultAim(c,family) : TOWERS[family].target) {
  if (!plot || !b.rate) return 0;
  const w=c.s.wave, index=w.next??w.latest, next=w.next!=null;
  if (!index || !c.data.WAVES) return 0;
  let cache=c.damageForecast;
  if (cache?.wave!==w || cache.index!==index || cache.rev!==c.revision || cache.next!==next || cache.difficulty!==c.s.difficulty) {
    const groups=traffic(c,index,next?w.nextMod:w.mod,next?w.nextSurge:w.surge,next?w.nextChampions??[]:c.currentChampions??[]);
    cache=c.damageForecast={wave:w,index,rev:c.revision,next,difficulty:c.s.difficulty,rows:new Map(),groups,
      board:groups.some(g=>g.type==='waterDeer' || g.type==='treeFrog') ? boardSign(c) : c.v6 ? lensSign(c) : null,guests:groups.some(g=>g.type==='waterDeer' || g.type==='treeFrog')};
  }
  if (cache.board!==null) { const sign=cache.guests ? boardSign(c) : lensSign(c); if (sign!==cache.board) { cache.board=sign; cache.rows=new Map(); } }
  const key=plot.id+'/'+family+'/'+variant, row=cache.rows.get(key);
  if (row && row.base===base && row.mode===mode) return row.value;
  // v3.1.8 밤: the stage's night cuts every sight line but a trap's laying reach, so the advice prices the shorter range.
  const night=family==='trap' ? 1 : omenFx(c,index)?.range ?? 1;
  const value=forecast(c,plot,family,night<1 ? {...b,range:b.range*night} : b,cache.groups,mode);
  cache.rows.set(key,{base,mode,value});
  return value;
}
