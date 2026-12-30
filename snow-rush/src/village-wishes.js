import * as T from 'three';
import { geometry, group, mesh, plain, glowMap, sheet, grid } from './gfx.js';
import { clamp, rng, TAU } from './course.js';
import { roofY } from './village.js';
import { scarves } from './village-party.js';

// Folded paper is modelled with a central crease, two hinged wings, and a
// narrow folded neck. The silhouette is readable even far above the ground.
function paper(g, triangles, mat) {
  const pos = [],
    tint = [];
  for (const [a, b, c, color] of triangles) {
    const col = new T.Color(color);
    pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) tint.push(col.r, col.g, col.b);
  }
  return mesh(g, geometry(pos, null, null, tint), mat);
}
function crane(scene, glow, mat) {
  const g = group(scene);
  const tail = [-0.77, 0.26, 0],
    chin = [0.02, -0.19, 0],
    head = [0.5, 0.41, 0],
    beak = [0.77, 0.31, 0];
  const fixed = [[beak, head, [0.49, 0.28, 0], 0xff931e]];
  const wings = [];
  for (const s of [-1, 1]) {
    const back = [-0.28, 0.018, s * 0.081],
      chest = [0.234, 0.025, s * 0.08],
      point = [0.385, 0.38, 0];
    fixed.push(
      [chin, tail, back, 0xffcb34],
      [chin, back, chest, 0xe7921d],
      [point, chin, chest, 0xffb31d],
      [point, chest, head, 0xfff595],
      [[0.34, 0.13, 0], chest, head, 0xffdf42],
    );
    const tip = [-0.42, 0.065, s * 0.74];
    wings.push(
      paper(
        g,
        [
          [back, tip, [0.032, 0.11, s * 0.22], 0xffbd17],
          [chest, tip, [0.032, 0.11, s * 0.22], 0xffea65],
          [chest, back, [0.032, 0.11, s * 0.22], 0xfff9c9],
        ],
        mat,
      ),
    );
  }
  paper(g, fixed, mat);
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xffad10,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.87,
      depthWrite: false,
    }),
  );
  halo.scale.setScalar(3.76);
  g.add(halo);
  return { g, wings };
}

function homeCircle(scene, v) {
  const q = v.goal,
    h = v.houses[q.houseId];
  const geo = grid(80, 3, (u, w) => {
    const r = 2.46 + w * 0.18;
    const x = q.x + r * Math.cos(TAU * u),
      z = q.z + r * Math.sin(TAU * u);
    return [x, roofY(h, x, z) + 0.088, z];
  });
  return mesh(scene, geo, plain(0xffb83c, { side: T.DoubleSide, transparent: true, depthWrite: false }));
}

function pillar(scene, color) {
  const map = sheet(64, 256, (g, w, h) => {
    g.scale(w, h);
    const b = g.createLinearGradient(0, 0, 0, 1);
    b.addColorStop(0, '#fff0');
    b.addColorStop(0.66, '#fff8');
    b.addColorStop(1, '#fff0');
    g.fillStyle = b;
    g.fillRect(0, 0, 1, 1);
    g.globalCompositeOperation = 'destination-in';
    const cross = g.createLinearGradient(0, 0, 1, 0);
    for (const [t, c] of [
      [0, '#fff0'],
      [0.49, '#fff'],
      [0.51, '#fff'],
      [1, '#fff0'],
    ])
      cross.addColorStop(t, c);
    g.fillStyle = cross;
    g.fillRect(0, 0, 1, 1);
  });
  const m = plain(color, {
    map,
    side: T.DoubleSide,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  return mesh(scene, new T.PlaneGeometry(1, 1), m);
}

// One draw call for a cluster of floating festival lights, balloons or
// gulls. These drift in the backdrop, never between a house and the camera.
function skyMotion(scene, place, lean) {
  const theme = [0, 1, 2, 0, 2, 1, 2, 1][place];
  const map = sheet(192, 272, (c, w, h) => {
    c.translate(w * 0.5, h * 0.5);
    const path = (shape, color) => {
      c.fillStyle = color;
      c.fill(new Path2D(shape));
    };
    if (theme === 0) {
      const glow = c.createRadialGradient(0, 12, 6, 0, 12, 96);
      glow.addColorStop(0, '#ffd95e');
      glow.addColorStop(0.52, '#ff6a1d67');
      glow.addColorStop(1, '#ff813400');
      c.fillStyle = glow;
      c.fillRect(-96, -85, 192, 195);
      const paper = c.createLinearGradient(0, -32, 0, 35);
      paper.addColorStop(0, '#f35c32');
      paper.addColorStop(0.7, '#ffa728');
      paper.addColorStop(1, '#fff6aa');
      path('M-24 -27Q0 -41 24 -27L20 31Q0 42 -20 31Z', paper);
      path('M-17 31L-21 -26L-7 -32L-6 35Z', '#fffbc25c');
      path('M-17 33Q0 40 17 33Q0 31 -17 33', '#fffbd3');
    } else if (theme === 1) {
      c.strokeStyle = '#774038';
      c.lineWidth = 3;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(11 * s, 83);
        c.lineTo(32 * s, 39);
        c.stroke();
      }
      path('M-14 82L14 82L11 102H-11Z', '#79403b');
      path('M-16 81H16L16 86H-16Z', '#efaa71');
      const cloth = c.createLinearGradient(-45, -105, 28, 62);
      cloth.addColorStop(0, '#ffbf73');
      cloth.addColorStop(0.36, '#ff6954');
      cloth.addColorStop(1, '#973034');
      path('M-17 68C-48 27 -73 4 -73 -37 C-73 -122 73 -122 73 -37 C73 4 48 27 17 68Z', cloth);
      path(
        'M-21 65C-92 -56 -47 -86 -18 -96 C-58 -75 -33 31 -12 67Z M0 68C-18 47 -28 -77 -7 -99 C15 -99 13 27 7 68Z M17 65C49 -13 63 -67 25 -95 C87 -72 57 2 17 65Z',
        '#fff3c8ca',
      );
      path('M-34 41Q0 51 34 41L27 53Q0 60 -27 53Z', '#ffb443');
    } else {
      path('M-94 -17 Q-63 -45 -9 -6 Q51 -48 94 -21 Q35 -24 -5 15Z', '#607086');
      path('M-94 -17Q-59 -55 -7 -9Q51 -54 94 -21 Q39 -32 -6 8Z', '#fffbec');
    }
  });
  const n = [lean ? 38 : 74, 7, lean ? 18 : 36][theme],
    rand = rng(733 + place);
  const data = Array.from({ length: n }, (_, i) => {
    const a = TAU * (i / n - 0.5) + rand() * 0.158;
    const radius = 97 + rand() * 48;
    return {
      x: Math.sin(a) * radius,
      z: -Math.cos(a) * radius,
      y: theme === 0 ? 10 + rand() * 24 : theme === 1 ? 15 + rand() * 20 : 11 + rand() * 9,
      size: (0.55 + rand() * 0.69) * [5.51, 10.7, 2.8][theme],
      phase: rand() * 6,
    };
  });
  const inst = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    plain(0xffffff, {
      map,
      transparent: true,
      opacity: theme === 1 ? 0.83 : 0.91,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
    }),
    n,
  );
  inst.frustumCulled = false;
  inst.renderOrder = -3;
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(inst);
  const at = new T.Object3D();
  return (j, t) => {
    for (let i = 0; i < n; i++) {
      const o = data[i],
        f = t * 0.32 + o.phase;
      const y = theme === 0 ? o.y + Math.sin(f * 0.5) * 3 : o.y + Math.sin(f) * 0.9;
      at.position.set(o.x + Math.cos(f * (theme === 2 ? 0.87 : 0.27)) * (theme === 2 ? 23 : 3), y, o.z);
      at.rotation.set(0, -j.lens.yaw, Math.sin(f * 1.37) * 0.125, 'YXZ');
      at.scale.set(o.size, o.size * (theme === 2 ? 1 + 0.44 * Math.sin(3 * t + i) : 1.4), 1);
      at.updateMatrix();
      inst.setMatrixAt(i, at.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  };
}

export class Wishes {
  constructor(scene, j, lean) {
    const mat = plain(0xffffff, { vertexColors: true, side: T.DoubleSide });
    const glow = glowMap();
    this.cranes = j.treasures.map(() => crane(scene, glow, mat));
    this.welcome = homeCircle(scene, j.village);
    this.pillars = [...scarves, 0xff9533].map((c) => pillar(scene, c));
    this.sky = skyMotion(scene, j.village.theme, lean);
  }
  update(j, motion) {
    const t = motion ? j.seconds : 0,
      v = j.village,
      p = j.me;
    this.sky(j, t);
    for (let i = 0; i < 3; i++) {
      const q = j.treasures[i],
        { g, wings } = this.cranes[i];
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      g.visible = d < 51 && q.age < 0.85;
      if (!g.visible) continue;
      const fly = clamp(q.age / 0.85);
      g.position.set(q.x, q.y + 1.14 + 0.105 * Math.sin(2 * t + i) + fly * fly * 6, q.z);
      g.rotation.set(0.11 * Math.sin(1.66 * t + i), t * 0.73 + i + fly * 5.4, 0);
      g.scale.setScalar((1 + 0.32 * Math.min(1, d / 18)) * clamp((51 - d) / 6) * (1 - fly * fly * fly));
      wings[0].rotation.x = 0.43 + Math.sin(t * 3 + i) * 0.17 + 0.28 * Math.sin(fly * 18);
      wings[1].rotation.x = -wings[0].rotation.x;
    }
    const ready = j.order.length === 3;
    this.welcome.visible = ready && !j.done;
    this.welcome.material.opacity = 0.8 + 0.2 * Math.sin(t * 4);
    for (let i = 0; i < 4; i++) {
      const m = this.pillars[i];
      m.visible = !j.done && (i === 3 ? ready : !j.found[i]);
      if (!m.visible) continue;
      const active = i === j.tracking,
        point = i === 3 ? v.goal : v.friends[i];
      const h = active ? 10 : 6;
      m.rotation.y = -j.lens.yaw;
      m.position.set(point.x, point.y + h * 0.5, point.z);
      m.scale.set(active ? 1.56 : 1, h, 1);
      m.material.opacity = active ? 0.74 : 0.33;
    }
  }
}
