import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { PERKS } from '../src/data/perks.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWERS, levelCost, efficiencyTable, EFFICIENCY } from '../src/data/towers.js';
import * as copy from '../src/data/text.js';
import { routes, coversLane, coverage, sharedRun, mergeAt, rankOpening, reachOf, measurePlacement } from '../src/sim/world.js';

// Optional during parallel authoring. Missing dependencies of a present module
// must still surface as errors. The validator never constructs a simulation.
async function optional(path) {
  const url = new URL(path, import.meta.url);
  return existsSync(url) ? import(url.href) : {};
}
const { ENEMIES } = await optional('../src/data/enemies.js');
const { FOOTPRINT, FEVER, HERO, WAVE, HIGH_GROUND, NOMINAL_ENEMY_RADIUS = 0.5 } = await optional('../src/data/constants.js');
const ROLE_TAGS = ['swarm','fast','armored','flying','hidden','tank'];
const simStats = (await optional('../src/sim/perks.js')).PERK_STATS
  ?? (await optional('../src/sim/index.js')).PERK_STATS;

const baseHp = { mouse: 32, weasel: 22, ant: 9, mole: 60, snail: 110, raccoon: 70,
  crow: 40, caterpillar: 70, butterfly: 18, beetle: 260, hedgehog: 90, ladybug: 55, toad: 120 };
const bosses = ['boar','moleking','crowking','kingbeetle','bear'];
const enemies = ENEMIES ?? Object.fromEntries([...Object.entries(baseHp).map(([id,hp]) => [id,{ hp }]),
  ...bosses.map(id => [id,{ boss: true }])]);
const families = ['sling','cannon','tree','trap','fountain','hive','shroom','mirror'];
const chapterSizes = [8,10,10,10,12];
const decorKinds = ['mapleOrange','mapleRed','mapleYellow','pine','bush','rock','mushroom','bigMushroom',
  'leafPile','fence','hut','windmill','flowers','lantern','bunting','stump','log'];
const statNames = {
  towerStat: ['rate','dmg','range','splash','slow','bees','chains','rampSpeed','traps','yield','crit'],
  heroStat: ['dmg','magnet','speed','auraR','cheer','ultCharge','honeyR','honeyCd','rallyT','rallyCd'],
  eco: ['waveBonus','upgradeCost','coinValue','goldChance'],
  special: ['wetShock','shatter','plague','shrapnel','mark','chainPop','bossHunter','doubleShot'],
  instant: ['money'], multi: ['effects'],
};
const finite = Number.isFinite;
const point = a => Array.isArray(a) && a.length === 2 && a.every(finite);
const chapterId = n => Number.isInteger(n) && n >= 1 && n <= 5;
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
    if (plot.orchard) continue; // v2 orchards hold only trees, away from the roads
    const open=map.paths.filter(path=>path.chapter<=plot.chapter);
    if (plot.high) {
      // v2.1 high ground: between roads (5.5 m or more from each), and a sniper on it (Lv5 range with
      // the high-ground bonus) watches 8 m or more of two different open roads. v2.2: of each road's own branch,
      // before it meets another open road (the shared stretch counts for neither).
      const reach=(catalog.sling??TOWERS.sling).branches.A.levels[1].range*(HIGH_GROUND?.range??1)+NOMINAL_ENEMY_RADIUS;
      const ids=open.filter(path=>!path.air).map(path=>path.id);
      const watched=open.filter(path=>!path.air &&
        coverage(geometry.get(path.id),plot.x,plot.z,reach,mergeAt(geometry,path.id,ids))>=8);
      if (map.paths.some(path=>!path.air && toPath(coordinates(plot),path)<5.5)) errors.push('high plot '+plot.id+' hugs a road');
      if (watched.length<2) errors.push('high plot '+plot.id+' watches '+watched.length+' roads');
      continue;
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
    if (family.family==='tree') continue; // Its harvest has no attack radius.
    const plots=map.plots.filter(p=>!p.orchard && p.chapter<=family.unlockChapter);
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
  const water = map.water.filter(r => r.chapter<=chapter), bridges = map.bridges.filter(r => r.chapter<=chapter);
  const open = p => regions.some(r => inside(p,r.rect));
  function walkable([x,z]) {
    if (!open([x-hero,z]) || !open([x+hero,z]) || !open([x,z-hero]) || !open([x,z+hero])) return false;
    if (water.some(r => inside([x,z],r.rect,-hero)) && !bridges.some(r => inside([x,z],r.rect,hero))) return false;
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
  return rankOpening(map.plots.filter(p=>p.chapter===1 && !p.orchard),ids.map(id=>geometry.get(id)),families,(p,id)=>{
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
  const dry = (p,margin=0) => map.water.every(r=>!inside(p,r.rect,-margin));
  for (const area of [...map.regions,...map.water,...map.bridges]) {
    const r=area.rect;
    required(chapterId(area.chapter) && r.length===4 && r.every(finite) && r[0]<r[2] && r[1]<r[3]
      && inside(r.slice(0,2),bounds) && inside(r.slice(2),bounds),'invalid map rectangle');
  }
  required(map.water.length===0 && map.bridges.length===0,'dry campaign clearings');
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
        if (!map.regions.some(r=>r.chapter<=path.chapter && inside(p,r.rect))
          || (!dry(p) && !map.bridges.some(r=>r.chapter<=path.chapter && inside(p,r.rect)))) {
          errors.push(name+' leaves an open clearing or bridge at '+p); break;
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
  const grids = map.regions.map(({chapter})=>reachableGrid(map,chapter));
  required(grids[0](map.heroStart),'hero start blocked');
  const expectedPlots = 'N1 N2 N3 N4 N5 N6 N7 E1 E2 E3 E4 E5 H1 W1 W2 W3 W4 H2 H3 H4 S2 S3 F1 F2 T1'.split(' ');
  for (const [i,count] of [7,6,5,4,2].entries())
    required(map.plots.filter(p=>!p.orchard && p.chapter===i+1).length===count,'combat unlocks at stage '+(i+1));
  required(map.plots.filter(p=>p.high).every(p=>/^H\d$/.test(p.id)) && map.plots.filter(p=>/^H\d$/.test(p.id)).every(p=>p.high),'high-ground ids');
  required(map.plots.length===expectedPlots.length && expectedPlots.every(id=>map.plots.some(p=>p.id===id)),'plot roster');
  const orchards=map.plots.filter(p=>p.orchard);
  required(orchards.length===1 && orchards[0].id==='T1' && orchards[0].chapter===1,'one opening orchard T1');
  for (const [i,plot] of map.plots.entries()) {
    const p=coordinates(plot), pad=plot.pad, name='plot '+plot.id;
    required(chapterId(plot.chapter) && point(p) && point(pad),name+' shape');
    required(map.plots.slice(i+1).every(q=>distance(p,coordinates(q))>=4.5),name+' plot spacing');
    required(map.burrows.every(b=>distance(p,coordinates(b))>=6),name+' mouth clearance');
    required(ground.every(path=>toPath(p,path)>=2.6),name+' road clearance');
    required(map.regions.some(r=>r.chapter<=plot.chapter && inside(p,r.rect,foot.tower)),name+' outside open region');
    required(dry(p,foot.tower) && distance(p,coordinates(map.barn))>=foot.barn+foot.tower,name+' overlaps water/barn');
    required(distance(p,pad)>=2.1 && ground.every(path=>toPath(pad,path)>=1.1+foot.padRadius),name+' pad offset or road clearance');
    required(dry(pad,foot.padRadius) && distance(pad,coordinates(map.barn))>=foot.barn+foot.padRadius,name+' pad overlaps water/barn');
    required(map.plots.every(q=>distance(pad,coordinates(q))>=foot.tower+foot.padRadius),name+' pad overlaps tower');
    required(map.plots.slice(i+1).every(q=>distance(pad,q.pad)>=2*foot.padRadius),name+' overlapping pads');
    required(grids[plot.chapter-1]?.(pad),name+' pad unreachable');
    required(map.regions.some(r=>r.chapter<=plot.chapter && inside(pad,r.rect,foot.padRadius)),name+' pad outside open region');
    if (plot.id.startsWith('F')) required(ground.filter(path=>toPath(p,path)<=6).length>=2,name+' needs two lanes');
  }
  errors.push(...checkCoverage(map));
  for (const c of map.crateSpots) {
    const p=coordinates(c);
    required(map.burrows.every(b=>distance(p,coordinates(b))>=3) && grids[c.chapter-1]?.(p) && dry(p) && distance(p,coordinates(map.barn))<=18
      && map.plots.every(q=>distance(p,coordinates(q))>=1.6 && distance(p,q.pad)>=1.6),'crate '+p+' clearance/reach');
  }
  for (const d of map.decor) {
    const p=coordinates(d), name=d.kind+' at '+p;
    required(decorKinds.includes(d.kind) && point(p) && finite(d.yaw) && finite(d.s) && d.s>0 && inside(p,bounds),name+' shape');
    const ch=d.chapter??1;
    required(chapterId(ch) && (d.until===undefined || (chapterId(d.until) && ch<d.until)),name+' visibility');
    required(dry(p) && map.bridges.every(b=>!inside(p,b.rect)) && distance(p,coordinates(map.barn))>=foot.barn+1.2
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

export function waveBudgets(waves = WAVES, catalog = enemies) {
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

export function checkWaves(waves = WAVES, map = MAP, chapters = CHAPTERS, catalog = enemies) {
  const errors=[], rows=waveBudgets(waves,catalog), seen=new Set();
  const opening=waves[0]?.[0]?.groups??[];
  let index=0;
  if (waves.length!==5) errors.push('expected five chapters of waves');
  waves.forEach((list,i)=>{
    if (list.length!==chapterSizes[i]) errors.push('wave count in chapter '+(i+1));
    const available=chapters.slice(0,i+1).flatMap(ch=>ch.newEnemies);
    list.forEach(({groups,tip},j)=>{
      const row=rows[index++], name='wave '+row.wave, finale=j===list.length-1;
      if (!groups.length || (tip!==undefined && !words(tip))) errors.push(name+' empty wave/tip');
      const champions=list[j].champions;
      if (champions!==undefined && !(Number.isInteger(champions) && champions>=1 && champions<=(WAVE?.maxChamps??2)
        && tip!==undefined && row.wave>=(WAVE?.champFrom??1) && !finale)) errors.push(name+' champion lesson');
      // v2.1 mid-chapter crunch: a lesson (its tip tells it) in waves 4-5 of chapters 1-3. A pack wave has a crowned pack;
      // a pincer has animal files on two roads whose spawn windows overlap.
      const kind=list[j].crunch;
      if (kind!==undefined) {
        const windows=groups.filter(g=>!catalog[g.enemy]?.boss).map(g=>({path:g.path,from:g.delay,to:g.delay+(g.count-1)*g.interval}));
        const pincer=windows.some(a=>windows.some(b=>b.path!==a.path && b.from<=a.to && a.from<=b.to));
        if (!['pack','pincer'].includes(kind) || !words(tip) || i>2 || (j!==3 && j!==4)
          || (kind==='pack' ? !groups.some(g=>g.pack) : !pincer)) errors.push(name+' crunch '+kind);
      }
      const firsts=new Set(), bossGroups=[];
      for (const g of groups) {
        const path=map.paths.find(p=>p.id===g.path), enemy=catalog[g.enemy];
        // v2.1: flyers follow the roads. A sky lane, where a map still has one, carries only flyers.
        if (!path || !enemy || path.chapter>i+1 || (path.air && !['crow','crowking'].includes(g.enemy))
          || ['toad','butterfly'].includes(g.enemy)) errors.push(name+' illegal route/enemy '+g.path+'/'+g.enemy);
        // v1.2: every story animal leaves its burrow. startD stays a test/event-only field.
        if (g.startD!==undefined) errors.push(name+' story startD on '+g.path);
        if (g.minInterval!==undefined && !(finite(g.minInterval) && g.minInterval>0 && g.minInterval<=5))
          errors.push(name+' invalid minInterval on '+g.path);
        if (enemy?.boss) bossGroups.push(g);
        else if (!available.includes(g.enemy)) errors.push(name+' enemy not introduced in chapter '+g.enemy);
        if (!seen.has(g.enemy)) firsts.add(g.enemy);
        if (!(Number.isInteger(g.count) && g.count>=1 && finite(g.interval) && g.interval>0 && finite(g.delay)
          && g.delay>=0 && typeof g.elite==='boolean' && (!g.elite || i===4 || g.pack))) errors.push(name+' malformed group');
        // A crowned pack: two to four crowned animals of a species met before, in a pack crunch.
        if (g.pack!==undefined && !(g.pack===true && g.elite && g.count>=2 && g.count<=4 && enemy && !enemy.boss
          && !enemy.traits.includes('swarm') && !enemy.traits.includes('event') && list[j].crunch==='pack'
          && seen.has(g.enemy))) errors.push(name+' crowned pack '+g.enemy);
      }
      if (firsts.size>1) errors.push(name+' multiple debuts '+[...firsts]);
      for (const id of firsts) {
        seen.add(id);
        if (!catalog[id]?.boss) {
          const intro=groups.filter(g=>g.enemy===id).sort((a,b)=>a.delay-b.delay)[0];
          const other=groups.filter(g=>g.enemy!==id);
          if (!words(tip) || intro.count>8 || other.some(g=>g.delay<=intro.delay+(intro.count-1)*intro.interval))
            errors.push(name+' debut needs a small isolated introduction');
        }
      }
      // v2.1: besides the finale, one wave from the fourth on may bring back the boss of an earlier chapter.
      const returning=bossGroups.length===1 && j>=3 && chapters.slice(0,i).some(ch=>ch.boss===bossGroups[0].enemy)
        && bossGroups[0].count===1 && !bossGroups[0].elite && groups.length>=2;
      if (finale ? bossGroups.length!==1 || bossGroups[0].enemy!==chapters[i]?.boss || bossGroups[0].count!==1
        || bossGroups[0].elite || groups.length<2 : bossGroups.length>0 && !returning) errors.push(name+' boss lineup');
      const [min,max]=i===0 ? [20,40] : i===4 ? [40,70] : [30,55];
      if (!(row.seconds>=min-1e-8 && row.seconds<=max+1e-8)) errors.push(name+' spawn length '+row.seconds);
      // Whole animals limit precision, especially for six mice or four snails.
      const [low,high]=j===0 ? [0.8,0.98] : finale ? [1.25,1.35] : [1.035,1.18];
      const ratio=row.ratio;
      if (ratio!==null && !(ratio>=low && ratio<=high)) errors.push(name+' raw HP ratio '+ratio);
    });
  });
  const final=waves.at(-1)?.at(-1)?.groups??[];
  if (!opening.length || !opening.every(g=>g.enemy==='mouse' && g.path==='N' && g.startD===undefined)
    || !opening.some(g=>g.delay===0)) errors.push('opening mice');
  // Weasels are the chapter-1 sling test: spaced runners after their lesson.
  const runners=(waves[0]??[]).slice(2).flatMap(w=>w.groups).filter(g=>g.enemy==='weasel');
  if (!runners.length || runners.some(g=>!(g.minInterval>=0.8))) errors.push('chapter 1 weasel runners');
  if (!final.some(g=>g.enemy==='bear' && g.path==='N') || map.paths.some(p=>!final.some(g=>g.path===p.id && !catalog[g.enemy]?.boss)))
    errors.push('wave 50 needs bear on N and escorts on six lanes');
  for (const id of Object.keys(catalog))
    if (!['toad','butterfly'].includes(id) && !seen.has(id)) errors.push('missing enemy '+id);
  return errors;
}

export function checkChapters(chapters = CHAPTERS, map = MAP) {
  const errors=[], unlocked=new Set(), introduced=new Set();
  if (chapters.length!==5) errors.push('expected five chapter records');
  for (const [i,ch] of chapters.entries()) {
    const n=i+1, paths=map.paths.filter(p=>p.chapter===n).map(p=>p.id);
    if (ch.id!==n || ![ch.name,ch.intro,ch.clear].every(words) || ch.boss!==bosses[i] || !enemies[ch.boss]?.boss
      || ch.buildTime!==(i===0?0:25) || ch.countdown!==(i<2?8:7) || (i===0 ? !(Number.isSafeInteger(ch.startMoney) && ch.startMoney>=0) :
        !(Number.isInteger(ch.gift) && ch.gift>0))) errors.push('invalid chapter '+n);
    if (ch.newPaths.length!==paths.length || paths.some(id=>!ch.newPaths.includes(id))) errors.push('new paths in chapter '+n);
    const tour=ch.tour;
    // v2.1: chapter 5 opens no road of its own (flyers use the roads); its camera sweeps the open ones.
    const toured=ch.newPaths.length ? ch.newPaths : map.paths.filter(p=>p.chapter<=n).map(p=>p.id);
    if (!tour || !Array.isArray(tour.paths) || !tour.paths.length || !tour.paths.every(id=>toured.includes(id))
      || !(finite(tour.seconds) && tour.seconds>0 && tour.seconds<=6)) errors.push('intro tour in chapter '+n);
    for (const id of ch.unlock) {
      if (!families.includes(id) || unlocked.has(id) || (TOWERS && TOWERS[id]?.unlockChapter!==n)) errors.push('unlock '+id+' in chapter '+n);
      unlocked.add(id);
    }
    for (const id of ch.newEnemies) {
      if (!enemies[id] || enemies[id].boss || introduced.has(id)) errors.push('chapter enemy '+id);
      introduced.add(id);
    }
  }
  if (families.some(id=>!unlocked.has(id))) errors.push('missing tower unlock');
  if (Object.keys(baseHp).some(id=>id!=='toad' && !introduced.has(id))) errors.push('missing enemy introduction');
  return errors;
}

const perkIds = [
  'slingRate','cannonRadius','fountainSlow','hiveBee','shroomChain','mirrorHeat','trapStock','treeYield',
  'allDmg','allRange','heroDmg','magnet','speed','auraRange','waveBonus','discount','wetShock','shatter',
  'plague','shrapnel','mark','cheer','ultCharge','acornValue','goldChance','crit','chainPop','bossHunter',
  'doubleShot','blessing','goldenAcorn','acornBag','honeyWide','honeyQuick','rallyLong','rallyQuick',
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

export function checkPerks(perks = PERKS, registry = simStats) {
  const errors=[];
  if (perks.length!==perkIds.length || perkIds.some(id=>!perks.some(p=>p.id===id))) errors.push('perk roster');
  for (const p of perks) {
    const bag=p.id==='acornBag';
    if (![p.name,p.desc].every(words) || !['common','rare','epic'].includes(p.rarity)
      || p.max!==(perkMax[p.id]??(p.rarity==='epic'?1:3)) || Boolean(p.fallback)!==bag || p.lastOfferChapter!==undefined
      || !Array.isArray(p.tags) || !p.tags.every(t=>typeof t==='string') || !validEffect(p.effect,registry)) errors.push('perk '+p.id);
    if (bag && (p.rarity!=='common' || p.effect?.kind!=='instant' || p.effect.money!==100)) errors.push('fallback card');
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
    || STORY.chapters?.length!==5 || !STORY.chapters.every((ch,i)=>ch.intro===CHAPTERS[i].intro && ch.clear===CHAPTERS[i].clear)
    || !Array.isArray(STORY.finale) || STORY.finale.length<1 || !STORY.finale.every(words)) errors.push('story text');
  for (const id of [...Object.keys(enemies),'elite']) if (!words(ENEMY_INTRO?.[id])) errors.push('missing introduction '+id);
  if (!Array.isArray(TIPS) || TIPS.length<15 || TIPS.length>25 || !TIPS.every(words)) errors.push('tips');
  if (!Array.isArray(HOWTO) || HOWTO.length<5 || HOWTO.length>6 ||
    !HOWTO.every(card=>words(card.title) && words(card.body) && typeof card.icon==='string' && card.icon.length)) errors.push('how-to cards');
  return errors;
}

export function checkRoles(catalog=TOWERS) {
  const errors=[], tags=list=>Array.isArray(list) && list.every(t=>ROLE_TAGS.includes(t)) && new Set(list).size===list.length;
  for (const [id,f] of Object.entries(catalog)) {
    const ok=(strong,weak)=>tags(strong) && tags(weak) && strong.every(t=>!weak.includes(t));
    if (!['attack','support','economy'].includes(f.kind) || !ok(f.strong,f.weak)
      || (f.kind==='support') !== (f.support==='slow') || (f.kind==='economy' && (f.strong.length || f.weak.length)))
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
export function checkConstants() {
  const errors=[];
  if (FEVER && !(Array.isArray(FEVER.kills) && FEVER.kills.length===5 && FEVER.kills.every(n=>finite(n) && n>=1) && FEVER.coins===1))
    errors.push('fever kills per chapter');
  if (WAVE && !(Array.isArray(WAVE.champChance) && WAVE.champChance.length===5 && WAVE.champChance.every(p=>p>=0 && p<=1)
    && Array.isArray(WAVE.champTwo) && WAVE.champTwo.length===5 && WAVE.champTwo.every(p=>p>=0 && p<=1) && WAVE.champFrom>=1))
    errors.push('champion rates');
  return errors;
}

export function checkTuning(tuning=TUNING) {
  const errors=[];
  const positive=n=>finite(n) && n>0;
  const perChapter=values=>Array.isArray(values) && values.length===CHAPTERS.length && [...values].every(positive);
  for (const key of ['chapterHpMul','bossHpMul','countMul','coinMul']) {
    if (!perChapter(tuning[key])) errors.push('tuning '+key);
  }
  const stages=tuning.xpBase;
  if (!positive(stages) && !(Array.isArray(stages) && stages.length===HERO.evolveAt.length &&
    [...stages].every((n,i)=>Number.isSafeInteger(n) && n>(stages[i-1]??0)))) errors.push('tuning xpBase');
  if (!positive(tuning.xpGrowth)) errors.push('tuning xpGrowth');
  if (tuning.speedMul!==undefined && !perChapter(tuning.speedMul)) errors.push('tuning speedMul');
  if (tuning.treeMul!==undefined && !perChapter(tuning.treeMul)) errors.push('tuning treeMul');
  if (!positive(tuning.ultCost) && !perChapter(tuning.ultCost)) errors.push('tuning ultCost');
  return errors;
}

export function validateData() {
  return [...checkMap(), ...checkChapters(), ...checkWaves(), ...checkPerks(), ...checkText(), ...checkTuning(),
    ...checkRoles(), ...checkConstants(), ...checkEfficiency()];
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const errors=validateData(), rows=waveBudgets();
  console.log('Map: %d plots, %d lanes, %d baskets, %d props. Content: %d chapters, %d waves, %d cards.',
    MAP.plots.length,MAP.paths.length,MAP.crateSpots.length,MAP.decor.length,CHAPTERS.length,rows.length,PERKS.length);
  console.log('Catalogs: enemies %s, towers %s, perk stats %s.',
    ENEMIES?'SIM':'design',TOWERS?'SIM':'design',simStats?'SIM':'contract');
  console.log('Wave  Ch    Raw HP   Ratio    Spawn (s)');
  for (const r of rows) console.log(String(r.wave).padStart(4),String(r.chapter).padStart(3),
    String(r.rawHp).padStart(9),(r.ratio?.toFixed(3)??'-').padStart(7),r.seconds.toFixed(1).padStart(12));
  if (errors.length) {
    for (const error of errors) console.error('FAIL '+error);
    process.exitCode=1;
  } else console.log('PASS');
}
