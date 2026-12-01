import { MOUTH_CLEAR } from './burrow-looks.js';
const bounds = { minX: -24, maxX: 25, minZ: -32, maxZ: 12 };
const footprint = { hero: 0.35, tower: 1, padRadius: 0.9, barn: 3.2 };
const barn = {
  x: 0, z: 0, r: footprint.barn,
  doors: { N: [0, -3.6], E: [3.6, 0], W: [-3.6, 0], S: [0, 3.6] },
};
const heroStart = [-1.25, -10.25];

const regions = [
  { chapter: 1, rect: [-18, -32, 8.5, 7] },
  { chapter: 2, rect: [5, -32, 25, -2] },
  { chapter: 3, rect: [-23, -22, -7, 10] },
  { chapter: 4, rect: [3, -12.5, 25, 12] },
  { chapter: 5, rect: [-24, -32, 25, 12] },
];

const trunk = [
  [-6,-18], [-6,-12], [-14,-12], [-14,-5], [-6,-5],
  [-6,-9], [3,-9], [3,-5], [0,-5], barn.doors.N,
];
const fromA = [[3,-26], [3,-18], ...trunk];
const fromC = [[14,-13], [14,-21], [8,-21], [8,-26], ...fromA];

const paths = [
  {
    id: 'N', chapter: 1, air: false, trunkD: 41.5,
    points: [[-15,-19.5], [-15,-23], [-8,-23], [-8,-26], ...fromA],
  },
  {
    id: 'E', chapter: 2, air: false, trunkD: 56,
    points: [[21,-5], [21,-13], ...fromC],
  },
  {
    id: 'W', chapter: 3, air: false, trunkD: 56,
    points: [[-19,7], [-12,7], [-12,0.5], [-21,0.5], [-21,-15],
      [-11,-15], [-11,-18], ...trunk],
  },
  {
    id: 'S', chapter: 4, air: false, trunkD: 80.5,
    points: [[7.5,8], [13,8], [13,-3], [7,-3], [7,-10], [14,-10], ...fromC],
  },
];

const burrows = paths.map(({ id, chapter, points: [[x,z], [nx,nz]] }) => ({
  pathId: id, chapter, x, z, yaw: Math.atan2(nx - x, nz - z),
  spawnD: 0, entryPointIndex: 0, s: 1.6,
}));

// [id, x, z, padX, padZ, stage]. A site opens with the stage whose clearing holds its tower body and pad (`regions`;
// the hero can only stand beside it then): twelve sites stand in the first clearing, seven open with the east forest at
// stage 2, two with the west at stage 3 and two with the south at stage 4 (23 in all; 3.1.1 had 21). There is no count per stage and no build
// limit (playtest 3.0.6: "초소 지어지는거 제한같은거 없도록"). validate-data checks every stage against its clearing.
const plots = [
  ['N3', -0.25, -12.25, 2, -12.25, 1],
  ['F1', -9.5, -8.5, -11.72, -8.89, 1],
  ['A1', -0.5, -22.75, 0.63, -20.8, 1],
  ['N2', 3.75, -14.75, 6, -14.75, 1],
  ['F3', -3.25, -3.25, -4.02, -1.13, 1],
  ['W2', -4.75, -21.25, -2.5, -21.25, 1],
  ['N1', -11.25, -26.75, -13.42, -26.17, 1],
  ['H1', 9, -17, 10.13, -18.95, 2],
  ['E1', 17.5, -16.5, 19.22, -15.05, 2],
  ['B1', -17.5, -11.75, -16.05, -10.03, 3],
  ['W3', -17.75, -7.25, -17.17, -5.08, 3],
  ['C1', 14.75, -6.5, 16.92, -5.92, 2],
  ['C2', 10.25, -6.5, 12.5, -6.5, 2],
  ['H3', 16.25, -1.25, 15.12, -3.2, 4],
  ['H4', 4, -1.75, 4.77, -3.86, 1],
  ['W5', -8.5, -1.75, -6.25, -1.75, 1],
  ['A2', -8.75, 2.75, -9.14, 4.97, 1],
  ['N6', 11.25, -24.25, 10.86, -26.47, 2],
  ['W1', -16.5, -2.75, -14.25, -2.75, 1],
  ['E2', 15.75, -23.75, 16.14, -21.53, 2],
  ['S2', 9.5, 0.75, 10.08, 2.92, 4],
  // 3.1.4: two sites in the middle of the forest, where the trunk of all four roads and the east+south merge run.
  // F4 sits inside the trunk loop (3.5 m from N3); C3 beside the east+south merge C (4.0 m from C1).
  ['F4', -2.75, -14.75, -2.75, -12.5, 1],
  ['C3', 17.25, -9.75, 16.71, -7.72, 2],
].map(([id, x, z, padX, padZ, chapter]) => ({ id, chapter, x, z, pad: [padX, padZ], high: id.startsWith('H') }));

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
// Shared stretches appear on several routes. Decor placement needs the
// distance to the pavement only once, regardless of which road uses it.
const segments = [];
const seenSegments = new Set();
for (const {points} of paths) {
  for (let i=1; i<points.length; i++) {
    const [x,z]=points[i-1], [bx,bz]=points[i];
    const key=[x,z,bx,bz].join(',');
    if (seenSegments.has(key)) continue;
    seenSegments.add(key);
    const dx=bx-x, dz=bz-z;
    segments.push({x,z,dx,dz,lengthSq:dx*dx+dz*dz,minX:Math.min(x,bx),maxX:Math.max(x,bx),
      minZ:Math.min(z,bz),maxZ:Math.max(z,bz)});
  }
}
function nearLane(x, z, radius) {
  for (const seg of segments) {
    if (x < seg.minX-radius || x > seg.maxX+radius || z < seg.minZ-radius || z > seg.maxZ+radius) continue;
    const t = Math.max(0, Math.min(1, ((x-seg.x)*seg.dx + (z-seg.z)*seg.dz) / seg.lengthSq));
    if ((x-seg.x-t*seg.dx)**2 + (z-seg.z-t*seg.dz)**2 < radius*radius) return true;
  }
  return false;
}
const nearPlots = (x, z, base, pad) => plots.some(p =>
  (x-p.x)**2 + (z-p.z)**2 < base*base || (x-p.pad[0])**2 + (z-p.pad[1])**2 < pad*pad);

const nearMouth = (x, z, radius) => burrows.some(b => (x-b.x)**2 + (z-b.z)**2 < radius*radius);

const crateSpots = [];
// All drops are within an 18 m run from the barn. Later chapters introduce
// different approach directions even where the chapter rectangles overlap.
for (const { chapter, rect } of regions) {
  for (let i = 0, accepted = 0; i < 5000 && accepted < 8; i++) {
    const x = Math.round(random()*68-34)/2, z = Math.round(random()*68-34)/2;
    const d = Math.hypot(x,z);
    if (!inside(x,z,rect,-0.4) || d < 4.2 || d > 18 || nearMouth(x,z,MOUTH_CLEAR.crate) || nearPlots(x,z,1.8,1.8)) continue;
    if (crateSpots.some(p => Math.hypot(x-p.x,z-p.z) < 2.1)) continue;
    crateSpots.push({ x, z, chapter });
    accepted++;
  }
}

const decor = [];
const decorCells = new Map();
let maxPropRadius = 0;
const propKey = (i,j) => i*65536+j;
function roomForProp(x, z, space, chapter, until) {
  if (!inside(x,z,regions[4].rect,-space) || Math.hypot(x,z) < barn.r + Math.max(1.2,space)
    || nearMouth(x,z,MOUTH_CLEAR.decor + space) || nearLane(x,z,1.1 + Math.max(1.22,space))
    || nearPlots(x,z,footprint.tower + Math.max(1.22,space), footprint.padRadius + Math.max(1.22,space))
    || crateSpots.some(p => (x-p.x)**2 + (z-p.z)**2 < (space+0.6)**2)
    || Math.hypot(x-heroStart[0], z-heroStart[1]) < space + 0.8) return false;
  const reach = space + maxPropRadius;
  for (let i=Math.floor((x-reach)/3); i<=Math.floor((x+reach)/3); i++) {
    for (let j=Math.floor((z-reach)/3); j<=Math.floor((z+reach)/3); j++) {
      const cell = decorCells.get(propKey(i,j));
      if (cell?.some(p => (!p.until || chapter < p.until) && (!until || p.chapter < until)
        && (p.x-x)**2 + (p.z-z)**2 < (space + 0.5*p.s)**2)) return false;
    }
  }
  return true;
}
function place(kind, x, z, s, yaw, chapter, until) {
  x = snap(x); z = snap(z);
  const wood = kind.startsWith('maple') || ['pine','hut','windmill','bigMushroom','bunting'].includes(kind);
  if (!roomForProp(x,z,(wood ? 1.6 : 0.7)*s,chapter,until)) return false;
  const item = { kind, x, z, yaw: snap(yaw), s: snap(s), chapter };
  if (until) item.until = until;
  decor.push(item);
  const key = propKey(Math.floor(x/3), Math.floor(z/3));
  let cell = decorCells.get(key);
  if (!cell) decorCells.set(key, cell=[]);
  cell.push(item);
  maxPropRadius = Math.max(maxPropRadius, 0.5*item.s);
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
landmark('windmill', -13,-29,1,-0.35);
landmark('hut', -9,-5,1,0.5);
landmark('hut', 10,-10,1,-0.7);
landmark('hut', -10,3,1,1.1);
for (const [x,z,yaw] of [[6.5,6.5,-0.3],[-6.5,-6.5,0.4],[5,-9.5,0.2],[-9.5,8.5,-0.5]]) {
  landmark('bunting',x,z,5,yaw,0.85);
  landmark('lantern',x+2.3,z+1.1,5,yaw);
}

// Leave low planting in the gaps between the switchbacks. Establish the beds
// before the forest scatter, so trees cannot cover them when a gate opens.
for (const [x,z,kinds] of [
  [-11,-29,['fence','flowers','flowers','bush']],
  [-2,-16,['flowers','flowers','rock']],
  [-11,3,['bush','mushroom','rock']],
  [5,-23,['rock','flowers','flowers']],
  [19,-22,['fence','bush','flowers']],
  [-18,-4,['rock','mushroom','mushroom']],
  [17,3,['fence','lantern','flowers','bush']],
  [1,7,['lantern','flowers','flowers','fence']],
]) {
  for (const [i,kind] of kinds.entries()) {
    const px=x+1.35*(i%2), pz=z+1.15*Math.floor(i/2);
    landmark(kind,px,pz,firstChapter(px,pz),0.45+i*.36,.83);
  }
}

const trees = ['mapleOrange','mapleRed','mapleYellow','pine'];
const brush = ['leafPile','flowers','bush','rock','mushroom','flowers','fence'];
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
  bounds, footprint, barn, heroStart, regions, paths, plots,
  barricades: forestGates(), burrows, decor, crateSpots,
};
