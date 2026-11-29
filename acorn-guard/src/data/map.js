// v4: a compact Y. Two burrows, left and right; their roads meet at JUNCTION and share one trunk to the
// barn door. Nothing grows: stage 1 opens the left road, stage 3 the right one, and after that the map
// stays and only the animals change. World units are metres; +x is right, +z is toward the screen bottom.
export const ROADS = Object.freeze(['L','R']);
export const ROAD_ID = ROADS[0]; // The first road, for older imports. Never "the only road".
export const JUNCTION = Object.freeze([0,-19.5]);
// Every open burrow: dust for the first `dust` m, no site within `plotClearance` m, area damage ×areaDamage.
export const BURROW = Object.freeze({ dust:5, plotClearance:6, areaDamage:0.5 });
const bounds = { minX: -28, maxX: 28, minZ: -34, maxZ: 12 };
const footprint = { hero: 0.35, tower: 1, padRadius: 0.9, barn: 3.2 };
const barn = { x: 0, z: 0, r: footprint.barn, doors: { N: [0,-3.6] } };
const heroStart = [1.5,-6]; // By the barn door, outside PAD.reach of every site; the opening site is a second's run away.
// Where the captain may walk and which grove is open: any number of rectangles per stage.
const regions = [
  { chapter: 1, rect: [-26,-32,4.5,10] },
  { chapter: 1, rect: [4.5,-16,17,10] },
  { chapter: 3, rect: [4.5,-32,26,-16] },
];
// The trunk runs from the junction to the barn door; each branch from its burrow to the junction.
const trunk = [[0,-14.5],[-6.5,-14.5],[-6.5,-8.5],[0,-8.5],barn.doors.N];
const branches = [
  { id: 'L', name: '왼쪽 숲길', chapter: 1, points: [[-21,-19],[-13,-19],[-13,-26],[-5,-26],[-5,-19.5]] },
  { id: 'R', name: '오른쪽 숲길', chapter: 3, points: [[21,-21],[13,-21],[13,-27.5],[5,-27.5],[5,-19.5]] },
];
const span = points => points.slice(1).reduce((sum,[x,z],i) => sum + Math.hypot(x-points[i][0],z-points[i][1]), 0);
// Each road is a complete route from its burrow to the barn door. `chapter` is the stage that opens it and
// `trunkD` the distance along it where the trunk it shares with the other road begins.
const paths = branches.map(({ id, name, chapter, points }) => ({ id, name, chapter, air: false,
  points: [...points,JUNCTION,...trunk].map(([x,z]) => [x,z]), trunkD: span([...points,JUNCTION]) }));
// One burrow per road, never moving. "The burrows of stage n" are those with chapter <= n.
const burrows = paths.map(({ id, chapter, points: [[x,z],[tx,tz]] }) =>
  ({ pathId: id, chapter, x, z, yaw: Math.atan2(tx-x,tz-z), spawnD: 0, entryPointIndex: 0 }));
const water = [], bridges = []; // No stream on this map; the code paths that read them stay.

function inside(x, z, [left, top, right, bottom], margin = 0) {
  return x >= left - margin && x <= right + margin && z >= top - margin && z <= bottom + margin;
}
// The stage that opens the ground at a point (undefined in the forest that never opens).
const stageAt = (x, z) => regions.reduce((first, r) => inside(x,z,r.rect) && !(first <= r.chapter) ? r.chapter : first, undefined);
// The union of the rectangles open at `stage`, shrunk by `margin`. Neighbours share their edge, so the
// union is tested before shrinking (as walkable() does).
const openGround = (x, z, stage, margin = 0) => [[0,0],[margin,0],[-margin,0],[0,margin],[0,-margin]]
  .every(([dx,dz]) => regions.some(r => r.chapter <= stage && inside(x+dx,z+dz,r.rect)));
const snap = n => Math.round(n * 100) / 100;
const segments = paths.flatMap(({ chapter, points }) => points.slice(1).map(([bx,bz], i) => {
  const [x,z] = points[i], dx = bx-x, dz = bz-z;
  return { x, z, dx, dz, lengthSq: dx*dx + dz*dz, chapter };
}));
// Distance to the nearest road (only the roads open at `stage` when one is given).
function roadGap(x, z, stage = Infinity) {
  let best = Infinity;
  for (const seg of segments) if (seg.chapter <= stage) {
    const t = Math.max(0, Math.min(1, ((x-seg.x)*seg.dx + (z-seg.z)*seg.dz) / seg.lengthSq));
    best = Math.min(best, Math.hypot(x-seg.x-t*seg.dx, z-seg.z-t*seg.dz));
  }
  return best;
}
const nearLane = (x, z, radius) => roadGap(x,z) < radius;

// 24 tower sites and 3 orchards (tools/site-seats.mjs measures the seats). `chapter` is the stage that opens
// a site: the trunk and the junction first, the right branch at stage 3. Ids starting with H stand on high
// ground (range ×HIGH_GROUND.range), ids starting with T are orchards (trees only).
const seats = [
  [1, ['A1',-1,-11.75], ['A2',-7.75,-20], ['A3',-6,-5.75], ['A4',-10.25,-22], ['A5',2.25,-12.75], ['A6',-8.5,-16.5],
    ['A7',-2.75,-5.75], ['A8',-16.5,-24], ['A9',-2.25,-22.25], ['T1',-9.5,-2.5]],
  [2, ['H1',-12.25,-13.25], ['B1',2.75,-16.75], ['B2',-9.25,-11], ['B3',1,-22.25], ['B4',-2.25,-25.5], ['T2',8.5,-5.5]],
  [3, ['C1',9.5,-22.5], ['C2',15.75,-25.25], ['C3',2.25,-25.5], ['C4',9.5,-30.25], ['C5',15,-18.25], ['C6',8,-19.5], ['T3',9.5,-9]],
  [4, ['H2',5.5,-12.5], ['D1',6,-16.75], ['D2',-9.75,-28.75], ['D3',-11.75,-16.5]],
];
const plots = seats.flatMap(([chapter, ...rows]) => rows.map(([id,x,z]) => ({
  id, chapter, x, z, pad: null, ...(id[0]==='H' && {high:true}), ...(id[0]==='T' && {orchard:true}),
})));
// `pad` is the standing spot beside a site (there are no pad models), by rule: SPOT m from the centre, on
// open ground, clearly nearer its own site than any other, and beside the road that is open when the site
// opens (about 1.3 m from its middle) rather than on any road.
const SPOT = 2.25;
for (const site of plots) {
  let best = null;
  for (let a = 0; a < 24; a++) {
    const x = snap(site.x + SPOT*Math.sin(a*Math.PI/12)), z = snap(site.z + SPOT*Math.cos(a*Math.PI/12));
    if (!openGround(x,z,site.chapter,footprint.padRadius) || Math.hypot(x-barn.x,z-barn.z) < barn.r+footprint.padRadius+0.2) continue;
    if (plots.some(q => q !== site && Math.hypot(x-q.x,z-q.z) < SPOT+0.65)) continue;
    if (Math.hypot(x-heroStart[0],z-heroStart[1]) < 1.2) continue;
    const any = roadGap(x,z), cost = Math.abs(roadGap(x,z,site.chapter)-1.3) + (any < 1 ? 3 + (1-any) : 0);
    if (!best || cost < best.cost - 1e-9) best = { x, z, cost };
  }
  site.pad = best ? [best.x,best.z] : [site.x,site.z+SPOT]; // The validator rejects a spot that breaks the rule.
}
const sitesOpen = [...new Set(plots.map(p => p.chapter))].sort((a,b) => a-b); // The stages that open sites.

// Split the shared forest edges at rectangle corners. Each gate belongs to the later side: the wall of
// the right grove opens with the right road.
function forestGates() {
  const cuts = axis => [...new Set(regions.flatMap(({ rect }) => [rect[axis], rect[axis + 2]]))].sort((a,b) => a-b);
  const xs = cuts(0), zs = cuts(1), gates = [];
  function edge(x, z, dx, dz, length) {
    const a = stageAt(x - dz * 0.1, z + dx * 0.1);
    const b = stageAt(x + dz * 0.1, z - dx * 0.1);
    if (!a || !b || a === b) return;
    const count = Math.ceil(length / 6);
    for (let i = 0; i < count; i++) {
      const shift = length * ((i + 0.5) / count - 0.5);
      gates.push({ chapter: Math.max(a,b), x: x + dx * shift, z: z + dz * shift,
        len: length / count, yaw: dx ? 0 : Math.PI / 2 });
    }
  }
  for (const x of xs) for (let j = 1; j < zs.length; j++)
    edge(x, (zs[j-1]+zs[j])/2, 0, 1, zs[j]-zs[j-1]);
  for (const z of zs) for (let i = 1; i < xs.length; i++)
    edge((xs[i-1]+xs[i])/2, z, 1, 0, xs[i]-xs[i-1]);
  return gates;
}

// The grove layout is identical for every run. Quantize the final positions so
// the exported data, the renderer and the offline clearance check agree.
let seed = 0xacc047;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pick = items => items[Math.floor(random() * items.length)];
const nearPlots = (x, z, base, pad) => plots.some(p =>
  Math.hypot(x-p.x, z-p.z) < base || Math.hypot(x-p.pad[0], z-p.pad[1]) < pad);

const crateSpots = [];
// Basket landings: all within an 18 m run of the barn (CRATE.range), eight more with every stage that opens
// sites, so later stages bring other approach directions. Ground that opens with the stage is tried first;
// where it lies beyond the 18 m (the right grove), the clearing that is already open is used.
for (const chapter of sitesOpen) {
  const fresh = regions.some(r => r.chapter === chapter);
  for (let i = 0, accepted = 0; i < 5000 && accepted < 8; i++) {
    const x = Math.round(random()*68-34)/2, z = Math.round(random()*68-34)/2;
    const d = Math.hypot(x,z);
    if (!openGround(x,z,chapter,0.4) || (fresh && i < 2500 && stageAt(x,z) !== chapter)) continue;
    if (d < 4.2 || d > 18 || nearPlots(x,z,1.8,1.8)) continue;
    if (crateSpots.some(p => Math.hypot(x-p.x,z-p.z) < 2.1)) continue;
    crateSpots.push({ x, z, chapter });
    accepted++;
  }
}

const decor = [];
const everywhere = [bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ];
function roomForProp(x, z, space, chapter, until) {
  if (!inside(x,z,everywhere,-space) || Math.hypot(x,z) < barn.r + Math.max(1.2,space)
    || nearLane(x,z,1.1 + Math.max(1.22,space))
    || nearPlots(x,z,footprint.tower + Math.max(1.22,space), footprint.padRadius + Math.max(1.22,space))
    || crateSpots.some(p => Math.hypot(x-p.x,z-p.z) < space + 0.6)
    || Math.hypot(x-heroStart[0], z-heroStart[1]) < space + 0.8) return false;
  return !decor.some(p => (!p.until || chapter < p.until) && (!until || p.chapter < until)
    && (p.x-x)**2 + (p.z-z)**2 < (space + 0.5*p.s)**2);
}
// Story waves never use startD (v1.2), but test and event waves still may. Their temporary
// bush uses the same physical clearances as the permanent grove and disappears at the next stage.
export function canPlaceSpawnBush(x, z, chapter) {
  return openGround(x,z,chapter,1) && roomForProp(x,z,0.84,chapter,chapter+1);
}
function place(kind, x, z, s, yaw, chapter, until) {
  x = snap(x); z = snap(z);
  const wood = kind.startsWith('maple') || ['pine','hut','windmill','bigMushroom','bunting'].includes(kind);
  if (!roomForProp(x,z,(wood ? 1.6 : 0.7)*s,chapter,until)) return false;
  const item = { kind, x, z, yaw: snap(yaw), s: snap(s), chapter };
  if (until) item.until = until;
  decor.push(item);
  return true;
}

// Place landmarks before undergrowth. Search locally around each chosen
// spot to leave room for roads, sites and basket landings.
function landmark(kind, x, z, chapter, yaw, s = 1) {
  for (let i = 0; i < 480; i++) {
    const angle = i*2.39996, r = Math.sqrt(i)*0.32;
    const px = x+r*Math.cos(angle), pz = z+r*Math.sin(angle);
    if (stageAt(px,pz) <= chapter && place(kind,px,pz,s,yaw,chapter)) return;
  }
}
const FESTIVAL = 8, SPROUT = 4; // Stages: bunting and lanterns go up for the last one; mushrooms sprout with the beetles.
landmark('bush', -16.5,-15.5,1,0.25); // A bush by the first bend of the left road.
landmark('windmill', 11.5,2,1,-0.35);
landmark('hut', -8.5,5,1,0.5);
landmark('hut', 6.5,7,1,-0.7);
landmark('hut', -16,0.5,1,1.1);
landmark('hut', 13.5,-12.5,1,-0.2);
for (const [x,z,yaw] of [[5.5,3.5,-0.3],[-5.5,3.5,0.4],[5.5,-2,0.2],[-12.5,-6.5,-0.5]]) {
  landmark('bunting',x,z,FESTIVAL,yaw,0.85);
  landmark('lantern',x+2.3,z+1.1,FESTIVAL,yaw);
}

const trees = ['mapleOrange','mapleRed','mapleYellow','pine'];
const brush = ['leafPile','flowers','bush','rock','stump','log','fence'];
// zone 'edge': along the rim of the clearing that faces the forest; 'clearing': anywhere in it;
// 'closed': the trees that fill a grove until its stage opens it.
function scatter({ chapter: opens, rect: [left,top,right,bottom] }, count, palette, zone, chapter = opens) {
  for (let i = 0, n = 0; i < count*160 && n < count; i++) {
    let x = left+random()*(right-left), z = top+random()*(bottom-top);
    if (zone === 'edge') {
      const inset = 1.3+random()*2.7;
      let ox = x, oz = z; // A step beyond the chosen side.
      switch (Math.floor(random()*4)) {
        case 0: x = left+inset; ox = left-0.5; break;
        case 1: x = right-inset; ox = right+0.5; break;
        case 2: z = top+inset; oz = top-0.5; break;
        default: z = bottom-inset; oz = bottom+0.5;
      }
      if (stageAt(ox,oz)) continue; // That side meets another clearing: no tree line across the middle of the map.
    }
    if (stageAt(x,z) !== opens) continue;
    const closed = zone === 'closed';
    if (place(pick(palette),x,z,0.74+random()*0.52,random()*Math.PI*2,closed ? 1 : chapter,closed ? opens : undefined)) n++;
  }
}
const [home, yard, grove] = regions;
// Fairy rings sprout with stage 4 (the mushroom stage), most of them in the right grove.
scatter(grove, 4, ['bigMushroom'], 'clearing', SPROUT);
scatter(home, 3, ['bigMushroom'], 'clearing', SPROUT);
for (const cap of decor.filter(d => d.kind === 'bigMushroom')) {
  for (let j = 0; j < 5; j++) {
    const a = cap.yaw + j*Math.PI*2/5;
    const x = cap.x + 2.2*Math.cos(a), z = cap.z + 2.2*Math.sin(a);
    if (stageAt(x,z) <= SPROUT) place('mushroom',x,z,0.85,a,SPROUT);
  }
}
scatter(home, 46, trees, 'edge');
scatter(yard, 16, trees, 'edge');
scatter(grove, 20, trees, 'edge');
scatter(home, 62, brush, 'clearing');
scatter(yard, 16, brush, 'clearing');
scatter(grove, 18, brush, 'clearing');
scatter(home, 8, ['mushroom','mushroom','bigMushroom'], 'clearing', SPROUT);
scatter(grove, 6, ['mushroom','mushroom','bigMushroom'], 'clearing', SPROUT);
scatter(grove, 44, trees, 'closed');
// The forest beyond the clearings never opens.
for (let i = 0, n = 0; i < 12000 && n < 70; i++) {
  const x = bounds.minX+random()*(bounds.maxX-bounds.minX), z = bounds.minZ+random()*(bounds.maxZ-bounds.minZ);
  if (!stageAt(x,z) && place(pick(trees),x,z,0.74+random()*0.52,random()*Math.PI*2,1)) n++;
}

export const MAP = {
  bounds, footprint, barn, heroStart, regions, paths, plots, water, bridges,
  barricades: forestGates(), burrows, decor, crateSpots,
  // The first site the game points at: the seat inside the trunk's double bend, where both roads will pass.
  openingSite: 'A1',
};
// v2: the orchard plots (trees only), for the 2D tags and the 3D plot bases.
export const ORCHARD_IDS = new Set(MAP.plots.filter(p => p.orchard).map(p => p.id));
