export const ROAD_ID = 'N';
export const BURROW = Object.freeze({ dust:5, plotClearance:6, areaDamage:0.5 });
const bounds = { minX: -36, maxX: 36, minZ: -34.5, maxZ: 37.5 };
const footprint = { hero: 0.35, tower: 1, padRadius: 0.9, barn: 3.2 };
const barn = { x: 0, z: 0, r: footprint.barn, doors: { N: [0,-3.6] } };
const heroStart = [0.5,-9.75]; // Beside the original N3 pad.
const regions = [
  { chapter: 1, rect: [-13,-33,13,9] },
  { chapter: 2, rect: [-35,-34.5,-7,-12] },
  { chapter: 3, rect: [-36,-19,-7,5] },
  { chapter: 4, rect: [-33,-1,2,22] },
  { chapter: 5, rect: [bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ] },
];
// Each fold starts at its burrow and joins the previous fold's first vertex.
const folds = [
  [[-7,-31.5],[-7,-24],[6.5,-24],[6.5,-16.5],[-6.5,-16.5],[-6.5,-9.5],[0,-9.5],barn.doors.N],
  [[-15,-15],[-15,-21],[-25,-21],[-25,-31.5]],
  [[-20,2],[-20,-5],[-29,-5],[-29,-15]],
  [[-12,17],[-23,17],[-23,9],[-10,9],[-10,2]],
  [[8,27],[8,17],[1,17],[1,25],[-12,25]],
];
const points = folds.slice().reverse().flat();
const paths = [{ id: ROAD_ID, name: '숲길', chapter: 1, air: false, points }];
const lengths = [0];
for (let i=1; i<points.length; i++)
  lengths.push(lengths[i-1] + Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
const burrows = folds.map((fold,i) => {
  const entryPointIndex = points.indexOf(fold[0]), [[x,z],[tx,tz]] = fold;
  return { chapter:i+1, pathId:ROAD_ID, entryPointIndex, spawnD:lengths[entryPointIndex], x,z, yaw:Math.atan2(tx-x,tz-z) };
});
const water = [{ chapter:3, rect:[-18.5,-18,-16,4.5] }];
const bridges = [
  { chapter:3, kind:'footbridge', rect:[-19.5,-16.1,-15,-13.9] },
  { chapter:3, kind:'bridge', rect:[-19.5,0.5,-15,3.5] },
];
// Historical IDs keep built garrisons and practice setups on their sites. v3 re-seated most sites where a
// post covers more road (tools/site-seats.mjs); `pad` is only the standing spot beside a site now.
const beds = (chapter,rows) => rows.map(([id,x,z,dx=0,dz=2.25]) => ({
  id,chapter,x,z,pad:[x+dx,z+dz], ...(id[0]==='H' && {high:true}), ...(id[0]==='T' && {orchard:true}),
}));
const plots = [
  ...beds(1, [
    ['H0',-0.25,-29.75,1.12,1.95], ['N1',-2,-20,0.58,2.17], ['N2',3,-20,0.58,2.17], ['N3',-2,-13,0.58,2.17], ['N4',1.5,-13.75,1.59,-1.59], ['N5',-3,-5,1.59,-1.59], ['N6',3.5,-11,-1.59,1.59], ['N7',-5.75,-6.75,-1.59,-1.59], ['N8',9.25,-20.25,-1.59,-1.59], ['N10',-5.25,-20.25,0,2.25], ['N11',-9.25,-12.5,1.59,1.59], ['N12',-2.25,-27,1.59,1.59], ['N13',-8.5,-20.75,1.12,-1.95], ['T1',-8,-3,-0.58,-2.17],
  ]),
  ...beds(2, [
    ['E1',-19.25,-28.75,1.59,-1.59], ['E2',-16.5,-26.75,0.58,-2.17], ['E3',-4.25,-29.5,-1.59,-1.59], ['E4',-9.25,-17.5,1.59,1.59], ['E5',-21.25,-26.25,-2.25,0], ['E6',-20.75,-18,1.59,-1.59], ['E10',-19.25,-23.75,1.59,1.59], ['E11',-10.25,-28.5,1.95,1.12], ['H1',-12.5,-26,2.17,0.58], ['T2',-31,-21,2.17,-0.58],
  ]),
  ...beds(3, [
    ['H2',-26.75,0.75,-1.13,-1.95], ['T3',-31,1.5,0.58,-2.17], ['W1',-24.5,-11.5,0.58,-2.17], ['W2',-20.25,-10.5,0,-2.25], ['W3',-26.25,-8.75,-1.59,-1.59], ['W4',-23,-8.5,0.58,2.17], ['W5',-25,-2.25,1.59,-1.59], ['W6',-24.25,-18,1.12,1.95], ['W10',-12,-15.5,-1.95,1.12], ['W11',-27.5,-18.5,0.58,2.17],
  ]),
  ...beds(4, [
    ['H3',-13.25,-3.75,0,2.25], ['H4',-25.5,3.75,2.17,-0.58], ['S1',-18,6,1.59,1.59], ['S2',-13,6,1.59,1.59], ['S3',-25.75,12.5,1.59,1.59], ['S4',-27.75,-26.5,1.59,1.59], ['S5',-19.25,19.75,1.59,-1.59], ['S6',-19,13.5,0.58,2.17], ['S7',-22.75,0.25,1.59,1.59], ['S10',-16,12.25,1.12,-1.95], ['S11',-21.25,6.25,-1.59,1.59], ['S12',-7.25,4.5,-1.59,-1.59], ['T4',-29,15,2.17,0.58],
  ]),
  ...beds(5, [
    ['E12',10.75,20.75,-1.59,-1.59], ['E13',-14.75,22,1.59,1.59], ['H5',-5.5,19,-2.25,0], ['S13',-13,13.5,0.58,2.17], ['W12',-4.25,22,1.59,1.59], ['W13',-8.25,22,-1.59,1.59], ['X1',4,22.5,-1.59,-1.59], ['X2',-1.75,20,1.59,1.59],
  ]),
];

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
    // If the new fold is outside the basket's 18 m radius, use an earlier clearing.
    const open = i < 2500 ? inside(x,z,rect,-0.4) : regions.some(r => r.chapter<=chapter && inside(x,z,r.rect,-0.4));
    if (!open || d < 4.2 || d > 18 || nearPlots(x,z,1.8,1.8) || nearStream(x,z,0.4)) continue;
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
