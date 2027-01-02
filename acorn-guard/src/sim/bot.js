import { MAP } from '../data/map.js';
import { garrisons } from '../data/garrisons.js';
import { PERKS } from '../data/perks.js';
import { TOWERS, levelCost } from '../data/towers.js';
import { HERO, HONEY, FEVER, SKILL_CHAPTER, TOAD } from '../data/constants.js';
import { navigator } from './bot-nav.js';
import { routes, sampleRoute, toadHome } from './world.js';
import { ENEMIES } from '../data/enemies.js';
import { keystoneFits } from './perks.js';
import { RESTING } from '../data/endless-forest.js';
import { rulesOf, strengthOf } from '../data/campaigns.js';
import { SPRING_GARRISONS } from '../data/spring/garrisons.js';
import { dealOf, boardOfPaths } from '../data/spring/layout.js';
import { GEAR, gearAt } from '../data/gear.js';

const shippedCards = new Map(PERKS.map(p=>[p.id,p]));
// A fitting keystone outranks every other card's score (the best of those is bossHunter's 12 plus a point or two).
const KEYSTONE_SCORE = 20;
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const pad = p => ({ x:p.padX, z:p.padZ, radius:0.45, key:p.id });
// v2.1.1: on a nearTowers sim (the game) pads no longer count; stand inside the plot's ring on the pad side,
// 1.55 m out (a tower blocks within 1.35, the ring ends at 1.75), where the ground is open for every plot. The
// grid keeps 1.5 m clear of towers and snaps to 0.5 m cells, so the last step there is walked straight (direct).
const BESIDE = 1.55;
const beside = p => {
  const dx=p.padX-p.x, dz=p.padZ-p.z, d=Math.hypot(dx,dz);
  return { x:p.x+dx/d*BESIDE, z:p.z+dz/d*BESIDE, radius:0.18, key:p.id, direct:true };
};
// Honey: drop it on a boss in reach, or on a crowd pressing the barn (remaining road <= barnReach).
const barnReach = 16;

export function createBot(sim, {skill='good',seed=sim.state.run.seed,shuffle=false,ban=null,sites=null}={}) {
  const map=sim.map ?? MAP;
  // 6.0.0: the cards, the seats and the prices of the run's own rules (data/v6).
  const cards=sim.cards ?? shippedCards, planned6=sim.v6?.curve.garrisons ?? garrisons, costOf=sim.priceOf ?? levelCost;
  const paths=routes(map);
  const remaining=e=>(paths.get(e.pathId)?.length ?? 100)-e.d;
  const s=sim.state, nav=navigator(s,map,sim), plots=new Map(s.plots.map(p=>[p.id,p]));
  const good=skill==='good', lazy=skill==='lazy';
  let rng=2166136261;
  for (const c of String(seed)) rng=Math.imul(rng^c.charCodeAt(0),16777619);
  function random() {
    rng=(Math.imul(rng,1664525)+1013904223)>>>0;
    return rng/4294967296;
  }
  let decision=0, replan=0, path=[], goal=null, lock=null, gen=-1, prior='';
  let anchor=null, stalled=0, moving=false, bypass=null, bypassTime=0;
  let damageSamples=[];
  const toadSpot={x:0,z:0,yaw:0};
  let lastRetries=s.run.retries, retryWave=null, lastWave=s.wave.latest;
  // 3.8.0 봄숲: 2부 plans by the dealt board (SPRING_GARRISONS of its order), each stage's orders on sites that exist and do not rest there.
  // 4.0.0: what rests now is the live board's (a burrow move changes it mid-stage: layout.js boardOfPaths of the open heads).
  const spring=!!rulesOf(s).deal, built=rulesOf(s).built;
  const dealt=st=>dealOf(s.run.seed,st), resting=id=>spring ? s.chapter<=built && boardOfPaths(s.run.seed,s.chapter,s.openPaths).resting.includes(id) : RESTING.includes(id);
  const stageOrders=spring ? Array.from({length:built},(_,i)=>(SPRING_GARRISONS[dealt(1).order][i+1] ?? []).filter(([id])=>!dealt(i+1).resting.includes(id))) :
    planned6.map(({orders})=>orders);
  const buildOrders=stageOrders.map(orders=>orders.filter(([id])=>plots.has(id)));
  // The stage heuristics read the stage's strength (1부: the stage), the build orders and the skills the stage number.
  const strength=()=>strengthOf(s);
  // v2: the upgrade merit reads the roads (sim towerNeeds) from chapter 3. Probe controls: `shuffle`
  // builds, from chapter 3, the attacking tower that fits the plot's roads worst (buildOptions fit);
  // `ban` never builds one family and takes its nearest stand-in instead.
  const adapt=good?1:lazy?0:0.5;
  const standIn={sling:'hive',cannon:'shroom',hive:'sling',shroom:'cannon',mirror:'hive',trap:'sling'};
  const F=family=>{
    if (family!==ban) return family;
    const want=standIn[ban];
    return s.unlocked.includes(want) ? want : ['sling','cannon','hive','shroom'].find(f=>f!==ban && s.unlocked.includes(f));
  };
  const canBuild=option=>option?.covers && !option.locked;
  // Probe control `sites:'worst'` (3.0.12): the same towers in the same order, but each planned seat goes to the legal site
  // that covers the least road, one that touches no merge before one that does. Seats are handed out once and kept. A scan that
  // found no legal site is remembered with what decides legality (free sites, stage, reload, the perks and buff that set a tower's
  // reach) and not repeated until one of them changes.
  const seats=new Map(), missed=new Map();
  const legality=()=>[s.gen,s.chapter,s.buffs.range,s.perks.owned.map(o=>o.id+':'+o.stacks).join(),
    s.plots.filter(p=>p.open && !p.towerId).map(p=>p.id).join()].join('/');
  function seatFor(id,planned) {
    if (sites!=='worst') return id;
    if (seats.has(id)) return seats.get(id);
    const family=F(planned), key=id+'/'+family;
    if (missed.has(key) && missed.get(key)===legality()) return id;
    const taken=new Set(seats.values());
    let best=null, least=Infinity;
    for (const p of s.plots) {
      if (!p.open || p.towerId || taken.has(p.id)) continue;
      const option=sim.buildOptions(p.id).find(o=>o.family===family);
      if (!canBuild(option)) continue;
      // 3.4.0: a site of the endless forest that rests in some layout (RESTING) comes after every site covered in all of them.
      const cover=(resting(p.id)?1e6:0)+(option.placement.shared.length?1000:0)+option.placement.unique;
      if (cover<least) { best=p.id; least=cover; }
    }
    if (best) seats.set(id,best); else missed.set(key,legality());
    return best ?? id;
  }
  function pick(id,planned) {
    if (!shuffle || s.chapter<3) return F(planned);
    let worst=null;
    for (const o of sim.buildOptions(id)) if (canBuild(o) && o.kind==='attack' &&
      (!worst || o.fit<worst.fit)) worst=o;
    return worst?.family ?? F(planned);
  }
  function walkSpeed() {
    const perk=s.perks.owned.find(o=>o.id==='speed')?.stacks??0;
    // 4.0.0 바람개비: the hero's walk as sim/towers.js moveHero reads it (gearAt asks only s and forestK).
    return HERO.speed*(1+0.1*perk)*(s.fever?.t?FEVER.speed:1)*(gearAt({s,forestK:sim.forestK}).pinwheel?GEAR.pinwheel.walk/HERO.speed:1);
  }
  function choosePerk() {
    const offer=s.perks.offer;
    let best=-Infinity, index=0;
    const saving=strength()<=3;
    const priority={ bossHunter:12, chainPop:11, allRange:9, blessing:9, goldenAcorn:saving?10:2,
      heroDmg:strength()<3?8:3, shrapnel:8, crit:8, allDmg:7, goldChance:saving?6:2, discount:saving?6:3,
      plague:7, doubleShot:7, cheer:6, waveBonus:5, magnet:5, wetShock:8, mark:7 };
    if (!lazy && s.perks.rerolls>0) {
      const fitsPlan=card=>{
        if (cards.get(card.id)?.keystone) return keystoneFits(s.towers,cards.get(card.id));
        const tags=cards.get(card.id)?.tags??[];
        if (!tags.length) return (priority[card.id]??0)>=6;
        return tags.every(family=>s.towers.some(t=>t.type===family) ||
          (buildOrders[s.chapter-1] ?? []).some(([,planned])=>planned===family));
      };
      const reroll=good ? !offer.cards.some(fitsPlan) :
        offer.cards.length===3 && offer.cards.every(card=>card.rarity==='common');
      if (reroll) { sim.cmd({type:'reroll',offerId:offer.id}); return; }
    }
    offer.cards.forEach((card,i)=>{
      let score=priority[card.id] ?? 4;
      for (const tag of cards.get(card.id)?.tags ?? []) score+=s.towers.some(t=>t.type===tag)?1:-4;
      score+=random()*(good?1:lazy?15:6);
      // 3.2.0 keystone (결단) cards: take one when its family is one of the two this board has put the most acorns into, else skip it
      // (a skipped keystone is only taken when the whole offer is keystones). The bot's random() above is still drawn, so its stream is unchanged.
      if (cards.get(card.id)?.keystone) score=keystoneFits(s.towers,cards.get(card.id)) ? KEYSTONE_SCORE : -100;
      if (score>best) { best=score; index=i; }
    });
    sim.cmd({type:'pickPerk',offerId:offer.id,index});
  }
  function planBranch(t) {
    const seat=stageOrders.flat().find(([id,type])=>t.plotId===id && t.type===type);
    const smart=seat?.[2] ?? 'A';
    if (seat && (!lazy || strength()===1)) return smart;
    // Third round: like a player, take the branch card the game marks 추천 when it marks one.
    const choice=sim.towerInfo?.(t.id)?.branchChoice;
    const advised=choice?.find(b=>b.recommended)?.key ?? smart;
    return random()<(good?0:lazy?0.45:0.2) ? (advised==='A'?'B':'A') : advised;
  }
  function nextJob() {
    if (lock) {
      const p=plots.get(lock.id), t=s.towers.find(o=>o.id===p?.towerId);
      if (lock.sell) {
        if (p?.open && t && sim.towerInfo(t.id)?.idle) return lock;
      } else if (lock.star!==undefined) {
        // v2.2: a star job holds while that star is still the next one and the acorns for it are still there.
        if (p?.open && t?.level===5 && (t.starUps?.length ?? 0)===lock.star && sim.towerInfo(t.id).starDue<=s.money) return lock;
      } else if (p?.open && (lock.family?!t:t?.level===lock.level) && (lock.family || s.money>0)) return lock;
      lock=null;
    }
    const queue=[...(buildOrders[s.chapter-1] ?? []),...buildOrders.slice(0,s.chapter-1).flat()];
    for (const [seat,planned] of queue) {
      const id=seatFor(seat,planned), p=plots.get(id);
      if (!p?.open || p.towerId) continue;
      const family=pick(id,planned);
      const option=sim.buildOptions(id).find(o=>o.family===family);
      if (!canBuild(option)) continue;
      // Save for this placement while coins are still on the ground.
      return option.affordable ? lock={id,family} : lock=idleSale();
    }
    if (lazy && !retryWave && random()<0.55) return null;
    const guards=s.towers;
    // Lane pressure (sim towerNeeds): grow the towers of the roads with the most threat still to come.
    const needs=adapt && strength()>=3 ? sim.towerNeeds?.() ?? {} : {}, top=Math.max(1e-9,...Object.values(needs));
    // One panel read per tower for this decision (the star check and the upgrade loop share them).
    const infos=new Map(), infoOf=t=>{ if (!infos.has(t.id)) infos.set(t.id,sim.towerInfo(t.id)); return infos.get(t.id); };
    // v2.2 star upgrades: acorns beyond what the plan's next upgrade needs buy a star first.
    const defendOpening=lazy && strength()===1 && guards.some(t=>t.level<4);
    const star=(!lazy || s.money>6000) && starJob(needs,top,infoOf);
    if (star) return lock=star;
    let best=null, score=-Infinity;
    for (const t of s.towers) {
      if (t.level>=5) continue;
      const info=infoOf(t), p=plots.get(t.plotId);
      const reserve=lazy && !defendOpening && t.level>=3 && !retryWave?125:0;
      if (info.nextCost-p.paid+reserve>s.money) continue;
      const merit=upgradeMerit(t,info,p,needs,top);
      if (merit>score) { best={id:p.id,level:t.level}; score=merit; }
    }
    return lock=best ?? idleSale();
  }
  // 3.4.0 쉬는 초소: short of acorns for the plan's next buy, the bot takes back a tower that reaches no open road of the endless forest (it
  // sells for every acorn it took). Only a tower on a resting site can be idle, so elsewhere no panel is read (3.8.0: on a 2부 board, the stage's).
  function idleSale() {
    for (const t of s.towers) if (resting(t.plotId) && sim.towerInfo(t.id)?.idle) return {id:t.plotId,sell:true};
    return null;
  }
  function upgradeMerit(t,info,p,needs,top) {
    let merit=2*Math.log1p(t.dmgDealt)+t.level;
    const st=strength();
    if (t.plotId[0]==='W' && t.type==='hive' && st===3) merit+=13;
    if (t.plotId==='W1' && t.type==='hive' && st>=3 && t.level<4) merit+=10;
    if (t.type==='shroom' && st===4 || t.type==='mirror') merit+=17;
    if (st>=6 && t.type==='hive') merit+=8;
    if (st>=7 && t.type==='mirror') merit+=10;
    if (st>=8 && t.branchId==='lens') merit+=8;
    merit+=p.paid/info.nextCost*10 - distance(s.hero,p)/24 + (good?14:6)*adapt*(needs[t.id]??0)/top;
    if (!good) merit-=3*t.level+distance(s.hero,p)/12;
    return merit;
  }
  // v2.2 star upgrades: the plan's next upgrade (the best merit below Lv5, affordable or not) keeps its acorns; what the
  // wallet holds beyond them buys the next star of a Lv5 attacker, picked by damage dealt and the road's need, lower stars
  // first. The lazy profile checks for purchases less often.
  function starJob(needs,top,infoOf) {
    // Without a Lv5 attacker there is nothing to look at.
    if (!s.towers.some(t=>t.level===5)) return null;
    let reserve=0, plan=-Infinity, every=0;
    for (const t of s.towers) {
      if (t.level>=5) continue;
      const info=infoOf(t), p=plots.get(t.plotId), merit=upgradeMerit(t,info,p,needs,top);
      if (merit>plan) { plan=merit; reserve=Math.max(0,info.nextCost-p.paid); }
      // 3.8.0 봄숲: a 2부 stage opens on a gift of thousands, which 1부's purses never held, so the stars wait until every tower is Lv5 (the good
      // bot put stage 2's gift into four sling stars in wave 1 and lost the stage with its cannon and hive at Lv2).
      if (spring) { every+=Math.max(0,info.nextCost-p.paid); for (let l=t.level+2;l<=5;l++) every+=costOf(t.type,l,t.id); }
    }
    if (spring) reserve=every;
    let best=null, score=-Infinity;
    for (const t of s.towers) {
      if (t.level<5) continue;
      const info=infoOf(t), p=plots.get(t.plotId);
      if (!info.starCost || !(info.dps>0) || info.starDue+reserve>s.money) continue;
      const merit=2*Math.log1p(t.dmgDealt) + (good?14:6)*adapt*(needs[t.id]??0)/top - 2*info.starLevel - distance(s.hero,p)/24;
      if (merit>score) { best={id:p.id,level:5,star:info.starLevel}; score=merit; }
    }
    return best;
  }
  function coins() {
    const piles=new Map();
    const speed=walkSpeed();
    for (const q of s.coins) {
      if (q.state==='magnet') continue;
      const key=Math.floor(q.x/3)+','+Math.floor(q.z/3);
      let p=piles.get(key);
      if (!p) { p={x:0,z:0,value:0,key}; piles.set(key,p); }
      p.x+=q.x*q.value; p.z+=q.z*q.value; p.value+=q.value;
    }
    // The expert sweeps acorns early on and keeps to the roads once the sky lanes open.
    let score=lazy?3:good?(s.chapter>=3 ? 1.5 : 0.65):1.5, best=null;
    for (const p of piles.values()) {
      p.x/=p.value; p.z/=p.value;
      const rate=p.value/(1+distance(s.hero,p)/speed);
      if (rate>score) { score=rate; best=p; }
    }
    return best;
  }
  function defend(e) {
    let target={ x:e.x, z:e.z, radius:1.4, key:'enemy'+e.id }, best=-Infinity;
    for (const t of s.towers) {
      const d=distance(t,e);
      if (!canAttack(t,e) || d>t.range+e.size || d>s.hero.auraR+4) continue;
      const score=t.level-d*0.25;
      if (score>best) {
        best=score;
        const f=Math.min(0.65,3/Math.max(d,0.1));
        target={x:e.x+(t.x-e.x)*f,z:e.z+(t.z-e.z)*f,radius:1,key:'cheer'+t.id};
      }
    }
    return target;
  }
  // 3.4.0: any family that aims at the sky (TOWERS[].air) reaches a flyer, so the dandelion and the scarecrow count without a list to
  // keep (the old seven give the same answer as the old ['sling','hive','mirror']).
  function canAttack(t,e) {
    return (!e.flying || TOWERS[t.type].air) && !t.disabled && !t.stunned;
  }
  function holdLane(e) {
    // A casual player usually cheers a station on the threatened lane.
    // The expert ranges ahead of the towers to intercept individual runners.
    let best=null, nearest=Infinity;
    for (const t of s.towers) {
      if (!canAttack(t,e)) continue;
      const d=distance(t,e);
      if (d<nearest) { nearest=d; best=t; }
    }
    if (!best) return defend(e);
    const dx=e.x-best.x,dz=e.z-best.z,scale=2/Math.max(0.01,nearest);
    return {x:best.x+dx*scale,z:best.z+dz*scale,radius:0.6,key:'guard'+best.id};
  }
  function safeOverlap() {
    const oldest=damageSamples[0], span=s.t-oldest.t;
    if (span<2 || s.wave.nextIn<=1 || s.wave.preview.some(p=>p.traits.includes('boss'))) return false;
    let hp=0;
    for (const e of s.enemies) {
      if (e.boss || remaining(e)<=25 || distance(e,s.barn)<=25 || (e.hidden && !e.revealed)) return false;
      const covered=distance(s.hero,e)<=HERO.range+e.size || s.towers.some(t=>canAttack(t,e) && distance(t,e)<=t.range+e.size);
      if (!covered) return false;
      hp+=e.hp;
    }
    // Effective damage over recent play includes travel, reloads and missed shots.
    // Reserve half the observed throughput plus a second of projectile flight.
    const dps=(s.stats.dmgDealt-oldest.damage)/span;
    return hp < 0.5*dps*(s.wave.nextIn-1);
  }
  function honey(boss) {
    if (s.hero.honeyCd>0 || (s.phase!=='wave' && s.phase!=='countdown')) return;
    if (boss && distance(s.hero,boss)<=HONEY.reach+boss.size) { sim.cmd({type:'honey',targetId:boss.id}); return; }
    let pressing=0, crowd=0;
    for (const e of s.enemies) {
      if (e.type==='toad' || distance(s.hero,e)>HONEY.reach+e.size) continue;
      crowd++;
      if (remaining(e)<=barnReach) pressing++;
    }
    if (pressing>=4 || (!lazy && crowd>=(good?5:6))) sim.cmd({type:'honey'});
  }
  function decide() {
    if (good) {
      damageSamples.push({t:s.t,damage:s.stats.dmgDealt});
      while (damageSamples.length>1 && damageSamples[1].t<s.t-5) damageSamples.shift();
    }
    let boss=null;
    for (const e of s.enemies) if (e.boss && !e.decoy && (!boss || remaining(e)<remaining(boss))) boss=e;
    // 3.6.0 불 통나무: the sim aims the throw itself (s.hero.logPreview, combat.js logTarget), so a bot presses when the aim is a leader or a file
    // of at least three (the lazy bot five) walking animals. The horn sounds by itself, so the bots no longer press it.
    const aim=s.chapter>=SKILL_CHAPTER.ult && s.hero.ultReady ? s.hero.logPreview : null;
    if (aim && (aim.boss || aim.count>=(lazy?5:3))) sim.cmd({type:'ult'});
    honey(boss);
    let threat=null;
    for (const e of s.enemies) if (e.type!=='toad' && (!threat || remaining(e)<remaining(threat))) threat=e;
    const bossWave=s.mode==='endless' && s.wave.running.some(w=>w.boss);
    const prepared=s.phase==='build' ? (!s.plots.some(p=>p.chapter===s.chapter) || s.towers.some(t=>plots.get(t.plotId)?.chapter===s.chapter))
      : good || s.wave.nextIn<=5;
    // 6.0.0 a retried wave that waits for the call (sim.retryWaits) never comes by itself.
    if (sim.retryWaits && s.wave.canCall) sim.cmd({type:'callWave'});
    if (s.wave.canCall && !lazy && !boss && !bossWave && prepared &&
        !(s.phase==='build' && s.wave.preview.some(p=>p.traits.includes('hidden')) &&
          !s.towers.some(t=>t.type==='trap')) &&
        // The expert overlaps waves only while the barn is healthy and the roads are few.
        (!s.enemies.length || (good && s.chapter<=2 && s.barn.hp>=70 && safeOverlap()))) {
      sim.cmd({type:'callWave'});
    }
    if (good && s.chapter>=5 && threat && remaining(threat)<15 && (!boss || remaining(boss)>30))
      return defend(threat);
    if (boss) {
      if (retryWave && threat && threat!==boss && remaining(threat)<22 && remaining(boss)>remaining(threat)+8) {
        return defend(threat);
      }
      if (threat && threat!==boss && remaining(threat)<10 && remaining(boss)>25 && s.barn.hp<=35) {
        return defend(threat);
      }
      let best=null, nearest=Infinity;
      for (const t of s.towers) {
        const d=distance(s.hero,t);
        if (distance(t,boss)<t.range+5 && (t.disabled || t.stunned) && d<nearest &&
            Math.max(0,d-2)/walkSpeed()+(t.disabled?0.3:0)<Math.max(t.disabled,t.stunned)) { best=t; nearest=d; }
      }
      if (best) return {x:best.x,z:best.z,radius:2,key:'wake'+best.id};
      return defend(boss);
    }
    // After a failed defense, intercept escapees on that wave before leaving
    // the lane for crates. Construction is still possible between threats.
    if (retryWave && s.wave.latest>=retryWave && threat && (remaining(threat)<24 || threat.hidden && !threat.revealed))
      return defend(threat);
    // Finish the arming/payment dwell before making a detour for a crate.
    const working=lock && s.hero.padPlotId===lock.id;
    for (const q of working?[]:s.crates) {
      const route=nav.route(s.hero,q);
      let length=0, prev=s.hero;
      for (const p of route) { length+=distance(prev,p); prev=p; }
      if (route.length && distance(prev,q)<1.25 && length/walkSpeed()+0.3<q.ttl) return {...q,radius:0.75,key:'crate'+q.id};
    }
    // 3.6.0 겨울 황금 두꺼비: a slick toad is the hero's to catch (no tower touches it). Run to its road 2 m ahead of it when the hero gets there before
    // the toad turns home (world.toadHome, before the trunk; the lazy bot only when that run is 15 m or less); it leaps forward, into the hero's arms.
    for (const e of s.enemies) {
      if (!e.slick || e.hp<=0) continue;
      const road=paths.get(e.pathId);
      if (!road) continue;
      const home=toadHome(paths,road,s.openPaths,TOAD.homeGap);
      const spot=sampleRoute(road,Math.min(home,e.d+2),toadSpot), route=nav.route(s.hero,spot);
      let length=0, prev=s.hero;
      for (const p of route) { length+=distance(prev,p); prev=p; }
      if (route.length && (!lazy || length<=15) && length/walkSpeed()+0.3<(home-e.d)/ENEMIES.toad.speed)
        return {x:spot.x,z:spot.z,radius:0.9,key:'toad'+e.id};
    }
    const job=nextJob();
    if (job) {
      const p=plots.get(job.id);
      if (s.hero.padPlotId===p.id && (sim.nearTowers || distance(s.hero,{x:p.padX,z:p.padZ})<=0.85)) {
        if (job.sell) sim.cmd({type:'sell',plotId:p.id});
        else if (job.family) sim.cmd({type:'build',plotId:p.id,family:job.family});
        else {
          const t=s.towers.find(o=>o.id===p.towerId);
          if (t?.level===3 && !t.branch) sim.cmd({type:'branch',plotId:p.id,branch:planBranch(t)});
          // Manual upgrades (the game's setting): press the button once the level is affordable.
          else if (sim.manualUpgrade) sim.cmd({type:'upgrade',plotId:p.id});
        }
      }
    }
    // 3.8.0 봄숲 아기 다람쥐: after this tick's build or upgrade, run to a waiting squirrel when the hero gets there before it walks home (the lazy bot
    // only when that run is 15 m or less); the job waits (its lock holds) until the squirrel is home.
    const ev=s.event;
    if (ev) {
      const route=nav.route(s.hero,ev);
      let length=0, prev=s.hero;
      for (const p of route) { length+=distance(prev,p); prev=p; }
      if (route.length && distance(prev,ev)<1.25 && (!lazy || length<=15) && length/walkSpeed()+0.3<ev.until)
        return {x:ev.x,z:ev.z,radius:0.9,key:'squirrel'+ev.wave};
    }
    if (job) { const p=plots.get(job.id); return sim.nearTowers ? beside(p) : pad(p); }
    if (s.chapter>=5 && s.barn.hp<65) {
      const bird=s.enemies.find(e=>e.flying && e.elite && !e.boss);
      if (bird) return defend(bird);
    }
    // Meet the opening mice while saving for the next station.
    if (s.wave.latest===1 && threat) return defend(threat);
    if (!good && !retryWave && random()<(lazy?0.19:0.035)) {
      const available=s.plots.filter(p=>p.open);
      if (available.length) {
        const p=available[Math.floor(random()*available.length)];
        return {x:p.padX+1,z:p.padZ+1,key:'wander'+p.id};
      }
    }
    const pile=coins();
    if (pile && !(threat && remaining(threat)<9 && distance(s.hero,pile)>8)) return {...pile,radius:1};
    // v2.1: with four busy roads the expert holds its lane (and keeps gathering) like everyone else;
    // chasing each leader across the map cost it a third of chapter 5's acorns.
    if (threat) return holdLane(threat);
    const p=plots.get(sim.recommendPlotId());
    // Stay off idle pads to keep the wallet available for the next planned purchase.
    return p?{x:p.padX+1.6,z:p.padZ+0.5,key:'idle'+p.id,radius:0.5}:null;
  }
  function tick(dt) {
    if (!Number.isFinite(dt) || dt<=0) return;
    if (gen!==s.gen || prior!==s.chapter) {
      retryWave=s.run.retries>lastRetries?Math.max(lastWave,s.wave.next??0):null;
      lastRetries=s.run.retries;
      gen=s.gen; prior=s.chapter; decision=replan=stalled=0; path=[]; goal=lock=anchor=bypass=null; moving=false; damageSamples=[];
    }
    lastWave=s.wave.latest;
    // A later wave can start while the runners that broke the barn are still alive.
    if (retryWave && lastWave>=retryWave && !s.wave.running.some(w=>w.globalIndex===retryWave)) retryWave=null;
    if (['lost','victory','perk','chapterIntro','chapterClear'].includes(s.phase)) {
      sim.setMove(0,0);
      if (s.phase==='perk') choosePerk();
      else if (s.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
      // 3.8.0: a run that waits for the next update (s.run.waitFor) stays on its clear.
      else if (s.phase==='chapterClear' && !s.run.waitFor) sim.cmd({type:'nextChapter'});
      decision=0;
      return;
    }
    decision-=dt; replan-=dt;
    if (decision<=0) {
      const next=decide();
      if (!goal || !next || goal.key!==next.key || distance(goal,next)>1) replan=0;
      goal=next;
      decision=good?0.2:lazy?1.5+1.5*random():0.6+0.6*random();
    }
    const h=s.hero;
    if (!goal || distance(h,goal)<=(goal.radius??0.4)) {
      sim.setMove(0,0); moving=false; stalled=0; bypass=null; return;
    }
    if (!anchor || distance(h,anchor)>0.35) { anchor={x:h.x,z:h.z}; stalled=0; }
    else if (moving) stalled+=dt;
    if (stalled>0.75) {
      // Escape a rounded obstacle edge before taking a fresh grid route.
      const a=random()*Math.PI*2;
      bypass={x:Math.cos(a),z:Math.sin(a)}; bypassTime=0.35;
      replan=stalled=0;
    }
    if (bypass) {
      sim.setMove(bypass.x,bypass.z); bypassTime-=dt;
      if (bypassTime<=0) bypass=null;
      return;
    }
    if (replan<=0) { path=nav.route(h,goal); replan=0.5; }
    while (path.length && distance(h,path[0])<0.22) path.shift();
    const p=path[0] ?? (goal.direct && distance(h,goal)<1.2 ? goal : null);
    if (!p) { sim.setMove(0,0); moving=false; return; }
    const dx=p.x-h.x, dz=p.z-h.z;
    const speed=walkSpeed();
    const scale=Math.max(speed*dt,Math.hypot(dx,dz));
    sim.setMove(dx/scale,dz/scale); moving=true;
  }
  return { tick };
}
