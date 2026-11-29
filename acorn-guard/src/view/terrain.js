import * as THREE from 'three';
import * as mapData from '../data/map.js';
import { FEEL } from './feel.js';
import { Layers, place } from './instances.js';
import { openRoads, sampleRoute, smooth } from './roads.js';
import { LaneMask } from './lane-mask.js';
import { seasonOf, stageOf, stageProgress } from './season.js';

const PAD = 30, // Meadow beyond the map's bounds, before the far horizon.
  ARROW_GAP = 3.3; // Metres between the arrows that show where the next wave walks.
const NONE = [];
const mod = (a, n) => ((a % n) + n) % n;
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
  const swatches = ['#d6c66a', '#b7ce67', '#689451', '#77a054', '#c6b45b'];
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
    if (i % 55 === 0) {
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
// lanes: the road surface (LaneMask), painted by the terrain whenever the open roads change.
function makeGround(map, lanes, store) {
  const b = map.bounds,
    x0 = b.minX - PAD,
    z0 = b.minZ - PAD,
    w = b.maxX - b.minX + 2 * PAD,
    h = b.maxZ - b.minZ + 2 * PAD;
  const mask = store.own(new THREE.DataTexture(lanes.data, lanes.cols, lanes.rows));
  mask.magFilter = mask.minFilter = THREE.LinearFilter;
  mask.needsUpdate = true;
  const tile = store.own(grass());
  tile.anisotropy = 4;
  // Let overviews see continuous meadow behind the outer treeline.
  const horizon = Math.max(w, h);
  tile.repeat.set((w + 2 * horizon) / 25, (h + 2 * horizon) / 25);
  const mat = store.own(new THREE.MeshStandardMaterial({ map: tile, roughness: 1 }));
  const uniforms = {
    laneMask: { value: mask },
    trailDetail: { value: store.own(trailDetail()) },
    reveal: { value: 1 },
    chapter: { value: 1 },
    snow: { value: 0 },
    breeze: { value: 0 },
  };
  const rectCode = map.regions
    .map(
      ({ chapter, rect: [x, z, X, Z] }) =>
        'if(chapter >= ' +
        chapter.toFixed(1) +
        ') openLand=max(openLand,smoothstep(-1.3,0.5,min(min(p.x-(' +
        x.toFixed(2) +
        '),(' +
        X.toFixed(2) +
        ')-p.x),min(p.y-(' +
        z.toFixed(2) +
        '),(' +
        Z.toFixed(2) +
        ')-p.y))));',
    )
    .join('\n');
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'varying vec2 vLand;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand=position.xz;');
    shader.fragmentShader =
      'varying vec2 vLand; uniform sampler2D laneMask,trailDetail; uniform float reveal,chapter,snow,breeze;\n' +
      shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      vec2 p=vLand;
      vec2 laneUV=(p-vec2(${lanes.x0.toFixed(3)},${lanes.z0.toFixed(3)}))/vec2(${lanes.w.toFixed(3)},${lanes.h.toFixed(3)});
      vec4 lane=texture2D(laneMask,laneUV);
      // During an opening a texel shows the road that was there (g) until the reveal reaches it (r).
      float gate=texelFetch(laneMask,ivec2(clamp(laneUV,0.,.999999)*vec2(${lanes.cols}.,${lanes.rows}.)),0).r;
      float road=mix(lane.g,lane.b,step(gate,reveal));
      vec3 turf=diffuseColor.rgb;
      float grain=dot(turf,vec3(.27,.62,.11));
      vec3 dirt=texture2D(trailDetail,p/7.).rgb;
      vec3 rim=vec3(.38,.26,.21), worn=vec3(.98,.83,.68);
      vec3 sand=dirt*mix(rim,worn,.7*smoothstep(.02,.25,lane.a)+.3*smoothstep(.14,.85,lane.a))*(.88+.24*grain);
      float openLand=0.; ${rectCode}
      turf=mix(turf*vec3(.63,.79,.74),turf,openLand);
      // The meadow darkens in small travelling patches as grass bends away
      // from the sun. The baked path, stones and dirt keep their own shading.
      float sweep=sin(.81*p.x+.49*p.y-1.55*breeze+.8*sin(.74*p.y))+
                  .55*sin(1.31*p.y-.54*p.x+.83*breeze);
      turf*=1.-.14*smoothstep(.67,1.31,sweep);
      diffuseColor.rgb=mix(mix(turf,sand,road),vec3(.92,.89,.85),snow*(.45+.45*grain)*(1.-road*.65));`,
    );
  };
  const geo = store.own(new THREE.PlaneGeometry(w + 2 * horizon, h + 2 * horizon)
    .rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + h / 2));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, mask, uniforms };
}
function streamMaterial(store) {
  return store.own(
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec2 p; void main(){vUv=uv; vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 vUv;varying vec2 p;uniform float time;
    void main(){float rip=sin(6.*p.y+time*2.2+sin(p.x*3.+time))+.34*sin(12.*p.y+time*4.+p.x*5.);
      float shore=min(vUv.x,1.-vUv.x);float edge=1.-smoothstep(.015,.24,shore);
      vec3 c=mix(vec3(.058,.34,.41),vec3(.29,.69,.64),edge+.05*rip);
      c+=vec3(.44,.45,.32)*smoothstep(.89,1.30,rip)*(.37+.6*edge);
      c=mix(c,vec3(.82,.85,.65),.62*(1.-smoothstep(.012,.037,shore+.007*rip)));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
}
const big = /maple|pine|hut|barricade|windmill|bigMushroom|stage|bridge/i;
// Low ridges support an irregular treeline beyond the fence. Batch by side so
// the close camera can cull the other three edges before drawing their foliage.
function forestHorizon(scene, b, store, scenery) {
  const random = seeded(45691),
    rounded = store.own(new THREE.IcosahedronGeometry(1, 0)),
    trunk = store.own(new THREE.CylinderGeometry(0.15, 0.24, 1, 6)),
    needle = store.own(new THREE.ConeGeometry(1, 1, 8));
  const mat = store.own(scenery.patch(new THREE.MeshStandardMaterial({ roughness: 1 })));
  const meshes = [], color = new THREE.Color();
  const foliage = [0xe99636, 0xd45832, 0xd6a337, 0xbd4837, 0xffb749, 0xd57430];
  for (let side = 0; side < 4; side++) {
    const start = side < 2 ? b.minX : b.minZ, end = side < 2 ? b.maxX : b.maxZ;
    const rows = Math.ceil((end - start + 20) / 3.4);
    const ridges = new THREE.InstancedMesh(rounded, mat, rows);
    const trunks = new THREE.InstancedMesh(trunk, mat, rows * 5);
    const crowns = new THREE.InstancedMesh(rounded, mat, rows * 15);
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
      ridges.setColorAt(i, color.setHex(0x8fa956).offsetHSL(random() * 0.025, 0, random() * 0.04));
      for (let j = 0; j < 5; j++) {
        let tx = x + (random() - 0.5) * 9, tz = z + (random() - 0.5) * 9;
        if (j < 2) {
          const line = start - 2 + (end - start + 4) * (i + (j + 0.5) / 2) / rows;
          const inset = 2.3 + random() * 0.7;
          tx = side < 2 ? line : side === 2 ? b.minX - inset : b.maxX + inset;
          tz = side >= 2 ? line : side === 0 ? b.minZ - inset : b.maxZ + inset;
        }
        const size = 0.82 + random() * 0.82, idx = i * 5 + j;
        const base = -0.16;
        trunks.setMatrixAt(idx, place(tx, base + size, tz, size, 2.1 * size, size));
        trunks.setColorAt(idx, color.setHex(0x805334));
        if (random() < 0.22) {
          for (let tier = 0; tier < 2; tier++) {
            const r = (1.15 - 0.35 * tier) * size;
            pines.setMatrixAt(pineCount, place(tx, base + size * (2 + tier), tz, r, 2.2 * size, r));
            pines.setColorAt(pineCount++, color.setHex(tier ? 0x779644 : 0x527942));
          }
        } else {
          const hue = foliage[Math.floor(random() * foliage.length)], yaw = random() * Math.PI * 2;
          for (let lobe = 0; lobe < 3; lobe++) {
            const offset = (lobe - 1) * 0.73 * size, tall = lobe === 1;
            const r = size * (tall ? 1.31 : 1.03);
            crowns.setMatrixAt(crownCount, place(tx + offset * Math.cos(yaw),
              base + size * (tall ? 3.05 : 2.47), tz + offset * Math.sin(yaw), r, r * 1.15, r, yaw + lobe));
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
export class Terrain {
  constructor(scene, map, routes, assets, batches, fx, scenery) {
    this.scene = scene;
    this.map = map;
    this.routes = routes;
    this.assets = assets;
    this.batches = batches;
    this.fx = fx;
    this.scenery = scenery;
    this.layers = new Layers(scene);
    this.props = [];
    this.spawnBrush = [];
    this.nextBrush = 0;
    this.templates = new Map();
    this.waters = [];
    // The open roads (roads.js), what is painted of them, and the opening that is playing (or null).
    this.roads = [];
    this.painted = null;
    this.opening = null;
    this.lanes = new LaneMask(routes);
    this.ground = makeGround(map, this.lanes, this.layers);
    scene.add(this.ground.mesh);
    this.horizon = forestHorizon(scene, map.bounds, this.layers, scenery);
    this.sample = {};
    // A map without a stream has no water plane, banks or bridges at all.
    this.waterMat = null;
    const water = map.water ?? NONE;
    if (water.length) {
      this.waterMat = streamMaterial(this.layers);
      const bankMat = this.layers.own(new THREE.MeshStandardMaterial({ color: '#aa8959', roughness: 1 }));
      for (const { chapter, rect: [x, z, X, Z] } of water) {
        const group = new THREE.Group();
        scene.add(group);
        for (const bank of [true, false]) {
          const geo = this.layers.own(
            new THREE.PlaneGeometry(X - x + (bank ? 0.55 : 0), Z - z + (bank ? 0.28 : 0)).rotateX(-Math.PI / 2),
          );
          const plane = new THREE.Mesh(geo, bank ? bankMat : this.waterMat);
          plane.position.set((x + X) / 2, bank ? 0.014 : 0.032, (z + Z) / 2);
          group.add(plane);
        }
        this.waters.push({ chapter, group });
      }
    }
    let i = 0;
    for (const d of map.decor) this.prop(d, d.variant ?? (batches.portable ? 0 : i++ % 3));
    this.lanterns = this.props.filter(p => p.d.kind === 'lantern');
    for (const d of map.barricades ?? NONE)
      this.prop({ kind: 'barricade', until: d.chapter, x: d.x, z: d.z, yaw: d.yaw, sx: d.len / 6 });
    // One burrow model for every burrow of the data; the one at the head of an open road shows.
    this.burrows = (map.burrows ?? NONE).map(d => this.prop({ ...d, kind:'burrow', s:1.8, sx:1.16 }));
    for (const b of map.bridges ?? NONE) {
      const [x, z, X, Z] = b.rect,
        foot = b.kind === 'footbridge';
      this.prop({
        kind: foot ? 'footbridge' : 'bridge',
        chapter: b.chapter,
        x: (x + X) / 2,
        z: (z + Z) / 2,
        sx: (X - x) / 5,
        sz: (Z - z) / (foot ? 0.94 : 3),
      });
    }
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
      }),
    );
    this.arrow = this.layers.layer('arrow', ag, am, 192);
  }
  prop(d, v = 0) {
    const key = d.kind + '/' + v;
    let rig;
    if (d.kind === 'windmill') rig = this.assets.rig('makeProp', d.kind, v);
    else {
      let template = this.templates.get(key);
      if (!template) {
        template = this.assets.rig('makeProp', d.kind, v).root;
        this.templates.set(key, template);
      }
      rig = { root: template.clone(), parts: {} };
    }
    const root = rig.root,
      scale = d.s ?? 1;
    root.position.set(d.x, 0, d.z);
    root.rotation.y = d.yaw || 0;
    root.scale.set((d.sx ?? 1) * scale, scale, (d.sz ?? 1) * scale);
    const record = this.batches.attach(rig, 'prop/' + key, big.test(d.kind));
    const p = { d, record, scale: root.scale.clone(), gone: 0, rise: 0, wait: false };
    this.props.push(p);
    return p;
  }
  // The stage as it stands, with nothing playing: a new run, a save, a practice board.
  reset(s) {
    this.arrange(s, null);
    this.paint(NONE);
    this.weather(s, 1);
  }
  arrange(s, late) {
    for (const rec of this.spawnBrush) {
      rec.rig.root.visible = false;
      this.batches.sync(rec);
    }
    this.opening = null;
    this.chapter = stageOf(s);
    openRoads(s, this.routes, this.roads, late);
    const u = this.ground.uniforms;
    u.reveal.value = 1;
    u.chapter.value = this.chapter;
    for (const p of this.props) {
      const root = p.record.rig.root;
      root.visible = p.d.kind === 'burrow' ? this.roads.some(r => this.heads(p.d, r)) :
        (p.d.chapter ?? 1) <= this.chapter && (!p.d.until || p.d.until > this.chapter);
      root.position.set(p.d.x,0,p.d.z);
      root.scale.copy(p.scale);
      p.gone = p.rise = 0;
      p.wait = false;
      this.batches.sync(p.record);
    }
    this.layers.clear();
  }
  // A burrow stands where its road begins. (The old runs moved one road's start from burrow to burrow.)
  heads(burrow, road) {
    return burrow.pathId === road.pathId && Math.abs((burrow.spawnD ?? 0) - road.spawnD) < 0.05;
  }
  // Paint the road surface again when the roads on the ground are not these. openings: the stretches an
  // opening is about to reveal.
  paint(openings) {
    let key = openings.length ? '*' : '';
    for (const r of this.roads) key += r.pathId + ':' + r.spawnD + ':' + r.ownEnd + '|';
    if (key === this.painted) return;
    this.painted = key;
    this.lanes.paint(this.roads, openings);
    this.ground.mask.needsUpdate = true;
  }
  // Frost and snow on the ground and on roofs and tree tops, easing toward the stage's season.
  weather(s, k) {
    const look = seasonOf(s), deep = stageProgress(s);
    const ground = this.ground.uniforms.snow, tops = this.scenery?.frost;
    ground.value += (look.frost + look.drift * deep - ground.value) * k;
    if (tops) tops.value += (look.rime + look.cap * deep - tops.value) * k;
  }
  // A burrow digs itself out of the ground.
  dig(p) {
    const { x, z } = p.d, root = p.record.rig.root;
    p.wait = false;
    p.rise = 0.001;
    root.visible = true;
    root.scale.copy(p.scale).multiplyScalar(0.001);
    this.batches.sync(p.record);
    this.fx.burst('dust', x, 0.3, z, 12, 0xc09970, 2.3);
    this.fx.burst('chip', x, 0.45, z, 8, 0x8b6748, 2.6);
    this.fx.ring(x, z, 2.7, 0xe7c796, 0.5);
  }
  bushSpawn(e, yaw) {
    let x, z;
    let rec;
    let closest = 3.25;
    for (const {d,record} of this.props) {
      if (d.kind !== 'bush' || !record.rig.root.visible) continue;
      const distance = Math.hypot(e.x-d.x,e.z-d.z);
      if (distance < closest) { closest=distance; rec=record; }
    }
    if (!rec) for (const candidate of this.spawnBrush) {
      const p = candidate.rig.root.position, distance = Math.hypot(e.x-p.x,e.z-p.z);
      if (candidate.rig.root.visible && distance < closest) { closest=distance; rec=candidate; }
    }
    if (!rec) {
      // Practice waves may emerge at other bends. Seat the bush on a free verge.
      for (let i=0; i<8; i++) {
        const angle=yaw+i*Math.PI/4;
        x=e.x+2.55*Math.cos(angle); z=e.z-2.55*Math.sin(angle);
        if (mapData.canPlaceSpawnBush?.(x,z,this.chapter)) break;
        x=undefined;
      }
      if (x===undefined) {
        this.fx.burst('leaf',e.x,.32,e.z,6,0x94be46,2);
        return;
      }
      if (this.spawnBrush.length<8) {
        const template=this.assets.rig('makeProp','bush',0);
        rec=this.batches.attach(template,'prop/bush/0',false);
        this.spawnBrush.push(rec);
      } else rec=this.spawnBrush[this.nextBrush++ % this.spawnBrush.length];
      const root=rec.rig.root;
      root.visible=true;
      root.position.set(x,this.height(x,z),z);
      root.scale.setScalar(1.2);
      root.rotation.y=yaw;
      this.batches.sync(rec);
    }
    const p=rec.rig.root.position;
    this.fx.burst('leaf',p.x,p.y+.40,p.z,6,0x94be46,2);
    this.fx.burst('leaf',e.x,.32,e.z,3,0xfab649,1.65);
  }
  // A stage begins in front of the player. Its gates and closed groves part, and a road that is new draws
  // itself: a road named in `e.newPaths`, or (the old runs) the stretch that moved one road's start from
  // `e.previousSpawnD` out to `e.road.spawnD`. A road that runs into an older one appears from the junction
  // out to its burrow, which digs itself out when the road arrives; a first road appears from its burrow.
  // Returns the new stretches [{ road, from, to, out }] for the camera's tour.
  start(s, e, seconds = FEEL.tourTime) {
    const fresh = Array.isArray(e.newPaths) ? e.newPaths : NONE;
    this.arrange(s, fresh);
    this.weather(s, 1);
    const stretches = [];
    for (const road of this.roads) {
      let to = -1;
      if (fresh.includes(road.pathId)) to = road.ownEnd;
      else if (e.road?.pathId === road.pathId && e.previousSpawnD > road.spawnD + 0.01)
        to = Math.min(e.previousSpawnD, road.ownEnd);
      if (to > road.spawnD) stretches.push({ road, from: road.spawnD, to, out: to < road.endD - 0.01 });
    }
    this.paint(stretches);
    let hole = this.map.barn;
    if (stretches.length) {
      const out = stretches.some(x => x.out);
      this.opening = { age: 0, span: seconds * (out ? FEEL.tourOut : FEEL.revealLead) };
      this.ground.uniforms.reveal.value = 0;
      hole = sampleRoute(stretches[0].road.route, stretches[0].from, this.sample);
      for (const p of this.burrows)
        for (const x of stretches) {
          if (!this.heads(p.d, x.road)) continue;
          if (x.out) {
            p.wait = true;
            p.record.rig.root.visible = false;
            this.batches.sync(p.record);
          } else this.dig(p);
        }
    }
    for (const p of this.props)
      if (p.d.until === this.chapter) {
        const dx=p.d.x-hole.x, dz=p.d.z-hole.z, distance=Math.hypot(dx,dz)||1;
        p.partX=dx/distance; p.partZ=dz/distance;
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
    return stretches;
  }
  height(x, z) {
    for (const b of this.map.bridges ?? NONE) {
      const [l, n, r, s] = b.rect;
      if (b.chapter <= this.chapter && x >= l - 0.18 && x <= r + 0.18 && z >= n && z <= s)
        return (b.kind === 'footbridge' ? 0.65 : 0.46) * Math.min(1, Math.max(0, Math.min(x - l + 0.2, r - x + 0.2) * 2.5));
    }
    return 0;
  }
  // realDt: the opening keeps the camera tour's clock (camera.js).
  update(s, dt, t, realDt = dt) {
    const ch = stageOf(s);
    if (this.chapter !== ch) this.reset(s);
    // Dust drifts out of every open burrow.
    for (const p of this.burrows) {
      if (!p.record.rig.root.visible || p.rise) continue;
      const mouth = p.d;
      for (let i=0;i<3;i++) {
        const phase=t*.85+i*2.1+mouth.x, along=.9+i*.52, side=Math.sin(phase)*.52;
        this.fx.cloud(mouth.x+along*Math.sin(mouth.yaw)+side*Math.cos(mouth.yaw),.34+.12*Math.sin(phase*1.3),
          mouth.z+along*Math.cos(mouth.yaw)-side*Math.sin(mouth.yaw),1.15+.13*Math.cos(phase),0xb79772,.16);
      }
    }
    const u = this.ground.uniforms;
    u.breeze.value = t*this.fx.feel.motion;
    this.weather(s, 1 - Math.exp(-realDt * 0.8));
    if (this.waterMat) this.waterMat.uniforms.time.value = t;
    for (const w of this.waters) w.group.visible = ch >= w.chapter;
    const opening = this.opening;
    if (opening) {
      opening.age += realDt;
      // Skipping the briefing finishes the opening at once.
      const k = s.phase === 'chapterIntro' ? smooth(opening.age / opening.span) : 1;
      u.reveal.value = k;
      if (k >= 1) {
        for (const p of this.burrows) if (p.wait) this.dig(p);
        this.opening = null;
        this.painted = this.painted.slice(1); // The same surface as if it had been painted with nothing opening.
      }
    }
    for (const p of this.props) {
      const rig = p.record.rig;
      if (p.rise) {
        p.rise += realDt;
        const k = Math.min(1, p.rise / FEEL.digTime);
        // Up with a small overshoot.
        rig.root.scale.copy(p.scale).multiplyScalar(Math.max(0.001, 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2));
        if (k === 1) p.rise = 0;
        this.batches.sync(p.record);
      } else if (p.gone) {
        p.gone += dt;
        const k = Math.min(1, p.gone / 0.48);
        rig.root.position.x = p.d.x + p.partX*k;
        rig.root.position.z = p.d.z + p.partZ*k;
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
    const preview =
      s.phase === 'countdown' || s.phase === 'build' || (s.wave.nextIn != null && s.wave.nextIn <= 2);
    if (preview && !this.opening) {
      const roads = this.roads, v = this.sample, phase = (t * 2.8) % ARROW_GAP;
      for (let i = 0; i < roads.length; i++) {
        const r = roads[i];
        r.marked = false;
        for (const p of s.wave.preview)
          if (p.pathId === r.pathId) {
            r.marked = true;
            break;
          }
        if (!r.marked) continue;
        // A trunk carries one stream of arrows, those of the first marked road that walks it. A road that
        // runs into it sends its own arrows to the junction in step with that stream, so the two merge.
        let end = r.endD, start = r.spawnD + phase;
        for (let j = 0; j < i; j++) {
          const e = roads[j], at = e.marked ? r.route.joins.get(e.pathId) : undefined;
          if (at === undefined || at >= end) continue;
          end = at;
          start = r.spawnD + mod(at - r.spawnD - (e.route.joins.get(r.pathId) - e.start), ARROW_GAP);
        }
        r.start = start;
        for (let d = start; d < end; d += ARROW_GAP) {
          sampleRoute(r.route, d, v);
          this.arrow.add(place(v.x, 0.07 + this.height(v.x, v.z), v.z, 1, 1, 1, v.yaw));
        }
      }
    }
    this.layers.flush();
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
    for (const rec of this.spawnBrush) this.batches.remove(rec);
    for (const p of this.props) this.batches.remove(p.record);
    this.ground.mesh.removeFromParent();
    for (const w of this.waters) w.group.removeFromParent();
    for (const mesh of this.horizon) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    this.layers.dispose();
    this.templates.clear();
  }
}
