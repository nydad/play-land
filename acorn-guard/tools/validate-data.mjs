import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MAP, ROAD_ID, BURROW } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { PERKS } from '../src/data/perks.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWERS, efficiencyTable, EFFICIENCY } from '../src/data/towers.js';
import * as copy from '../src/data/text.js';
import { routes, coversLane, coverage, reachOf, walkable as heroCanStand } from '../src/sim/world.js';

// Optional during parallel authoring. Missing dependencies of a present module
// must still surface as errors. The validator never constructs a simulation.
async function optional(path) {
  const url = new URL(path, import.meta.url);
  return existsSync(url) ? import(url.href) : {};
}
const { ENEMIES } = await optional('../src/data/enemies.js');
const { FOOTPRINT, FEVER, WAVE, NOMINAL_ENEMY_RADIUS = 0.5, PAD = { reach: 2.6 } } = await optional('../src/data/constants.js');
const ROLE_TAGS = ['swarm','fast','armored','flying','hidden','tank'];
const simStats = (await optional('../src/sim/perks.js')).PERK_STATS
  ?? (await optional('../src/sim/index.js')).PERK_STATS;

const baseHp = { mouse: 32, weasel: 22, ant: 9, mole: 60, snail: 110, raccoon: 70,
  crow: 40, caterpillar: 70, butterfly: 18, beetle: 260, hedgehog: 90, ladybug: 55, toad: 120 };
const bosses = ['boar','moleking','crowking','kingbeetle','bear'];
const enemies = ENEMIES ?? Object.fromEntries([...Object.entries(baseHp).map(([id,hp]) => [id,{ hp }]),
  ...bosses.map(id => [id,{ boss: true }])]);
const families = ['sling','cannon','tree','lantern','fountain','hive','shroom','mirror'];
const chapterSizes = [8,10,10,10,12];
const decorKinds = ['mapleOrange','mapleRed','mapleYellow','pine','bush','rock','mushroom','bigMushroom',
  'leafPile','fence','hut','windmill','flowers','lantern','bunting','stump','log'];
const statNames = {
  towerStat: ['rate','dmg','range','splash','slow','bees','chains','rampSpeed','detect','yield','crit'],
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
  const errors=[], path=map.paths.find(p=>p.id===ROAD_ID);
  if (!path) return ['missing forest road'];
  for (const {chapter} of map.regions) {
    const route=routes(map,chapter).get(ROAD_ID);
    const entry=map.burrows.find(b=>b.chapter===chapter);
    const oldFrom=map.burrows.find(b=>b.chapter===chapter-1)?.spawnD ?? route.length;
    const open={points:path.points.slice(entry?.entryPointIndex??0)};
    let twin=false;
    for (const p of map.plots.filter(p=>p.chapter===chapter && !p.orchard)) {
      if (p.high) {
        const spans=[], reach=TOWERS.sling.levels[0].range*reachOf(p)+NOMINAL_ENEMY_RADIUS;
        coverage(route,p.x,p.z,reach,spans);
        const useful=spans.filter(([a,b])=>b-a>=2);
        // At least 2 m in the new fold and a second pass after leaving range.
        // v3: one long unbroken stretch around a bend (20 m or more) is as good a view as two separate ones.
        const total=useful.reduce((n,[a,b])=>n+b-a,0);
        if ((useful.length>=2 || total>=20) && useful.some(([a,b])=>Math.min(b,oldFrom)-a>=2)) twin=true;
        else errors.push('high plot '+p.id+' needs two separate stretches including the new fold');
        if (toPath(coordinates(p),path)<5.5) errors.push('high plot '+p.id+' hugs a road');
      } else if (toPath(coordinates(p),open)>5.2 || !coversLane(route,p,TOWERS.sling))
        errors.push('plot '+p.id+' cannot cover the open road in chapter '+chapter);
    }
    if (!twin) errors.push('no new high-ground plot covers two stretches in chapter '+chapter);
    for (const f of Object.values(catalog)) {
      if (f.family==='tree' || f.unlockChapter!==chapter) continue;
      const plots=map.plots.filter(p=>p.chapter<=chapter && !p.orchard);
      const count=plots.filter(p=>coversLane(route,p,f)).length;
      if (count<=plots.length/2) errors.push(f.family+' Lv1 covers 2 m of road from '+count+'/'+plots.length+' defence plots');
    }
  }
  return errors;
}

function reachableGrid(map, chapter, built=true) {
  const { minX,maxX,minZ,maxZ } = map.bounds;
  const width = Math.floor((maxX-minX)*2)+1, height = Math.floor((maxZ-minZ)*2)+1;
  const towers=built ? map.plots.filter(p=>p.chapter<=chapter) : [];
  const world={data:{MAP:map},foot:map.footprint,s:{chapter,towers}};
  const walkable=([x,z])=>heroCanStand(world,x,z);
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
  const geometry=routes(map,1), lanes=map.paths.filter(p=>p.chapter===1).map(p=>geometry.get(p.id));
  let best=null, bestLength=0, bestMiddle=0;
  for (const plot of map.plots.filter(p=>p.chapter===1 && !p.orchard)) {
    let length=0;
    for (const family of ['sling','cannon']) {
      const reach=(catalog[family]?.levels[0].range??0)*reachOf(plot)+NOMINAL_ENEMY_RADIUS;
      length=Math.max(length,lanes.reduce((sum,route)=>sum+(route.air && !catalog[family]?.air ? 0 : coverage(route,plot.x,plot.z,reach)),0));
    }
    let middle=Infinity;
    for (const route of lanes) if (!route.air) {
      let near=Infinity, at=0;
      for (const seg of route.segments) {
        const t=Math.max(0,Math.min(seg.end-seg.start,(plot.x-seg.x)*seg.dx+(plot.z-seg.z)*seg.dz));
        const d=Math.hypot(seg.x+seg.dx*t-plot.x,seg.z+seg.dz*t-plot.z);
        if (d<near) { near=d; at=seg.start+t; }
      }
      middle=Math.min(middle,Math.abs(at-(route.spawnD+route.length)/2));
    }
    if (length>bestLength+1e-6 || (Math.abs(length-bestLength)<=1e-6 && middle<bestMiddle-1e-6)) {
      best=plot; bestLength=length; bestMiddle=middle;
    }
  }
  return best;
}

// Each check returns an array of diagnostics (empty means pass). Callers may
// supply modified data; no check mutates it or starts any gameplay.
export function checkMap(map = MAP) {
  const errors = [], required = (ok,msg) => { if (!ok) errors.push(msg); };
  const foot = map.footprint;
  for (const [key,value] of Object.entries({ hero: 0.35,tower: 1,padRadius: 0.9,barn: 3.2 }))
    required(foot[key]===value && (!FOOTPRINT || FOOTPRINT[key]===value),'footprint '+key);
  required(map.barn.r===foot.barn,'barn radius');
  const home=map.regions.find(r=>r.chapter===1).rect;
  required(Math.abs(home[2]-home[0]-26)<=1 && Math.abs(home[3]-home[1]-42)<=1,'compact opening clearing');
  const first=openingPlot(map);
  // v3: the hero starts near the opening site but out of reach of every site, so no panel opens by itself.
  required(point(map.heroStart) && first?.id==='N3' && distance(map.heroStart,first.pad)<=4
    && map.plots.every(p=>distance(map.heroStart,p.pad)>foot.padRadius && distance(map.heroStart,coordinates(p))>PAD.reach),'hero start beside the recommended opening plot '+first?.id);
  const bounds=[map.bounds.minX,map.bounds.minZ,map.bounds.maxX,map.bounds.maxZ];
  const dry = (p,margin=0) => map.water.every(r=>!inside(p,r.rect,-margin));
  for (const area of [...map.regions,...map.water,...map.bridges]) {
    const r=area.rect;
    required(chapterId(area.chapter) && r.length===4 && r.every(finite) && r[0]<r[2] && r[1]<r[3]
      && inside(r.slice(0,2),bounds) && inside(r.slice(2),bounds),'invalid map rectangle');
  }
  const ground=map.paths, path=ground[0];
  required(ground.length===1 && path?.id===ROAD_ID && path.name==='숲길' && path.air===false && path.chapter===1,'expected one forest road');
  if (!path || path.points.length<2 || !path.points.every(p=>point(p) && inside(p,bounds))) return [...errors,'invalid road vertices'];
  required(distance(path.points.at(-1),map.barn.doors.N)<1e-6,'road must meet the north barn door');
  const segments=edges(path), lengths=[0];
  for (const [i,[a,b]] of segments.entries()) {
    const length=distance(a,b);
    required(length>0,'repeated road vertex '+i);
    lengths.push(lengths[i]+length);
    if (i && !orient(...segments[i-1],b)) {
      const prev=segments[i-1][0];
      required((a[0]-prev[0])*(b[0]-a[0])+(a[1]-prev[1])*(b[1]-a[1])>0,'road doubles back at '+i);
    }
    for (let j=0;j<i-1;j++) required(segmentGap(a,b,...segments[j])>=2.2,'road crosses or overlaps at segments '+j+' and '+i);
  }
  const grids = map.regions.map(({chapter})=>reachableGrid(map,chapter));
  const clearings = map.regions.map(({chapter})=>reachableGrid(map,chapter,false));
  required(grids[0](map.heroStart),'hero start blocked');
  required(map.burrows.length===5,'expected five chapter entrances');
  let previous=segments.length;
  for (let chapter=1;chapter<=5;chapter++) {
    const h=map.burrows.find(b=>b.chapter===chapter), i=h?.entryPointIndex;
    if (!h || !Number.isInteger(i) || i<0 || i>=previous || i>=segments.length) {
      errors.push('invalid or non-growing entrance in chapter '+chapter); continue;
    }
    const [a,b]=segments[i];
    required(h.pathId===ROAD_ID && h.spawnD===lengths[i] && distance(coordinates(h),a)<1e-6 &&
      Math.abs(h.yaw-Math.atan2(b[0]-a[0],b[1]-a[1]))<1e-6,'disconnected burrow in chapter '+chapter);
    required(grids[chapter-1]?.(a),'unreachable burrow in chapter '+chapter);
    for (const plot of map.plots.filter(p=>p.chapter<=chapter))
      required(distance(coordinates(plot),a)>=BURROW.plotClearance,'plot '+plot.id+' too close to chapter '+chapter+' burrow');
    required(chapter!==5 || i===0,'last chapter must open the entire road');
    required(segments.slice(i+1,previous).some(([p,q],j)=>Math.abs(orient(segments[i+j][0],p,q))>1e-6),
      'no new bend in chapter '+chapter);
    for (const [p,q] of segments.slice(i)) {
      const steps=Math.ceil(distance(p,q)*4);
      for (let j=0;j<=steps;j++) {
        const at=between(p,q,j/steps);
        if (!map.regions.some(r=>r.chapter<=chapter && inside(at,r.rect)) ||
          (map.water.some(w=>w.chapter<=chapter && inside(at,w.rect)) && !map.bridges.some(b=>b.chapter<=chapter && inside(at,b.rect)))) {
          errors.push('road leaves clearing or bridge in chapter '+chapter+' at '+at); break;
        }
      }
    }
    previous=i;
  }
  required(new Set(map.plots.map(p=>p.id)).size===map.plots.length,'duplicate plot id');
  required(map.plots.filter(p=>p.orchard).map(p=>p.id).sort().join(',')==='T1,T2,T3,T4','orchard roster');
  for (const [i,plot] of map.plots.entries()) {
    const p=coordinates(plot), pad=plot.pad, name='plot '+plot.id;
    required(chapterId(plot.chapter) && point(p) && point(pad),name+' shape');
    // v3: sites sit close together (posts 3.2 m apart leave the hero room to slip between them).
    required(map.plots.slice(i+1).every(q=>distance(p,coordinates(q))>=3.2),name+' plot spacing');
    required(ground.every(path=>toPath(p,path)>=2.6),name+' road clearance');
    required(map.regions.some(r=>r.chapter<=plot.chapter && inside(p,r.rect,foot.tower)),name+' outside open region');
    required(dry(p,foot.tower) && distance(p,coordinates(map.barn))>=foot.barn+foot.tower,name+' overlaps water/barn');
    // v3: `pad` is only the standing spot beside a site (there are no pad models): it may sit on the road.
    required(distance(p,pad)>=2.1 && distance(p,pad)<=2.4,name+' standing spot offset');
    required(dry(pad,foot.padRadius) && distance(pad,coordinates(map.barn))>=foot.barn+foot.padRadius,name+' pad overlaps water/barn');
    required(map.plots.every(q=>q===plot || distance(pad,coordinates(q))>=distance(pad,p)+0.6),name+' standing spot is nearer another site');
    required(clearings[plot.chapter-1]?.(p),name+' unreachable before building');
    required(grids.slice(plot.chapter-1).every(reached=>reached(pad)),name+' pad unreachable');
    required(map.regions.some(r=>r.chapter<=plot.chapter && inside(pad,r.rect,foot.padRadius)),name+' pad outside open region');
    if (plot.orchard) required(toPath(p,path)>=5 && !plot.high,name+' must be an off-road orchard');
  }
  errors.push(...checkCoverage(map));
  for (const c of map.crateSpots) {
    const p=coordinates(c);
    required(grids[c.chapter-1]?.(p) && dry(p) && distance(p,coordinates(map.barn))<=18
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
  required(map.decor.length>=500 && map.decor.length<=800 && decorKinds.every(k=>map.decor.some(d=>d.kind===k)),'forest roster');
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
    const rawHp = groups.reduce((sum,g) => {
      const enemy=catalog[g.enemy];
      return sum + (enemy?.boss ? 0 : (enemy?.hp ?? NaN)*g.count);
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
      const firsts=new Set(), bossGroups=[], departures=new Set();
      for (const g of groups) {
        const path=map.paths.find(p=>p.id===g.path), enemy=catalog[g.enemy];
        if (departures.has(g.delay)) errors.push(name+' simultaneous group departures');
        departures.add(g.delay);
        if (!path || path.id!==ROAD_ID || path.air || !enemy
          || ['toad','butterfly'].includes(g.enemy)) errors.push(name+' illegal route/enemy '+g.path+'/'+g.enemy);
        // v1.2: every story animal leaves its burrow. startD stays a test/event-only field.
        if (g.startD!==undefined) errors.push(name+' story startD on '+g.path);
        if (g.minInterval!==undefined && !(finite(g.minInterval) && g.minInterval>0 && g.minInterval<=5))
          errors.push(name+' invalid minInterval on '+g.path);
        if ((g.enemy==='ant' && !(g.minInterval>=0.15)) || (g.enemy==='weasel' && !(g.minInterval>=0.6)))
          errors.push(name+' missing minimum spacing for '+g.enemy);
        if (enemy?.boss) bossGroups.push(g);
        else if (!available.includes(g.enemy)) errors.push(name+' enemy not introduced in chapter '+g.enemy);
        if (!seen.has(g.enemy)) firsts.add(g.enemy);
        if (!(Number.isInteger(g.count) && g.count>=1 && finite(g.interval) && g.interval>0 && finite(g.delay)
          && g.delay>=0 && typeof g.elite==='boolean' && (!g.elite || i===4))) errors.push(name+' malformed group');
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
      if (finale ? bossGroups.length!==1 || bossGroups[0].enemy!==chapters[i]?.boss || bossGroups[0].count!==1
        || bossGroups[0].elite || groups.length<2 : bossGroups.length>0) errors.push(name+' boss lineup');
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
    errors.push('wave 50 needs the bear and escorts on the forest road');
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
    if (!tour || tour.paths?.length!==1 || tour.paths[0]!==ROAD_ID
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
  'slingRate','cannonRadius','fountainSlow','hiveBee','shroomChain','mirrorHeat','lanternRadius','treeYield',
  'allDmg','allRange','heroDmg','magnet','speed','auraRange','waveBonus','discount','wetShock','shatter',
  'plague','shrapnel','mark','cheer','ultCharge','acornValue','goldChance','crit','chainPop','bossHunter',
  'doubleShot','blessing','goldenAcorn','acornBag','honeyWide','honeyQuick','rallyLong','rallyQuick',
];
const perkMax = { acornBag: 99, honeyWide: 2, honeyQuick: 2, rallyLong: 2, rallyQuick: 2 };
const addOnly = ['slow','bees','chains','crit','cheer','goldChance'];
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
  if (!Array.isArray(HOWTO) || HOWTO.length<5 || HOWTO.length>7 ||
    !HOWTO.every(card=>words(card.title) && words(card.body) && typeof card.icon==='string' && card.icon.length)) errors.push('how-to cards');
  return errors;
}

export function checkRoles(catalog=TOWERS) {
  const errors=[], tags=list=>Array.isArray(list) && list.every(t=>ROLE_TAGS.includes(t)) && new Set(list).size===list.length;
  for (const [id,f] of Object.entries(catalog)) {
    const ok=(strong,weak)=>tags(strong) && tags(weak) && strong.every(t=>!weak.includes(t));
    if (!['attack','support','economy'].includes(f.kind) || !ok(f.strong,f.weak)
      || (f.kind==='support') !== ['slow','reveal'].includes(f.support) || (f.kind==='economy' && (f.strong.length || f.weak.length)))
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
  if (WAVE && [...WAVE.lateMods].sort().join()!=='gold,rush,swarm') errors.push('late forest modifiers');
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
  const perChapter=values=>Array.isArray(values) && values.length===5 && [...values].every(positive);
  for (const key of ['chapterHpMul','bossHpMul','countMul','coinMul']) {
    if (!perChapter(tuning[key])) errors.push('tuning '+key);
  }
  for (const key of ['xpBase','xpGrowth'])
    if (!positive(tuning[key])) errors.push('tuning '+key);
  for (const key of ['speedMul','treeMul','intervalMul','tempo','waveStep'])
    if (tuning[key]!==undefined && !perChapter(tuning[key])) errors.push('tuning '+key);
  if (tuning.fieldLimit!=null && (!Number.isInteger(tuning.fieldLimit) || tuning.fieldLimit<3)) errors.push('tuning fieldLimit');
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
