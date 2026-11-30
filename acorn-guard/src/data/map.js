const bounds = { minX: -36, maxX: 36, minZ: -34.5, maxZ: 37.5 };
const footprint = { hero: 0.35, tower: 1, padRadius: 0.9, barn: 3.2 };
const barn = { x: 0, z: 0, r: footprint.barn, doors: { N: [0,-3.6], E: [3.6,0], W: [-3.6,0], S: [0,3.6] } };
// v1.2: the hero starts beside N3's pad, the opening plot whose Lv1 sling covers the most of lane N.
const heroStart = [0.5, -9.75];
const regions = [
  { chapter: 1, rect: [-13,-33,13,9] },
  { chapter: 2, rect: [7,-16,36,16] },
  { chapter: 3, rect: [-36,-19,-7,19] },
  { chapter: 4, rect: [-16,5.5,16,37.5] },
  { chapter: 5, rect: [bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ] },
];
// v2.1 (playtest: "날아오는 적 경로도 굳이 다를 필요 없고 기존 길 따라서 오도록"): no sky lanes. Flyers follow
// the four roads above the walkers, so there are four directions to hold, not six.
const paths = [
  { id: 'N', chapter: 1, air: false, points: [[-7,-31.5],[-7,-24],[6.5,-24],[6.5,-16.5],[-6.5,-16.5],[-6.5,-9.5],[0,-9.5],barn.doors.N] },
  { id: 'E', chapter: 2, air: false, points: [[33,6],[26,6],[26,-6],[18.5,-6],[18.5,6],[11.5,6],[11.5,-9.5],[0,-9.5],barn.doors.N] },
  { id: 'W', chapter: 3, air: false, points: [[-33,-4.5],[-26,-4.5],[-26,6],[-10,6],[-10,-9.5],[-6.5,-9.5],[0,-9.5],barn.doors.N] },
  { id: 'S', chapter: 4, air: false, points: [[6,34.5],[6,29],[-8,29],[-8,21.5],[8,21.5],[8,14.5],[8,6],[11.5,6],[11.5,-9.5],[0,-9.5],barn.doors.N] },
];
const water = [{ chapter: 3, rect: [-18,-19,-15,19] }];
const bridges = [
  { chapter: 3, kind: 'bridge', rect: [-19,4.8,-14,7.2] },
  { chapter: 3, kind: 'footbridge', rect: [-19,-9.5,-14,-8] },
];
const beds = (chapter, prefix, positions) => positions.map(([x,z,dx = 0,dz = 2.25], i) => ({
  id: prefix + (i + 1), chapter, x, z, pad: [x + dx, z + dz],
}));
const diagonal = 2.25 * Math.SQRT1_2;
const plots = [
  ...beds(1, 'N', [[-2,-20,-2.25,0],[3,-20,-2.25,0],[-2,-13,2.25,0],[3,-13,2.25,0],
    [-2.6,-6,0,2.25],[3.75,-6.25,2.25,0],[-3.5,-27.5,2.25,0],[10,-20]]),
  ...beds(2, 'E', [[22.5,0],[15,2,0,-2.25],[22.5,-9.5,2.25,0],[29.5,0],[8.75,3.25,-2.25,0],[8.75,-3.75,0,-2.25]]),
  ...beds(3, 'W', [[-22.5,0.75],[-29.5,1.5],[-13,1.5],[-7,3.5],[-21.5,9.5]]),
  { id:'W6', chapter:3, x:-29, z:6, pad:[-29,8.25] },
  ...beds(4, 'S', [[0,25,2.25,0],[-4.25,18,2.25,0],[4.25,18,-2.25,0],[-11.5,25],
    [4.25,12.75,-2.25,0],[4.75,8.25,-2.25,0],[9.5,31.75]]),
  ...beds(5, 'X', [[4,-1.75,2.25,0],[-7.35,-6,0,2.25]]),
  // v2 (playtest: "설치할 곳이 너무 적다"): two more defence plots per road, placed by the validator.
  { id:'N10', chapter:1, x:-6.5, z:-21, pad:[-6.5,-18.75] }, { id:'N11', chapter:1, x:-9.5, z:-13, pad:[-11.75,-13] },
  { id:'E10', chapter:2, x:21.5, z:4.5, pad:[21.5,6.75] }, { id:'E11', chapter:2, x:15.5, z:-3, pad:[15.5,-5.25] },
  { id:'W10', chapter:3, x:-13.5, z:9, pad:[-13.5,11.25] }, { id:'W11', chapter:3, x:-27.5, z:-7.5, pad:[-27.5,-9.75] },
  { id:'S10', chapter:4, x:-4.5, z:26, pad:[-4.5,23.75] }, { id:'S11', chapter:4, x:0.5, z:32, pad:[0.5,34.25] },
  // v2.1 (playtest: "타워를 지을 공간은 좀 더"): two more per road, on the outer stretches and bends.
  { id:'N12', chapter:1, x:1, z:-27, pad:[1,-29.25] }, { id:'N13', chapter:1, x:-9.5, z:-17.5, pad:[-11.75,-17.5] },
  { id:'E12', chapter:2, x:24, z:8.5, pad:[24,10.75] }, { id:'E13', chapter:2, x:29, z:-4.5, pad:[31.25,-4.5] },
  { id:'W12', chapter:3, x:-23, z:-4, pad:[-23,-6.25] }, { id:'W13', chapter:3, x:-8, z:8, pad:[-8,10.25] },
  { id:'S12', chapter:4, x:4.5, z:25, pad:[6.75,25] }, { id:'S13', chapter:4, x:-9, z:18, pad:[-11.25,18] },
  // v2.1 high ground (HIGH_GROUND.range): between two roads, at least 5.5 m from both. H1 north/east,
  // H2 north/west, H3 west/south, H4 east/south.
  { id:'H1', chapter:2, x:12, z:-15, pad:[12,-12.75], high:true }, { id:'H2', chapter:3, x:-20.5, z:-13, pad:[-20.5,-10.75], high:true },
  { id:'H3', chapter:4, x:-13.5, z:13.5, pad:[-13.5,15.75], high:true }, { id:'H4', chapter:4, x:15, z:17, pad:[15,19.25], high:true },
  // Orchards: off the roads, only acorn trees grow here (and trees grow nowhere else).
  { id:'T1', chapter:1, x:-6.25, z:-1.25, pad:[-4,-1.25], orchard:true }, { id:'T2', chapter:2, x:11, z:9, pad:[11,11.25], orchard:true },
  { id:'T3', chapter:3, x:-8.5, z:12.5, pad:[-8.5,14.75], orchard:true }, { id:'T4', chapter:4, x:14.5, z:12.5, pad:[14.5,14.75], orchard:true },
];
const burrows = paths.map(({ id, points: [[x,z],[nextX,nextZ]] }) => ({
  pathId: id, x, z, yaw: Math.atan2(nextX - x, nextZ - z),
}));

function inside(x, z, [left, top, right, bottom], margin = 0) {
  return x >= left - margin && x <= right + margin && z >= top - margin && z <= bottom + margin;
}
const firstChapter = (x, z) => regions.find(region => inside(x, z, region.rect))?.chapter;

// Split the shared forest edges at rectangle corners. Each gate belongs to the
// later side, including the small notches where three clearings meet.
function forestGates() {
  const cuts = axis => [...new Set(regions.flatMap(({ rect }) => [rect[axis], rect[axis + 2]]))].sort((a,b) => a-b);
  const xs = cuts(0), zs = cuts(1), gates = [];
  function edge(x, z, dx, dz, length) {
    const a = firstChapter(x - dz * 0.1, z + dx * 0.1);
    const b = firstChapter(x + dz * 0.1, z - dx * 0.1);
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
const snap = n => Math.round(n * 100) / 100;
const segments = paths.flatMap(({ points }) => points.slice(1).map(([bx,bz], i) => {
  const [x,z] = points[i], dx = bx-x, dz = bz-z;
  return { x, z, dx, dz, lengthSq: dx*dx + dz*dz };
}));
function nearLane(x, z, radius) {
  return segments.some(seg => {
    const t = Math.max(0, Math.min(1, ((x-seg.x)*seg.dx + (z-seg.z)*seg.dz) / seg.lengthSq));
    return (x-seg.x-t*seg.dx)**2 + (z-seg.z-t*seg.dz)**2 < radius*radius;
  });
}
const nearPlots = (x, z, base, pad) => plots.some(p =>
  Math.hypot(x-p.x, z-p.z) < base || Math.hypot(x-p.pad[0], z-p.pad[1]) < pad);
const nearStream = (x, z, margin) => [...water, ...bridges].some(r => inside(x, z, r.rect, margin));

const crateSpots = [];
// All drops are within an 18 m run from the barn. Later chapters introduce
// different approach directions even where the chapter rectangles overlap.
for (const { chapter, rect } of regions) {
  for (let i = 0, accepted = 0; i < 5000 && accepted < 8; i++) {
    const x = Math.round(random()*68-34)/2, z = Math.round(random()*68-34)/2;
    const d = Math.hypot(x,z);
    if (!inside(x,z,rect,-0.4) || d < 4.2 || d > 18 || nearPlots(x,z,1.8,1.8) || nearStream(x,z,0.4)) continue;
    if (crateSpots.some(p => Math.hypot(x-p.x,z-p.z) < 2.1)) continue;
    crateSpots.push({ x, z, chapter });
    accepted++;
  }
}

const decor = [];
function roomForProp(x, z, space, chapter, until) {
  if (!inside(x,z,regions[4].rect,-space) || Math.hypot(x,z) < barn.r + Math.max(1.2,space)
    || nearLane(x,z,1.1 + Math.max(1.22,space)) || nearStream(x,z,space)
    || nearPlots(x,z,footprint.tower + Math.max(1.22,space), footprint.padRadius + Math.max(1.22,space))
    || crateSpots.some(p => Math.hypot(x-p.x,z-p.z) < space + 0.6)
    || Math.hypot(x-heroStart[0], z-heroStart[1]) < space + 0.8) return false;
  return !decor.some(p => (!p.until || chapter < p.until) && (!until || p.chapter < until)
    && (p.x-x)**2 + (p.z-z)**2 < (space + 0.5*p.s)**2);
}
// Story waves never use startD (v1.2), but test and event waves still may. Their temporary
// bush uses the same physical clearances as the permanent grove and disappears at the next chapter.
export function canPlaceSpawnBush(x, z, chapter) {
  return regions.some(r=>r.chapter<=chapter && inside(x,z,r.rect,-1)) &&
    roomForProp(x,z,0.84,chapter,chapter+1);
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
// clearing to leave room for paths, late-game pads and basket landings.
function landmark(kind, x, z, chapter, yaw, s = 1) {
  for (let i = 0; i < 480; i++) {
    const angle = i*2.39996, r = Math.sqrt(i)*0.32;
    const px = x+r*Math.cos(angle), pz = z+r*Math.sin(angle);
    if (firstChapter(px,pz) <= chapter && place(kind,px,pz,s,yaw,chapter)) return;
  }
}
landmark('bush', -9,-14,1,0.25); // A bush on the first bend (story animals all leave the burrow).
landmark('windmill', 8,-8,1,-0.35);
landmark('hut', -9,-5,1,0.5);
landmark('hut', 10,-10,1,-0.7);
landmark('hut', -10,3,1,1.1);
for (const [x,z,yaw] of [[6.5,6.5,-0.3],[-6.5,-6.5,0.4],[5,-9.5,0.2],[-9.5,8.5,-0.5]]) {
  landmark('bunting',x,z,5,yaw,0.85);
  landmark('lantern',x+2.3,z+1.1,5,yaw);
}

const trees = ['mapleOrange','mapleRed','mapleYellow','pine'];
const brush = ['leafPile','flowers','bush','rock','stump','log','fence'];
function scatter(chapter, count, palette, zone) {
  const rect = regions[chapter-1].rect;
  const [left,top,right,bottom] = rect;
  for (let i = 0, n = 0; i < count*160 && n < count; i++) {
    let x = left+random()*(right-left), z = top+random()*(bottom-top);
    if (zone === 'edge') {
      const inset = 1.3+random()*2.7;
      switch (Math.floor(random()*4)) {
        case 0: x = left+inset; break;
        case 1: x = right-inset; break;
        case 2: z = top+inset; break;
        default: z = bottom-inset;
      }
    }
    if (firstChapter(x,z) !== chapter) continue;
    const closed = zone === 'closed';
    if (place(pick(palette),x,z,0.74+random()*0.52,random()*Math.PI*2,closed ? 1 : chapter,closed ? chapter : undefined)) n++;
  }
}
for (const { chapter } of regions) {
  scatter(chapter, [34,34,40,36,62][chapter-1], trees, 'edge');
  if (chapter === 4) {
    // Small fairy rings give each grove a silhouette of its own on the south run.
    scatter(4, 10, ['bigMushroom'], 'clearing');
    for (const cap of decor.filter(d => d.kind === 'bigMushroom')) {
      for (let j = 0; j < 5; j++) {
        const a = cap.yaw + j*Math.PI*2/5;
        const x = cap.x + 2.2*Math.cos(a), z = cap.z + 2.2*Math.sin(a);
        if (firstChapter(x,z) === 4) place('mushroom',x,z,0.85,a,4);
      }
    }
  }
  scatter(chapter, [31,27,30,65,32][chapter-1],
    chapter === 4 ? ['mushroom','bigMushroom','mushroom','bigMushroom',...brush.slice(0,4)] : brush, 'clearing');
  if (chapter > 1) scatter(chapter, [0,60,70,64,100][chapter-1], trees, 'closed');
}

export const MAP = {
  bounds, footprint, barn, heroStart, regions, paths, plots, water, bridges,
  barricades: forestGates(), burrows, decor, crateSpots,
};
// v2: the orchard plots (trees only), for the 2D tags and the 3D plot bases.
export const ORCHARD_IDS = new Set(MAP.plots.filter(p => p.orchard).map(p => p.id));
