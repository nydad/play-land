import * as T from 'three';
import { ball, group, matte, mesh, batch, plain, grid, sheet, paintShadow } from './gfx.js';
import { scarves } from './village-party.js';
import { clamp, TAU } from './course.js';
import { roofY } from './village.js';

// A contact stain follows the two faces of a pitched roof. Keep it on its
// supporting house when the basin hangs over the eave; the drop is real.
function stain(scene, map, size) {
  const g = grid(8, 8, (u, v) => [u, 0, v]);
  const m = mesh(
    scene,
    g,
    plain(0x241742, {
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      map,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -3,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  const attr = g.attributes.position;
  attr.setUsage(T.DynamicDrawUsage);
  return (v, p) => {
    const h = v.houseAt(p.x, p.z);
    const base = h ? roofY(h, p.x, p.z) : v.ground(p.x, p.z);
    const away = Math.max(0, p.y - base);
    m.visible = away < 18 && p.y >= base - 0.42;
    if (!m.visible) return;
    const pad = size * (1 + clamp(away / 9) * 0.7);
    m.material.opacity = 0.19 + 0.42 / (1 + away * 0.95);
    for (let k = 0; k <= 8; k++)
      for (let i = 0; i <= 8; i++) {
        let x = p.x + (i / 4 - 1) * pad + 0.07,
          z = p.z + (k / 4 - 1) * pad * 0.92;
        if (h) {
          x = clamp(x, h.x - h.w / 2, h.x + h.w / 2);
          z = clamp(z, h.z - h.d / 2, h.z + h.d / 2);
        }
        attr.setXYZ(k * 9 + i, x, (h ? roofY(h, x, z) : v.ground(x, z)) + 0.024, z);
      }
    attr.needsUpdate = true;
  };
}

function makeBird(scene, i, paint, lean) {
  const g = group(scene),
    torso = group(g),
    n = lean ? 9 : 15;
  const dark = matte(0x162641),
    white = matte(0xfffbef),
    chest = matte(0x90a3be);
  const orange = matte(0xff9a13),
    blush = matte(0xff998f),
    scarf = matte(scarves[i]);
  const knit = (a, b, c, x, y, z, m = scarf) => ball(torso, m, a, b, c, x, y, z, n);
  // Little enamel eyes, overlapping white face patches, downy grey coats,
  // matching pom-poms and knitted collars. All rigid detail shares one draw.
  knit(0.352, 0.4, 0.323, 0, 0.445, 0, chest);
  knit(0.294, 0.344, 0.211, 0, 0.421, -0.13, white);
  knit(0.402, 0.359, 0.39, 0, 0.842, -0.039, dark);
  const wings = [];
  for (let sign of [-1, 1]) {
    knit(0.117, 0.054, 0.163, sign * 0.153, 0.068, -0.155, orange).rotation.y = -sign * 0.235;
    knit(0.19, 0.215, 0.115, sign * 0.136, 0.818, -0.309, white);
    knit(0.044, 0.066, 0.039, sign * 0.146, 0.861, -0.413, dark);
    knit(0.014, 0.015, 0.012, sign * 0.142 - 0.012, 0.883, -0.45, white);
    knit(0.052, 0.025, 0.024, sign * 0.22, 0.794, -0.397, blush);
    const wing = group(g, sign * 0.281, 0.581, 0);
    ball(wing, dark, 0.089, 0.2, 0.102, 0, -0.135, 0, n);
    wings.push(wing);
  }
  knit(0.078, 0.053, 0.093, 0, 0.778, -0.451, orange);
  knit(0.398, 0.107, 0.357, 0, 0.59, -0.021);
  knit(0.082, 0.19, 0.05, -0.229, 0.48, -0.271).rotation.z = -0.38;
  knit(0.09, 0.038, 0.049, -0.275, 0.374, -0.269, white).rotation.z = -0.38;
  const hat = group(torso, 0, 1.058, -0.016);
  hat.rotation.z = [0.14, -0.23, 0.04][i];
  ball(hat, scarf, 0.375, 0.23, 0.357, 0, 0, 0, n);
  ball(hat, white, 0.394, 0.067, 0.369, 0, -0.033, 0, n);
  ball(hat, white, 0.104, 0.101, 0.109, 0.03, 0.265, 0.02, n);
  if (!lean)
    for (let k = 0; k < 21; k++) {
      const a = (k * TAU) / 21;
      ball(hat, scarf, 0.051, 0.085, 0.042, 0.329 * Math.sin(a), 0.067, 0.316 * Math.cos(a), 6);
    }
  batch(torso, paint);
  return { g, wings };
}

function seal(color, home) {
  const ink = '#' + color.toString(16).padStart(6, '0');
  return sheet(256, 256, (c, w, h) => {
    c.translate(w * 0.5, h * 0.5);
    const halo = c.createRadialGradient(0, 0, 34, 0, 0, w * 0.5);
    halo.addColorStop(0, '#fffbd5ff');
    halo.addColorStop(0.34, ink + 'b0');
    halo.addColorStop(1, ink + '00');
    c.fillStyle = halo;
    c.fillRect(-128, -128, w, h);
    c.beginPath();
    if (home) {
      c.moveTo(0, 50);
      c.bezierCurveTo(-106, -10, -36, -76, 0, -31);
      c.bezierCurveTo(36, -76, 106, -10, 0, 50);
    } else {
      for (let i = 0; i < 10; i++) {
        const a = (TAU / 10) * i,
          r = i % 2 === 0 ? 48 : 27;
        c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
      }
    }
    c.closePath();
    c.lineJoin = 'round';
    c.strokeStyle = '#3c2154';
    c.lineWidth = 22;
    c.stroke();
    c.strokeStyle = '#fffada';
    c.lineWidth = 15;
    c.stroke();
    c.fillStyle = ink;
    c.fill();
    c.beginPath();
    c.ellipse(-10, -13, 6, 10, 0.6, 0, TAU);
    c.fillStyle = '#fffaf3ea';
    c.fill();
  });
}

export class Flock {
  constructor(scene, j, lean) {
    const s = sheet(128, 128, paintShadow);
    this.shade = stain(scene, s, 1.29);
    const paint = matte(0xffffff, { vertexColors: true });
    this.birds = j.companions.map((_, i) => ({ ...makeBird(scene, i, paint, lean), shadow: stain(scene, s, 0.55) }));
    this.pins = [...scarves, 0xff6651].map((color, i) => {
      const sprite = new T.Sprite(new T.SpriteMaterial({ map: seal(color, i === 3), depthWrite: false, fog: false }));
      sprite.renderOrder = 3;
      scene.add(sprite);
      return sprite;
    });
  }
  update(j, cam) {
    const p = j.me,
      t = j.seconds,
      v = j.village;
    this.shade(v, p);
    for (let i = 0; i < 3; i++) {
      const b = j.companions[i],
        { g, wings, shadow } = this.birds[i];
      const excited = b.free && (b.age < 1 || j.done);
      const cycle = t * (excited ? 13 : !b.free ? 4 : 8 + p.v * 0.6) + i * 1.47;
      const hop = excited
        ? Math.abs(Math.sin(cycle * 0.63)) * 0.4
        : b.free
          ? 0.13 * Math.abs(Math.sin(cycle)) * clamp(p.v / 9)
          : 0.033 * (1 + Math.sin(cycle));
      g.position.set(b.x, b.y + 0.025 + hop, b.z);
      g.rotation.set(b.air ? -0.18 : 0, -b.yaw, (b.free ? 0.09 : 0.055) * Math.sin(cycle), 'YXZ');
      const flap = 0.34 + (b.air ? 0.89 : excited ? 0.78 : 0.16) + 0.23 * Math.cos(cycle * 1.5);
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
      shadow(v, b);
    }
    for (let i = 0; i < 4; i++) {
      const sprite = this.pins[i],
        home = i === 3;
      sprite.visible = !j.done && (home ? j.order.length === 3 : !j.found[i]);
      if (!sprite.visible) continue;
      const point = home ? v.goal : v.friends[i];
      const d = Math.hypot(point.x - p.x, point.z - p.z);
      const spot = j.tracking === i;
      const k = (spot ? 1.1 : 1) + (spot && j.highlight > 0 ? 0.12 * Math.sin(t * 9) : 0);
      sprite.position.set(point.x, point.y + 2.47 + Math.min(3, d * 0.045) + 0.17 * Math.sin(t * 3.3 + i * 2), point.z);
      sprite.scale.setScalar(k * clamp(sprite.position.distanceTo(cam.position) * 0.102, 1.32, 13.5));
      sprite.material.rotation = 0.13 * Math.sin(t * 3 + i);
    }
  }
}
