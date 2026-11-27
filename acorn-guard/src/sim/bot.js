import { MAP } from '../data/map.js';
import { PERKS } from '../data/perks.js';
import { navigator } from './bot-nav.js';

// The first placements guard crossings. Leave several north-lane beds free for
// long-heating mirrors when the final chapter opens.
const orders = [
  [['N7','sling'],['N8','tree'],['N2','cannon'],['N5','sling']],
  [['E2','lantern'],['E6','sling'],['E1','cannon'],['E5','fountain'],['E3','tree'],['E4','sling']],
  [['W6','hive'],['W4','sling'],['W1','hive'],['W3','sling'],['W2','hive'],['W5','tree']],
  [['S2','shroom'],['S3','shroom'],['S1','shroom'],['S5','fountain'],['S6','shroom'],['S4','shroom'],['S7','shroom']],
  [['N1','mirror'],['N3','mirror'],['N4','mirror'],['X1','mirror'],['X2','mirror'],['N6','mirror']],
];
const lengths = new Map(MAP.paths.map(p => [p.id,p.points.slice(1).reduce((sum,[x,z],i) =>
  sum+Math.hypot(x-p.points[i][0],z-p.points[i][1]),0)]));
const cards = new Map(PERKS.map(p=>[p.id,p]));
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const pad = p => ({ x:p.padX, z:p.padZ, radius:0.45, key:p.id });
const remaining = e => (lengths.get(e.pathId) ?? 100)-e.d;
const homeOpening = [['N5','sling'],['N6','tree'],['N7','tree'],['N8','cannon']];

export function createBot(sim, {skill='good',seed=sim.state.run.seed}={}) {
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
  let lastRetries=s.run.retries, retryWave=null;
  const buildOrders=good?orders:[homeOpening,...orders.slice(1,4),
    [['X1','mirror'],['N1','mirror'],['X2','mirror'],['E3','mirror'],['N3','mirror'],
      ['W5','lantern'],['N4','mirror'],['N2','mirror'],['N7','mirror']]];
  function choosePerk() {
    const offer=s.perks.offer;
    let best=-Infinity, index=0;
    const priority={ bossHunter:12, chainPop:11, allRange:9, blessing:9, goldenAcorn:s.chapter<4?10:5,
      heroDmg:s.chapter<3?8:3, shrapnel:8, crit:8, allDmg:7, goldChance:6, discount:6,
      plague:7, doubleShot:7, cheer:6, waveBonus:5, magnet:5, wetShock:8, mark:7 };
    offer.cards.forEach((card,i)=>{
      let score=priority[card.id] ?? 4;
      for (const tag of cards.get(card.id)?.tags ?? []) score+=s.towers.some(t=>t.type===tag)?1:-4;
      score+=random()*(good?1:lazy?15:6);
      if (score>best) { best=score; index=i; }
    });
    sim.cmd({type:'pickPerk',offerId:offer.id,index});
  }
  function branch(t) {
    const airOrHidden=s.chapter>=2 || s.wave.preview.some(p=>p.air || p.traits.includes('hidden'));
    const partner=s.towers.some(o=>o.type==='shroom' && distance(o,t)<13);
    const smart={ sling:airOrHidden || t.plotId==='N7'?'A':'B', cannon:t.plotId==='E1' && s.towers.some(o=>o.branchId==='mortar')?'B':'A',
      lantern:airOrHidden?'B':'A', fountain:partner?'A':'B', hive:'B', shroom:t.plotId==='S1'?'A':'B', mirror:'A', tree:'B' }[t.type];
    // These final-chapter stations specifically cover elite birds and hidden moles.
    if (s.chapter===5 && ['E3','X1','W5'].includes(t.plotId)) return smart;
    if (s.chapter===5 && !good && t.type==='mirror' && t.plotId==='N6') return 'B';
    return random()<(good?0:lazy?0.45:0.2) ? (smart==='A'?'B':'A') : smart;
  }
  function nextJob() {
    // The starter tree sits underneath the second sky route. Once the remaining
    // harvests cannot fund another useful purchase, convert it into flock coverage.
    if (s.chapter===5 && s.money>=3000 && (s.barn.hp<75 || s.wave.latest>=46)) {
      const station=s.towers.find(t=>t.plotId==='N6');
      if (station?.type==='tree') return {id:'N6',replace:true};
      if (station?.type==='mirror' && station.level<5) return lock={id:'N6',level:station.level};
    }
    if (lock) {
      const p=plots.get(lock.id), t=s.towers.find(o=>o.id===p?.towerId);
      if (p?.open && (lock.family?!t:t?.level===lock.level) && (lock.family || s.money>0)) return lock;
      lock=null;
    }
    const queue=[...buildOrders[s.chapter-1],...buildOrders.slice(0,s.chapter-1).flat()];
    const first=queue.find(([id,family])=>plots.get(id)?.open && !plots.get(id).towerId &&
      !(family==='tree' && (s.chapter>=4 || s.towers.filter(t=>t.type==='tree').length>=(good?3:lazy?1:2))));
    if (first) {
      const [id,family]=first;
      const option=sim.buildOptions(id).find(o=>o.family===family);
      if (option?.affordable && !option.locked && !option.limitReached) return lock={id,family};
      // Saving for the first tree and for the new lane prevents buying incidental upgrades.
      if (!option?.locked && !option?.limitReached) return null;
    }
    if (lazy && random()<0.55) return null;
    let best=null, score=-Infinity;
    for (const t of s.towers) {
      if (t.level>=5 || (lazy && t.level>=3 && s.money<700 && !retryWave)) continue;
      const info=sim.towerInfo(t.id), p=plots.get(t.plotId);
      if (info.nextCost-p.paid>s.money) continue;
      let merit=2*Math.log1p(t.dmgDealt)+t.level;
      if (t.plotId[0]==='W' && t.type==='hive' && s.chapter===3) merit+=13;
      if (t.type==='lantern' && s.chapter===2) merit+=7;
      if (t.type==='shroom' && s.chapter===4 || t.type==='mirror') merit+=17;
      if (t.type==='tree' && s.wave.latest<24) merit+=s.towers.length>5?13:5;
      merit+=p.paid/info.nextCost*10 - distance(s.hero,p)/24;
      if (!good) merit-=3*t.level+distance(s.hero,p)/12;
      if (merit>score) { best={id:p.id,level:t.level}; score=merit; }
    }
    return lock=best;
  }
  function coins() {
    const piles=new Map();
    for (const q of s.coins) {
      if (q.state==='magnet' || q.age+Math.max(0,distance(s.hero,q)-s.hero.magnetR)/6>=20) continue;
      const key=Math.floor(q.x/3)+','+Math.floor(q.z/3);
      let p=piles.get(key);
      if (!p) { p={x:0,z:0,value:0,key}; piles.set(key,p); }
      p.x+=q.x*q.value; p.z+=q.z*q.value; p.value+=q.value;
    }
    let score=lazy?3:good?0.65:1.5, best=null;
    for (const p of piles.values()) {
      p.x/=p.value; p.z/=p.value;
      const rate=p.value/(1+distance(s.hero,p)/6);
      if (rate>score) { score=rate; best=p; }
    }
    return best;
  }
  function defend(e) {
    let target={ x:e.x, z:e.z, radius:1.4, key:'enemy'+e.id }, best=-Infinity;
    for (const t of s.towers) {
      const d=distance(t,e);
      if (t.type==='tree' || d>t.range+2 || d>s.hero.auraR+4) continue;
      const score=t.level-d*0.25;
      if (score>best) {
        best=score;
        const f=Math.min(0.65,3/Math.max(d,0.1));
        target={x:e.x+(t.x-e.x)*f,z:e.z+(t.z-e.z)*f,radius:1,key:'cheer'+t.id};
      }
    }
    return target;
  }
  function holdLane(e) {
    // A casual player usually cheers a station on the threatened lane.
    // The expert ranges ahead of the towers to intercept individual runners.
    let best=null, nearest=Infinity;
    for (const t of s.towers) {
      if (t.type==='tree' || (e.flying && ['fountain','cannon'].includes(t.type))) continue;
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
      const covered=distance(s.hero,e)<=5 || s.towers.some(t=>!t.disabled && !t.stunned &&
        t.type!=='tree' && (t.type!=='lantern' || t.branchId==='owl') &&
        (!e.flying || !['cannon','fountain'].includes(t.type)) && distance(t,e)<t.range);
      if (!covered) return false;
      hp+=e.hp;
    }
    // Effective damage over recent play includes travel, reloads and missed shots.
    // Reserve half the observed throughput plus a second of projectile flight.
    const dps=(s.stats.dmgDealt-oldest.damage)/span;
    return hp < 0.5*dps*(s.wave.nextIn-1);
  }
  function decide() {
    if (good) {
      damageSamples.push({t:s.t,damage:s.stats.dmgDealt});
      while (damageSamples.length>1 && damageSamples[1].t<s.t-5) damageSamples.shift();
    }
    const boss=s.enemies.find(e=>e.boss);
    const near=s.hero.ultReady?s.enemies.filter(e=>distance(s.hero,e)<=10):[];
    if (near.some(e=>e.boss || near.filter(o=>distance(o,e)<=2).length>=(lazy?5:3))) sim.cmd({type:'ult'});
    let threat=null;
    for (const e of s.enemies) if (e.type!=='toad' && (!threat || remaining(e)<remaining(threat))) threat=e;
    const bossWave=s.mode==='endless' && s.wave.running.some(w=>(w.globalIndex-50)%10===0);
    const prepared=s.phase==='build' ? s.towers.some(t=>plots.get(t.plotId).chapter===s.chapter)
      : good || s.wave.nextIn<=5;
    if (s.wave.canCall && !lazy && !boss && !bossWave && prepared &&
        (!s.enemies.length || (good && safeOverlap()))) {
      sim.cmd({type:'callWave'});
    }
    if (boss) {
      let best=null, nearest=Infinity;
      for (const t of s.towers) {
        const d=distance(s.hero,t);
        if (t.type!=='tree' && distance(t,boss)<t.range+5 && (t.disabled || t.stunned) && d<nearest &&
            Math.max(0,d-2)/6+(t.disabled?0.3:0)<Math.max(t.disabled,t.stunned)) { best=t; nearest=d; }
      }
      if (best) return {x:best.x,z:best.z,radius:2,key:'wake'+best.id};
      return defend(boss);
    }
    // After a failed defense, intercept escapees on that wave before leaving
    // the lane for crates. Construction is still possible between threats.
    if (retryWave && threat && (remaining(threat)<24 || threat.hidden && !threat.revealed)) return defend(threat);
    // Finish the arming/payment dwell before making a detour for a crate.
    const working=lock && s.hero.padPlotId===lock.id;
    for (const q of working?[]:s.crates) {
      const route=nav.route(s.hero,q);
      let length=0, prev=s.hero;
      for (const p of route) { length+=distance(prev,p); prev=p; }
      if (route.length && distance(prev,q)<1.25 && length/6+0.3<q.ttl) return {...q,radius:0.75,key:'crate'+q.id};
    }
    const job=nextJob();
    if (job) {
      const p=plots.get(job.id);
      if (s.hero.padPlotId===p.id && distance(s.hero,{x:p.padX,z:p.padZ})<=0.85) {
        if (job.replace) {
          if (sim.cmd({type:'sell',plotId:p.id}).ok) sim.cmd({type:'build',plotId:p.id,family:'mirror'});
        } else if (job.family) sim.cmd({type:'build',plotId:p.id,family:job.family});
        else {
          const t=s.towers.find(o=>o.id===p.towerId);
          if (t?.level===3 && !t.branch) sim.cmd({type:'branch',plotId:p.id,branch:branch(t)});
        }
      }
      return pad(p);
    }
    if (s.chapter===5 && s.money>=3000 && s.barn.hp<65) {
      const bird=s.enemies.find(e=>e.pathId==='A2' && e.elite);
      if (bird) {
        if (s.hero.ultReady && distance(s.hero,bird)<9) sim.cmd({type:'ult'});
        return defend(bird);
      }
    }
    if (!good && random()<(lazy?0.19:0.035)) {
      const available=s.plots.filter(p=>p.open);
      const p=available[Math.floor(random()*available.length)];
      return {x:p.padX+1,z:p.padZ+1,key:'wander'+p.id};
    }
    const pile=coins();
    if (pile && !(threat && remaining(threat)<9 && distance(s.hero,pile)>8)) return {...pile,radius:1};
    if (threat) return good?defend(threat):holdLane(threat);
    const p=plots.get(sim.recommendPlotId());
    // Stay off idle pads to keep the wallet available for the next planned purchase.
    return p?{x:p.padX+1.6,z:p.padZ+0.5,key:'idle'+p.id,radius:0.5}:null;
  }
  function tick(dt) {
    if (!Number.isFinite(dt) || dt<=0) return;
    if (gen!==s.gen || prior!==s.chapter) {
      retryWave=s.run.retries>lastRetries?s.wave.next:null;
      lastRetries=s.run.retries;
      gen=s.gen; prior=s.chapter; decision=replan=stalled=0; path=[]; goal=lock=anchor=bypass=null; moving=false; damageSamples=[];
    }
    if (retryWave && s.wave.latest>retryWave) retryWave=null;
    if (['lost','victory','perk','chapterIntro','chapterClear'].includes(s.phase)) {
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
    const p=path[0];
    if (!p) { sim.setMove(0,0); moving=false; return; }
    const dx=p.x-h.x, dz=p.z-h.z;
    const speed=6*(1+0.1*(s.perks.owned.find(o=>o.id==='speed')?.stacks??0));
    const scale=Math.max(speed*dt,Math.hypot(dx,dz));
    sim.setMove(dx/scale,dz/scale); moving=true;
  }
  return { tick };
}
