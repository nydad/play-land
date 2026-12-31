import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FEEL } from './feel.js';
import { Layers, place } from './instances.js';
import { mergeAt, sampleRoute, routes as routesOf } from '../sim/world.js';
import { CHEVRON_RUN } from './roads.js';
import { HILL } from '../data/constants.js';
import { BURROW_GROWTH, burrowLevel, levelStage } from '../data/burrows.js';
import { LEVEL_UP } from '../data/burrow-looks.js';
import { snowDepth } from '../data/winter.js';
import { MAP } from '../data/map.js';
import { CLEARINGS } from '../data/endless-forest.js';
import { THAW_STREAM, boardChapter, forestBoard } from '../data/spring/layout.js';
import { rulesOf } from '../data/campaigns.js';
import { ForestView, SHUT } from './forest.js';
import { groundTone } from './shading.js';
import { FACES, dress, stageOfMap } from './v5-faces.js';
import { SET_SPOTS } from './v5-sets.js';
import { TILE, V5_GROUND, V5_RELIEF, groundTile } from './v5-ground.js';
import { isV5Prop, makeV5Prop } from './v5-props.js';

const N = 1024,
  PAD = 30;
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function grass() {
  const random = seeded(714),
    c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#9fba5c';
  g.fillRect(0, 0, 1024, 1024);
  // Seamless meadow tile: blurred yellow-green hummocks, strokes of grass and maple litter.
  const swatches = ['#b9bd62', '#a9c064', '#689451', '#77a054', '#a3a857'];
  const cloverBeds = [];
  for (let i = 0; i < 130; i++) {
    const x = random() * 1024,
      y = random() * 1024,
      r = 38 + random() * 125,
      shade = swatches[i % 5];
    if (i % 5 === 2) cloverBeds.push([x, y, r]);
    for (let ox = -1024; ox <= 1024; ox += 1024)
      for (let oy = -1024; oy <= 1024; oy += 1024) {
        const xx = x + ox,
          yy = y + oy;
        if (xx + r < 0 || yy + r < 0 || xx - r > 1024 || yy - r > 1024) continue;
        const grad = g.createRadialGradient(xx, yy, 1, xx, yy, r);
        grad.addColorStop(0, shade + 'eb');
        grad.addColorStop(1, shade + '00');
        g.fillStyle = grad;
        g.fillRect(xx - r, yy - r, 2 * r, 2 * r);
      }
  }
  for (const [x, y, r] of cloverBeds) {
    for (let i = 0; i < 48; i++) {
      const a = random() * Math.PI * 2, distance = Math.sqrt(random()) * r * 0.75;
      const cx = (1024 + x + Math.cos(a) * distance) % 1024;
      const cy = (1024 + y + Math.sin(a) * distance) % 1024;
      const s = 1.1 + random() * 2.2;
      for (let blade = 0; blade < 3; blade++) {
        const angle = a + blade * Math.PI * 2 / 3;
        g.fillStyle = blade === 0 ? '#b8c976a8' : '#51843f92';
        g.beginPath();
        g.ellipse(cx + s * Math.cos(angle), cy + s * Math.sin(angle), s, s * 0.72, angle, 0, 2 * Math.PI);
        g.fill();
      }
    }
  }
  for (let i = 0; i < 14400; i++) {
    const x = random() * 1024,
      y = random() * 1024,
      s = 1 + random() * 2.6;
    g.fillStyle = i % 3 ? '#e7e6804d' : '#5c852e55';
    g.fillRect(x, y, s, s * 0.58);
    if (i % 13 === 0) {
      g.strokeStyle = '#58823588';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(x - 1, y - 3);
      g.lineTo(x, y);
      g.lineTo(x + 3, y - 4.5);
      g.stroke();
    }
    if (i % 160 === 0) {
      g.save();
      g.translate(x, y);
      g.rotate(random() * 6.28);
      const leafSize = 0.8 + random() * 1.1;
      g.scale(leafSize, leafSize);
      g.fillStyle = ['#dc622f', '#ffbb33', '#c23f24', '#eb832b'][i % 4];
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(-2, 2.5);
      g.lineTo(-0.8, 1.6);
      g.lineTo(0.6, 4.8);
      g.lineTo(1.5, 1.8);
      g.lineTo(3.7, 2.4);
      g.lineTo(4, 0);
      g.lineTo(1, -1.4);
      g.lineTo(0, -2.7);
      g.lineTo(-1, -1.5);
      g.fill();
      g.strokeStyle = '#86462788';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(-1,-4);
      g.lineTo(0.5,2);
      g.stroke();
      g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// One repeating detail tile for all lanes. The distance mask supplies the banks and worn center.
function trailDetail() {
  const random = seeded(254), tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const g = tile.getContext('2d');
  g.fillStyle = '#d3b590';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const x = random() * 512, y = random() * 512, radius = 1 + random() * 2.4;
    g.fillStyle = i % 3 ? '#97684335' : '#fff0bf65';
    g.fillRect(x, y, radius, radius * 0.55);
  }
  for (let i = 0; i < 65; i++) {
    const x = 5 + random() * 499, y = 5 + random() * 499;
    const r = 2 + random() ** 2 * 6, angle = random() * Math.PI;
    g.fillStyle = '#896446';
    g.beginPath();
    g.ellipse(x, y + 1.1, r, r * 0.63, angle, 0, 2 * Math.PI);
    g.fill();
    g.fillStyle = i % 3 ? '#e8d5b6' : '#b9ada3';
    g.beginPath();
    g.ellipse(x - 0.4, y - 0.5, r * 0.92, r * 0.57, angle, 0, 2 * Math.PI);
    g.fill();
    if (i % 3 === 0) {
      g.fillStyle = '#ad977d';
      g.beginPath();
      g.ellipse(x + r * 1.5, y + r * 0.8, r * 0.47, r * 0.31, angle, 0, 2 * Math.PI);
      g.fill();
    }
  }
  const texture = new THREE.CanvasTexture(tile);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
// The lane mask: per texel, a road's slot, how far along it the texel lies (g, for the reveal), its bank alpha and worn
// centre. v2.2: roads merge, so a texel can belong to two roads: `data` keeps the earliest road that reaches it (it
// opens first), `second` the strongest other one. A stretch that roads share is identical for both, so it stays with
// the earliest road and is drawn once.
// counts (tests only): a byte per texel, raised once by every road that paints it (no road's own branches are counted twice).
// 3.8.0 봄숲: `water`, a 2부 board's thaw stream (polylines of world metres), goes in slot WATER, which no road takes: the first layer where no
// road reaches, else the second where one does (a ford: the water shows on the road), never over two roads. 1부 and endless boards paint none.
export const WATER = 255;
export function lanePixels(routes, x0, z0, w, h, counts = null, water = null) {
  const data = new Uint8Array(N * N * 4), second = new Uint8Array(N * N * 4);
  // One road's own best per texel before it joins the two layers.
  const own = new Uint8Array(N * N * 4), touched = [];
  const stamp = routes.size <= 255 ? new Uint8Array(N * N) : new Int32Array(N * N);
  const words = new Uint32Array(own.buffer), firstWords = new Uint32Array(data.buffer), secondWords = new Uint32Array(second.buffer);
  let index = 0;
  for (const path of routes.values()) path.slot = ++index;
  const order = [...routes.values()].sort((a, b) => (a.chapter ?? 1) - (b.chapter ?? 1) || a.slot - b.slot);
  const painted=new Set();
  for (const path of order) {
    if (path.air) continue;
    touched.length = 0;
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1],
        b = path.points[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        dd = dx * dx + dz * dz;
      const key=[...a,...b].join(',');
      if (painted.has(key)) continue;
      painted.add(key);
      const minX = Math.max(0, Math.floor(((Math.min(a[0], b[0]) - 1.65 - x0) * N) / w));
      const maxX = Math.min(N - 1, Math.ceil(((Math.max(a[0], b[0]) + 1.65 - x0) * N) / w));
      const minZ = Math.max(0, Math.floor(((Math.min(a[1], b[1]) - 1.65 - z0) * N) / h));
      const maxZ = Math.min(N - 1, Math.ceil(((Math.max(a[1], b[1]) + 1.65 - z0) * N) / h));
      for (let row = minZ; row <= maxZ; row++)
        for (let col = minX; col <= maxX; col++) {
          const x = x0 + ((col + 0.5) * w) / N - a[0],
            z = z0 + ((row + 0.5) * h) / N - a[1];
          const u = THREE.MathUtils.clamp((x * dx + z * dz) / (dd || 1), 0, 1);
          const d = Math.hypot(x - dx * u, z - dz * u);
          const noise = Math.sin(col * 2.42 + row * 4.13) * 0.052 + Math.sin(col * 0.33 + row * 0.22) * 0.065
            + Math.sin(col * 0.078 - row * 0.12) * 0.048;
          const alpha = Math.round(255 * THREE.MathUtils.clamp((1.22 + noise - d) / 0.19, 0, 1));
          const t = row * N + col, k = t * 4;
          const center = Math.round(255 * THREE.MathUtils.clamp(1 - (d - noise * 0.8) / 1.24, 0, 1));
          if (!alpha) continue;
          if (stamp[t] !== path.slot) { stamp[t] = path.slot; own[k + 2] = 0; touched.push(t); }
          if (alpha < own[k + 2] || (alpha === own[k + 2] && center < own[k + 3])) continue;
          own[k] = path.slot;
          own[k + 1] = (255 * (path.lengths[i - 1] + Math.sqrt(dd) * u)) / path.length;
          own[k + 2] = alpha;
          own[k + 3] = center;
        }
    }
    for (const t of touched) {
      if (counts) counts[t]++;
      const k = t * 4, alpha = own[k + 2], center = own[k + 3];
      const same = layer => layer[k + 2] === alpha && layer[k + 3] === center;
      if (!data[k + 2]) firstWords[t] = words[t];
      else if (!same(data) && !same(second) && (alpha > second[k + 2] || (alpha === second[k + 2] && center > second[k + 3])))
        secondWords[t] = words[t];
    }
  }
  for (const line of water ?? []) {
    const total = line.slice(1).reduce((n, [x, z], i) => n + Math.hypot(x - line[i][0], z - line[i][1]), 0);
    for (let i = 1, along = 0; i < line.length; along += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]), i++) {
      const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], dd = dx * dx + dz * dz;
      const minX = Math.max(0, Math.floor(((Math.min(a[0], b[0]) - 1.4 - x0) * N) / w)), maxX = Math.min(N - 1, Math.ceil(((Math.max(a[0], b[0]) + 1.4 - x0) * N) / w));
      const minZ = Math.max(0, Math.floor(((Math.min(a[1], b[1]) - 1.4 - z0) * N) / h)), maxZ = Math.min(N - 1, Math.ceil(((Math.max(a[1], b[1]) + 1.4 - z0) * N) / h));
      for (let row = minZ; row <= maxZ; row++)
        for (let col = minX; col <= maxX; col++) {
          const x = x0 + ((col + 0.5) * w) / N - a[0], z = z0 + ((row + 0.5) * h) / N - a[1];
          const u = THREE.MathUtils.clamp((x * dx + z * dz) / (dd || 1), 0, 1), d = Math.hypot(x - dx * u, z - dz * u);
          const noise = Math.sin(col * 1.71 + row * 2.93) * 0.06 + Math.sin(col * 0.21 - row * 0.17) * 0.08;
          const alpha = Math.round(255 * THREE.MathUtils.clamp((0.95 + noise - d) / 0.3, 0, 1));
          if (!alpha) continue;
          const k = (row * N + col) * 4, layer = !data[k + 2] || data[k] === WATER ? data : !second[k + 2] || second[k] === WATER ? second : null;
          if (!layer || (layer[k] === WATER && layer[k + 2] >= alpha)) continue;
          layer[k] = WATER;
          layer[k + 1] = (255 * (along + Math.sqrt(dd) * u)) / total;
          layer[k + 2] = alpha;
          layer[k + 3] = Math.round(255 * THREE.MathUtils.clamp(1 - d / 0.95, 0, 1));
        }
    }
  }
  return [data, second];
}
// The lane frame: a board's bounds plus PAD. 3.4.0: every board paints on the story map's frame (x -54..55, z -62..42, about 0.105 m a
// texel): the endless forest's board (12 m further north and south) lies 18 m inside it, so its roads keep the story's texel density and its
// four story roads are the story's very texels.
const SOUTH_ROOM = 3;
export const LANE_FRAME = Object.freeze({ x0: MAP.bounds.minX - PAD, z0: MAP.bounds.minZ - PAD,
  w: MAP.bounds.maxX - MAP.bounds.minX + 2 * PAD, h: MAP.bounds.maxZ - MAP.bounds.minZ + 2 * PAD });
// 3.4.0 the reveal: four fronts per lane slot (RGBA of a 256x1 float texture, one texel per slot; the road's `g` runs 0 at its burrow to 1 at the
// barn door). A slot's pavement shows where g < r (dug from the burrow: the story's one value, `opened`), where g0 < g < g1 (a stretch dug toward the
// barn on another road's way) and where g > a (kept: the stretch the open roads share). The story writes r and leaves the others at
// SHUT (forest.js: beyond every g), so its pixels are those of the old uniform array; the texture also spares a shader recompile when a board has
// more roads.
function makeGround(map, frame, store) {
  const { x0, z0, w, h } = frame;
  const reveal = new Float32Array(256 * 4);
  for (let i = 0; i < 256; i++) reveal.set([-1, SHUT, SHUT, SHUT], i * 4);
  const revealTexture = store.own(new THREE.DataTexture(reveal, 256, 1, THREE.RGBAFormat, THREE.FloatType));
  revealTexture.magFilter = revealTexture.minFilter = THREE.NearestFilter;
  revealTexture.needsUpdate = true;
  const texture = (pixels) => {
    const mask = store.own(new THREE.DataTexture(pixels, N, N));
    mask.magFilter = mask.minFilter = THREE.LinearFilter;
    // Both layers are immutable after upload. A restored WebGL context regenerates them from the map.
    mask.onUpdate = () => { mask.image.data = null; };
    mask.needsUpdate = true;
    return mask;
  };
  // A board's lane masks: its routes painted once (3.4.0: each board keeps its own, so a story run after an endless one repaints nothing).
  const painted = [];
  function paint(routes, water = null) {
    const [first, second] = lanePixels(routes, x0, z0, w, h, null, water);
    const lanes = { routes, water, mask: texture(first), mask2: texture(second) };
    painted.push(lanes);
    return lanes;
  }
  function restoreMasks() {
    for (const lanes of painted) {
      const [first, second] = lanePixels(lanes.routes, x0, z0, w, h, null, lanes.water);
      lanes.mask.image.data = first;
      lanes.mask2.image.data = second;
      lanes.mask.needsUpdate = lanes.mask2.needsUpdate = true;
    }
    revealTexture.needsUpdate = true;
  }
  const story = map.regions.filter(r => r.from == null);
  const tile = store.own(grass());
  tile.anisotropy = 4;
  // Let overviews see continuous meadow behind the outer treeline. Keep the lane
  // mask at its original texel density on the playable part of the ground.
  const horizon = Math.max(w, h);
  tile.repeat.set((w + 2 * horizon) / 25, (h + 2 * horizon) / 25);
  const mat = groundTone(store.own(new THREE.MeshStandardMaterial({ map: tile, roughness: 1 })));
  const uniforms = {
    laneMask: { value: null },
    laneMask2: { value: null },
    trailDetail: { value: store.own(trailDetail()) },
    reveal: { value: revealTexture },
    chapter: { value: 1 },
    // 3.4.0 how open each endless clearing's floor is (CLEARINGS order: x 솔숲, y 꽃밭, z 풍차, w 버섯); the story leaves them at 0.
    clearOpen: { value: new THREE.Vector4(0, 0, 0, 0) },
    snow: { value: 0 },
    breeze: { value: 0 },
    // 3.2.0 the stage's mood (view/mood.js): an icy road, a frosty sheen, a cold grey, a violet dusk; a thawed road. Zero is the ground as it was.
    moodA: { value: new THREE.Vector4(0, 0, 0, 0) },
    moodB: { value: new THREE.Vector2() },
    // 3.8.0 봄숲: the stage each story region's ground brightens at, on the board shown (a 2부 `we` board swaps two: land()).
    landCh: { value: story.map(r => r.chapter) },
    // 5.0.0 the face of a v5 board (view/v5-faces.js): x which of the five (0: any other board, whose ground is as it was), y how far its closed roads show
    // through the grass, z how wet or hot its blotches are; the late roads' slots.
    face: { value: new THREE.Vector3(0, 0, 1) }, lateSlot: { value: new THREE.Vector2(-1, -1) },
    tile5: { value: null },
    faceGround: { value: new THREE.Color() }, faceRoad: { value: new THREE.Color() }, faceRim: { value: new THREE.Color() },
  };
  const edge = ([x, z, X, Z]) => 'smoothstep(-1.3,0.5,min(min(p.x-(' + x.toFixed(2) + '),(' + X.toFixed(2) + ')-p.x),min(p.y-(' +
    z.toFixed(2) + '),(' + Z.toFixed(2) + ')-p.y)))';
  const rectCode = story
    .map(({ rect }, i) => 'if(chapter >= landCh[' + i + ']) openLand=max(openLand,' + edge(rect) + ');')
    .concat(CLEARINGS.map(({ rect }, i) => 'openLand=max(openLand,clearOpen.' + 'xyzw'[i] + '*' + edge(rect) + ');'))
    .join('\n');
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'varying vec2 vLand;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand=position.xz;');
    shader.fragmentShader =
      'varying vec2 vLand; uniform sampler2D laneMask,laneMask2,trailDetail,reveal,tile5; uniform float chapter,snow,breeze; uniform vec4 moodA,clearOpen; uniform vec2 moodB,lateSlot; uniform vec3 face,faceGround,faceRoad,faceRim;\n' +
      'uniform float landCh[' + story.length + '];\n' +
      'float shown(int slot,float g){vec4 f=texelFetch(reveal,ivec2(slot,0),0);' +
      'return max(max(smoothstep(-.016,.0,f.r-g),smoothstep(-.016,.0,g-f.a)),smoothstep(-.016,.0,g-f.g)*smoothstep(-.016,.0,f.b-g));}\n' +
      shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      vec2 p=vLand; float relief=0.;
      vec2 laneUV=(p-vec2(${x0.toFixed(2)},${z0.toFixed(2)}))/vec2(${w.toFixed(2)},${h.toFixed(2)});
      vec4 lane=texture2D(laneMask,laneUV), lane2=texture2D(laneMask2,laneUV);
      ivec2 texel=ivec2(clamp(laneUV,0.,.999999)*${N}.);
      int slot=int(texelFetch(laneMask,texel,0).r*255.+.5), slot2=int(texelFetch(laneMask2,texel,0).r*255.+.5);
      // 5.0.0 a road that opens later lies under the grass until then: a faint, broken trace of it.
      float trace=face.y*(.86+.14*sin(p.x*1.7)*sin(p.y*1.9));
      float late1=(slot==int(lateSlot.x)||slot==int(lateSlot.y)) ? trace : 0., late2=(slot2==int(lateSlot.x)||slot2==int(lateSlot.y)) ? trace : 0.;
      float road1=lane.b*max(late1,shown(slot,lane.g)), road2=lane2.b*max(late2,shown(slot2,lane2.g));
      float road=max(road1,road2), water=max(slot==${WATER} ? lane.b : 0., slot2==${WATER} ? lane2.b : 0.);
      vec4 brookLane=slot==${WATER} ? lane : lane2;
      if(road2>road1) lane=lane2;
      vec3 dirt=texture2D(trailDetail,p/7.).rgb, low;
      float openLand=0.; ${rectCode}
      // (5.2.0: a v5 board paints its own ground below and skips all of this.)
      if(face.x<.5) {
      vec3 turf=diffuseColor.rgb;
      float grain=dot(turf,vec3(.27,.62,.11));
      vec3 rim=vec3(.38,.26,.21), worn=vec3(.98,.83,.68);
      vec3 sand=dirt*mix(rim,worn,.7*smoothstep(.02,.25,lane.a)+.3*smoothstep(.14,.85,lane.a))*(.88+.24*grain);
      turf=mix(turf*vec3(.63,.79,.74),turf,openLand);
      // The meadow darkens in small travelling patches as grass bends away
      // from the sun. The baked path, stones and dirt keep their own shading.
      float sweep=sin(.81*p.x+.49*p.y-1.55*breeze+.8*sin(.74*p.y))+
                  .55*sin(1.31*p.y-.54*p.x+.83*breeze);
      turf*=1.-.14*smoothstep(.67,1.31,sweep);
      float drifted=snow*(.45+.45*grain)*(1.-road*mix(.65,.88,clamp((snow-.4)/.35,0.,1.)));
      diffuseColor.rgb=mix(mix(turf,sand,road),vec3(.92,.89,.85),drifted);
      // 3.8.0: the thaw stream (slot ${WATER}, spring boards only), shallower where a road fords it; zero (the ground as it was) elsewhere. Deep
      // blue down its middle (the lane's centre), pale at its banks, with slow glints running across it (the meadow's breeze clock).
      float deep=smoothstep(.1,.75,brookLane.a), glint=smoothstep(.72,1.,sin(2.3*(p.x+p.y)-1.9*breeze+1.3*sin(.9*p.x)));
      vec3 brook=mix(vec3(.66,.86,.9),vec3(.22,.52,.76),deep)*(.9+.16*grain)+.12*glint*deep;
      diffuseColor.rgb=mix(diffuseColor.rgb,brook,water*(.94-.4*road));
      // The mood of the stage's rules: each term is zero (and the ground as it was) when no rule asks for it.
      vec3 col=diffuseColor.rgb;
      col=mix(col,vec3(dot(col,vec3(.3,.59,.11)))*vec3(.93,.97,1.03),moodA.z);
      col=mix(col,col*vec3(.74,.7,1.1),moodA.w);
      col=mix(col,vec3(.62,.84,.97)*(.84+.3*grain),moodA.x*road);
      col=mix(col,vec3(.94,.97,1.)*(.9+.2*grain),moodA.y*(.4+.3*grain)*(1.-road*.85));
      col=mix(col,col*vec3(.74,.86,.66),moodB.x*road*.8);
      // 3.8.0 봄숲 act 1's look (view/mood.js green): the grass about 12% greener and the meadow tile's maple litter (its only red-over-green
      // pixels) pink petals; the roads and the stream keep theirs.
      float spring=moodB.y*(1.-road)*(1.-water), litter=spring*smoothstep(.2,.32,col.r-col.g);
      col=mix(col,col*vec3(.97,1.12,.93),spring);
      col=mix(col,vec3(.96,.62,.72)*(.8+.3*grain),litter);
      // 5.0.0 the ground sinks below everything that stands on it: a dark moss green, roads pressed in with a dark rim, snow a blue grey that never
      // outshines a unit, and slow cloud shadows drifting over the lot.
      float tone=dot(col,vec3(.3,.59,.11)), white=clamp(drifted*1.3+moodA.y*.5*(1.-road),0.,1.);
      low=mix(mix(vec3(tone),col,.72)*vec3(.37,.54,.43),mix(vec3(tone),col,.56)*vec3(.66,.60,.52),road);
      low=mix(low,vec3(dot(low,vec3(.3,.59,.11)))*vec3(1.02,1.,.72),.1*(1.-road)+spring*.3);
      low=mix(low,col*vec3(.46,.55,.74),white);
      low=mix(low,col*vec3(.46,.66,.84),max(water*(1.-road*.5),moodA.x*road*.9));
      float bank=smoothstep(.02,.5,road)*(1.-smoothstep(.5,.98,road));
      low*=1.-.42*bank;
      low*=1.-.22*smoothstep(.15,1.1,sin(p.x*.11+breeze*.12)+sin(p.y*.13-p.x*.05+breeze*.07));
      } else {
        // 5.0.0 the five faces: the board's own ground and road (view/v5-ground.js).${V5_GROUND}
      }
      diffuseColor.rgb=low;`,
    ).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + V5_RELIEF);
  };
  const geo = store.own(new THREE.PlaneGeometry(w + 2 * horizon, h + 2 * horizon)
    .rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + h / 2));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  // The slot's four fronts (see SHUT): r dug from the burrow, [g0, g1] dug toward the barn, a kept beyond.
  function front(slot, r, g0 = SHUT, g1 = SHUT, a = SHUT) {
    const i = slot * 4;
    if (reveal[i] === r && reveal[i + 1] === g0 && reveal[i + 2] === g1 && reveal[i + 3] === a) return;
    reveal[i] = r; reveal[i + 1] = g0; reveal[i + 2] = g1; reveal[i + 3] = a;
    revealTexture.needsUpdate = true;
  }
  function use(lanes) {
    uniforms.laneMask.value = lanes.mask;
    uniforms.laneMask2.value = lanes.mask2;
  }
  // 3.8.0: the story regions' stages on `map` (the same rectangles in the same order on every board). 5.0.0: a board cut into other rectangles
  // (the five v5 maps are one open field) lights each of ours at the stage of the region its middle lies in.
  function land(map) {
    const rows = map.regions.filter(r => r.from == null), landCh = uniforms.landCh.value;
    if (rows.length === landCh.length) rows.forEach((r, i) => { landCh[i] = r.chapter; });
    else story.forEach(({ rect: [x0, z0, x1, z1] }, i) => {
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      landCh[i] = Math.min(99, ...rows.filter(({ rect: r }) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]).map(r => r.chapter));
    });
  }
  // 5.2.0 the five faces' grain, made the first time one is shown.
  function grain() {
    if (uniforms.tile5.value) return;
    const t = uniforms.tile5.value = store.own(new THREE.DataTexture(groundTile(), TILE, TILE));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
    t.needsUpdate = true;
  }
  return { mesh, reveal, revealTexture, front, uniforms, paint, use, land, grain, restoreMasks };
}
const big = /maple|pine|hut|barricade|windmill|bigMushroom|stage|v5(fir|wind|dead|snag|tall|burnt|slab|stake)/i;
const OUTER = /^(maple|pine|v5(maple|fir|wind|dead|snag|tall|burnt))/;
// Low ridges support an irregular treeline beyond the fence. Batch by side so
// the close camera can cull the other three edges before drawing their foliage.
function tornCrown(detail, rough) {
  // One vertex a corner, so the light rolls over the crown and no facet shows from close by.
  const facets = new THREE.IcosahedronGeometry(1, detail);
  facets.deleteAttribute('normal'); facets.deleteAttribute('uv');
  const g = mergeVertices(facets, 1e-3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + rough * (Math.sin(x * 9.1 + z * 4.7) * Math.sin(y * 7.3 + x * 3.1) + 0.6 * Math.sin(z * 11.3 - y * 5.9));
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
// 5.2.0 a v5 crown: leaf clumps pushed out of one body with dark creases between them, lit from above, instead of a smooth ball. 180 triangles.
function leafCrown(detail = 2) {
  const facets = new THREE.IcosahedronGeometry(1, detail);
  facets.deleteAttribute('normal'); facets.deleteAttribute('uv');
  const g = mergeVertices(facets, 1e-3), p = g.attributes.position, tone = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Vector3();
  const clumps = Array.from({ length: 15 }, (_, i) => { const y = 1 - (i + 0.5) * 2 / 15, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)); });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let near = 9; for (const q of clumps) near = Math.min(near, v.distanceTo(q));
    const bump = Math.max(0, 1 - near / 0.52), torn = Math.sin(v.x * 17 + v.z * 11) * Math.sin(v.y * 13 - v.x * 7), k = 0.80 + 0.34 * bump + 0.07 * torn;
    c.copy(v).multiplyScalar(k); if (c.y < 0) c.y *= 0.72;
    p.setXYZ(i, c.x, c.y, c.z);
    const light = (0.46 + 0.44 * bump) * (0.72 + 0.42 * Math.max(0, v.y + 0.35)); tone.set([light * 1.12, light, light * 0.86], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
  g.computeVertexNormals();
  return g;
}
// A tier of needles: a skirt of ragged points that droops, not a smooth cone.
function needleTier() {
  const g = new THREE.ConeGeometry(1, 1, 14, 2).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 0.01) continue;
    const a = Math.round(Math.atan2(z, x) * 14 / (Math.PI * 2)), odd = a & 1, low = y < -0.4;
    const k = low ? (odd ? 1.08 : 0.74) : (odd ? 0.9 : 0.72); p.setXYZ(i, x * k, y - (low && odd ? 0.13 : 0), z * k);
  }
  g.computeVertexNormals();
  return g;
}
// Leaves over a crown: small dabs of light and shade fixed to the tree (its own local place), so a big crown close by is not one smooth sheet.
function leafTone(material) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey() + '/v5leaf';
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.vertexShader = 'varying vec3 vLeaf;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvLeaf=mat3(instanceMatrix)*position+instanceMatrix[3].xyz;\n#else\nvLeaf=position;\n#endif');
    shader.fragmentShader = 'varying vec3 vLeaf;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vLeaf*vec3(11.,13.,12.); q+=1.7*sin(q.yzx*.47)+.8*sin(q.zxy*1.31);
        float dab=sin(q.x)*sin(q.y)*sin(q.z);
        diffuseColor.rgb*=.93+.32*smoothstep(.10,.36,dab)-.20*smoothstep(.08,.38,-dab); }`);
  };
  return material;
}
function forestHorizon(scene, b, store, scenery, line = null) {
  const random = seeded(45691),
    rounded = store.own(new THREE.IcosahedronGeometry(1, 0)),
    trunk = store.own(new THREE.CylinderGeometry(0.15, 0.24, 1, 6)),
    needle = store.own(line ? needleTier() : new THREE.ConeGeometry(1, 1, 8));
  // 5.0.0: a v5 edge has torn, layered crowns and soft banks, not single facets a hand wide.
  const leafy = line ? store.own(leafCrown()) : rounded, bank = line ? store.own(tornCrown(2, 0.05)) : rounded;
  const mat = store.own(scenery.patch(new THREE.MeshStandardMaterial({ roughness: 1 })));
  const leaves = line ? store.own(leafTone(scenery.patch(new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true })))) : mat;
  const meshes = [], color = new THREE.Color();
  // 5.0.0: `line` is a v5 board's own edge of the forest (view/v5-faces.js): its crowns, how many are pines or bare trunks, and how tall they stand.
  const hexes = list => list.map(c => new THREE.Color(c).getHex());
  const foliage = line ? hexes(line.crowns) : [0xb0683a, 0x9c4a38, 0xa07f44, 0x84403a, 0xb8834a, 0x96543a];
  const pineOdds = line ? line.pines : 0.22, bareOdds = line?.bare ?? 0, tallness = line?.tall ?? 1, wood = line ? hexes([line.trunk])[0] : 0x805334,
    ridgeTone = line ? hexes([line.ridge])[0] : 0x8fa956, needles = line ? hexes(line.pine) : [0x527942, 0x779644];
  for (let side = 0; side < 4; side++) {
    const nearEdge = !!line && side === 1;
    const start = side < 2 ? b.minX : b.minZ, end = side < 2 ? b.maxX : b.maxZ;
    const rows = Math.ceil((end - start + 20) / 3.4);
    const ridges = new THREE.InstancedMesh(bank, mat, rows);
    const trunks = new THREE.InstancedMesh(trunk, mat, rows * 5);
    const crowns = new THREE.InstancedMesh(leafy, leaves, rows * 15);
    const pines = new THREE.InstancedMesh(needle, mat, rows * 10);
    let crownCount = 0, pineCount = 0;
    for (let i = 0; i < rows; i++) {
      const along = (i + 0.5) / rows,
        margin = 7 + random() * 9;
      const x =
        side < 2 ? b.minX - 10 + (b.maxX - b.minX + 20) * along : side === 2 ? b.minX - margin : b.maxX + margin;
      const z =
        side >= 2 ? b.minZ - 10 + (b.maxZ - b.minZ + 20) * along : side === 0 ? b.minZ - margin : b.maxZ + margin;
      const h = 1.5 + random() * 1.2;
      ridges.setMatrixAt(i, place(x, -1.3, z, 5 + random() * 3, h, 5 + random() * 3, random() * 3));
      ridges.setColorAt(i, color.setHex(ridgeTone).offsetHSL(random() * 0.025, 0, random() * 0.04));
      for (let j = 0; j < 5; j++) {
        let tx = x + (random() - 0.5) * 9, tz = z + (random() - 0.5) * 9;
        if (nearEdge) tz = Math.max(tz, b.maxZ + 5);
        if (j < 2) {
          const line = start - 2 + (end - start + 4) * (i + (j + 0.5) / 2) / rows;
          // The near edge of a v5 board stands back: its crowns rise toward the camera over a road that runs along it.
          const inset = 2.3 + random() * 0.7 + (nearEdge ? 2 : 0);
          tx = side < 2 ? line : side === 2 ? b.minX - inset : b.maxX + inset;
          tz = side >= 2 ? line : side === 0 ? b.minZ - inset : b.maxZ + inset;
        }
        const size = (0.82 + random() * 0.82) * (nearEdge ? 0.78 : 1), idx = i * 5 + j;
        const base = -0.16;
        const bare = bareOdds > 0 && random() < bareOdds, reach = bare ? 1.9 * tallness : tallness;
        trunks.setMatrixAt(idx, place(tx, base + size * reach, tz, size * (bare ? 0.72 : 1), 2.1 * size * reach, size * (bare ? 0.72 : 1), 0, bare ? 0.16 * (random() - 0.5) : 0, bare ? 0.2 * (random() - 0.5) : 0));
        trunks.setColorAt(idx, color.setHex(wood));
        if (bare) continue;
        if (random() < pineOdds) {
          for (let tier = 0; tier < 2; tier++) {
            const r = (1.15 - 0.35 * tier) * size;
            pines.setMatrixAt(pineCount, place(tx, base + size * (2 + tier) * tallness, tz, r, 2.2 * size * tallness, r));
            pines.setColorAt(pineCount++, color.setHex(needles[tier]));
          }
        } else {
          const hue = foliage[Math.floor(random() * foliage.length)], yaw = random() * Math.PI * 2;
          for (let lobe = 0; lobe < 3; lobe++) {
            const offset = (lobe - 1) * 0.73 * size, tall = lobe === 1;
            const r = size * (tall ? 1.31 : 1.03) * (line ? 0.9 : 1);
            crowns.setMatrixAt(crownCount, place(tx + offset * Math.cos(yaw),
              base + size * (tall ? 3.05 : 2.47), tz + offset * Math.sin(yaw), r, r * (line ? 0.86 : 1.15), r, yaw + lobe));
            crowns.setColorAt(crownCount++, color.setHex(hue).offsetHSL(0, 0, tall ? 0.035 : -0.015));
          }
        }
      }
    }
    crowns.count = crownCount;
    pines.count = pineCount;
    meshes.push(ridges, trunks, crowns, pines);
  }
  scene.add(...meshes);
  return meshes;
}
// The overview's whole treeline: the four strips use the same shapes and material, so their static instance streams are concatenated once
// per shape. Returns the board's 24 meshes (16 strips, 4 whole) and the four strips' boxes (cullHorizon).
function horizonSet(scene, bounds, store, scenery, line = null) {
  const horizon = forestHorizon(scene, bounds, store, scenery, line), boxes = [];
  for (let i = 0; i < horizon.length; i += 4) {
    const box = new THREE.Box3();
    for (let j = i; j < i + 4; j++) {
      horizon[j].computeBoundingBox();
      box.union(horizon[j].boundingBox);
    }
    boxes.push(box);
  }
  for (let shape=0; shape<4; shape++) {
    const strips=horizon.filter((_,i)=>i<16 && i%4===shape);
    // 5.2.0: from that far a v5 crown stands on 80 triangles.
    const whole=new THREE.InstancedMesh(line && shape===2 ? store.own(leafCrown(1)) : strips[0].geometry,strips[0].material,
      strips.reduce((n,m)=>n+m.count,0));
    whole.setColorAt(0,new THREE.Color());
    let at=0;
    for (const m of strips) {
      if (!m.count) continue;
      whole.instanceMatrix.array.set(m.instanceMatrix.array.subarray(0,m.count*16),at*16);
      whole.instanceColor.array.set(m.instanceColor.array.subarray(0,m.count*3),at*3);
      at+=m.count;
    }
    whole.visible=false;
    scene.add(whole);
    horizon.push(whole);
  }
  return { horizon, boxes };
}
export class Terrain {
  constructor(scene, map, routes, assets, batches, fx, scenery) {
    this.scene = scene;
    this.assets = assets;
    this.batches = batches;
    this.fx = fx;
    this.scenery = scenery;
    this.layers = new Layers(scene);
    this.props = [];
    this.templates = new Map();
    this.opening = new Set();
    // The snow depth written to the ground last frame (view/mood.js thins it on a thawed road).
    this.snow = 0;
    // v2.1: the high-ground plots, whose mounds raise whatever stands on them (Terrain.height). 3.4.0: the endless board's new sites are all low.
    this.hills = map.plots.filter(p => p.high);
    this.ground = makeGround(map, LANE_FRAME, this.layers);
    scene.add(this.ground.mesh);
    this.outerCasters = new Set();
    this.sample = {};
    this.barn = map.barn;
    // 3.4.0 boards (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고"): each map the view shows gets its own routes, lane
    // masks, treeline and burrows, built the first time it is used (useMap, under the loading cover) and kept, so story to story, endless to
    // endless and back reuse them. The first board's ground and treeline are made before the shared props and its burrows after them, the
    // order 3.3.0 made them in.
    this.boards = new Map();
    this.treelines = new Map();
    this.board = null;
    this.forest = null;
    const first = this.boardOf(map, routes, false);
    // 3.4.0: a version that moves whenever the props shown or where they stand change (a board swap, a forest change): world-life re-picks
    // its perches on it.
    this.version = 0;
    // 5.0.0: the props of each decor list met so far (sharedOf).
    this.dressings = new Map();
    this.shared = this.sharedOf(map);
    this.useMap(first.map);
    const arrow = new THREE.Shape();
    arrow.moveTo(-0.3, -0.19);
    arrow.lineTo(0, 0.1);
    arrow.lineTo(0.3, -0.19);
    arrow.lineTo(0.3, 0.04);
    arrow.lineTo(0, 0.34);
    arrow.lineTo(-0.3, 0.04);
    arrow.closePath();
    const ag = this.layers.own(new THREE.ShapeGeometry(arrow).rotateX(Math.PI / 2));
    const am = this.layers.own(
      new THREE.MeshBasicMaterial({
        color: '#fff6ce',
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
        side: THREE.DoubleSide,
        forceSinglePass:true,
      }),
    );
    this.arrow = this.layers.layer('arrow', ag, am, 192);
    // RoadCues sets guide: 1 while the stage's ground arrows still guide, fading to 0 after its first wave.
    this.arrowMat = am;
    this.guide = 1;
    const dashGeo = this.layers.own(new THREE.PlaneGeometry(0.17, 0.76).rotateX(-Math.PI / 2));
    this.dashMat = this.layers.own(
      new THREE.MeshBasicMaterial({ color: '#5b5064', transparent: true, depthWrite: false }),
    );
    this.dashMat.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute float aDash;varying float vDash;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDash=aDash;');
      s.fragmentShader =
        'varying float vDash;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          'diffuseColor.a*=vDash;\n#include <opaque_fragment>',
        );
    };
    this.dash = this.layers.layer('dash', dashGeo, this.dashMat, 80, [['aDash', 1]]);
  }
  // A board: its routes (slots painted into its own lane masks), treeline, and the props only it shows (the story's burrows; the endless
  // forest's pool, gates, band trees and clearing decor: view/forest.js).
  boardOf(map, routes, furnish = true) {
    let board = this.boards.get(map);
    if (!board) {
      routes ??= routesOf(map);
      // 3.4.0: the endless forest's southern burrows open 1.5 m from its edge (the story's sit 4 m in), and the camera looks north over that
      // edge, so its treeline stands SOUTH_ROOM further out: a burrow and the animals leaving it stay in sight.
      // 3.8.0: a 2부 board is the forest board too (forestBoard), and paints the thaw stream into its lane masks.
      const bounds = forestBoard(map) ? { ...map.bounds, maxZ: map.bounds.maxZ + SOUTH_ROOM } : map.bounds;
      // 5.0.0: boards with the same edges (1부 and the five v5 maps) share one treeline.
      // Each v5 board has its own (its colours and trees are half of what tells it from the others).
      const stage = stageOfMap(map), edge = [bounds.minX, bounds.minZ, bounds.maxX, bounds.maxZ, stage].join();
      let line = this.treelines.get(edge);
      if (!line) this.treelines.set(edge, line = horizonSet(this.scene, bounds, this.layers, this.scenery, stage ? FACES[stage - 1].line : null));
      const { horizon, boxes } = line;
      board = { map, routes, lanes: this.ground.paint(routes, map.order ? THAW_STREAM : null), horizon, horizonBounds: boxes, props: null, forest: null };
      for (const mesh of horizon) mesh.visible = false;
      this.boards.set(map, board);
    }
    if (furnish && !board.props) {
      board.props = [];
      if (forestBoard(map)) board.forest = new ForestView(this, board);
      // 5.0.0: a road that opens later has no mouth of its own; its set piece is one (view/v5-sets.js).
      else for (const mouth of map.burrows) if (!map.lateRoads?.includes(mouth.pathId)) this.storyBurrow(mouth, board.routes, board.props, !stageOfMap(map));
    }
    return board;
  }
  // The props every board with the same decor shares: the story's decor and gate barricades (the endless and 2부 boards' decor is the story's, by
  // reference). 5.0.0: a board with a decor of its own (the five v5 maps: other roads, other sites) gets its own set, built on first use, and the
  // story's trees never stand on its roads.
  sharedOf(map) {
    const stage = stageOfMap(map), key = stage ? map : map.decor;
    let list = this.dressings.get(key);
    if (!list && stage) {
      // 5.0.0: the view lays a v5 board's props itself (view/v5-faces.js dress): clusters with room between them, no stray fences, no spotted mushrooms.
      list = [];
      for (const d of dress(map, stage, SET_SPOTS[stage])) this.prop(d, d.variant, list);
      this.dressings.set(key, list);
    }
    if (!list) {
      list = [];
      let i = 0;
      for (const d of map.decor) this.prop(d, d.variant ?? (this.batches.portable ? 0 : i++ % 3), list);
      // 3.8.0: `gate` is the row's index, so a 2부 board's own gate rows (the same spots, the stages of its regions) say when it falls.
      (map.barricades ?? []).forEach((d, gate) =>
        this.prop({ kind: 'barricade', until: d.chapter, gate, x: d.x, z: d.z, yaw: d.yaw, sx: d.len / 6 }, 0, list));
      this.dressings.set(key, list);
    }
    return list;
  }
  storyBurrow(mouth, routes, list, grows = true) {
    // The model's dark opening is 0.455 local metres forward of its origin.
    const dx=Math.sin(mouth.yaw), dz=Math.cos(mouth.yaw), scale=mouth.s ?? 1;
    const stage=grows ? BURROW_GROWTH.stage[mouth.pathId] : undefined;
    // 5.0.0: a v5 board's mouths are the same torn earth the mound of its swamp opens into (art/v5-sets.js), its lip behind the road's first step.
    if (!grows) {
      this.prop({...mouth, kind:'burrow5', s:1.12, chapter:routes.get(mouth.pathId).chapter, x:mouth.x-dx*0.5, z:mouth.z-dz*0.5}, 0, list);
      return;
    }
    this.prop({...mouth, kind:'burrow', chapter:routes.get(mouth.pathId).chapter, until:stage,
      x:mouth.x-dx*0.455*scale, z:mouth.z-dz*0.455*scale}, 0, list);
    if (!stage) return;
    // Levels 2-5 (burrow-looks.js): twin mounds that each replace the ones before at their stage, and a middle piece (world yaw 0:
    // it faces the camera) between them from level 3. The middle stands on the seam, 1.25 m behind the opening.
    for (let level=2;level<=5;level++) {
      const chapter=level===2 ? stage : levelStage(level), until=level<5 ? levelStage(level+1) : undefined, s=scale*1.18;
      for (const sign of [-1,1]) {
        const side=sign*BURROW_GROWTH.laneOffset;
        this.prop({...mouth, kind:level===2 ? 'grownBurrow' : 'grownBurrow'+level, level, chapter, until, s, sx:0.72,
          x:mouth.x+dz*side-dx*0.455*s, z:mouth.z-dx*side-dz*0.455*s}, 0, list);
      }
      // 3.4.0: the flag names its road after a colon (props.js reads the id whole: NE is not E).
      const middle=level===3 ? 'burrowSkull' : level===4 ? 'burrowFlag:'+mouth.pathId : level===5 ? 'burrowTotem' : null;
      if (middle) this.prop({...mouth, kind:middle, level, chapter, until, yaw:0, s:1, x:mouth.x-dx*1.25, z:mouth.z-dz*1.25}, 0, list);
    }
  }
  // Show `map`'s board (built on first use: about a third of a second of lane painting on a phone, so the caller holds the loading cover).
  // Returns whether the board changed. The other parts read `routes`, `map` and `props` from here, so they follow.
  useMap(map, routes) {
    // The forest boards read the shared props as they are built (view/forest.js fade).
    const worn = this.shared;
    this.shared = this.sharedOf(map);
    const next = this.boardOf(map, routes);
    if (this.board === next) return false;
    if (worn !== this.shared) for (const p of worn) this.place(p, false);
    if (this.board) {
      for (const mesh of this.board.horizon) mesh.visible = false;
      for (const p of this.board.props) this.place(p, false);
    }
    this.board = next;
    this.map = map;
    this.routes = next.routes;
    this.forest = next.forest;
    this.ground.use(next.lanes);
    this.ground.land(map);
    this.wear(map);
    // The board's raised sites (a 2부 `we` board opens one a stage apart from 1부's).
    this.hills = map.plots.filter(p => p.high);
    this.horizon = next.horizon;
    this.horizonBounds = next.horizonBounds;
    this.horizon.forEach((mesh, i) => { mesh.visible = i < 16; });
    this.props = [...this.shared, ...next.props];
    this.lanterns = this.shared.filter(p => p.d.kind === 'lantern');
    this.barn = map.barn;
    this.opening.clear();
    this.version++;
    return true;
  }
  // 5.0.0 the ground's face, and the slots of the roads that open later in the stage.
  wear(map) {
    const u = this.ground.uniforms, stage = this.stage5 = stageOfMap(map), face = FACES[stage - 1], late = map.lateRoads ?? [];
    this.lateRoads = stage ? late : [];
    this.roadsIn = new Map();
    u.face.value.set(stage, 0.3, 1);

    u.lateSlot.value.set(...[0, 1].map(i => (stage && this.routes.get(late[i])?.slot) || -1));
    if (!face) return;
    this.ground.grain();
    u.faceGround.value.set(face.ground); u.faceRoad.value.set(face.road); u.faceRim.value.set(face.rim);
  }
  // A late road opens: its front runs out from its head (`seconds` real), then it is a road like the others.
  openRoad(id, seconds = 1.2) {
    const route = this.routes.get(id);
    if (route && !this.roadsIn.has(id)) this.roadsIn.set(id, { route, age: 0, seconds });
  }
  lateFronts(s, dt) {
    for (const id of this.lateRoads) {
      const route = this.routes.get(id);
      if (!route) continue;
      if (s.openPaths.includes(id)) this.openRoad(id, 1.2);
      const run = this.roadsIn.get(id);
      if (!run) { this.ground.front(route.slot, -1); continue; }
      run.age += dt;
      const k = Math.min(1, run.age / run.seconds);
      this.ground.front(route.slot, k === 1 ? SHUT : k * 1.04 - 0.016);
    }
  }
  // 3.8.0 봄숲: the stages a shared prop (decor, a gate) shows between on the board shown: a 2부 `we` board swaps the story regions they stand in
  // (data/spring/layout.js boardChapter), and its gates are its own rows. 1부 and endless read the prop's own.
  stagesOf(d) {
    const map = this.map;
    if (!map?.order) return d;
    return { chapter: d.chapter && boardChapter(map, d.chapter), until: d.gate != null ? map.barricades[d.gate]?.chapter : d.until && boardChapter(map, d.until) };
  }
  // 3.4.0: is (x, z) in a clearing of the endless forest that is still shut (world-life keeps its birds and critters out)? Never on a story board.
  closedAt(x, z) {
    return this.forest ? this.forest.closedAt(x, z) : false;
  }
  prop(d, v = 0, list = this.props) {
    const key = d.kind + '/' + v;
    let rig;
    if (d.kind === 'windmill') rig = this.assets.rig('makeProp', d.kind, v);
    else if (d.kind === 'burrow5') { rig = this.assets.rig('makeSetPiece', 'mound'); rig.update?.({ state: 'open', age: 9, t: 0 }); }
    else {
      let template = this.templates.get(key);
      if (!template) {
        template = isV5Prop(d.kind) ? makeV5Prop(d.kind, v) : this.assets.rig('makeProp', d.kind, v).root;
        this.templates.set(key, template);
      }
      rig = { root: template.clone(), parts: {} };
    }
    const root = rig.root,
      scale = d.s ?? 1;
    root.position.set(d.x, 0, d.z);
    root.rotation.y = d.yaw || 0;
    root.scale.set((d.sx ?? 1) * scale, scale, scale);
    // Keep the near trees' contact shadows; group the outer forest separately on both draw backends.
    const outer = OUTER.test(d.kind) && Math.hypot(d.x - this.barn.x, d.z - this.barn.z) > 20;
    const record = this.batches.attach(rig, 'prop/' + key + (outer ? '/outer' : ''), big.test(d.kind));
    if (outer) {
      for (const slot of record.draws ?? record.nodes) if (slot.mesh.castShadow) this.outerCasters.add(record.fixed ? slot : slot.mesh);
    }
    const p = { d, record, scale: root.scale.clone(), gone: 0 };
    list.push(p);
    return p;
  }
  cullHorizon(frustum, overview) {
    const whole=overview && this.horizonBounds.every(box=>frustum.intersectsBox(box));
    for (let i = 0; i < this.horizonBounds.length; i++) {
      const visible = !whole && frustum.intersectsBox(this.horizonBounds[i]);
      for (let j = 0; j < 4; j++) this.horizon[i * 4 + j].visible = visible;
      this.horizon[16+i].visible=whole;
    }
  }
  setOuterShadows(on) {
    if (this.outerShadows === on) return;
    for (const caster of this.outerCasters) (caster.mesh ?? caster).castShadow = on;
    this.outerShadows = on;
  }
  reset(s) {
    this.opening.clear();
    this.chapter = s.mode === 'endless' ? 5 : s.chapter;
    // 3.4.0: the endless forest sets its own fronts and props (the layout of its wave, at once); the story's roads are open or shut.
    if (!this.forest) for (const route of this.routes.values())
      this.ground.front(route.slot, s.openPaths.includes(route.id) ? SHUT : -1);
    this.roadsIn?.clear();
    for (const id of this.lateRoads ?? []) if (s.openPaths.includes(id)) this.openRoad(id, 0.001);
    for (const p of this.props) {
      if (p.d.forest) continue;
      const root = p.record.rig.root, d = this.stagesOf(p.d);
      const chapter = p.d.pathId ? s.chapter : this.chapter;
      root.visible = (d.chapter ?? 1) <= chapter && (!d.until || d.until > chapter);
      root.scale.copy(p.scale);
      p.gone = 0;
      p.born = 0;
      p.wait = p.sink = 0;
      root.position.y = 0;
      this.batches.sync(p.record);
    }
    this.forest?.reset(s);
    this.layers.clear();
  }
  // 3.1.4: the moment a burrow levels up. The new mounds and the middle piece grow in with a little overshoot (`paths`: the
  // mouths that levelled up at this stage).
  levelUp(s, chapter, paths) {
    this.reset(s);
    for (const p of this.props) {
      if (!p.d.level || p.d.chapter !== chapter || !paths.includes(p.d.pathId)) continue;
      p.born = 0.001;
      p.record.rig.root.visible = true;
      p.record.rig.root.scale.copy(p.scale).multiplyScalar(0.001);
      this.batches.sync(p.record);
    }
  }
  // ... and the mouth bursts in the level's colour (once when the stage opens, once more when the player starts it). 3.9.0 솔숲: `slotOf`
  // reads a 2부 mouth's level by its opening slot (view/index.js).
  levelBurst(chapter, paths, slotOf = id => id) {
    for (const mouth of this.map.burrows) {
      if (!paths.includes(mouth.pathId)) continue;
      const level = burrowLevel(slotOf(mouth.pathId), chapter), color = LEVEL_UP.burst[level] ?? 0xf6aa3d;
      const dx = Math.sin(mouth.yaw), dz = Math.cos(mouth.yaw), x = mouth.x - dx * 1.25, z = mouth.z - dz * 1.25;
      this.fx.burst('leaf', x, 1.2, z, 7, color, 3.2, true);
      this.fx.burst('dust', x, 0.4, z, 9, 0xd2b48a, 2.6, true);
      this.fx.burst('star', x, 1.8, z, 6, color, 2.2, true);
      this.fx.ring(x, z, 3.4, color, 0.7, 0.86);
    }
  }
  start(s, ids, chapter) {
    this.reset(s);
    for (const id of ids) {
      const route = this.routes.get(id);
      if (route) {
        this.opening.add(route);
        this.ground.front(route.slot, -0.016);
      }
    }
    this.age = 0;
    for (const p of this.props)
      if (this.stagesOf(p.d).until === chapter) {
        p.gone = 0.001;
        p.record.rig.root.visible = true;
        this.batches.sync(p.record);
        const k = p.d.kind === 'barricade';
        this.fx.burst(
          k ? 'plank' : 'leaf',
          p.d.x,
          k ? 0.55 : 1.4,
          p.d.z,
          k ? 10 : 5,
          k ? 0xab7040 : 0xf6aa3d,
          2.5,
        );
        if (k) this.fx.burst('leaf', p.d.x, 0.7, p.d.z, 9, 0xe59232, 3);
      }
  }
  // 3.4.0: start a prop's way in or out: 'born' grows it in (easeOutBack, 0.7 s), 'gone' shrinks it away (0.48 s), 'sink' lowers it into
  // the ground (1.5 s); `wait` s first when given. A prop already where it is going is left alone.
  animate(p, how, wait = 0) {
    const root = p.record.rig.root;
    p.wait = 0;
    if (wait > 0) { p.wait = wait; p.then = how; return; }
    p.born = p.gone = p.sink = 0;
    root.position.y = 0;
    if (how === 'born') {
      p.born = 0.001;
      root.visible = true;
      root.scale.copy(p.scale).multiplyScalar(0.001);
    } else if (root.visible) {
      if (how === 'sink') p.sink = 0.001;
      else p.gone = 0.001;
    }
    this.batches.sync(p.record);
  }
  // ... or put it there at once.
  place(p, visible) {
    const root = p.record.rig.root;
    p.wait = p.born = p.gone = p.sink = 0;
    root.visible = visible;
    root.position.y = 0;
    root.scale.copy(p.scale);
    this.batches.sync(p.record);
  }
  height(x, z) {
    // v2.1 high ground: an open hill plot's mound (flat top HILL.top, easing down to the field at its foot), so
    // the hero, acorns and the marks at a raised tower stand on it instead of sinking into it.
    for (const p of this.hills) {
      const d2 = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d2 >= HILL.foot ** 2 || !(p.chapter <= this.chapter)) continue;
      const k = Math.min(1, (HILL.foot - Math.sqrt(d2)) / (HILL.foot - HILL.rim));
      return HILL.top * k * k * (3 - 2 * k);
    }
    return 0;
  }
  update(s, dt, t) {
    const ch = s.mode === 'endless' ? 5 : s.chapter;
    if (this.chapter !== ch) this.reset(s);
    const u = this.ground.uniforms;
    u.breeze.value = t*this.fx.feel.motion;
    u.chapter.value = ch;
    // 3.2.0: the snow stays after stage 5 and deepens through the late stages (data/winter.js); stages 1-4 stay autumn, endless as it was.
    // 3.8.0 봄숲: no snow in 2부 (its rules' `snow`).
    this.snow = rulesOf(s).snow ? snowDepth(s.chapter, Math.max(0, s.wave.latestIndex + 1) / Math.max(1, s.wave.total ?? 12), s.mode === 'endless') : 0;
    u.snow.value = this.snow;
    if (this.opening.size) {
      this.age += dt;
      const k = s.phase === 'chapterIntro' ? Math.min(1, this.age / FEEL.revealTime) : 1;
      for (const r of this.opening) this.ground.front(r.slot, k * 1.04 - 0.016);
      if (k === 1) this.opening.clear();
    }
    this.forest?.update(s, dt, t);
    if (this.lateRoads?.length) this.lateFronts(s, dt);
    this.stepProps(dt);
    this.arrowMat.opacity = (this.stage5 ? 0.3 : 0.74) * this.guide;
    const preview =
      s.phase === 'countdown' || s.phase === 'build' || (s.wave.nextIn != null && s.wave.nextIn <= 2);
    for (const r of this.routes.values()) {
      if (!s.openPaths.includes(r.id)) continue;
      let active = false;
      if (preview)
        for (const p of s.wave.preview)
          if (p.pathId === r.id) {
            active = true;
            break;
          }
      const v = this.sample;
      if (r.air)
        for (let d = 0.4; d < r.length; d += 1.65) {
          sampleRoute(r, d, v);
          const pulse = active ? 0.43 + 0.26 * Math.sin(t * 5) : 0.2;
          const i = this.dash.add(place(v.x, 0.047, v.z, 1, 1, 1, v.yaw));
          this.dash.mesh.geometry.attributes.aDash.setX(i, pulse);
        }
      // The last CHEVRON_RUN m of a road's own branch belong to the road cues' coloured chevrons (v2.1), and the
      // stretch it shares with other roads after its junction to their cream ones (v2.2).
      if (active && this.guide > 0) {
        const end = (r.air ? r.length : mergeAt(this.routes, r.id, s.openPaths)) - CHEVRON_RUN;
        for (let d = (t * 2.8) % 3.3; d < end; d += 3.3) {
          sampleRoute(r, d, v);
          this.arrow.add(place(v.x, 0.07 + this.height(v.x, v.z), v.z, 1, 1, 1, v.yaw));
        }
      }
    }
    this.layers.flush();
  }
  // The props' own motion this frame: growing in, shrinking away, sinking (3.4.0), and the rigs that move (the windmill).
  stepProps(dt) {
    for (const p of this.props) {
      const rig = p.record.rig;
      // 3.4.0 the endless forest's props wait their turn (`wait` s, then `then`: grow in, shrink away or sink), and band trees sink into
      // the ground as their clearing opens (1.5 s).
      if (p.wait) {
        p.wait = Math.max(0, p.wait - dt);
        if (!p.wait) this.animate(p, p.then);
        continue;
      }
      if (p.sink) {
        p.sink += dt;
        const k = Math.min(1, p.sink / 1.5);
        rig.root.position.y = -2.6 * k * k;
        rig.root.scale.copy(p.scale).multiplyScalar(Math.max(0.001, 1 - 0.45 * k));
        if (k === 1) {
          p.sink = 0;
          rig.root.visible = false;
          rig.root.position.y = 0;
          rig.root.scale.copy(p.scale);
        }
        this.batches.sync(p.record);
        continue;
      }
      if (p.born) {
        // easeOutBack: 0 to 1 over 0.7 s, overshooting by about a tenth.
        p.born += dt;
        const k = Math.min(1, p.born / 0.7), e = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
        rig.root.scale.copy(p.scale).multiplyScalar(Math.max(0.001, e));
        if (k === 1) p.born = 0;
        this.batches.sync(p.record);
      } else if (p.gone) {
        p.gone += dt;
        const k = Math.min(1, p.gone / 0.48);
        rig.root.scale.copy(p.scale).multiplyScalar(Math.max(0.001, 1 - k * k));
        if (k === 1) {
          p.gone = 0;
          rig.root.visible = false;
        }
        this.batches.sync(p.record);
      } else if (rig.update && rig.root.visible) {
        rig.update(dt);
        this.batches.sync(p.record);
      }
    }
  }
  festival(t) {
    const { barn } = this.map;
    for (let i = 0; i < 4; i++) {
      const yaw = i * Math.PI / 2 - 0.42;
      this.fx.glow(barn.x + 2.92 * Math.sin(yaw), 1.96, barn.z + 2.92 * Math.cos(yaw),
        0.52 + 0.07 * Math.sin(t * 2 + i), 0xffc053);
    }
    for (const { d, scale, record } of this.lanterns) {
      if (!record.rig.root.visible) continue;
      this.fx.glow(d.x + 0.44 * scale.x * Math.cos(d.yaw), 1.51 * scale.y,
        d.z - 0.44 * scale.x * Math.sin(d.yaw), 0.42 + 0.05 * Math.sin(t * 3 + d.x), 0xffc053);
    }
  }
  dispose() {
    for (const list of [...this.dressings.values(), ...[...this.boards.values()].map(b => b.props ?? [])]) for (const p of list) this.batches.remove(p.record);
    this.ground.mesh.removeFromParent();
    for (const mesh of this.horizon) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    this.layers.dispose();
    this.templates.clear();
  }
}
