import { MAP } from '../data/map.js';
import { PERKS } from '../data/perks.js';
import { HERO, HONEY, ULT, FEVER, SKILL_CHAPTER } from '../data/constants.js';
import { navigator } from './bot-nav.js';

// The first placements guard crossings. Leave several north-lane beds free for
// long-heating mirrors when the final chapter opens.
const orders = [
  // The opening sling takes N3, the recommended plot with the most lane; weasel runners need
  // slings, ant columns the cannon.
  [['N3','sling'],['N2','cannon'],['N7','sling'],['T1','tree'],['N5','sling'],['N11','cannon'],['N10','sling']],
  // v2.1: the east trap pops moles up beside the cannon; N1's trap answers the north road's moles (flipped armour later).
  // H1 is high ground between the north and east roads; a sniper there watches both.
  [['E6','trap'],['E5','cannon'],['E2','fountain'],['E4','sling'],['N1','trap'],['H1','sling'],['E3','sling'],
    ['E10','sling'],['E11','cannon']],
  // W3's carpet pops the west bend for W4. v2.1: crows fly the west road; W6 guards its outer bend and H2
  // (high ground) watches the north and west roads.
  [['W1','hive'],['W4','sling'],['W3','trap'],['W5','hive'],['W6','hive'],['H2','sling'],['W2','sling'],['W10','hive'],['W11','sling']],
  // v2 south road: armored columns with healers, and a king beetle that takes off at half health.
  // Wet the last bend for S6's lightning; hornets and a sniper also reach the air; a mortar works the far turns.
  [['S6','shroom'],['S5','fountain'],['S2','hive'],['E1','shroom'],['S3','shroom'],['S7','sling'],['S1','cannon'],['S4','hive'],
    ['H3','cannon'],['S10','shroom'],['S11','hive'],['H4','sling']],
  // v2.1: the north-lane bed left free for a mirror is N10 (N3 always holds the opening sling): from there a lens heats
  // on the bear and the crowned beetles over most of their road. X2 and X1 watch the last stretch of all four roads,
  // where crowned crows dive at the barn: prisms there. Then N6, N8 and N4.
  [['N10','mirror'],['X2','mirror'],['X1','mirror'],['N6','mirror'],['N8','mirror'],['N4','mirror']],
];
const lengths = new Map(MAP.paths.map(p => [p.id,p.points.slice(1).reduce((sum,[x,z],i) =>
  sum+Math.hypot(x-p.points[i][0],z-p.points[i][1]),0)]));
const cards = new Map(PERKS.map(p=>[p.id,p]));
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
const remaining = e => (lengths.get(e.pathId) ?? 100)-e.d;
// v2: trees grow on the orchard plots (T1, T2) only.
const homeOpening = [['N3','sling'],['N2','cannon'],['T1','tree'],['N5','sling'],['N7','cannon'],['N11','sling']];
// v2.1: the extra pads of each road (N12…S13). Bots fill them only once their towers average Lv3 (the
// expert: Lv4), so the planned defence grows tall before it grows wide. Filling them early spreads the
// acorns thin: with the Lv3 rule the expert lost chapter 5 on every seed.
const extras = [[['N12','sling'],['N13','cannon']],[['E12','sling'],['E13','cannon']],[['W12','hive'],['W13','sling']],
  [['S12','shroom'],['S13','hive']],[]];
// Honey: drop it on a boss in reach, or on a crowd pressing the barn (remaining road <= barnReach).
const barnReach = 16;

export function createBot(sim, {skill='good',seed=sim.state.run.seed,shuffle=false,ban=null}={}) {
  const s=sim.state, nav=navigator(s), plots=new Map(s.plots.map(p=>[p.id,p]));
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
  let lastRetries=s.run.retries, retryWave=null, lastWave=s.wave.latest;
  const strategy=good?orders:[homeOpening,...orders.slice(1,4),
    [...orders[4],['N2','mirror'],['N7','mirror']]];
  const orchard=s.plots.find(p=>p.orchard);
  const buildOrders=strategy.map(rows=>rows.map(([id,family])=>[family==='tree' ? orchard?.id ?? id : id,family])
    .filter(([id])=>plots.has(id)));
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
  const canBuild=option=>option?.covers && !option.locked && !option.limitReached;
  function pick(id,planned) {
    if (!shuffle || planned==='tree' || s.chapter<3) return F(planned);
    let worst=null;
    for (const o of sim.buildOptions(id)) if (canBuild(o) && o.kind==='attack' &&
      (!worst || o.fit<worst.fit)) worst=o;
    return worst?.family ?? F(planned);
  }
  function walkSpeed() {
    const perk=s.perks.owned.find(o=>o.id==='speed')?.stacks??0;
    return HERO.speed*(1+0.1*perk)*(s.fever?.t?FEVER.speed:1);
  }
  function choosePerk() {
    const offer=s.perks.offer;
    let best=-Infinity, index=0;
    const saving=s.chapter<=3;
    const priority={ bossHunter:12, chainPop:11, allRange:9, blessing:9, goldenAcorn:saving?10:2,
      heroDmg:s.chapter<3?8:3, shrapnel:8, crit:8, allDmg:7, goldChance:saving?6:2, discount:saving?6:3,
      plague:7, doubleShot:7, cheer:6, waveBonus:5, magnet:5, wetShock:8, mark:7 };
    if (!lazy && s.perks.rerolls>0) {
      const fitsPlan=card=>{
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
      if (score>best) { best=score; index=i; }
    });
    sim.cmd({type:'pickPerk',offerId:offer.id,index});
  }
  // A branch at its limit (eight snipers) cannot be taken: take the other instead of waiting forever.
  function branch(t) {
    const key=planBranch(t), row=sim.towerInfo?.(t.id)?.branchChoice?.find(b=>b.key===key);
    return row && row.limit!=null && row.count>=row.limit ? (key==='A'?'B':'A') : key;
  }
  function planBranch(t) {
    const airOrHidden=s.chapter>=2 || s.wave.preview.some(p=>p.air || p.traits.includes('hidden'));
    const partner=t.type==='fountain' && (t.plotId==='E2' || s.towers.some(o=>o.type==='shroom' && distance(o,t)<=t.range+o.range+1));
    const smart={ sling:airOrHidden || t.plotId==='N7'?'A':'B', cannon:t.plotId==='E5' && s.towers.some(o=>o.branchId==='mortar')?'B':'A',
      trap:t.plotId==='N1' || t.plotId[0]==='S'?'A':'B', fountain:partner?'A':'B', hive:'B', shroom:['S1','S6'].includes(t.plotId) || t.plotId[0]==='W'?'A':'B', mirror:'A', tree:'B' }[t.type];
    // Split beams among A2 flocks and west-lane packs. North-lane lenses heat up on the bear.
    if (s.chapter===5 && t.type==='mirror') return ['N6','X1','X2','E6','W2'].includes(t.plotId)?'B':'A';
    if (['W3','E6'].includes(t.plotId) && t.type==='trap') return 'B';
    if (['W4','E3'].includes(t.plotId) && t.type==='sling') return 'A';
    // The chapter 3 crow king flies the west road past W1: its hornet melts the boss for every tower around.
    if (t.plotId==='W1' && t.type==='hive') return 'B';
    if (partner) return 'A';
    // Third round: like a player, take the branch card the game marks 추천 when it marks one.
    const choice=sim.towerInfo?.(t.id)?.branchChoice;
    const advised=choice?.find(b=>b.recommended)?.key ?? smart;
    return random()<(good?0:lazy?0.45:0.2) ? (advised==='A'?'B':'A') : advised;
  }
  function nextJob() {
    if (lock) {
      const p=plots.get(lock.id), t=s.towers.find(o=>o.id===p?.towerId);
      if (lock.replace) {
        if (t?.id===lock.towerId) return lock;
      } else if (lock.star!==undefined) {
        // v2.2: a star job holds while that star is still the next one and the acorns for it are still there.
        if (p?.open && t?.level===5 && (t.starUps?.length ?? 0)===lock.star && sim.towerInfo(t.id).starDue<=s.money) return lock;
      } else if (p?.open && (lock.family?!t:t?.level===lock.level) && (lock.family || s.money>0)) return lock;
      lock=null;
    }
    // Commit the east-side orchard to A2 as soon as the lane opens. Finish one
    // prism before spending the upgrade budget on the bear's north-lane lenses.
    if (s.chapter===5) {
      const t=s.towers.find(o=>o.plotId==='N6');
      if (t?.type==='tree' && sim.buildOptions('N6').some(o=>o.family===F('mirror') && canBuild(o) && o.affordable))
        return lock={id:'N6',towerId:t.id,replace:F('mirror')};
      if (t?.type===F('mirror') && t.level<5 && plots.get('X1')?.towerId) {
        if (sim.towerInfo(t.id).nextCost-plots.get('N6').paid<=s.money) return lock={id:'N6',level:t.level};
        return null;
      }
    }
    // v2 west road: rolling hedgehogs shrug off pinecones. Once the south bend has three towers, trade
    // the outer west slings for storm lightning (the lazy player never notices).
    if (s.chapter===4 && !lazy && s.money>=600 && s.towers.filter(t=>t.plotId[0]==='S').length>=3) {
      for (const id of ['W2','W11']) {
        const pebble=s.towers.find(t=>t.plotId===id && t.type==='sling');
        if (pebble && sim.buildOptions(id).some(o=>o.family===F('shroom') && canBuild(o)))
          return lock={id,towerId:pebble.id,replace:F('shroom')};
      }
    }
    const queue=[...(buildOrders[s.chapter-1] ?? []),...buildOrders.slice(0,s.chapter-1).flat()];
    for (const [id,planned] of queue) {
      const p=plots.get(id);
      if (!p?.open || p.towerId) continue;
      if (planned==='tree' && (s.wave.latest>=24 || s.chapter>=4 ||
          s.towers.some(t=>t.type==='tree'))) continue;
      const family=pick(id,planned);
      const option=sim.buildOptions(id).find(o=>o.family===family);
      if (!canBuild(option)) continue;
      // Save for this placement while coins are still on the ground.
      return option.affordable ? lock={id,family} : null;
    }
    if (s.chapter===4 && s.money>=1400) {
      const orchard=s.towers.find(t=>t.type==='tree' && t.plotId==='E1');
      if (orchard && sim.buildOptions('E1').some(o=>o.family===F('shroom') && canBuild(o)))
        return lock={id:'E1',towerId:orchard.id,replace:F('shroom')};
    }
    // Once the final lanes have basic coverage, trade the remaining harvests for
    // mirrors on those occupied bends. Keep a reserve to level the new tower.
    if (s.chapter===5 && s.money>=1200) {
      // v2: orchard plots grow only trees, so only a tree off the orchard can become a mirror (the bot used to sell its
      // orchard trees here and then find the mirror card locked).
      const tree=s.towers.find(t=>t.type==='tree' && sim.buildOptions(t.plotId).some(o=>o.family===F('mirror') && canBuild(o)));
      if (tree) return lock={id:tree.plotId,towerId:tree.id,replace:F('mirror')};
      // A lens and a prism screen the armored packs at the west entrance. W3
      // still reveals the bend for W4, and W1 stays on the crows' road.
      if (s.wave.latest>=41 && s.money>=3000 && s.towers.every(t=>t.level===5)) {
        const backstop=s.towers.find(t=>t.plotId==='W5' && t.type==='hive') ??
          s.towers.find(t=>t.plotId==='W2' && t.type==='sling') ??
          s.towers.find(t=>t.type==='sling' && t.branchId==='rapid' && t.plotId!=='N5');
        if (backstop && sim.buildOptions(backstop.plotId).some(o=>o.family===F('mirror') && canBuild(o)))
          return lock={id:backstop.plotId,towerId:backstop.id,replace:F('mirror')};
      }
    }
    if (lazy && !retryWave && random()<0.55) return null;
    // v2.1: with the planned towers at Lv3 on average, take the next spare pad of an open road.
    const guards=s.towers.filter(t=>t.type!=='tree');
    if (!lazy && guards.length && guards.reduce((n,t)=>n+t.level,0)>=(good?4:3)*guards.length) {
      for (const [id,planned] of extras.slice(0,s.chapter).flat()) {
        const p=plots.get(id), family=F(planned);
        if (!p?.open || p.towerId) continue;
        const option=sim.buildOptions(id).find(o=>o.family===family);
        if (canBuild(option) && option.affordable) return lock={id,family};
        break;
      }
    }
    // Lane pressure (sim towerNeeds): grow the towers of the roads with the most threat still to come.
    const needs=adapt && s.chapter>=3 ? sim.towerNeeds?.() ?? {} : {}, top=Math.max(1e-9,...Object.values(needs));
    // One panel read per tower for this decision (the star check and the upgrade loop share them).
    const infos=new Map(), infoOf=t=>{ if (!infos.has(t.id)) infos.set(t.id,sim.towerInfo(t.id)); return infos.get(t.id); };
    // v2.2 star upgrades: acorns beyond what the plan's next upgrade needs buy a star first (never the lazy bot's).
    const star=lazy ? null : starJob(needs,top,infoOf);
    if (star) return lock=star;
    let best=null, score=-Infinity;
    for (const t of s.towers) {
      if (t.level>=5 || t.type==='tree' && s.wave.latest>=24) continue;
      const info=infoOf(t), p=plots.get(t.plotId);
      const reserve=lazy && t.level>=3 && !retryWave?125:0;
      if (info.nextCost-p.paid+reserve>s.money) continue;
      const merit=upgradeMerit(t,info,p,needs,top);
      if (merit>score) { best={id:p.id,level:t.level}; score=merit; }
    }
    return lock=best;
  }
  function upgradeMerit(t,info,p,needs,top) {
    let merit=2*Math.log1p(t.dmgDealt)+t.level;
    if (t.plotId[0]==='W' && t.type==='hive' && s.chapter===3) merit+=13;
    if (t.plotId==='W1' && t.type==='hive' && s.chapter>=3 && t.level<4) merit+=10;
    if (t.type==='shroom' && s.chapter===4 || t.type==='mirror') merit+=17;
    if (t.type==='tree' && s.wave.latest<24) merit+=s.towers.length>5?13:5;
    merit+=p.paid/info.nextCost*10 - distance(s.hero,p)/24 + (good?14:6)*adapt*(needs[t.id]??0)/top;
    if (!good) merit-=3*t.level+distance(s.hero,p)/12;
    return merit;
  }
  // v2.2 star upgrades: the plan's next upgrade (the best merit below Lv5, affordable or not) keeps its acorns; what the
  // wallet holds beyond them buys the next star of a Lv5 attacker, picked by damage dealt and the road's need, lower stars
  // first. The lazy bot never notices the button.
  function starJob(needs,top,infoOf) {
    // Without a Lv5 attacker there is nothing to look at.
    if (!s.towers.some(t=>t.level===5 && t.type!=='tree' && (t.starUps?.length ?? 0)<5)) return null;
    let reserve=0, plan=-Infinity;
    for (const t of s.towers) {
      if (t.level>=5 || t.type==='tree' && s.wave.latest>=24) continue;
      const info=infoOf(t), p=plots.get(t.plotId), merit=upgradeMerit(t,info,p,needs,top);
      if (merit>plan) { plan=merit; reserve=Math.max(0,info.nextCost-p.paid); }
    }
    let best=null, score=-Infinity;
    for (const t of s.towers) {
      if (t.level<5 || t.type==='tree') continue;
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
  function canAttack(t,e) {
    return t.type!=='tree' && (!e.flying || !['fountain','cannon','trap'].includes(t.type)) && !t.disabled && !t.stunned;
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
  // v2.1 rally horn: for a boss, a crowded field or animals pressing the barn. The lazy bot forgets it half the time.
  function rally(boss) {
    if (s.chapter<SKILL_CHAPTER.rally || s.hero.rallyCd>0 || s.phase!=='wave' || !s.towers.some(t=>t.type!=='tree')) return;
    let pressing=0;
    for (const e of s.enemies) if (e.type!=='toad' && remaining(e)<=barnReach) pressing++;
    if ((boss || pressing>=3 || s.enemies.length>=(good?18:24)) && (!lazy || random()<0.02)) sim.cmd({type:'rally'});
  }
  function decide() {
    if (good) {
      damageSamples.push({t:s.t,damage:s.stats.dmgDealt});
      while (damageSamples.length>1 && damageSamples[1].t<s.t-5) damageSamples.shift();
    }
    const boss=s.enemies.find(e=>e.boss);
    const near=s.chapter>=SKILL_CHAPTER.ult && s.hero.ultReady?s.enemies.filter(e=>distance(s.hero,e)<=ULT.range+e.size):[];
    if (near.some(e=>e.boss || near.filter(o=>distance(o,e)<=ULT.splash+o.size).length>=(lazy?5:3))) sim.cmd({type:'ult'});
    honey(boss); rally(boss);
    // v2.1 log roll: the sim refuses it away from a road; five walkers on the field make it worth a try.
    if (!lazy && s.chapter>=SKILL_CHAPTER.logRoll && !s.hero.logCd && s.phase==='wave' && s.enemies.filter(e=>!e.flying && e.type!=='toad').length>=5) sim.cmd({type:'logRoll'});
    let threat=null;
    for (const e of s.enemies) if (e.type!=='toad' && (!threat || remaining(e)<remaining(threat))) threat=e;
    const bossWave=s.mode==='endless' && s.wave.running.some(w=>w.boss);
    const prepared=s.phase==='build' ? (!s.plots.some(p=>p.chapter===s.chapter) || s.towers.some(t=>plots.get(t.plotId)?.chapter===s.chapter))
      : good || s.wave.nextIn<=5;
    if (s.wave.canCall && !lazy && !boss && !bossWave && prepared &&
        !(s.phase==='build' && s.wave.preview.some(p=>p.traits.includes('hidden')) &&
          !s.towers.some(t=>t.type==='trap')) &&
        // The expert overlaps waves only while the barn is healthy and the roads are few.
        (!s.enemies.length || (good && s.chapter<=2 && s.barn.hp>=70 && safeOverlap()))) {
      sim.cmd({type:'callWave'});
    }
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
        if (t.type!=='tree' && distance(t,boss)<t.range+5 && (t.disabled || t.stunned) && d<nearest &&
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
    const job=nextJob();
    if (job) {
      const p=plots.get(job.id);
      if (s.hero.padPlotId===p.id && (sim.nearTowers || distance(s.hero,{x:p.padX,z:p.padZ})<=0.85)) {
        if (job.replace) {
          if (job.holdAt==null) {
            if (sim.cmd({type:'holdSell',plotId:p.id,on:true}).ok) job.holdAt=s.t;
          } else if (s.t-job.holdAt>=0.6 && sim.cmd({type:'sell',plotId:p.id}).ok) {
            sim.cmd({type:'build',plotId:p.id,family:job.replace});
          }
        } else if (job.family) sim.cmd({type:'build',plotId:p.id,family:job.family});
        else {
          const t=s.towers.find(o=>o.id===p.towerId);
          if (t?.level===3 && !t.branch) sim.cmd({type:'branch',plotId:p.id,branch:branch(t)});
          // Manual upgrades (the game's setting): press the button once the level is affordable.
          else if (sim.manualUpgrade) sim.cmd({type:'upgrade',plotId:p.id});
        }
      } else if (job.replace) job.holdAt=null;
      return sim.nearTowers ? beside(p) : pad(p);
    }
    if (s.chapter===5 && s.barn.hp<65) {
      const bird=s.enemies.find(e=>e.flying && e.elite && !e.boss);
      if (bird) {
        if (s.chapter>=SKILL_CHAPTER.ult && s.hero.ultReady && distance(s.hero,bird)<9) sim.cmd({type:'ult'});
        return defend(bird);
      }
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
      if (lock?.holdAt!=null) lock.holdAt=null;
      sim.setMove(0,0);
      if (s.phase==='perk') choosePerk();
      else if (s.phase==='chapterIntro') sim.cmd({type:'skipIntro'});
      else if (s.phase==='chapterClear') sim.cmd({type:'nextChapter'});
      decision=0;
      return;
    }
    decision-=dt; replan-=dt;
    if (decision<=0) {
      const next=decide();
      if (lock?.holdAt!=null && next?.key!==lock.id) {
        if (s.hero.padPlotId===lock.id) sim.cmd({type:'holdSell',plotId:lock.id,on:false});
        lock.holdAt=null;
      }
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
