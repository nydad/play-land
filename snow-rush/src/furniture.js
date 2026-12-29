import * as T from 'three';
import { rng, TAU, rampY } from './course.js';
import { group, mesh, box, beam, grid, vec, matte, plain, sheet, glowMap } from './gfx.js';
import { AC_HEIGHT, AC_DEPTH } from './obstacles.js';
import { CHUNK } from './terrain.js';
import { rockMesh, rockData, addRock } from './backcountry.js';
import { createSigns, signAtlas } from './signs.js';

function makeToken() {
  const g = new T.CylinderGeometry(0.54, 0.54, 0.145, 6, 1, false);
  g.rotateX(Math.PI * 0.5);
  const material = plain(0xffffff);
  const face = sheet(192, 192, (ctx, w, h) => {
    function hex(radius, fill) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++)
        ctx.lineTo(96 + radius * Math.sin((i * TAU) / 6), 96 + radius * Math.cos((i * TAU) / 6));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.fillStyle = '#ff8c00';
    ctx.fillRect(0, 0, w, h);
    const m = ctx.createLinearGradient(0, 0, 0, h);
    m.addColorStop(0, '#fffde9');
    m.addColorStop(0.21, '#fff253');
    m.addColorStop(0.7, '#ffb804');
    m.addColorStop(1, '#e77500');
    hex(96, m);
    hex(83, '#fff8c9');
    hex(78, '#e57902');
    hex(73, m);
    ctx.fillStyle = '#381e18';
    ctx.beginPath();
    ctx.moveTo(99, 42);
    ctx.lineTo(134, 42);
    ctx.lineTo(103, 86);
    ctx.lineTo(130, 86);
    ctx.lineTo(76, 154);
    ctx.lineTo(89, 103);
    ctx.lineTo(65, 103);
    ctx.closePath();
    ctx.fill();
  });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(g.attributes.normal.getZ(i)) > 0.81)
      uv.setXY(i, 0.5 + g.attributes.position.getX(i) / 1.09, 0.5 + g.attributes.position.getY(i) / 1.09);
    else uv.setXY(i, 0.1, 0.915);
  }
  material.map = face;
  return { g, material };
}
function showSparks(parent) {
  const { g, material } = makeToken(),
    coins = new T.InstancedMesh(g, material, 38);
  parent.add(coins);
  coins.frustumCulled = false;
  const halo = new T.InstancedMesh(
    new T.PlaneGeometry(2.5, 2.5),
    plain(0xffbc15, {
      map: glowMap(),
      depthWrite: false,
      transparent: true,
      opacity: 0.7,
      blending: T.AdditiveBlending,
    }),
    38,
  );
  parent.add(halo);
  halo.frustumCulled = false;
  halo.renderOrder = 4;
  const obj = new T.Object3D();
  return (c, s, t) => {
    let n = 0;
    for (const o of c.items) {
      if (o.type !== 'spark' || o.used || o.s < s - 0.7) continue;
      if (o.s > s + 148 || n === 38) break;
      obj.position.set(c.center(o.s) + o.x, c.floor(o.s, o.x) + o.h + Math.sin(t * 4 + 0.087 * o.s) * 0.109, -o.s);
      let yaw = -Math.atan(c.dx(o.s));
      obj.rotation.set(0.115, yaw + 0.43 * Math.cos(t * 3 + 0.065 * o.s), 0.06 * Math.sin(t * 3 + o.x), 'YXZ');
      obj.updateMatrix();
      coins.setMatrixAt(n, obj.matrix);
      obj.rotation.set(0, yaw, 0);
      obj.updateMatrix();
      halo.setMatrixAt(n, obj.matrix);
      n++;
    }
    coins.count = n;
    halo.count = n;
    coins.instanceMatrix.needsUpdate = true;
    halo.instanceMatrix.needsUpdate = true;
  };
}
export class Furniture {
  constructor(c, land, rock, scene) {
    this.c = c;
    this.field = land.field;
    this.rock = rock;
    this.sign = createSigns(c);
    this.atlas = signAtlas(this.sign);
    this.sparkUpdate = showSparks(scene);
    this.coat = matte(0xffffff, { vertexColors: true });
    this.lamps = plain(0xffffff, { vertexColors: true });
    this.colors = {
      white: matte(0xeaf7ff),
      navy: matte(0x081d38),
      red: matte(0xff302c),
      orange: matte(0xffab07),
      alloy: matte(0x76879c),
      black: matte(0x13243b),
      blue: matte(0x0871c2),
      ice: matte(0x7cceef),
      dark: matte(0x092142),
      lemon: matte(0xffdc00),
      light: plain(c.zone === 1 ? 0xffe867 : 0x5dffff),
      lightWhite: plain(0xffffe9),
      window: plain(0xffbf52),
      glass: matte(0x164b72),
      roof: matte(0x8c3226),
      wood: matte(0x764637),
      plank: matte(0x43221c),
    };
    this.gates = c.gates;
  }
  point(x, s, up = 0) {
    return vec(this.c.center(s) + x, this.c.floor(s, x) + up, -s);
  }
  edge(s, side, dx = 0, y = 0) {
    return this.point(side * (this.c.width(s) + dx), s, y);
  }
  // A coplanar marking follows the same transverse bank as the physics mesh.
  deck(parent, material, x, s, w, len, height = () => 0, h = 0.069) {
    const c = this.c;
    return mesh(
      parent,
      grid(Math.ceil(w * 0.86), Math.ceil(len * 1.2), (u, v) => {
        const off = x + w * (u - 0.5),
          z = s + len * v;
        return [c.center(z) + off, c.floor(z, off) + height(v) + h, -z];
      }),
      material,
    );
  }
  power(root, o) {
    const { x, s, width: w } = o,
      ramp = o.type === 'ramp';
    const c = this.c,
      m = this.colors;
    if (!ramp) {
      this.deck(root, this.sign.pad, x, s - 2.3, w, 7.8);
      return;
    }
    this.deck(root, this.sign.ramp, x, s - 11, w, 11, rampY);
    const grad = c.bank(s);
    for (let side of [-1, 1]) {
      const dx = x + w * side * 0.5;
      mesh(
        root,
        grid(
          11,
          1,
          (u, v) => {
            const l = s - 11 + u * 11;
            return [c.center(l) + dx, c.floor(l, dx) + v * rampY(u) + v * 0.07 - 0.018, -l];
          },
          side === -1,
        ),
        m.navy,
      );
      box(root, m.orange, 0.11, 2, 0.11, c.center(s) + dx, c.floor(s, dx) + 0.96, -s);
      for (let i = 0; i < 3; i++) {
        const a = i / 3,
          b = (i + 1) / 3;
        beam(
          root,
          m.orange,
          this.point(dx, s - 11 + 11 * a, rampY(a) + 0.07),
          this.point(dx, s - 11 + 11 * b, rampY(b) + 0.07),
          0.059,
        );
      }
    }
    box(root, m.navy, w, 1.8, 0.06, c.center(s) + x, c.floor(s, x) + 0.9, -s).rotation.z = grad;
    this.field.shade(x - 1, s + 1, w * 0.9, 1.8, 0.85);
  }
  warning(root, o, rocks) {
    const { x, s, width: w } = o,
      c = this.c,
      m = this.colors;
    if (o.type === 'rock' && c.city) {
      const g = group(root, c.center(s) + x, c.floor(s, x), -s);
      g.rotation.z = c.bank(s);
      const h = AC_HEIGHT,
        d = AC_DEPTH;
      box(g, m.dark, w - 0.32, 0.45, d * 2 - 0.24, 0, 0.18, 0);
      box(g, m.alloy, w, h - 0.44, d * 2, 0, h * 0.5 + 0.09, 0, 0.085);
      box(g, m.white, w - 0.04, 0.21, 2 * d, 0, h - 0.105, 0, 0.08);
      box(g, m.white, w - 0.12, 1.57, 0.09, 0, 1.45, d - 0.04);
      for (let sign of [-1, 1]) {
        box(g, m.red, 0.177, 2.09, 0.145, sign * (w / 2 - 0.144), 1.34, d - 0.067);
        box(g, m.lightWhite, 0.12, 0.3, 0.15, sign * (w / 2 - 0.145), 1.94, d - 0.067);
        const offset = sign * w * 0.204;
        mesh(g, new T.CylinderGeometry(0.655, 0.655, 0.095, 20), m.navy, offset, 1.48, d).rotation.x = Math.PI / 2;
        for (let j = 0; j < 5; j++) {
          const a = (j * TAU) / 5;
          box(
            g,
            m.glass,
            0.23,
            0.46,
            0.06,
            offset + Math.sin(a) * 0.345,
            1.48 + Math.cos(a) * 0.345,
            d + 0.024,
          ).rotation.z = -a - 0.34;
        }
        for (let n = -3; n < 4; n++) {
          const x = n * 0.16;
          box(g, m.alloy, Math.sqrt(0.412 - x * x) * 2, 0.024, 0.041, offset, 1.48 + x, d + 0.071);
        }
        mesh(g, new T.CylinderGeometry(0.161, 0.161, 0.07, 10), m.alloy, offset, 1.48, d + 0.077).rotation.x =
          Math.PI / 2;
      }
      mesh(g, new T.PlaneGeometry(w - 0.12, 0.459), this.sign.warning, 0, 0.48, d + 0.018);
      this.field.shade(x - 0.37, s - 0.91, w * 0.95, 3.64, 0.92);
    } else if (o.type === 'rock') {
      const rand = rng(s * 33);
      addRock(rocks, c.center(s) + x, c.floor(s, x), -s, w * 0.47, 3.17, w * 0.343, rand);
      addRock(rocks, c.center(s) + x - w * 0.33, c.floor(s, x), -s + 0.61, w * 0.2, 1.83, w * 0.23, rand, 0);
      addRock(rocks, c.center(s) + x + w * 0.28, c.floor(s, x), -s + 0.8, w * 0.226, 1.46, w * 0.23, rand, 0);
      this.field.shade(x - 1, s - 0.46, w, 3.55, 0.78);
      for (let side of [-1, 1]) {
        let off = x + side * (w * 0.45);
        let y = c.floor(s, off);
        box(root, m.red, 0.103, 1.78, 0.105, c.center(s) + off, y + 0.84, -s + 1.1);
        for (let q of [0.86, 1.55]) box(root, m.white, 0.109, 0.24, 0.109, c.center(s) + off, y + q, -s + 1.1);
      }
    } else {
      const g = group(root, c.center(s) + x, c.floor(s, x), -s);
      g.rotation.z = c.bank(s);
      box(g, m.red, w, 0.86, 0.326, 0, 0.63, 0);
      mesh(g, new T.PlaneGeometry(w, 0.8), this.sign.warning, 0, 0.63, 0.168);
      box(g, m.white, w, 0.085, 0.37, 0, 1.091, 0);
      for (let k of [-1, 1]) {
        const x = k * w * 0.438;
        box(g, m.navy, 0.225, 1.25, 0.38, x, 0.52, 0);
        box(g, m.orange, 0.23, 0.17, 0.4, x, 1.105, 0);
        box(g, m.navy, 0.43, 0.28, 0.87, x, 0.11, 0);
      }
      this.field.line(x - w * 0.5, s - 0.3, x + w * 0.5, s - 0.3, 1.15, 0.62);
    }
  }
  gate(root, s, kind, h) {
    const c = this.c,
      m = this.colors,
      w = c.width(s) + 0.37;
    const small = kind === 'gate';
    const y = c.y(s, 0);
    for (let side of [-1, 1]) {
      const k = c.center(s) + side * w;
      const foot = c.y(s, w * side);
      const top = y + h;
      const ht = top - foot;
      const p = group(root, k, foot - 1, -s);
      box(p, m.navy, 1.01, ht + 1, 1.05, 0, ht * 0.5 + 0.4, 0);
      box(p, m.white, 1.2, ht - 0.8, 0.62, 0, ht * 0.5 + 1.45, 0.21);
      box(p, m.blue, 0.73, ht - 0.7, 0.96, 0, ht * 0.5 + 1.4, 0.14);
      box(p, m.light, 0.126, ht - 0.3, 0.12, -0.442 * side, ht * 0.5 + 1.45, 0.48);
      box(p, m.dark, 1.93, 2.27, 1.8, 0, 1.24, 0);
      box(p, m.orange, 1.96, 0.23, 1.83, 0, 2.19, 0);
      const k1 = vec(k, top - 3.3, -s),
        k2 = vec(k - side * 3.5, top, -s);
      beam(root, m.navy, k1, k2, 0.35, 6);
      beam(root, m.light, k1.add(vec(0, 0, 0.34)), k2.add(vec(0, 0, 0.34)), 0.066);
      if (!small) {
        for (let i = 0; i < 4; i++) {
          box(p, m.black, 0.43, 0.48, 0.58, (i - 1.5) * 0.48, ht + 2.91, 0);
          box(p, m.lightWhite, 0.345, 0.365, 0.122, (i - 1.5) * 0.48, ht + 2.91, 0.31);
        }
      }
    }
    box(root, m.white, w * 2 + 1.55, 0.29, 1.23, c.center(s), y + h + 1.56, -s);
    box(root, m.dark, w * 2 + 1.45, 3.15, 1.02, c.center(s), y + h, -s);
    mesh(root, new T.PlaneGeometry(w * 2 + 0.96, 2.93), this.sign[kind], c.center(s), y + h, -s + 0.53);
    box(root, m.light, 2 * w + 1.57, 0.105, 1.1, c.center(s), y + h - 1.5, -s + 0.012);
    if (!small) this.deck(root, this.sign.check, 0, s - 0.79, w * 2, 1.68);
    this.field.line(-w - 3, s - 3.9, w - 3, s - 3.9, 2.52, 0.68);
    for (let sign of [-1, 1]) this.field.line(sign * w, s, sign * w - 6 * c.data.shadeSide, s - 4, 1.14, 0.73);
  }
  flag(root, s, side, tall = false) {
    const c = this.c,
      m = this.colors,
      h = tall ? 6.9 : 5.39,
      w = tall ? 1.43 : 1.16;
    const foot = this.edge(s, side, 0.46, -0.2);
    const g = group(root, foot.x, foot.y, foot.z);
    g.rotation.y = -side * 0.29 - Math.atan(c.dx(s)) * 0.43;
    const pole = side > 0 ? m.red : m.blue;
    box(g, pole, 0.105, h + 0.35, 0.103, 0, h * 0.5, 0);
    box(g, m.white, 0.117, 0.26, 0.118, 0, 1.06, 0);
    box(g, m.navy, 0.325, 0.74, 0.32, 0, 0.47, 0);
    mesh(
      g,
      grid(4, 8, (u, v) => [
        side * w * (side > 0 ? u : 1 - u) * (1 - 0.37 * v ** 8),
        1.36 + v * (h - 1.27),
        -0.23 * Math.sin(v * 4 + u * 1.6 + s),
      ]),
      this.sign['flag' + (side > 0 ? 1 : 0)],
    );
    this.field.line(side * c.width(s), s, side * c.width(s) - 4.5 * c.data.shadeSide, s - 3, 0.66, 0.63);
  }
  divider(root, s, side, banners) {
    const m = this.colors,
      c = this.c,
      len = 6;
    const a = this.edge(s, side, 0.22, -0.02),
      b = this.edge(s + len, side, 0.22, -0.02);
    const height = banners ? 1.34 : 1.18;
    if (banners) {
      beam(root, m.dark, a, b, 0.153, 4);
      beam(root, m.white, a.clone().add(vec(0, 1.25, 0)), b.clone().add(vec(0, 1.25, 0)), 0.126, 4);
    }
    box(root, banners ? m.navy : m.red, 0.133, height + 0.4, 0.132, a.x, a.y + height * 0.42, a.z);
    box(root, m.white, 0.144, 0.164, 0.151, a.x, a.y + height * 0.93, a.z);
    mesh(
      root,
      grid(1, 1, (u, v) => {
        const p = vec().lerpVectors(a, b, u);
        return [p.x, p.y + 0.085 + v * (height - 0.12), p.z, side > 0 ? 1 - u : u, v];
      }),
      banners ? this.sign['fence' + (side === -1 ? 0 : 1)] : this.sign.net,
    );
    if (side === c.data.shadeSide)
      this.field.line(side * c.width(s) - side * 0.5, s, side * c.width(s + len) - side * 0.5, s + len, 0.76, 0.35);
  }
  turn(root, s) {
    const side = this.c.curvature(s) > 0 ? -1 : 1;
    const m = this.colors,
      p = this.edge(s, side, 0.9, 0.11);
    const g = group(root, p.x, p.y, p.z);
    g.rotation.y = -side * 0.63;
    for (let x of [-1.52, 1.52]) box(g, m.navy, 0.13, 2.18, 0.13, x, 1.09, 0);
    box(g, m.navy, 4.51, 1.77, 0.16, 0, 2.31, 0);
    const sign = mesh(g, new T.PlaneGeometry(4.46, 1.69), this.sign.turn, 0, 2.31, 0.086);
    if (side === 1) sign.rotation.y = Math.PI;
  }
  build(root, start) {
    const c = this.c,
      staticProps = group(root),
      rocks = rockData();
    const here = (s) => s >= start && s < start + CHUNK;
    for (const o of c.items) {
      if (!here(o.s)) continue;
      if (o.type === 'pad' || o.type === 'ramp') this.power(staticProps, o);
      if (o.type === 'fence' || o.type === 'rock') this.warning(staticProps, o, rocks);
      if (o.type === 'spark') this.field.shade(o.x, o.s, 0.67, 0.65, 0.37);
    }
    if (!c.city) rockMesh(root, rocks, this.rock);
    for (const gate of this.gates) if (here(gate.s)) this.gate(staticProps, gate.s, gate.kind, gate.height);
    if (c.city) {
      this.atlas(staticProps);
      return staticProps;
    }
    for (let s = start; s < start + CHUNK; s += 6) {
      if (s < -18 || s > c.length + 70) continue;
      const region = c.sector(s)[2];
      const event = region === 'start' || region === 'finish' || region === 'park';
      if (region === 'bridge' || region === 'ice') continue;
      for (const side of [-1, 1]) {
        const guard = region === 'ridge' || event || region === 'village';
        if ((event && s % 24 === 0) || (!event && s % 48 === 0)) this.flag(staticProps, s, side, event);
        if ((guard && s % 60 < 36) || region === 'canyon') this.divider(staticProps, s, side, event && s % 60 < 24);
      }
      if (s % 36 === 12 && Math.abs(c.curvature(s)) > 0.0069) this.turn(staticProps, s);
    }
    this.atlas(staticProps);
    return staticProps;
  }
  update(race, dt) {
    this.sparkUpdate(this.c, race.me.s, race.time);
  }
}
