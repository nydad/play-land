import { stageDigest } from './stage-digest.mjs';
import { practiceSim } from './rules4.mjs';
import { roadHealth } from '../src/sim/waves.js';
import { validFrontShare } from '../src/data/waves.js';
import { SNAPSHOTS, measurements, TARGETS, campaignMinutes, fullCampaignMinutes, lazyPass, carryPass, pressureLow, densityPass, barnPass, durationPass, mustClear, goodClearsOk, goodBarnOk, lateSummary, SPIKE_STAGE } from './targets.mjs';
import { AUTHORED_STAGES, STORY_STAGES, STAGE_WAVES, LATE, ACTS, actOf, actTitle, isLate, setOf } from '../src/data/late.js';
import { pathToFileURL } from 'node:url';
import { MAP } from '../src/data/map.js';
import { WAVES, fronts } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { OMENS, STAGE_OMEN, STAGE_TWIST, TWIST, TILT, SWARM_KIN } from '../src/data/omens.js';
import { LOOKS, SNOW, GRADE, snowDepth } from '../src/data/winter.js';
import { PERKS } from '../src/data/perks.js';
import { TUNING, LAYOUT, roadLength } from '../src/data/tuning.js';
import { TOWERS, levelCost, efficiencyTable, EFFICIENCY } from '../src/data/towers.js';
import * as copy from '../src/data/text.js';
import { routes, coversLane, coverage, sharedRun, mergeAt, rankOpening, reachOf, measurePlacement, NOMINAL_REACH, COVERED } from '../src/sim/world.js';
import { ENDLESS_MAP, LOGICAL, CLEARINGS, GROVES, RESTING, FOREST, EXTRA_MOVE, forestLayout, changesAt, extraAt, extraMove, plotFrom } from '../src/data/endless-forest.js';
import { MOUTH_CLEAR } from '../src/data/burrow-looks.js';
import { ENEMIES, TRANSFORMS, GUESTS, tierOf } from '../src/data/enemies.js';
import { digSpot } from '../src/sim/guests.js';
import { VISITORS } from '../src/data/visitors.js';
import { FOOTPRINT, FEVER, HERO, WAVE, HIGH_GROUND, ULT, LOGROLL, FIRE, BOOMERANG, RALLY, PERK_RULE, SUPPLY, NOMINAL_ENEMY_RADIUS } from '../src/data/constants.js';
import { PERK_STATS } from '../src/sim/perks.js';
import { ZONE } from '../src/data/zones.js';
import { YEAR, isBuilt } from '../src/data/forest-year.js';
import { resinSpots, SPOT_GROUPS } from '../src/sim/zones.js';
import { checkSpring, report as springReport, writeLegal, writeStream, writeStrength, writeGifts } from './spring-data.mjs';
// 3.8.0 봄숲 1막 (track (a)): the leaders' --bars, the leader curve, the composition and the codex rows of act 1 (tools/spring-act1.mjs).
import { checkAct1, reportBars, writeBars } from './spring-act1.mjs';
import { checkXpPins, pinTable, reportXpPins, writeXpPins } from './spring-xp.mjs';

// Only the snapshot gate reconstructs opening boards; it never advances combat.
// Animals no wave places: the gold toad, what a transforming animal leaves behind and the visitors (3.3.0: sim/visitors.js brings each in as a squad
// appended after a wave's own groups, so no authored group may hold one: a saved crown plan names the groups by index).
// 3.7.0: and the endless forest's own natives (`spring` rows: the 솔숲 swallow and eagle), which no story wave may hold. 6.0.0: and the new animals (`wild` rows), which
// come only by the places of a flagged run (data/v6/wild/places.js).
const UNPLACED = ['toad', ...Object.values(TRANSFORMS), ...Object.keys(VISITORS.species), ...Object.keys(ENEMIES).filter(id => ENEMIES[id].spring || ENEMIES[id].wild)];
const ROLE_TAGS = ['swarm','fast','armored','flying','hidden','tank'];

// The ordinary animals every stage list must introduce (the leaders and the toad are told apart).
const BASE_ANIMALS = ['mouse','weasel','ant','soldierAnt','mole','snail','raccoon','crow','caterpillar','butterfly','beetle','hedgehog','ladybug','toad'];
const families = ['sling','cannon','trap','fountain','hive','shroom','mirror','dandelion','scarecrow'];
const finales = [['boar'],['moleking'],['crowking'],['kingbeetle'],['boar','moleking'],
  ['crowking','kingbeetle'],['boar','moleking','crowking'],['bear']];
// Stages 9-19 close with the leaders late.js names for them (3.1.7: the wave set's boss count and roads, other animals); stage 20 with the bear.
const finaleOf = i => LATE.leaders[i+1] ?? finales[setOf(i+1)-1];
const decorKinds = ['mapleOrange','mapleRed','mapleYellow','pine','bush','rock','mushroom','bigMushroom',
  'leafPile','fence','hut','windmill','flowers','lantern','bunting'];
const statNames = {
  towerStat: ['rate','dmg','range','splash','slow','bees','chains','rampSpeed','traps','yield','crit','restraw'],
  heroStat: ['dmg','magnet','speed','auraR','cheer','ultCharge','honeyR','honeyCd','rallyT','rallyCd'],
  eco: ['waveBonus','upgradeCost','coinValue','goldChance','barnDamage'],
  special: ['wetShock','shatter','plague','shrapnel','mark','chainPop','bossHunter','doubleShot'],
  instant: ['money'], multi: ['effects'],
};
const finite = Number.isFinite;
const point = a => Array.isArray(a) && a.length === 2 && a.every(finite);
const chapterId = n => Number.isInteger(n) && n >= 1 && n <= CHAPTERS.length;
const words = s => typeof s === 'string' && /[가-힣]/u.test(s);
const inside = ([x,z], rect, margin = 0) => x >= rect[0]+margin && z >= rect[1]+margin
  && x <= rect[2]-margin && z <= rect[3]-margin;
const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const coordinates = ({ x, z }) => [x,z];
const between = (a,b,t) => [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])];
function toSegment(p, a, b) {
  const dx = b[0]-a[0], dz = b[1]-a[1], lenSq = dx*dx+dz*dz;
  const t = lenSq ? ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/lenSq : 0;
  return distance(p,between(a,b,Math.max(0,Math.min(1,t))));
}
function orient(a,b,p) {
  return (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]);
}
function segmentGap(a,b,c,d) {
  if (orient(a,b,c)*orient(a,b,d)<0 && orient(c,d,a)*orient(c,d,b)<0) return 0;
  return Math.min(toSegment(a,c,d),toSegment(b,c,d),toSegment(c,a,b),toSegment(d,a,b));
}
const edges = path => path.points.slice(1).map((b,i) => [path.points[i],b]);
const toPath = (p,path) => Math.min(...edges(path).map(([a,b]) => toSegment(p,a,b)));

export function checkCoverage(map=MAP, catalog=TOWERS) {
  const errors=[], geometry=routes(map);
  for (const plot of map.plots) {
    // Every site is buildable from the stage it opens in; a road that opens later still counts as its lane.
    const open=map.paths;
    if (plot.high) {
      // A sniper on high ground (Lv5 range with
      // the high-ground bonus) watches 8 m or more of two different open roads. v2.2: of each road's own branch,
      // before it meets another open road (the shared stretch counts for neither).
      const reach=(catalog.sling??TOWERS.sling).branches.A.levels[1].range*(HIGH_GROUND?.range??1)+NOMINAL_ENEMY_RADIUS;
      const ids=open.filter(path=>!path.air).map(path=>path.id);
      const watched=open.filter(path=>!path.air &&
        coverage(geometry.get(path.id),plot.x,plot.z,reach,mergeAt(geometry,path.id,ids))>=8);
      if (watched.length<2) errors.push('high plot '+plot.id+' watches '+watched.length+' roads');
    }
    const reachable=open.some(path=>
      (path.air ? plot.antiAir===true && toPath(coordinates(plot),path)<=4 : toPath(coordinates(plot),path)<=5.2));
    if (!reachable) errors.push('plot '+plot.id+' has no lane in reach');
    if (!open.some(path=>coversLane(geometry.get(path.id),plot,TOWERS.sling)))
      errors.push('plot '+plot.id+' cannot cover 2 m of an open lane with a Lv1 sling');
    if (plot.antiAir && !open.some(path=>path.air && toPath(coordinates(plot),path)<=4))
      errors.push('plot '+plot.id+' needs an open air lane');
  }
  for (const family of Object.values(catalog)) {
    const plots=map.plots.filter(p=>p.chapter<=family.unlockChapter);
    const paths=map.paths.filter(p=>p.chapter<=family.unlockChapter).map(p=>geometry.get(p.id));
    const covered=plots.filter(p=>paths.some(path=>coversLane(path,p,family)));
    if (covered.length<=plots.length/2) errors.push(
      family.family+' Lv1 covers 2 m of lane from '+covered.length+'/'+plots.length+' open plots');
  }
  return errors;
}

// Split exactly at the 3 m circles around the barn doors and the road junctions. Only portions outside all of
// them have to keep a full 2.2 m road width from another centerline.
function outsideDoors(a,b,doors) {
  const dx=b[0]-a[0], dz=b[1]-a[1], lenSq=dx*dx+dz*dz, cuts=[0,1];
  for (const [x,z] of doors) {
    const dot=(a[0]-x)*dx+(a[1]-z)*dz;
    const disc=dot*dot-lenSq*((a[0]-x)**2+(a[1]-z)**2-9);
    if (disc<=0) continue;
    for (const t of [(-dot-Math.sqrt(disc))/lenSq,(-dot+Math.sqrt(disc))/lenSq])
      if (t>0 && t<1) cuts.push(t);
  }
  cuts.sort((x,y) => x-y);
  return cuts.slice(1).flatMap((end,i) => {
    const mid=between(a,b,(cuts[i]+end)/2);
    return doors.every(d=>distance(mid,d)>=3) ? [[between(a,b,cuts[i]),between(a,b,end)]] : [];
  });
}

function reachableGrid(map, chapter) {
  const { minX,maxX,minZ,maxZ } = map.bounds, { hero,tower,barn } = map.footprint;
  const width = Math.floor((maxX-minX)*2)+1, height = Math.floor((maxZ-minZ)*2)+1;
  const regions = map.regions.filter(r => r.chapter<=chapter);
  const open = p => regions.some(r => inside(p,r.rect));
  function walkable([x,z]) {
    if (!open([x-hero,z]) || !open([x+hero,z]) || !open([x,z-hero]) || !open([x,z+hero])) return false;
    if ((x-map.barn.x)**2+(z-map.barn.z)**2 < (hero+barn)**2) return false;
    return !map.plots.some(p => (p.x-x)**2+(p.z-z)**2 < (hero+tower)**2);
  }
  const grid = new Uint8Array(width*height), queue = new Int32Array(grid.length);
  const coord = id => [minX+(id%width)/2,minZ+Math.floor(id/width)/2];
  let head=0, tail=0;
  function visit(x,z) {
    if (x<0 || x>=width || z<0 || z>=height) return;
    const id=z*width+x;
    if (grid[id]) return;
    grid[id] = walkable(coord(id)) ? 2 : 1;
    if (grid[id]===2) queue[tail++]=id;
  }
  const [sx,sz]=map.heroStart;
  if (walkable(map.heroStart)) visit(Math.round((sx-minX)*2), Math.round((sz-minZ)*2));
  while (head<tail) {
    const id=queue[head++], x=id%width, z=Math.floor(id/width);
    visit(x-1,z); visit(x+1,z); visit(x,z-1); visit(x,z+1);
  }
  return p => {
    if (!walkable(p)) return false;
    // Pads can lie between grid points. Require a reachable neighboring cell
    // and a clear approach to the actual center, not a rounded point in a wall.
    const gx=(p[0]-minX)*2, gz=(p[1]-minZ)*2;
    for (const x of [Math.floor(gx),Math.ceil(gx)]) for (const z of [Math.floor(gz),Math.ceil(gz)]) {
      const id=z*width+x;
      if (x>=0 && x<width && z>=0 && z<height && grid[id]===2 && walkable(between(coord(id),p,0.5))) return true;
    }
    return false;
  };
}

// The opening plot the sim recommends first (sim/towers.js firstPlot): the chapter-1 plot whose Lv1
// sling or cannon covers the most open lane (range + a nominal body), ties toward the lane middle.
export function openingPlot(map = MAP, catalog = TOWERS) {
  const geometry=routes(map), stage=CHAPTERS[0], ids=stage.newPaths.filter(id=>geometry.has(id));
  const money=stage.startMoney??WAVE.openingMoney;
  const families=stage.unlock.filter(id=>catalog[id]?.kind==='attack' && levelCost(id,1)<=money);
  return rankOpening(map.plots.filter(p=>p.chapter===1),ids.map(id=>geometry.get(id)),families,(p,id)=>{
    const family=catalog[id], base=family.levels[0];
    return measurePlacement(geometry,ids,p,{range:base.range*reachOf(p),minRange:base.minRange??0,air:family.air});
  });
}

// Each check returns an array of diagnostics (empty means pass). Callers may
// supply modified data; no check mutates it or starts any gameplay.
export function checkMap(map = MAP) {
  const errors = [], required = (ok,msg) => { if (!ok) errors.push(msg); };
  const foot = map.footprint, doors = Object.values(map.barn.doors);
  for (const [key,value] of Object.entries({ hero: 0.35,tower: 1,padRadius: 0.9,barn: 3.2 }))
    required(foot[key]===value && (!FOOTPRINT || FOOTPRINT[key]===value),'footprint '+key);
  required(map.barn.r===foot.barn,'barn radius');
  const home=map.regions.find(r=>r.chapter===1).rect;
  required(home[2]-home[0]===26.5 && home[3]-home[1]===39,'compact opening clearing');
  const first=openingPlot(map);
  required(point(map.heroStart) && first && distance(map.heroStart,first.pad)<=4
    && map.plots.every(p=>distance(map.heroStart,p.pad)>foot.padRadius && distance(map.heroStart,coordinates(p))>FOOTPRINT.nearRadius),'hero start beside the recommended opening plot '+first?.id);
  const bounds=[map.bounds.minX,map.bounds.minZ,map.bounds.maxX,map.bounds.maxZ];
  for (const area of map.regions) {
    const r=area.rect;
    required(chapterId(area.chapter) && r.length===4 && r.every(finite) && r[0]<r[2] && r[1]<r[3]
      && inside(r.slice(0,2),bounds) && inside(r.slice(2),bounds),'invalid map rectangle');
  }
  const ground = map.paths.filter(p=>!p.air), segments=new Map();
  required(ground.map(p=>p.id).join(',')==='N,E,W,S' && map.paths.length===4 && map.burrows.length===4,'four ground roads and mouths');
  required(new Set(map.paths.map(p=>p.id)).size===map.paths.length,'duplicate path id');
  // v2.2 (playtest: "Y자가 이런의미가 아닌데"): one stem into the barn. Every ground road ends at the first road's
  // barn door, and every road after the first joins the road network: from a corner of a road of its chapter or an
  // earlier one it walks that road's segments to the door (sim/world.js sharedRun). No road reaches the barn any
  // other way.
  const stem=ground[0]?.points.at(-1), knots=[...doors];
  required(!!stem && doors.some(d=>distance(d,stem)<1e-6),'the first road ends at a barn door');
  for (const path of map.paths) {
    const name='path '+path.id, pts=path.points;
    required(chapterId(path.chapter) && typeof path.air==='boolean',name+' shape');
    if (pts.length<2 || !pts.every(p=>point(p) && inside(p,bounds))) { errors.push(name+' vertices'); continue; }
    const end=pts.at(-1);
    required(path.air ? distance(end,coordinates(map.barn))<=foot.barn+1 : !!stem && distance(end,stem)<1e-6,name+' barn approach');
    if (!path.air && path!==ground[0]) {
      // The junction: the first corner of the longest stretch it shares with an earlier (or same-chapter) road.
      let run=0;
      for (const other of ground) if (other!==path && other.chapter<=path.chapter) run=Math.max(run,sharedRun(pts,other.points));
      required(run>0,name+' joins the road network');
      let left=run, k=pts.length-1;
      while (left>1e-9 && k>0) { left-=distance(pts[k],pts[k-1]); k--; }
      if (run>0 && k>0) knots.push(pts[k]);
    }
    const holes=map.burrows.filter(b=>b.pathId===path.id);
    const mouth=holes[0], yaw=Math.atan2(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]);
    required(holes.length===1 && distance(coordinates(mouth),pts[0])<1e-6 && mouth.chapter===path.chapter
      && mouth.spawnD===0 && mouth.entryPointIndex===0 && mouth.s===1.6 && Math.cos(mouth.yaw-yaw)>1-1e-9,name+' burrow');
    for (const [index,[a,b]] of edges(path).entries()) {
      const len=distance(a,b);
      required(len>0,name+' repeated vertex');
      if (path.air || !len) continue;
      // A stretch two roads share is one road on the ground: checked once, with every road that walks it.
      const key=[...a,...b].join(',');
      if (!segments.has(key)) segments.set(key,{ a,b,uses:[] });
      segments.get(key).uses.push({ id:path.id,index });
      const steps=Math.ceil(len*4);
      for (let i=0;i<=steps;i++) {
        const p=between(a,b,i/steps);
        if (!map.regions.some(r=>r.chapter<=path.chapter && inside(p,r.rect))) {
          errors.push(name+' leaves an open clearing at '+p); break;
        }
      }
    }
  }
  // Roads keep a full 2.2 m road width apart, except next to the barn doors and where one joins another.
  const unique=[...segments.values()];
  for (const [i,s] of unique.entries()) for (const t of unique.slice(i+1)) {
    if (s.uses.some(u=>t.uses.some(v=>u.id===v.id && Math.abs(u.index-v.index)===1))) continue;
    if (segmentGap(s.a,s.b,t.a,t.b)>=2.2) continue;
    const clash=(u,v)=>outsideDoors(u.a,u.b,knots).some(([a,b])=>segmentGap(a,b,v.a,v.b)<2.2);
    required(!clash(s,t) && !clash(t,s),'overlapping roads '+s.uses[0].id+' / '+t.uses[0].id);
  }
  const grids = CHAPTERS.map((_,i)=>reachableGrid(map,i+1));
  required(grids[0](map.heroStart),'hero start blocked');
  const expectedPlots = 'N1 N2 N3 N6 E1 E2 H1 W1 W2 W3 W5 H3 H4 S2 F1 A1 A2 B1 C1 C2 F3 F4 C3'.split(' ');
  // A site opens with the stage whose clearing holds its tower body and pad (no per-stage count, no build limit).
  for (const [i,count] of [12,7,2,2,0,0,0,0].entries())
    required(map.plots.filter(p=>p.chapter===i+1).length===count,'combat unlocks at stage '+(i+1));
  for (const plot of map.plots) {
    const first=Math.max(map.regions.find(r=>inside(coordinates(plot),r.rect,foot.tower))?.chapter??99,
      map.regions.find(r=>inside(plot.pad,r.rect,foot.padRadius))?.chapter??99);
    required(first===plot.chapter,'plot '+plot.id+' opens with its clearing (stage '+first+')');
  }
  required(map.plots.filter(p=>p.high).every(p=>/^H\d$/.test(p.id)) && map.plots.filter(p=>/^H\d$/.test(p.id)).every(p=>p.high),'high-ground ids');
  required(map.plots.length===expectedPlots.length && expectedPlots.every(id=>map.plots.some(p=>p.id===id)),'plot roster');
  for (const [i,plot] of map.plots.entries()) {
    const p=coordinates(plot), pad=plot.pad, name='plot '+plot.id;
    required(chapterId(plot.chapter) && point(p) && point(pad),name+' shape');
    required(map.plots.slice(i+1).every(q=>distance(p,coordinates(q))>=3.5),name+' plot spacing');
    required(map.burrows.every(b=>distance(p,coordinates(b))>=6),name+' mouth clearance');
    required(ground.every(path=>toPath(p,path)>=2.6),name+' road clearance');
    const verge=Math.min(...ground.map(path=>toPath(p,path)))-1.2;
    required(verge>=2 && verge<=3,name+' outside roadside band');
    required(map.regions.some(r=>r.chapter<=plot.chapter && inside(p,r.rect,foot.tower)),name+' outside open region');
    required(distance(p,coordinates(map.barn))>=foot.barn+foot.tower,name+' overlaps the barn');
    required(distance(p,pad)>=2.1 && ground.every(path=>toPath(pad,path)>=1.1+foot.padRadius),name+' pad offset or road clearance');
    required(distance(pad,coordinates(map.barn))>=foot.barn+foot.padRadius,name+' pad overlaps the barn');
    required(map.plots.every(q=>distance(pad,coordinates(q))>=foot.tower+foot.padRadius),name+' pad overlaps tower');
    required(map.plots.slice(i+1).every(q=>distance(pad,q.pad)>=2*foot.padRadius),name+' overlapping pads');
    required(grids[plot.chapter-1]?.(pad),name+' pad unreachable');
    required(map.regions.some(r=>r.chapter<=plot.chapter && inside(pad,r.rect,foot.padRadius)),name+' pad outside open region');
    if (plot.id.startsWith('F')) required(ground.filter(path=>toPath(p,path)<=6).length>=2,name+' needs two lanes');
  }
  errors.push(...checkCoverage(map));
  for (const c of map.crateSpots) {
    const p=coordinates(c);
    required(map.burrows.every(b=>distance(p,coordinates(b))>=3) && grids[c.chapter-1]?.(p) && distance(p,coordinates(map.barn))<=18
      && map.plots.every(q=>distance(p,coordinates(q))>=1.6 && distance(p,q.pad)>=1.6),'crate '+p+' clearance/reach');
  }
  for (const d of map.decor) {
    const p=coordinates(d), name=d.kind+' at '+p;
    required(decorKinds.includes(d.kind) && point(p) && finite(d.yaw) && finite(d.s) && d.s>0 && inside(p,bounds),name+' shape');
    const ch=d.chapter??1;
    required(chapterId(ch) && (d.until===undefined || (chapterId(d.until) && ch<d.until)),name+' visibility');
    required(distance(p,coordinates(map.barn))>=foot.barn+1.2
      && map.paths.every(path=>toPath(p,path)>=2.3)
      && map.plots.every(q=>distance(p,coordinates(q))>=foot.tower+1.2 && distance(p,q.pad)>=foot.padRadius+1.2),name+' clearance');
  }
  required(map.decor.length>=300 && map.decor.length<=550 && decorKinds.every(k=>map.decor.some(d=>d.kind===k)),'forest roster');
  required(map.crateSpots.length>=35 && map.crateSpots.length<=45 && map.regions.every(r=>map.crateSpots.some(c=>c.chapter===r.chapter)),'crate roster');
  for (const gate of map.barricades) {
    const dx=Math.sin(gate.yaw)*0.1, dz=Math.cos(gate.yaw)*0.1;
    const sides=[-1,1].map(sign=>map.regions.find(r=>inside([gate.x+sign*dx,gate.z+sign*dz],r.rect))?.chapter);
    required(finite(gate.len) && gate.len>0 && sides.every(chapterId) && sides[0]!==sides[1]
      && Math.max(...sides)===gate.chapter,'gate away from opening at '+coordinates(gate));
  }
  // A valid gate midpoint alone cannot detect a missing or shortened fence.
  // Measure each shared edge between successive region corners, in both axes.
  const cuts=[0,1].map(axis=>[...new Set(map.regions.flatMap(r=>[r.rect[axis],r.rect[axis+2]]))].sort((a,b)=>a-b));
  for (const axis of [0,1]) {
    const along=cuts[1-axis], normal=axis?'z':'x', tangent=axis?'x':'z';
    for (const edge of cuts[axis]) for (let i=1;i<along.length;i++) {
      const start=along[i-1], end=along[i], mid=(start+end)/2;
      const sides=[-0.01,0.01].map(d=>map.regions.find(r=>inside(axis?[mid,edge+d]:[edge+d,mid],r.rect))?.chapter);
      if (!sides.every(chapterId) || sides[0]===sides[1]) continue;
      const pieces=map.barricades.filter(g=>g.chapter===Math.max(...sides) && Math.abs(g[normal]-edge)<1e-6 &&
        Math.abs(axis?Math.sin(g.yaw):Math.cos(g.yaw))<1e-6).sort((a,b)=>a[tangent]-b[tangent]);
      let covered=start;
      for (const g of pieces) if (g[tangent]-g.len/2<=covered+1e-6) covered=Math.max(covered,g[tangent]+g.len/2);
      required(covered>=end-1e-6,'gap in forest wall at '+normal+'='+edge+' between '+start+' and '+end);
    }
  }
  return errors;
}

export function waveBudgets(waves = WAVES, catalog = ENEMIES) {
  let number = 0, previous = 0;
  return waves.flatMap((chapter,i) => chapter.map(({groups}) => {
    // Bosses and crowned packs (v2.1) are set pieces outside the ramp: they keep their authored count.
    const rawHp = groups.reduce((sum,g) => {
      const enemy=catalog[g.enemy];
      return sum + (enemy?.boss || g.pack ? 0 : (enemy?.hp ?? NaN)*g.count);
    },0);
    const ratio = previous ? rawHp/previous : null;
    previous = rawHp;
    return { wave: ++number, chapter: i+1, rawHp, ratio,
      seconds: Math.max(...groups.map(g=>g.delay+(g.count-1)*g.interval)) };
  }));
}

// Authored neutral waves, including their bosses and guaranteed crowned animals.
// Minutes and combat investment at the third wave are the normal snapshot medians.
export function healthByRoad(groups,stage,local,tuning=TUNING,mod=null,lane=null) {
  const c={s:{mode:'story',chapter:stage,difficulty:'normal'},paths:new Map(MAP.paths.map(p=>[p.id,p])),
    data:{TUNING:tuning,WAVES}};
  return roadHealth(c,(stage-1)*STAGE_WAVES+local+1,groups,mod,lane);
}
// v3.2.0 what the layout's validators price a leader at. A wave's front shares and a stage's exposure-adjusted pressure are rules of the layout (waves.js
// lays a wave out from LAYOUT, the 3.1.8 numbers, because a saved crown plan names its groups by index), so the leaders in them cost what the layout was
// built from: LAYOUT's bossHpMul, returnBossHp and finaleHpByBoss, with everything else (the animals' lift included) as the live tuning has it. A leader's
// live health (late.js LIFT: finale, visiting, leaderHp, slots) is threat tuning, bounded by the measured gates of tools/targets.mjs and never by these
// two rules: lifting it moves no front share here (tests/data.test.mjs).
export const layoutLeaders=(tuning=TUNING)=>({...tuning,bossHpMul:LAYOUT.bossHpMul,returnBossHp:LAYOUT.returnBossHp,finaleHpByBoss:LAYOUT.finaleHpByBoss});
// The front-share window is a rule of one wave, so the whole wave is priced from the layout: the leaders as above and the animals at LAYOUT's chapterHpMul
// too (a leader's share of a wave is its health against the animals', and the animals' lift moves that ratio by up to a tenth of a share in the late
// stages; for a wave without a leader the lift is a uniform factor and no front share moves by it, a thousandth at most: tests/data.test.mjs).
export const layoutWave=(tuning=TUNING)=>({...layoutLeaders(tuning),chapterHpMul:LAYOUT.chapterHpMul});
export function pressureIndex(waves=WAVES,tuning=TUNING,summaries=SNAPSHOTS) {
  const priced=layoutLeaders(tuning);
  return waves.map((waveList,i)=>{
    const total=waveList.reduce((sum,w,j)=>sum+Object.values(healthByRoad(w.groups,i+1,j,priced)).reduce((a,b)=>a+b,0),0);
    const roads=fronts(i+1).flat(), mean=roads.reduce((sum,id)=>sum+roadLength[id],0)/roads.length;
    const {minutes,army}=summaries[i]??{};
    return total/minutes/(army*mean/60.9);
  });
}
// A stage without recorded measurements (a partial --record) is not held to its snapshot; its data is still checked by checkWaves,
// checkChapters and checkTuning.
export function checkPressure(waves=WAVES,tuning=TUNING) {
  const indices=pressureIndex(waves,tuning);
  const errors=indices.flatMap((index,i)=>!SNAPSHOTS[i] || !pressureLow(i+1,index,indices[i-1],indices[AUTHORED_STAGES]) ? [] :
    ['stage '+(i+1)+' exposure-adjusted pressure '+index.toFixed(2)+' (previous '+indices[i-1]?.toFixed(2)+')']);
  for (let i=0;i<waves.length;i++) {
    const stage=i+1, target=TARGETS[i], summary=SNAPSHOTS[i];
    if (!summary) continue;
    const rows=measurements.filter(r=>r.stage===stage);
    if (rows.length!==2 || ![1,2].every(seed=>rows.some(r=>r.seed===seed))) {
      errors.push('stage '+stage+' needs two measured seeds'); continue;
    }
    for (const row of rows) {
      for (const profile of ['normal','good','lazy']) {
        const measured=profile==='normal' ? row : row[profile];
        if (!measured) { errors.push('stage '+stage+' missing '+profile+' seed '+row.seed); continue; }
        const opening=practiceSim(stage,{seed:row.seed,skill:profile,holdIntro:true,manualUpgrade:true,nearTowers:true,
          data:{WAVES:waves,TUNING:tuning,jackpots:profile!=='good'}}).save();
        if (stageDigest(stage,row.seed,opening,waves,tuning)!==measured.inputHash ||
            measured.openingIncome!==opening.checkpoints.wave.income)
          errors.push('stage '+stage+' seed '+row.seed+' inputs changed ('+profile+'); rerun the short snapshot check');
      }
      const next=measurements.find(r=>r.stage===stage+1 && r.seed===row.seed);
      if (next && !(row.closedIncome>=next.openingIncome))
        errors.push('stage '+stage+' seed '+row.seed+' practice budget exceeds observed earnings');
      // A lost late sample ends where it ended: its budget gate reads only the cleared ones.
      if (row.good && (row.good.jackpots!==0 || row.good.peak>WAVE.fieldLimit ||
          (next?.good && row.good.cleared && !(row.good.closedIncome>=next.good.openingIncome))))
        errors.push('stage '+stage+' seed '+row.seed+' jackpot-free clear or practice budget');
      if (row.lazy && (row.lazy.peak>WAVE.fieldLimit || !lazyPass(stage,row.lazy)))
        errors.push('stage '+stage+' seed '+row.seed+' lazy result');
      if (stage===2 || stage===3) {
        const prior=measurements.find(r=>r.stage===stage-1 && r.seed===row.seed);
        const source=prior?.lazy;
        if (!source?.cleared || !row.carry || row.carry.inputHash!==source.nextInputHash ||
            row.carry.openingIncome!==source.closedIncome || row.carry.peak>WAVE.fieldLimit || !carryPass(row.carry))
          errors.push('stage '+stage+' seed '+row.seed+' lazy carry');
      }
      if (!densityPass(stage,row)) errors.push('stage '+stage+' seed '+row.seed+' density');
      if ((!row.cleared && mustClear(stage)) || row.peak>WAVE.fieldLimit ||
        (stage>=3 && stage<=6 && !(row.packetWindows>0 && row.quietWindows>0))) errors.push('stage '+stage+' seed '+row.seed+' clear/field/collection');
    }
    if (SNAPSHOTS[i-1] && !isLate(stage) && summary.barn>SNAPSHOTS[i-1].barn) errors.push('stage '+stage+' normal median barn increased');
    if (!goodClearsOk(stage,rows.filter(r=>r.good?.cleared).length)) errors.push('stage '+stage+' jackpot-free good bot clears too few samples');
    if (!goodBarnOk(stage,rows.reduce((sum,r)=>sum+r.good?.barn,0)/rows.length)) errors.push('stage '+stage+' jackpot-free good bot leaves too little barn');
    if (!(summary.killsMin>=target.killsMin && barnPass(stage,summary.barn) && durationPass(stage,summary.minutes,rows.some(r=>r.cleared))))
      errors.push('stage '+stage+' measured targets');
  }
  if (SNAPSHOTS.slice(AUTHORED_STAGES).every(Boolean)) {
    // The late gates over the recorded samples (stage-check prints the same ones): the normal curve, the good bot's lost samples and
    // where they were, stage 11 against its neighbours (the medians of stages 9-19), and the non-boss share of the barn lost.
    const lateRows=measurements.filter(r=>isLate(r.stage)), normal=SNAPSHOTS.slice(AUTHORED_STAGES).map(r=>r.barn);
    const goodMedian=stage=>{ const pair=lateRows.filter(r=>r.stage===stage); return pair.reduce((sum,r)=>sum+(r.good?.barn??0),0)/pair.length; };
    const late=lateSummary(normal,lateRows.filter(r=>r.good && !r.good.cleared).map(r=>r.stage),
      {normal,good:Array.from({length:STORY_STAGES-AUTHORED_STAGES},(_,i)=>goodMedian(AUTHORED_STAGES+1+i))},lateRows.flatMap(r=>[r.bites,r.good?.bites]));
    if (!late.bitesOk) errors.push('late stages leave the normal bot untouched too often');
    if (!late.goodOk) errors.push('the jackpot-free good bot lost too many late samples, or all at one stage');
    if (!late.spikeOk) errors.push('stage '+SPIKE_STAGE+' is a lone spike');
    if (!late.nonBossOk) errors.push('too little of the late barn loss comes from animals that are not leaders');
  }
  const measured=SNAPSHOTS.filter(Boolean), duration=measured.reduce((sum,r)=>sum+r.minutes,0);
  const range=measured.length===STORY_STAGES ? fullCampaignMinutes : measured.length===AUTHORED_STAGES ? campaignMinutes : null;
  if (range && !(duration>=range[0] && duration<=range[1])) errors.push('campaign snapshot minutes '+duration);
  return errors;
}
export function checkWaves(waves = WAVES, map = MAP, chapters = CHAPTERS, catalog = ENEMIES) {
  const errors=[], seen=new Set();
  if (waves.length!==STORY_STAGES) errors.push('expected '+STORY_STAGES+' stages of waves');
  const priced=layoutWave();
  waves.forEach((list,i)=>{
    const stage=i+1, roads=map.paths.filter(p=>p.chapter<=stage).map(p=>p.id);
    if (list.length!==STAGE_WAVES) errors.push('wave count in stage '+stage);
    const available=chapters.slice(0,stage).flatMap(ch=>ch.newEnemies);
    list.forEach(({groups,tip,crunch,champions},j)=>{
      const name='wave '+(i*STAGE_WAVES+j+1), finale=j===STAGE_WAVES-1;
      if (!groups.length || (tip!==undefined && !words(tip))) errors.push(name+' empty wave/tip');
      if (champions!==undefined && !(Number.isInteger(champions) && champions>=1 && champions<=WAVE.maxChamps &&
          tip && i*STAGE_WAVES+j+1>=WAVE.champFrom && !finale)) errors.push(name+' champion lesson');
      for (const g of groups) {
        const enemy=catalog[g.enemy];
        if (!enemy || !roads.includes(g.path) || (!enemy.boss && !available.includes(g.enemy)) ||
          UNPLACED.includes(g.enemy)) errors.push(name+' illegal route/enemy '+g.path+'/'+g.enemy);
        if (g.startD!==undefined) errors.push(name+' story startD on '+g.path);
        if (g.minInterval!==undefined && !(finite(g.minInterval) && g.minInterval>0 && g.minInterval<=5))
          errors.push(name+' invalid minInterval on '+g.path);
        if (!(Number.isInteger(g.count) && g.count>=1 && finite(g.interval) && g.interval>0 &&
          finite(g.delay) && g.delay>=0 && typeof g.elite==='boolean')) errors.push(name+' malformed group');
        if (g.pack && !(crunch==='pack' && g.elite && g.count>=2 && g.count<=4 && seen.has(g.enemy))) errors.push(name+' crowned pack');
      }
      for (const g of groups) seen.add(g.enemy);
      if (roads.some(id=>!groups.some(g=>g.path===id))) errors.push(name+' missing open road');
      if (crunch && !(words(tip) && (crunch==='pack' ? groups.some(g=>g.pack) : crunch==='pincer' && roads.length>1))) errors.push(name+' crunch');
      const chiefs=groups.filter(g=>catalog[g.enemy]?.boss);
      if (chiefs.some(g=>g.count!==1 || g.elite) || (finale && chiefs.map(g=>g.enemy).join()!==finaleOf(i)?.join()))
        errors.push(name+' boss lineup');
      if (finale && i<4 && chiefs[0]?.path!==chapters[i].newPaths[0]) errors.push(name+' boss burrow');
      if (chiefs.length>1 && (new Set(chiefs.map(g=>g.path)).size!==chiefs.length ||
        chiefs.slice(1).some((g,k)=>g.delay-chiefs[k].delay<12 || g.delay-chiefs[k].delay>15))) errors.push(name+' boss stagger');
      if (stage>=2) {
        const scenarios=[[null,null]];
        if (!crunch && !chiefs.length) {
          scenarios.push(['swarm',null]);
          if (stage>=WAVE.surgeFrom) for (const id of roads) scenarios.push(['surge',id]);
        }
        for (const [mod,lane] of scenarios) {
          const hp=healthByRoad(groups,stage,j,priced,mod,lane), first=fronts(stage)[0].reduce((n,id)=>n+(hp[id]??0),0);
          const share=first/Object.values(hp).reduce((a,b)=>a+b,0);
          if (!validFrontShare(share,j%2===0))
            errors.push(name+' '+(mod??'neutral')+' '+(lane??'')+' front HP share '+share.toFixed(3));
        }
      }
    });
  });
  const opening=waves[0]?.[0]?.groups??[];
  if (!opening.length || !opening.every(g=>g.enemy==='mouse' && g.path==='N') || !opening.some(g=>g.delay===0)) errors.push('opening mice');
  for (const id of Object.keys(catalog)) if (!UNPLACED.includes(id) && !seen.has(id)) errors.push('missing enemy '+id);
  return errors;
}

export function checkChapters(chapters = CHAPTERS, map = MAP) {
  const errors=[], unlocked=new Set(), introduced=new Set();
  if (chapters.length!==STORY_STAGES) errors.push('expected '+STORY_STAGES+' stage records');
  // The acts tile stages 9 to 20 in order, three stages each.
  if (ACTS.length!==4 || ACTS.some((a,i)=>a.id!==i+1 || a.from!==AUTHORED_STAGES+1+3*i || a.to!==a.from+2 || !words(a.name)) || ACTS.at(-1).to!==STORY_STAGES) errors.push('acts');
  for (const [i,ch] of chapters.entries()) {
    const n=i+1, paths=map.paths.filter(p=>p.chapter===n).map(p=>p.id);
    if (ch.id!==n || ![ch.name,ch.intro,ch.clear].every(words) || ch.bosses?.join()!==finaleOf(i)?.join() || !ENEMIES[ch.boss]?.boss
      || !(ch.buildTime>=0 && ch.buildTime<=15) || !(ch.countdown>=5 && ch.countdown<=6) || (i===0 ? !(Number.isSafeInteger(ch.startMoney) && ch.startMoney>=0) :
        !(Number.isInteger(ch.gift) && ch.gift>0))) errors.push('invalid chapter '+n);
    if (ch.newPaths.length!==paths.length || paths.some(id=>!ch.newPaths.includes(id))) errors.push('new paths in chapter '+n);
    // 3.2.0 acts: every late stage names its act and has a name, an intro and a clear line of its own (stages 9-20 are not a rotation any more).
    if (isLate(n)) {
      const act=actOf(n);
      if (!act || ch.act!==act.id || ch.actTitle!==actTitle(n)) errors.push('act of chapter '+n);
      for (const key of ['name','intro','clear']) if (chapters.some((other,j)=>j!==i && isLate(j+1) && other[key]===ch[key])) errors.push('repeated '+key+' in chapter '+n);
    } else if (ch.act!==undefined) errors.push('act of chapter '+n);
    const tour=ch.tour;
    // v2.1: chapter 5 opens no road of its own (flyers use the roads); its camera sweeps the open ones.
    const toured=ch.newPaths.length ? ch.newPaths : map.paths.filter(p=>p.chapter<=n).map(p=>p.id);
    if (!tour || !Array.isArray(tour.paths) || !tour.paths.length || !tour.paths.every(id=>toured.includes(id))
      || !(finite(tour.seconds) && tour.seconds>0 && tour.seconds<=6)) errors.push('intro tour in chapter '+n);
    for (const id of ch.unlock) {
      if (!families.includes(id) || unlocked.has(id) || (TOWERS && TOWERS[id]?.unlockChapter!==n)) errors.push('unlock '+id+' in chapter '+n);
      unlocked.add(id);
    }
    // 3.4.0 모든 초소를 처음부터: a stage's spotlight (the towers its briefing puts first) names families, once each; stage 1's starter
    // cards are among its own unlocks.
    const spot=ch.spotlight ?? [];
    if (!Array.isArray(spot) || spot.some(id=>!families.includes(id)) || new Set(spot).size!==spot.length) errors.push('spotlight in chapter '+n);
    if (ch.starter!==undefined && (i!==0 || !Array.isArray(ch.starter) || !ch.starter.length || ch.starter.some(id=>!ch.unlock.includes(id) || !spot.includes(id))))
      errors.push('starter in chapter '+n);
    for (const id of ch.newEnemies) {
      if (!ENEMIES[id] || ENEMIES[id].boss || introduced.has(id)) errors.push('chapter enemy '+id);
      introduced.add(id);
    }
  }
  if (families.some(id=>!unlocked.has(id))) errors.push('missing tower unlock');
  // 3.4.0 (owner: "처음부터 초소 제한없이 다 설치할수있게 해주고"): every family is built from stage 1.
  if (families.some(id=>!chapters[0]?.unlock.includes(id) || (TOWERS && TOWERS[id]?.unlockChapter!==1))) errors.push('every tower opens in stage 1');
  if (BASE_ANIMALS.some(id=>id!=='toad' && !introduced.has(id))) errors.push('missing enemy introduction');
  return errors;
}

// 3.2.0 keystone (결단) cards
const keystoneIds = ['trapMaster','venomWoods','bombardier','thunderWoods','iceKingdom','barnKeeper'];
const perkIds = [
  'slingRate','cannonRadius','fountainSlow','hiveBee','shroomChain','mirrorHeat','trapStock','puffWide','strawQuick',
  'allDmg','allRange','heroDmg','magnet','speed','auraRange','waveBonus','discount','wetShock','shatter',
  'plague','shrapnel','mark','cheer','ultCharge','acornValue','goldChance','crit','chainPop','bossHunter',
  'doubleShot','blessing','goldenAcorn','acornBag','honeyWide','honeyQuick','rallyLong','rallyQuick',
  ...keystoneIds,
];
const perkMax = { acornBag: 99, honeyWide: 2, honeyQuick: 2, rallyLong: 2, rallyQuick: 2 };
const addOnly = ['slow','bees','chains','traps','crit','cheer','goldChance'];
function validEffect(e, registry) {
  if (!e || !Object.hasOwn(statNames,e.kind)) return false;
  const keys = (...allowed) => Object.keys(e).every(k=>k==='kind' || allowed.includes(k));
  const permits = name => statNames[e.kind].includes(name) && (!registry || registry[e.kind]?.includes(name));
  if (e.kind==='multi') return keys('effects') && permits('effects') && Array.isArray(e.effects) && e.effects.length>0
    && e.effects.every(child=>validEffect(child,registry));
  if (e.kind==='instant') return keys('money','perChapter') && permits('money') && Number.isInteger(e.money) && e.money>0 && e.perChapter===true;
  if (e.kind==='special') return keys('key') && permits(e.key);
  const op=addOnly.includes(e.stat)?'add':'mul';
  if (e.kind==='towerStat') {
    if (![...families,'all'].includes(e.family) || !keys('family','stat',op)) return false;
  } else if (!keys('stat',op)) return false;
  return permits(e.stat) && finite(e[op]) && e[op]>0;
}

export function checkPerks(perks = PERKS, registry = PERK_STATS) {
  const errors=[];
  if (perks.length!==perkIds.length || perkIds.some(id=>!perks.some(p=>p.id===id))) errors.push('perk roster');
  if (PERK_RULE && !(Number.isInteger(PERK_RULE.keystoneFrom) && PERK_RULE.keystoneFrom>AUTHORED_STAGES && PERK_RULE.keystoneFrom<=STORY_STAGES
    && finite(PERK_RULE.weights?.keystone) && PERK_RULE.weights.keystone>0 && finite(PERK_RULE.minBarnDamage) && PERK_RULE.minBarnDamage>0 && PERK_RULE.minBarnDamage<=1))
    errors.push('keystone rules');
  if (SUPPLY && !(Number.isInteger(SUPPLY.picks) && SUPPLY.picks>=0 && Number.isInteger(SUPPLY.keystones) && SUPPLY.keystones>=0 && SUPPLY.keystones<=PERK_RULE?.cards
    && Number.isInteger(SUPPLY.stride) && SUPPLY.stride>PERK_RULE?.rerolls && Number.isInteger(SUPPLY.saltKeystone) && Number.isInteger(SUPPLY.saltShuffle)
    && Math.abs(SUPPLY.saltKeystone-SUPPLY.saltShuffle)>PERK_RULE?.cards))
    errors.push('supply rules');
  for (const p of perks) {
    const bag=p.id==='acornBag';
    if (![p.name,p.desc].every(words) || !['common','rare','epic'].includes(p.rarity)
      || p.max!==(perkMax[p.id]??(p.rarity==='epic'?1:3)) || Boolean(p.fallback)!==bag || p.lastOfferChapter!==undefined
      || !Array.isArray(p.tags) || !p.tags.every(t=>typeof t==='string') || !validEffect(p.effect,registry)) errors.push('perk '+p.id);
    if (bag && (p.rarity!=='common' || p.effect?.kind!=='instant' || p.effect.money!==100)) errors.push('fallback card');
    if (Boolean(p.keystone)!==keystoneIds.includes(p.id)) errors.push('keystone flag '+p.id);
    if (p.keystone) {
      // A keystone: an epic whose effect is a multi of gains and losses, words for each, one family at most.
      // A mul under 1 is a loss, except on a price, a wait or the barn's damage taken, where lower is better.
      const lower=e=>['barnDamage','upgradeCost','honeyCd','rallyCd'].includes(e.stat), kids=p.effect?.effects ?? [];
      const gain=e=>lower(e) ? (e.mul??1)<1 : (e.mul??1)>1 || (e.add??0)>0, loss=e=>lower(e) ? (e.mul??1)>1 : (e.mul??1)<1;
      if (p.rarity!=='epic' || p.effect?.kind!=='multi' || !kids.some(gain) || !kids.some(loss) || kids.some(e=>e.kind==='instant' || e.kind==='special')
        || !words(p.up) || !words(p.down) || p.desc!==p.up+' '+p.down || p.tags.length>1 || p.tags.some(t=>!families.includes(t))
        || kids.some(e=>e.kind==='towerStat' && e.family!=='all' && !families.includes(e.family))) errors.push('keystone '+p.id);
    }
    if (p.id==='goldenAcorn') {
      const [gift,bonus]=p.effect?.effects??[];
      if (p.effect?.kind!=='multi' || p.effect.effects.length!==2 || gift?.kind!=='instant' || gift.money!==300
        || bonus?.kind!=='eco' || bonus.stat!=='coinValue' || bonus.mul!==1.08) errors.push('goldenAcorn effects');
    }
  }
  return errors;
}

export function checkText({ STORY,ENEMY_INTRO,TIPS,HOWTO } = copy) {
  const errors=[];
  if (![STORY?.tagline,STORY?.lost].every(words) || STORY?.bossRule!=='보스가 곳간에 닿으면 크게 털려요!' || STORY?.bearRule!=='곰이 곳간에 닿으면 져요!'
    || STORY.chapters?.length!==CHAPTERS.length || !STORY.chapters.every((ch,i)=>ch.intro===CHAPTERS[i].intro && ch.clear===CHAPTERS[i].clear)
    || !Array.isArray(STORY.finale) || STORY.finale.length<1 || !STORY.finale.every(words)) errors.push('story text');
  for (const id of [...Object.keys(ENEMIES),'elite','plated']) if (!words(ENEMY_INTRO?.[id])) errors.push('missing introduction '+id);
  // 3.4.0: four more for the dandelion and the scarecrow (the build-phase lessons cycle through them, ui/index.js).
  if (!Array.isArray(TIPS) || TIPS.length<15 || TIPS.length>30 || !TIPS.every(words)) errors.push('tips');
  if (!Array.isArray(HOWTO) || HOWTO.length<5 || HOWTO.length>6 ||
    !HOWTO.every(card=>words(card.title) && words(card.body) && typeof card.icon==='string' && card.icon.length)) errors.push('how-to cards');
  return errors;
}

export function checkRoles(catalog=TOWERS) {
  const errors=[], tags=list=>Array.isArray(list) && list.every(t=>ROLE_TAGS.includes(t)) && new Set(list).size===list.length;
  for (const [id,f] of Object.entries(catalog)) {
    const ok=(strong,weak)=>tags(strong) && tags(weak) && strong.every(t=>!weak.includes(t));
    if (!['attack','support','economy'].includes(f.kind) || !ok(f.strong,f.weak)
      // 3.4.0: a support either slows (the fountain) or guards (the scarecrow takes a leader's stop for its neighbours).
      || (f.kind==='support') !== ['slow','guard'].includes(f.support) || (f.kind==='economy' && (f.strong.length || f.weak.length)))
      errors.push('roles of '+id);
    for (const b of Object.values(f.branches)) if (!ok(b.strong??f.strong,b.weak??f.weak)) errors.push('roles of '+b.id);
  }
  return errors;
}
// §20.D D9: damage per acorn rises with level on each branch's primary metric and no level
// exceeds the Lv5 budget (1.35× Lv1).
export function checkEfficiency(catalog=TOWERS, table=efficiencyTable) {
  const errors=[], cap=EFFICIENCY.curve.at(-1)+1e-9;
  for (const family of Object.keys(catalog)) {
    const rows=table(family);
    if (!rows.length) continue;
    const pre=rows.filter(r=>!r.key);
    if (pre.some((r,i)=>i && r.ratio<pre[i-1].ratio-1e-9) || pre.some(r=>r.ratio<1-1e-9 || r.ratio>cap))
      errors.push('efficiency of '+family+' Lv1–3');
    for (const key of ['A','B']) {
      const br=rows.filter(r=>r.key===key);
      if (br.some(r=>r.ratio<1-1e-9 || r.ratio>cap) || br[1].ratio<br[0].ratio-1e-9)
        errors.push('efficiency of '+family+' branch '+br[0].id);
    }
  }
  return errors;
}
// These per-stage tables hold the eight authored stages; stages 9-20 read their last entry (constants.js retryGiftOf, feverKills).
export function checkConstants() {
  const errors=[];
  if (FEVER && !(Array.isArray(FEVER.kills) && FEVER.kills.length===AUTHORED_STAGES && FEVER.kills.every(n=>finite(n) && n>=1) && FEVER.coins===1))
    errors.push('fever kills per chapter');
  if (WAVE && !(Array.isArray(WAVE.champChance) && WAVE.champChance.length===AUTHORED_STAGES && WAVE.champChance.every(p=>p>=0 && p<=1)
    && Array.isArray(WAVE.champTwo) && WAVE.champTwo.length===AUTHORED_STAGES && WAVE.champTwo.every(p=>p>=0 && p<=1) && WAVE.champFrom>=1))
    errors.push('champion rates');
  // 3.2.0 hero evolutions: Lv5, 10, 15, 20, 25 and 29, rising; the throw stops growing at the Lv20 one; the new ones widen, never harden.
  if (HERO && !(HERO.evolveAt.length===6 && HERO.evolveAt.every((n,i)=>Number.isInteger(n) && n>(HERO.evolveAt[i-1]??0)) && HERO.damageCap===HERO.evolveAt[3]))
    errors.push('hero evolutions');
  if (LOGROLL && !(LOGROLL.evolvedStage===5 && LOGROLL.evolvedWidth>LOGROLL.width && LOGROLL.evolvedHits>LOGROLL.maxHits)) errors.push('evolved log roll');
  if (ULT && !(ULT.evolvedStage===6 && ULT.evolvedBurst>ULT.burst && ULT.evolutionStages===4)) errors.push('evolved log burst');
  // 3.2.3: the burning log is one skill: its two halves' boss caps stay within the fifth the two skills took apart, its fire patches overlap along the road
  // and grow at Lv29, the boomerang's damage table has an entry for every hero stage and never falls, and the horn's gauge has numbers to wait on.
  if (ULT && LOGROLL && !(ULT.bossCap+LOGROLL.bossCap<=0.2+1e-9)) errors.push('burning log boss caps');
  if (FIRE && !(FIRE.evolvedStage===6 && FIRE.evolvedRadius>FIRE.radius && FIRE.evolvedTime>FIRE.time && FIRE.spacing<=2*FIRE.radius && FIRE.pct>0 && FIRE.bossPct<FIRE.pct)) errors.push('burning log fire');
  if (BOOMERANG && !(BOOMERANG.dmg.length===HERO.evolveAt.length+1 && BOOMERANG.dmg.every((n,i)=>n>0 && n<1 && (i===0 || n>=BOOMERANG.dmg[i-1])) && BOOMERANG.reach>HERO.range && BOOMERANG.maxHits>0)) errors.push('hero boomerang');
  if (RALLY && !(RALLY.minCooldown<=RALLY.cooldown && RALLY.reach>0 && RALLY.minFoes>=1 && RALLY.evolvedTime>RALLY.time)) errors.push('rally horn');
  if (WAVE.retryGift.length!==AUTHORED_STAGES || !WAVE.retryGift.every(n=>Number.isInteger(n) && n>0)) errors.push('retry gifts');
  return errors;
}

export function checkTuning(tuning=TUNING) {
  const errors=[];
  const positive=n=>finite(n) && n>0;
  const perChapter=values=>Array.isArray(values) && values.length===CHAPTERS.length && [...values].every(positive);
  for (const key of ['chapterHpMul','bossHpMul','returnBossHp','countMul','coinMul','tempo','intervalMul']) {
    if (!perChapter(tuning[key])) errors.push('tuning '+key);
  }
  for (const [stage,scales] of Object.entries(tuning.finaleHpByBoss??{})) {
    const lineup=CHAPTERS[Number(stage)-1]?.bosses;
    if (!lineup || !scales || Object.entries(scales).some(([id,value])=>!lineup.includes(id) || !positive(value)))
      errors.push('tuning finaleHpByBoss '+stage);
  }
  const stages=tuning.xpBase;
  // xpBase lists the stage each of the first evolutions lands in (the authored ones: Lv5 to Lv20); 3.2.0's Lv25 and Lv29 have no authored stage,
  // they follow the growth curve (sim/perks.js xpNext), so the list may be shorter than HERO.evolveAt but never longer.
  if (!positive(stages) && !(Array.isArray(stages) && stages.length<=HERO.evolveAt.length &&
    [...stages].every((n,i)=>Number.isSafeInteger(n) && n>(stages[i-1]??0)))) errors.push('tuning xpBase');
  if (!positive(tuning.xpGrowth)) errors.push('tuning xpGrowth');
  for (const key of ['speedMul','returnBossSpeed'])
    if (tuning[key]!==undefined && !perChapter(tuning[key])) errors.push('tuning '+key);
  if (!positive(tuning.ultCost) && !perChapter(tuning.ultCost)) errors.push('tuning ultCost');
  return errors;
}

// 3.2.0 arc: the omen and twist tables, the breather and the looks that show them. A late stage names an opening omen and a twist that is not it
// (nor the last winter), neighbours and the stages of a wave set differ, 얼음 길 stays out of the silver stages, every rule has a look, the
// constants are in their bounds, and the snow deepens in a straight line from stage 8 to 20.
export function checkWinter(chapters = CHAPTERS, twists = STAGE_TWIST, omens = OMENS, looks = LOOKS) {
  const errors=[], ok=(cond,text)=>{ if (!cond) errors.push(text); };
  const authored=AUTHORED_STAGES;
  ok(Number.isInteger(TWIST.wave) && TWIST.wave>=2 && TWIST.wave<=4,'twist wave');
  ok(finite(TWIST.breather) && TWIST.breather>0 && TWIST.breather<=20,'twist breather');
  ok(finite(TWIST.blend) && TWIST.blend>0 && TWIST.blend<=4,'twist blend');
  ok(TILT.skyHp>1 && TILT.skyHp<=2 && Number.isInteger(TILT.ironArmor) && TILT.ironArmor>0 && TILT.ironArmor<=8,'tilt sky and iron');
  ok(TILT.swarmHp>1 && TILT.swarmHp<=2 && TILT.bigHp>0.5 && TILT.bigHp<=1 && TILT.bigFrom>=60,'tilt swarm and big');
  ok(TILT.meltRate>0 && TILT.meltRate<=0.05 && TILT.meltAfter>=1 && TILT.meltAfter<=5,'tilt melt');
  ok(SWARM_KIN.every(id=>ENEMIES[id] && !ENEMIES[id].boss),'swarm kin');
  const rules=new Set();
  for (const [id,omen] of Object.entries(omens)) {
    ok(words(omen.name) && words(omen.line) && omen.line.length<=80 && typeof omen.icon==='string' && omen.icon && Array.isArray(omen.rules) && omen.rules.length>0,'omen '+id);
    for (const rule of omen.rules) rules.add(rule);
  }
  for (const rule of rules) ok(looks[rule],'omen rule without a look '+rule);
  for (const rule of Object.keys(looks)) ok(rules.has(rule),'look without a rule '+rule);
  const used=new Set();
  for (const [i,ch] of chapters.entries()) {
    const stage=i+1;
    if (stage<=authored) { ok(ch.omen===undefined && ch.twist===undefined,'stage '+stage+' has no omen or twist'); continue; }
    ok(omens[ch.omen] && ch.omen===STAGE_OMEN[stage],'stage '+stage+' omen');
    ok(omens[ch.twist] && ch.twist===twists[stage],'stage '+stage+' twist');
    ok(ch.twist!==ch.omen && ch.twist!=='lastwinter','stage '+stage+' twist is its own omen or the last winter');
    if (stage>authored+1) ok(ch.twist!==chapters[i-1].twist,'stages '+(stage-1)+' and '+stage+' share a twist');
    if (stage>=13 && stage<=16) ok(ch.twist!=='iceroad' && ch.omen!=='iceroad','silver stage '+stage+' with the icy road');
    for (let j=authored+1;j<stage;j++) if (setOf(j)===setOf(stage)) ok(chapters[j-1].twist!==ch.twist,'stages '+j+' and '+stage+' of one wave set share a twist');
    used.add(ch.twist);
  }
  for (const id of Object.keys(omens)) if (id!=='lastwinter') ok(used.has(id),'omen '+id+' is never a twist');
  ok(SNOW.from===5 && SNOW.open>0 && SNOW.open<SNOW.hold && SNOW.hold<SNOW.deep && SNOW.deep<=0.9 && SNOW.holdTo===8 && SNOW.deepAt===STORY_STAGES,'snow curve');
  for (let stage=1;stage<STORY_STAGES;stage++) ok(snowDepth(stage+1,0)>=snowDepth(stage,1)-1e-12 || stage===4,'snow never thins from stage '+stage);
  ok(snowDepth(4,1)===0 && snowDepth(8,0)===SNOW.hold && Math.abs(snowDepth(STORY_STAGES,0)-SNOW.deep)<1e-12,'snow ends');
  ok(GRADE.saturation>0 && GRADE.saturation<0.3,'grade');
  return errors;
}

// 3.3.0 손님: the visitors' table (data/visitors.js) against the animal catalog, the stage records and the words. Each visitor is a real animal with its own
// rule's numbers, debuts in one stage that says so (the chapter's newEnemies, once), is plain there and wears the first colour in the next, and has its
// introduction, its counters and its forecast hint.
export function checkVisitors(visitors = VISITORS, chapters = CHAPTERS, catalog = ENEMIES, text = copy) {
  const errors=[], ok=(cond,note)=>{ if (!cond) errors.push(note); };
  ok(Number.isInteger(visitors.first) && visitors.first>=2 && visitors.first<=STORY_STAGES,'visitors first stage');
  ok(finite(visitors.chance) && visitors.chance>0 && visitors.chance<1,'visitors chance');
  ok(finite(visitors.from) && finite(visitors.to) && visitors.from>=0 && visitors.from<visitors.to && visitors.to<=1,'visitors moment');
  ok(finite(visitors.min) && visitors.min>=3 && finite(visitors.leaderMin) && visitors.leaderMin>=visitors.min,'visitors times');
  // 3.5.0: a newcomer's weight in the pick for its first stages, and the endless forest's share of waves with a squad.
  ok(finite(visitors.fresh) && visitors.fresh>=1 && Number.isInteger(visitors.freshStages) && visitors.freshStages>=1,'visitors freshness');
  ok(finite(visitors.endlessChance) && visitors.endlessChance>0 && visitors.endlessChance<1,'visitors endless chance');
  const debuts=new Set(), hint=text.VISITOR_HINTS ?? {};
  const rules={
    hare:a=>a.interval>a.air && a.air>0 && a.leap>1 && a.rest>0 && a.rest<1 && a.height>0,
    skunk:a=>a.every>0 && a.r>0 && a.time>0 && a.rate>0 && a.rate<1,
    bat:a=>a.amp>0 && a.length>a.amp*2,
    // 3.5.0 the five guests (sim/guests.js).
    dungBeetle:a=>a.start>0 && a.grow>0 && a.max>=a.start && a.daze>=0,
    worm:a=>a.cut>0 && a.cut<1 && Number.isInteger(a.gens) && a.gens>=1 && a.floor>=0 && a.floor<0.5 && a.shrink>0 && a.shrink<=1,
    waterDeer:a=>a.guard>0 && a.guard<1 && a.winded>0,
    badger:a=>a.before>0 && a.min>0 && a.share>0 && a.share<1 && a.cover>0 && a.digTime>0 && a.breach>0,
    treeFrog:a=>a.take>0 && a.take<1,
  };
  let last=0;
  for (const [id,row] of Object.entries(visitors.species)) {
    const animal=catalog[id];
    ok(animal && !animal.boss && !animal.traits.includes('event') && words(animal.name) && words(animal.desc) && words(animal.counter),'visitor '+id+' is not an animal');
    ok(rules[id]?.(animal?.ability ?? {}),'visitor '+id+' ability');
    // moveEnemies starts the mole beat for any ability.dig (the 오소리 digs by its own rule, never by that one).
    ok(!('dig' in (animal?.ability ?? {})),'visitor '+id+' has a mole beat');
    ok(Number.isInteger(row.from) && row.from>=visitors.first && row.from<=STORY_STAGES && !debuts.has(row.from),'visitor '+id+' debut stage');
    // The pool and the weighted pick read the table in key order: debut order.
    ok(row.from>last,'visitor '+id+' out of debut order');
    last=row.from;
    debuts.add(row.from);
    ok(row.weight===undefined || (finite(row.weight) && row.weight>=1),'visitor '+id+' weight');
    ok(Number.isInteger(row.endless) && row.endless>=FOREST.from,'visitor '+id+' endless wave');
    ok(Array.isArray(row.size) && row.size.length===2 && Number.isInteger(row.size[0]) && Number.isInteger(row.size[1]) && row.size[0]>=1 && row.size[0]<=row.size[1] && row.size[1]<=30,'visitor '+id+' size');
    ok(finite(row.interval) && row.interval>0 && row.interval<=3,'visitor '+id+' interval');
    chapters.forEach((ch,i)=>ok(ch.newEnemies.includes(id)===(i+1===row.from),'visitor '+id+' is introduced by stage '+(i+1)+' wrongly'));
    ok(tierOf(id,row.from)===0 && tierOf(id,row.from+1)===1,'visitor '+id+' colour ladder');
    ok(words(text.ENEMY_INTRO?.[id]) && text.ENEMY_COUNTERS?.[id]?.length>0 && words(hint[id]),'visitor '+id+' words');
  }
  ok(GUESTS.every(id=>Object.hasOwn(visitors.species,id)),'a guest that is no visitor');
  return errors;
}
// 3.5.0 the guests' words (data/text.js): every guest has its one-time rule toast (title and line; the frog's names a family), the badger's breakout
// its own, and the shares the words name are the data's (고라니 `guard`, 청개구리 `take`).
export function checkGuestText(text = copy, catalog = ENEMIES) {
  const errors=[], ok=(cond,note)=>{ if (!cond) errors.push(note); }, rules=text.GUEST_RULES ?? {};
  const pair=row=>Array.isArray(row) && row.length===2 && row.every(words);
  for (const id of GUESTS) ok(pair(typeof rules[id]==='function' ? rules[id](TOWERS.sling.name) : rules[id]),'guest '+id+' rule toast');
  ok(typeof rules.treeFrog==='function' && rules.treeFrog(TOWERS.cannon.name)[0].includes(TOWERS.cannon.name),'the frog toast names the family');
  const breach=text.GUEST_BREACH?.(5.6);
  ok(pair(breach) && breach[1].includes('5.6'),'badger breach toast');
  const share=(id,value,rows)=>{
    const said=Math.round(value*100)+'%';
    for (const row of rows) ok(typeof row==='string' && row.includes(said),'guest '+id+' words name '+said);
  };
  share('waterDeer',catalog.waterDeer.ability.guard,[catalog.waterDeer.desc,catalog.waterDeer.counter,text.ENEMY_INTRO?.waterDeer,text.VISITOR_HINTS?.waterDeer,rules.waterDeer?.[0]]);
  share('treeFrog',catalog.treeFrog.ability.take,[catalog.treeFrog.desc,catalog.treeFrog.counter,text.ENEMY_INTRO?.treeFrog,text.VISITOR_HINTS?.treeFrog,rules.treeFrog?.('')[1]]);
  return errors;
}
// 3.5.0 오소리: wherever one may come, the dig spot of every open ground road has an open site within `cover` m (guests.digSpot moves the spot back up
// the road until one does; this holds that it found one), so a tower can always answer the dig. `c` is what digSpot reads: paths, s.openPaths, plotById.
function unfairDigs(c,where) {
  const r=ENEMIES.badger.ability.cover, errors=[];
  for (const id of c.s.openPaths) {
    if (c.paths.get(id)?.air) continue;
    const spot=digSpot(c,id);
    if (![...c.plotById.values()].some(p=>p.open && (p.x-spot.x)**2+(p.z-spot.z)**2<=r*r))
      errors.push(where+' road '+id+': no open site within '+r+' m of the dig spot at '+spot.d.toFixed(1)+' m');
  }
  return errors;
}
// The story stages from the badger's debut: the roads the stages have opened so far and the sites of their chapters.
export function checkDigSpots(map = MAP, chapters = CHAPTERS, visitors = VISITORS) {
  const from=visitors.species.badger?.from, paths=routes(map), errors=[];
  if (!from) return errors;
  for (let stage=from; stage<=chapters.length; stage++) {
    const openPaths=[...new Set(chapters.slice(0,stage).flatMap(ch=>ch.newPaths))];
    const plotById=new Map(map.plots.map(p=>[p.id,{ x:p.x,z:p.z,open:p.chapter<=stage }]));
    errors.push(...unfairDigs({ paths,s:{ openPaths },plotById },'stage '+stage));
  }
  return errors;
}

// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고", "끝없는숲 모드에서는 숲모양 변형을 좀 주고
// 주기적으로 구멍 위치도"): the endless forest's own board (data/endless-forest.js). checkMap holds the story rows; this holds the 14 roads and
// 14 sites the clearings add, against every road of the catalogue (any two sites of different roads can be dug together), and the layouts the
// schedule makes (seeds 1-50, waves up to 300: the same draws the game makes, mix() of the run seed).
export const FOREST_SEEDS = 50, FOREST_WAVES = 300;
export function checkEndlessForest(board = ENDLESS_MAP, { seeds = FOREST_SEEDS, waves = FOREST_WAVES } = {}) {
  const errors = [], required = (ok,msg) => { if (!ok) errors.push('endless forest: '+msg); };
  const foot = board.footprint, roads = board.paths, plots = board.plots, geometry = routes(board);
  const byId = new Map(roads.map(r => [r.id,r])), story = new Set(MAP.paths.map(p => p.id));
  const bounds = [board.bounds.minX,board.bounds.minZ,board.bounds.maxX,board.bounds.maxZ];
  const mouths = roads.map(r => r.points[0]);
  // The ground open at endless wave k: the story's regions (the endless stage opens every one) and the clearings open by k.
  const regionsAt = k => board.regions.filter(r => (r.from ?? 1) <= k);
  const onGround = (p,k) => regionsAt(k).some(r => inside(p,r.rect));
  // A disc stands on open ground when its centre and 16 points of its rim do (the union of rectangles, so a disc may straddle two).
  const discOn = (p,radius,k) => onGround(p,k) && Array.from({ length:16 },(_,i) => i*Math.PI/8)
    .every(a => onGround([p[0]+radius*Math.cos(a),p[1]+radius*Math.sin(a)],k));
  // The rows: 18 roads and 37 sites, the story's first (the same objects: waves 1-24 play the 3.3.0 board). 37 is no board size a save is told
  // apart by (sim/checkpoint.js: the legacy 21, 24 and 30, the story's 23).
  required(roads.length===18 && board.burrows.length===18 && new Set(roads.map(r => r.id)).size===18,'18 roads with one mouth each');
  required(plots.length===37 && ![21,23,24,30].includes(plots.length) && new Set(plots.map(p => p.id)).size===plots.length,'37 site rows');
  required(MAP.paths.every(p => byId.get(p.id)===p) && MAP.plots.every((p,i) => plots[i]===p),'the story rows lead the board');
  required(LOGICAL.flatMap(r => r.sites).sort().join()===roads.map(r => r.id).sort().join(),'every road row is a site of one logical road');
  required(CLEARINGS.every((c,i) => c.from===FOREST.from+24*i && c.rect.every(finite) && inside(c.rect.slice(0,2),bounds) && inside(c.rect.slice(2),bounds)),
    'clearings open every 24 waves from '+FOREST.from+' inside the bounds');
  const routeOf = new Map(roads.map(r => [r.id,geometry.get(r.id)]));
  for (const road of roads) {
    const name='road '+road.id, pts=road.points, from=road.from ?? 1;
    const mouth=board.burrows.find(b => b.pathId===road.id);
    required(mouth && distance(coordinates(mouth),pts[0])<1e-6 && Math.cos(mouth.yaw-Math.atan2(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]))>1-1e-9,name+' burrow');
    required(pts.every(p => point(p) && inside(p,bounds)),name+' vertices');
    required(routeOf.get(road.id).length>=90,name+' is '+routeOf.get(road.id).length.toFixed(1)+' m (at least 90)');
    if (!story.has(road.id)) {
      // An exact suffix of a story road (the same corner coordinates to the door), so sharedRun merges it into the trunk.
      const joined=MAP.paths.some(base => base.points.some((_,j) => {
        const tail=base.points.slice(j);
        return j>0 && tail.length<pts.length && tail.every((q,i) => q[0]===pts[pts.length-tail.length+i][0] && q[1]===pts[pts.length-tail.length+i][1]);
      }));
      required(joined && MAP.paths.some(base => sharedRun(pts,base.points)>0),name+' joins a story road by an exact suffix');
    }
    // Every stretch lies on ground open when the site can first be dug.
    for (const [a,b] of edges(road)) {
      const steps=Math.ceil(distance(a,b)*4);
      for (let i=0;i<=steps;i++) {
        const p=between(a,b,i/steps);
        if (!onGround(p,from)) { errors.push('endless forest: '+name+' leaves the open ground at '+p+' (wave '+from+')'); break; }
      }
    }
  }
  // Roads of different logical roads keep a full road width (2.2 m) apart outside the 3 m knots at the barn doors and the junctions. Two sites
  // of one road are never dug together, so they may cross.
  const familyOf = new Map(LOGICAL.flatMap(r => r.sites.map(id => [id,r.id])));
  const knots=[...Object.values(board.barn.doors)], segments=new Map();
  for (const road of roads) {
    for (const other of roads) {
      if (other===road) continue;
      let left=sharedRun(road.points,other.points), k=road.points.length-1;
      if (left<=0) continue;
      while (left>1e-9 && k>0) { left-=distance(road.points[k],road.points[k-1]); k--; }
      if (k>0) knots.push(road.points[k]);
    }
    for (const [index,[a,b]] of edges(road).entries()) {
      const key=[...a,...b].join(',');
      if (!segments.has(key)) segments.set(key,{ a,b,uses:[] });
      segments.get(key).uses.push({ id:road.id,index,family:familyOf.get(road.id) });
    }
  }
  const unique=[...segments.values()];
  for (const [i,s] of unique.entries()) for (const t of unique.slice(i+1)) {
    if (s.uses.some(u => t.uses.some(v => u.id===v.id && Math.abs(u.index-v.index)===1))) continue;
    if (!s.uses.some(u => t.uses.some(v => u.family!==v.family)) || segmentGap(s.a,s.b,t.a,t.b)>=2.2) continue;
    const clash=(u,v) => outsideDoors(u.a,u.b,knots).some(([a,b]) => segmentGap(a,b,v.a,v.b)<2.2);
    required(!clash(s,t) && !clash(t,s),'roads '+s.uses[0].id+' / '+t.uses[0].id+' closer than a road width');
  }
  // The crate spots are MAP's (on story ground): none within MOUTH_CLEAR.crate of a mouth of the catalogue, so no site ever sits on one.
  for (const c of board.crateSpots) required(mouths.every(m => distance(m,coordinates(c))>=MOUTH_CLEAR.crate),'crate spot '+coordinates(c)+' beside a mouth');
  // The sites: the story's rules against the whole catalogue, the pad 2-3 m off the nearest road (the verge), on the ground open at `from`
  // and reachable then (a site on story ground still waits for the clearing whose road it watches), and the new ones covered by a road open by
  // then.
  const covered = (p,id) => coverage(routeOf.get(id),p.x,p.z,NOMINAL_REACH*reachOf(p))>=COVERED;
  const ground = [...new Set([1,...CLEARINGS.map(c => c.from)])], grids = new Map(ground.map(k => [k,reachableGrid(
    { ...board, regions:regionsAt(k).map(r => ({ ...r,chapter:1 })) },1)]));
  for (const [i,plot] of plots.entries()) {
    const p=coordinates(plot), pad=plot.pad, name='site '+plot.id, from=plotFrom(plot);
    required(ground.includes(from),name+' opens with a clearing');
    required(mouths.every(m => distance(p,m)>=6),name+' mouth clearance');
    required(roads.every(r => toPath(p,r)>=2.6),name+' road clearance');
    const verge=Math.min(...roads.map(r => toPath(p,r)))-1.2;
    required(verge>=2 && verge<=3,name+' outside the roadside band');
    required(distance(p,pad)>=2.1 && roads.every(r => toPath(pad,r)>=1.1+foot.padRadius),name+' pad offset or road clearance');
    required(plots.slice(i+1).every(q => distance(p,coordinates(q))>=3.5 && distance(pad,q.pad)>=2*foot.padRadius),name+' spacing');
    required(plots.every(q => q===plot || (distance(pad,coordinates(q))>=foot.tower+foot.padRadius && distance(p,q.pad)>=foot.tower+foot.padRadius)),name+' pad on a tower');
    required(board.crateSpots.every(c => distance(p,coordinates(c))>=1.6 && distance(pad,coordinates(c))>=1.6),name+' on a crate spot');
    required(discOn(p,foot.tower,from) && discOn(pad,foot.padRadius,from),name+' outside the ground open at wave '+from);
    required(grids.get(from)(pad),name+' pad unreachable at wave '+from);
    if (from>1) required(LOGICAL.some(r => r.opens<=from && r.sites.some(id => (byId.get(id).from ?? 1)<=from && covered(plot,id))),
      name+' covered by no road open at wave '+from);
  }
  // The layouts: every dug site's ground is open, the board changes only at 25 + 6j (4.0.0: and at 풍차 언덕's extra waves, extraAt), and no site
  // rests (reaches no dug road) but RESTING's.
  const table=new Map(plots.map(p => [p.id,new Map(roads.map(r => [r.id,covered(p,r.id)]))])), rested=new Set();
  for (let k=1;k<=waves;k++) required(changesAt(k)===(k>=FOREST.from && (k-FOREST.from)%FOREST.period===0 || extraAt(k)),'change schedule at wave '+k);
  // 4.0.0 풍차 언덕: every extra wave has a road to move, and it moves EXTRA_MOVE.gap m or more (S-Ss is 12.0) to a site of its own road, for three
  // waves only (the wave after them is the zone's next board, a regular change).
  const mouthOf=id => byId.get(id).points[0];
  for (let seed=1;seed<=seeds;seed++) for (let k=1;k<=waves;k++) if (extraAt(k)) {
    const move=extraMove(seed,k), name='seed '+seed+' extra wave '+k;
    if (!move) { errors.push('endless forest: '+name+' has no road to move'); continue; }
    required(LOGICAL[move.ri].sites.includes(move.to) && move.to!==move.from && distance(mouthOf(move.from),mouthOf(move.to))>=EXTRA_MOVE.gap-1e-6,name+' moves '+move.from+' to '+move.to);
    required([0,1,2].every(n => forestLayout(seed,k+n).open.includes(move.to)) && changesAt(k+EXTRA_MOVE.waves) && !extraAt(k+EXTRA_MOVE.waves),name+' holds for three waves');
  }
  // 3.5.0 오소리 (checkDigSpots): from the wave it may come in, every layout's dig spots have an open site within reach (one check per layout and set of
  // open sites: the board changes every FOREST.period waves).
  const digFrom=VISITORS.species.badger?.endless ?? Infinity, digs=new Set();
  for (let seed=1;seed<=seeds;seed++) for (let k=1;k<=waves;k++) {
    const { open }=forestLayout(seed,k);
    if (k<FOREST.from) required(open.join()===MAP.paths.map(p => p.id).join(),'seed '+seed+' wave '+k+' is not the story layout');
    for (const id of open) required(byId.has(id) && (byId.get(id).from ?? 1)<=k,'seed '+seed+' digs '+id+' before its ground opens (wave '+k+')');
    for (const p of plots) if (plotFrom(p)<=k && !open.some(id => table.get(p.id).get(id))) rested.add(p.id);
    if (k>=digFrom) {
      const sites=plots.filter(p => plotFrom(p)<=k), key=open.join()+'/'+sites.length;
      if (digs.has(key)) continue;
      digs.add(key);
      const plotById=new Map(sites.map(p => [p.id,{ x:p.x,z:p.z,open:true }]));
      for (const e of unfairDigs({ paths:geometry,s:{ openPaths:open },plotById },'seed '+seed+' wave '+k)) errors.push('endless forest: '+e);
    }
  }
  for (const id of MAP.plots.map(p => p.id)) required(!rested.has(id),'story site '+id+' rests in a layout');
  required([...rested].sort().join()===[...RESTING].sort().join(),'resting sites '+[...rested].sort().join()+' (RESTING: '+RESTING.join()+')');
  // The groves (view-only brush) keep off the roads, mouths, sites, pads, crate spots, barn, hero start and landmarks, inside the bounds.
  const landmarks=board.decor.filter(d => ['windmill','hut','bigMushroom','bunting','lantern'].includes(d.kind)).map(coordinates);
  for (const [x,z,r] of GROVES) {
    const p=[x,z];
    required(roads.every(road => toPath(p,road)>=2.3+r) && mouths.every(m => distance(p,m)>=MOUTH_CLEAR.decor+r)
      && plots.every(q => distance(p,coordinates(q))>=foot.tower+1.22+r && distance(p,q.pad)>=foot.padRadius+1.22+r)
      && board.crateSpots.every(c => distance(p,coordinates(c))>=r+1.6) && distance(p,coordinates(board.barn))>=foot.barn+1.6+r
      && distance(p,board.heroStart)>=2.4+r && landmarks.every(l => distance(p,l)>=r+2.5)
      && inside([x-r,z-r],bounds,0.5) && inside([x+r,z+r],bounds,0.5),'grove at '+p+' clearance');
  }
  return errors;
}

// 3.7.0 솔숲 송진 (sim/zones.js): the spots of every resin zone of years 1-2 for seeds 1-50: one in each group (the four story roads and the trunk),
// place.gap m apart, place.mouthGap m from every mouth of the catalogue and place.doorGap m from the door, within place.reach m of a site open and
// covering an open road on every board of the zone, and at most five stretches on any road (inResin's bound).
export const ZONE_YEARS = 2;
export function checkZoneSpots(board = ENDLESS_MAP, { seeds = FOREST_SEEDS, years = ZONE_YEARS } = {}) {
  const errors = [], geometry = routes(board), { reach, gap, mouthGap, doorGap } = ZONE.place;
  const doors = [...new Set(board.paths.map(r => r.points.at(-1).join(',')))].map(k => k.split(',').map(Number));
  const firsts = [];
  for (let y = 0; y < years; y++) YEAR.zones.forEach((id, i) => { if (isBuilt(id) && ZONE.endless[id]?.kind === 'resin') firsts.push(YEAR.from + y * YEAR.length + i * YEAR.zoneLength); });
  if (!firsts.length) errors.push('zone spots: no resin zone in years 1-' + years);
  for (let seed = 1; seed <= seeds; seed++) for (const first of firsts) {
    const table = resinSpots(seed, first), name = 'zone spots seed ' + seed + ' k' + first;
    if (!table) { errors.push(name + ': none'); continue; }
    if (table !== resinSpots(seed, first + YEAR.zoneLength - 1)) errors.push(name + ': not the same through the zone');
    for (const g of table.missing) errors.push(name + ': no spot for ' + g);
    if (table.spots.length !== SPOT_GROUPS.length) errors.push(name + ': ' + table.spots.length + ' spots');
    const boards = [0, 1, 2, 3].map(e => { const k = first + FOREST.period * e; return { open: forestLayout(seed, k).open, k }; });
    for (const [i, s] of table.spots.entries()) {
      const p = [s.x, s.z];
      if (table.spots.some((o, j) => j !== i && distance(p, [o.x, o.z]) < gap - 1e-9)) errors.push(name + ': spot ' + s.group + ' within ' + gap + ' m of another');
      if (board.burrows.some(b => distance(p, [b.x, b.z]) < mouthGap - 1e-9) || doors.some(d => distance(p, d) < doorGap - 1e-9)) errors.push(name + ': spot ' + s.group + ' by a mouth or the door');
      const works = q => boards.every(b => plotFrom(q) <= b.k && b.open.some(id => coverage(geometry.get(id), q.x, q.z, NOMINAL_REACH * reachOf(q)) >= COVERED));
      if (!board.plots.some(q => distance(p, coordinates(q)) <= reach + 1e-9 && works(q))) errors.push(name + ': spot ' + s.group + ' answers to no site');
    }
    for (const [id, list] of table.byPath) if (list.length > 2 * SPOT_GROUPS.length) errors.push(name + ': ' + list.length / 2 + ' stretches on ' + id);
  }
  return errors;
}

export function validateData() {
  return [...checkMap(), ...checkChapters(), ...checkWaves(), ...checkPressure(), ...checkPerks(), ...checkText(), ...checkTuning(),
    ...checkRoles(), ...checkConstants(), ...checkEfficiency(), ...checkWinter(), ...checkVisitors(), ...checkGuestText(), ...checkDigSpots(), ...checkEndlessForest(),
    ...checkZoneSpots(), ...['speedMul','returnBossSpeed','ultCost'].filter(key=>TUNING[key]?.length!==CHAPTERS.length).map(key=>'campaign tuning '+key),
    // 3.8.0 봄숲: 2부's boards, deals, stream, strength and gifts (tools/spring-data.mjs); act 1's bars, leader curve, composition and codex.
    ...checkSpring(), ...checkAct1(),
    // 3.8.0 봄숲 (track c): the hero's pinned XP prices (tools/spring-xp.mjs).
    ...checkXpPins()];
}
// 3.8.0 봄숲: --spring-legal, --stream, --strength, --gifts and --bars print their counts; with --write each rewrites its table in src/data/spring/
// (then the checks run on a fresh process: rerun without --write).
// 3.8.0 (track c): --xp-pins prints the hero's pin bound, prices and pins (tools/spring-xp.mjs); with --write it writes the pins.
const SPRING_FLAGS = { 'spring-legal': writeLegal, stream: writeStream, strength: writeStrength, gifts: writeGifts, bars: writeBars, 'xp-pins': writeXpPins };
const SPRING_REPORTS = { bars: () => reportBars(), 'xp-pins': () => reportXpPins() };
const springFlags = Object.keys(SPRING_FLAGS).filter(flag => process.argv.includes('--' + flag));

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href && springFlags.length) {
  for (const flag of springFlags) {
    (SPRING_REPORTS[flag] ?? springReport)(flag);
    if (process.argv.includes('--write')) { SPRING_FLAGS[flag](); console.log('wrote the ' + flag + ' table (rerun validate-data to check it)'); }
  }
} else if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const errors=validateData(), rows=waveBudgets();
  console.log('Map: %d plots, %d lanes, %d baskets, %d props. Content: %d chapters, %d waves, %d cards.',
    MAP.plots.length,MAP.paths.length,MAP.crateSpots.length,MAP.decor.length,CHAPTERS.length,rows.length,PERKS.length);
  console.log('Catalogs: enemies SIM, towers SIM, perk stats SIM.');
  console.log('Endless forest: %d roads, %d plots, %d clearings (layouts of seeds 1-%d, waves 1-%d).',
    ENDLESS_MAP.paths.length,ENDLESS_MAP.plots.length,CLEARINGS.length,FOREST_SEEDS,FOREST_WAVES);
  console.log('Zone spots: every resin zone of years 1-%d, seeds 1-%d, %d spots each (%s).',ZONE_YEARS,FOREST_SEEDS,SPOT_GROUPS.length,SPOT_GROUPS.join(', '));
  const pins=pinTable();
  console.log('2부 hero XP: a 3.8.0 save reaches at most Lv%d, so %d prices are pinned; %d written%s.',pins.top,pins.n,pins.pins.length,
    pins.pins.length ? '' : ' (validate-data --xp-pins --write once act 1\'s windows pass)');
  console.log('Wave  Ch    Raw HP   Ratio    Spawn (s)');
  for (const r of rows) console.log(String(r.wave).padStart(4),String(r.chapter).padStart(3),
    String(r.rawHp).padStart(9),(r.ratio?.toFixed(3)??'-').padStart(7),r.seconds.toFixed(1).padStart(12));
  console.log('Stage pressure (HP/minute per exposure-adjusted acorn invested):',
    pressureIndex().map(x=>x.toFixed(2)).join(' / '));
  const unmeasured=SNAPSHOTS.flatMap((s,i)=>s ? [] : [i+1]);
  if (unmeasured.length) console.log('No recorded snapshot yet for stage'+(unmeasured.length>1 ? 's ' : ' ')+unmeasured.join(', ')+
    ' (stage-check --snap --record, all stages).');
  if (errors.length) {
    for (const error of errors) console.error('FAIL '+error);
    process.exitCode=1;
  } else console.log('PASS');
}
