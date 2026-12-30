import * as T from 'three';
import { clamp, smooth, TAU } from './course.js';
import { glowMap, grid, mesh, paintShadow, plain, sheet } from './gfx.js';
import { Powder } from './village-powder.js';

function reticle(high) {
  return sheet(256, 256, (g) => {
    g.translate(128, 128);
    const color = high ? '#ffbc22' : '#38f4ff';
    const glow = g.createRadialGradient(0, 0, 37, 0, 0, 121);
    glow.addColorStop(0, color + '00');
    glow.addColorStop(0.6, color + '94');
    glow.addColorStop(1, color + '00');
    g.fillStyle = glow;
    g.fillRect(-128, -128, 256, 256);
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(0, 0, 85, 0.126, Math.PI * 0.5 - 0.126);
      for (const [c, width] of [
        [high ? '#752b15' : '#185770', 18],
        [color, 13],
        ['#ffffff', 6],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = width;
        g.stroke();
      }
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(100, 0);
      g.lineTo(115, 7);
      g.lineTo(115, -7);
      g.closePath();
      g.fill();
      g.rotate(Math.PI / 2);
    }
  });
}
// Clamp the projected footprint to a single support. A landing ring
// spanning a ridge must not bridge a gutter into the alley beneath it.
class Stamp {
  constructor(scene, texture, shade = false) {
    this.n = shade ? 8 : 10;
    const geo = grid(this.n, this.n, () => [0, 0, 0]);
    this.pos = geo.attributes.position.setUsage(T.DynamicDrawUsage);
    const mat = plain(shade ? 0x15234b : 0xffffff, {
      map: texture,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    this.mesh = mesh(scene, geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = shade ? 1 : 3;
  }
  place(v, p, h, rx, rz, opacity, dy) {
    this.mesh.visible = opacity > 0.015;
    if (!this.mesh.visible) return;
    const { pos, n } = this;
    const s = -p.z;
    for (let i = 0, k = 0; i <= n; i++) {
      const raw = s + rz * ((2 * i) / n - 1);
      const at = h ? clamp(raw, h.a + 0.001, h.b - 0.001) : raw;
      const cx = h ? v.deckX(h, at) : v.center(at);
      const width = h ? h.w / 2 - 0.001 : v.width(at);
      for (let j = 0; j <= n; j++) {
        const x = clamp(p.x + rx * ((2 * j) / n - 1), cx - width, cx + width);
        const y = h ? v.deckY(h, x, at) : v.ground(x, -at);
        pos.setXYZ(k++, x, y + dy, -at);
      }
    }
    pos.needsUpdate = true;
    this.mesh.material.opacity = opacity;
  }
}
function jewel(geometry, faces) {
  const vertices = [],
    colors = [];
  const tri = (a, b, c, paint) => {
    vertices.push(...a, ...b, ...c);
    const color = new T.Color(paint);
    for (let j = 0; j < 3; j++) colors.push(color.r, color.g, color.b);
  };
  faces(tri);
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
}
function prismatic(tri) {
  const top = [0, 0.78, 0],
    base = [0, -0.79, 0];
  const ring = (i) => [Math.sin((i * TAU) / 6) * 0.49, 0.076, Math.cos((i * TAU) / 6) * 0.49];
  for (let i = 0; i < 6; i++) {
    const a = ring(i),
      b = ring(i + 1);
    const c = [a[0] * 0.65, 0.21, a[2] * 0.65],
      d = [b[0] * 0.65, 0.21, b[2] * 0.65];
    tri(a, b, base, [0x00dfdf, 0x088abc, 0x17c2f3][i % 3]);
    tri(a, b, c, 0x00a8ca);
    tri(b, c, d, 0x00fbf6);
    tri(c, d, top, [0xdefffe, 0x38ffff, 0x77faff][i % 3]);
  }
}
function origami(tri) {
  const tail = [-1.39, 0.56, 0],
    chin = [0, -0.4, 0],
    neck = [0.72, 1.02, 0],
    head = [0.86, 0.72, 0],
    beak = [1.32, 0.59, 0];
  tri(head, neck, beak, 0xffbc17);
  tri(head, neck, chin, 0xf58c17);
  for (const sign of [-1, 1]) {
    const root = [-0.49, 0.15, 0.28 * sign],
      end = [0.43, 0.27, 0.24 * sign],
      tip = [-0.39, 0.95, 1.16 * sign];
    tri(tail, root, chin, 0xffda39);
    tri(root, chin, end, 0xffac19);
    tri(neck, chin, end, 0xffe370);
    tri(tip, root, end, 0xffffb0);
    tri(tip, end, [0.25, 0.48, 0.02], 0xffdb4a);
    tri(tip, root, [-0.85, 0.46, 0.16], 0xffb723);
  }
}
function cluster(scene, shape, count, glow, color) {
  const geo = new T.BufferGeometry();
  jewel(geo, shape);
  const item = new T.InstancedMesh(geo, plain(0xffffff, { vertexColors: true, side: T.DoubleSide }), count);
  const halo = new T.InstancedMesh(
    new T.PlaneGeometry(),
    plain(color, { map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    count,
  );
  for (const group of [item, halo]) {
    group.frustumCulled = false;
    group.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(group);
  }
  halo.renderOrder = 6;
  return { item, halo };
}

export class Rewards {
  constructor(scene, j, lean) {
    this.stain = new Stamp(scene, sheet(128, 128, paintShadow), true);
    this.aim = [0, 1].map((i) => new Stamp(scene, reticle(i)));
    const glow = glowMap();
    this.stuff = [cluster(scene, prismatic, 56, glow, 0x13e3ef), cluster(scene, origami, 3, glow, 0xffac1d)];
    this.transform = new T.Object3D();
    this.powder = new Powder(scene, j, lean);
    this.reset(j);
  }
  reset(j) {
    this.powder.reset(j);
    // Share the village's spray and trail buffers. Low-speed streaks
    // need the active downhill surface, including curved glass and sails.
    const v = j.village;
    const ground = (x, z) => {
      const h = v.houses[j.me.houseId];
      return h ? v.deckY(h, x, -z) : v.ground(x, z);
    };
    this.source = { me: j.me, village: { houses: [], ground } };
  }
  update(j, dt, events, cam, motion, screen) {
    const p = j.me,
      v = j.village;
    const s = p.s ?? -p.z;
    const h = v.houseAt(p.x, p.z);
    const clear = Math.max(0, p.y - (h ? v.deckY(h, p.x, s) : v.ground(p.x, p.z)));
    const size = 1.55 + clamp(clear / 6) * 0.41;
    this.stain.place(v, p, h, size, size * 1.13, 0.73 - 0.43 * smooth(clear / 7), 0.048);
    for (const shape of this.aim) shape.mesh.visible = false;
    const ring = j.prediction;
    if (ring && !j.done) {
      const d = ring.s - s;
      const landing = v.houses[ring.houseId];
      const r = 2.11 + clamp(d / 40) * 1.22;
      this.aim[+!!landing].place(v, ring, landing, r, r * 1.49, 0.98 * smooth((d - 1.5) / 7), 0.155);
    }
    const t = motion ? j.seconds : 0;
    const obj = this.transform;
    for (const { item, halo } of this.stuff) item.count = halo.count = 0;
    for (const q of v.pickups) {
      if (q.s < s - 3.6 || j.taken[q.id]) continue;
      if (q.s > s + 139) break;
      const crane = q.kind === 'crane',
        batch = this.stuff[+crane],
        index = batch.item.count;
      if (index >= batch.item.instanceMatrix.count) continue;
      const d = q.s - s;
      const scale = (1 + 0.47 * smooth(d / 71)) * smooth((d + 3.6) / 3.2) * (1 - smooth((d - 104) / 35));
      const wave = crane ? Math.sin(t * 5.53) * 0.14 : Math.sin(q.s * 0.53 + t * 5.6) * 0.114;
      obj.position.set(q.x, q.y + wave, q.z);
      obj.rotation.set(
        crane ? 0.13 : 0,
        crane ? -0.66 + 0.33 * Math.sin(t * 1.9) : t * 3.55 + q.s * 0.07,
        crane ? 0.04 + wave : 0.06,
        'YXZ',
      );
      obj.scale.setScalar(scale);
      obj.updateMatrix();
      batch.item.setMatrixAt(index, obj.matrix);
      obj.quaternion.copy(cam.quaternion);
      obj.scale.setScalar(scale * (crane ? 6.9 : 3.63));
      obj.updateMatrix();
      batch.halo.setMatrixAt(index, obj.matrix);
      batch.item.count++;
      batch.halo.count++;
    }
    for (const { item, halo } of this.stuff)
      for (const batch of [item, halo]) {
        batch.visible = batch.count > 0;
        if (batch.visible) batch.instanceMatrix.needsUpdate = true;
      }
    this.source.aiming = j.aiming;
    this.source.flight = j.flight;
    this.powder.update(this.source, dt, events, motion, screen);
    if (motion)
      for (const e of events) {
        if (e.type === 'spark' || (e.type === 'roof' && e.perfect) || e.type === 'trick') {
          const n = e.type === 'spark' ? 5 : 15;
          for (let i = 0; i < n; i++) this.powder.puff(p, 'rescue', e.type === 'spark' ? 2 : 0);
        }
      }
  }
}
