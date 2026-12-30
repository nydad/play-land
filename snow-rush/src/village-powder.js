import * as T from 'three';
import { mesh, plain } from './gfx.js';
import { clamp, TAU, rng } from './course.js';
import { roofY } from './village.js';
import { PALETTES } from './trails.js';
import { scarves } from './village-party.js';

const attr = (n, size) => new T.BufferAttribute(new Float32Array(n * size), size).setUsage(T.DynamicDrawUsage);
const floor = (v, h, x, z) => (h ? roofY(h, x, z) : v.ground(x, z));

// Connected strips are emitted in world coordinates, at a maximum of one
// sample per tick. Break a trail at every edge. Without that check a visible
// stripe would join the roof of a high house to the street metres beneath.
class Traces {
  constructor(scene, lean) {
    const geo = new T.BufferGeometry(),
      n = (this.n = lean ? 115 : 178);
    this.xyz = attr(n * 8, 3);
    this.tint = attr(n * 8, 4);
    geo.setAttribute('position', this.xyz);
    geo.setAttribute('color', this.tint);
    const idx = [];
    for (let k = 0; k < n * 8; k += 4) idx.push(k, k + 1, k + 2, k + 1, k + 2, k + 3);
    geo.setIndex(idx);
    this.m = mesh(
      scene,
      geo,
      plain(0xffffff, {
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 2;
    this.marks = Array.from({ length: n }, () => ({ life: 0, age: 0 }));
    this.ink = [new T.Color(0x6178ad), new T.Color(0xf0faff)];
    this.hot = [new T.Color(), new T.Color()];
  }
  reset(j) {
    this.head = 0;
    this.last = null;
    for (const a of this.marks) a.life = 0;
    this.tint.array.fill(0);
    this.tint.needsUpdate = true;
    const t = PALETTES[j.trail] || PALETTES[0];
    this.hot[0].set(t.left);
    this.hot[1].set(t.right);
  }
  update(j, dt, motion) {
    const v = j.village,
      p = j.me;
    const turbo = motion && (p.boostEase > 0.12 || p.v > 20 || (j.flight === 'kick' && p.air > 0));
    if (j.aiming || p.v < 0.6 || (p.air && !turbo)) this.last = null;
    else {
      const o = this.last,
        dist = o ? Math.hypot(p.x - o.x, p.z - o.z, p.y - o.y) : 1;
      if (dist > 0.095) {
        const h = v.houses[p.houseId],
          dx = Math.cos(p.yaw),
          dz = Math.sin(p.yaw);
        if (o && o.houseId === p.houseId && o.turbo === turbo && dist < 3.7) {
          const s = this.head,
            a = this.marks[s];
          a.age = 0;
          a.life = turbo ? 0.41 : 2.5;
          a.alpha = turbo ? 0.85 : 0.47;
          for (let b = 0; b < 2; b++) {
            const c = this.hot[b];
            for (let k = 0; k < 4; k++) {
              const pt = k < 2 ? o : p;
              const x =
                pt.x + (k < 2 ? o.dx : dx) * (b ? 1 : -1) * (turbo ? 0.46 + 0.16 * (k % 2) : 0.39 + 0.13 * (k % 2));
              const z =
                pt.z + (k < 2 ? o.dz : dz) * (b ? 1 : -1) * (turbo ? 0.46 + 0.16 * (k % 2) : 0.39 + 0.13 * (k % 2));
              const y = turbo ? pt.y + 0.19 : floor(v, h, x, z) + 0.043;
              const id = s * 8 + b * 4 + k;
              const color = turbo ? c : this.ink[k % 2];
              this.xyz.setXYZ(id, x, y, z);
              this.tint.setXYZW(id, color.r, color.g, color.b, 1);
            }
          }
          this.xyz.needsUpdate = true;
          this.head = (s + 1) % this.n;
        }
        const next = this.last || {};
        next.x = p.x;
        next.z = p.z;
        next.y = p.y;
        next.houseId = p.houseId;
        next.turbo = turbo;
        next.dx = dx;
        next.dz = dz;
        this.last = next;
      }
    }
    let dirty = false,
      alive = false;
    for (let i = 0; i < this.n; i++) {
      const a = this.marks[i];
      if (!a.life) continue;
      dirty = true;
      a.age += dt;
      const val = a.alpha * clamp(1 - a.age / a.life);
      if (val === 0) a.life = 0;
      else alive = true;
      for (let k = 0; k < 8; k++) this.tint.setW(i * 8 + k, val);
    }
    if (dirty) this.tint.needsUpdate = true;
    this.m.visible = alive;
  }
}

// A single dynamic point buffer holds churned-up snow, landing puffs and
// the little coloured feathers the flock throws up on meeting a friend.
export class Powder {
  constructor(scene, j, lean) {
    this.traces = new Traces(scene, lean);
    this.lean = lean;
    this.rand = rng(63319);
    const n = lean ? 94 : 178;
    this.flakes = Array.from({ length: n }, () => ({ life: 0 }));
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', (this.pos = attr(n, 3)));
    geo.setAttribute('size', (this.sizes = attr(n, 1)));
    geo.setAttribute('tint', (this.tint = attr(n, 4)));
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { screen: { value: 560 } },
      vertexShader: `uniform float screen;
        attribute vec4 tint; attribute float size; varying vec4 c;
        void main(){
          c=tint;
          vec4 pos=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*pos;
          gl_PointSize=clamp(screen*size*projectionMatrix[1][1]/max(-pos.z,.5),1.,92.);
        }`,
      fragmentShader: `varying vec4 c;
        void main(){
          vec2 xy=gl_PointCoord*2.-1.;
          float d=dot(xy,xy);
          gl_FragColor=vec4(c.rgb,c.a*(1.-smoothstep(.04,1.,d)));
        }`,
    });
    this.stars = new T.Points(geo, mat);
    this.stars.frustumCulled = false;
    this.stars.renderOrder = 5;
    scene.add(this.stars);
    this.colors = [...scarves, 0xffdd77, 0xfffbdf, 0xd9edff, 0xffffff].map((x) => new T.Color(x).convertLinearToSRGB());
    this.reset(j);
  }
  reset(j) {
    this.index = 0;
    this.rate = 0;
    this.traces.reset(j);
    for (const p of this.flakes) p.life = 0;
  }
  puff(p, kind, i = -1) {
    const f = this.flakes[this.index],
      rand = this.rand;
    this.index = (this.index + 1) % this.flakes.length;
    const side = rand() < 0.5 ? -1 : 1;
    const turn = kind === 'slide' ? p.yaw + Math.PI + side * (0.42 + rand() * 0.78) : rand() * TAU;
    const dx = Math.sin(turn),
      dz = -Math.cos(turn);
    const festive = kind === 'crane' || kind === 'rescue' || kind === 'finish';
    const amp = festive ? 1.4 + rand() * 4.6 : kind === 'slide' ? 1 + rand() * 3 : 2.6 + rand() * 6;
    f.x = p.x + dx * 0.54;
    f.z = p.z + dz * 0.54;
    f.y = p.y + (festive ? 1.25 : 0.17);
    f.vx = dx * amp;
    f.vz = dz * amp;
    f.vy = festive ? 2 + rand() * 6 : 0.78 + rand() * 2.41;
    f.g = festive ? 10 : 8;
    f.radius = festive ? 0.05 + 0.11 * rand() : rand() < 0.59 ? 0.05 + rand() * 0.055 : 0.12 + 0.32 * rand();
    f.color = this.colors[festive ? (i >= 0 && rand() < 0.5 ? i : Math.floor(rand() * 5)) : rand() < 0.26 ? 5 : 6];
    f.alpha = festive ? 1.4 : f.radius > 0.1 ? 0.69 : 0.93;
    f.age = 0;
    f.life = festive ? 0.64 + rand() * 0.83 : 0.31 + rand() * 0.23;
  }
  update(j, dt, events, motion, screen) {
    this.traces.update(j, dt, motion);
    const p = j.me;
    if (motion) {
      for (const e of events) {
        const count =
          { crane: 40, rescue: 44, finish: 82, go: 37, land: e.big ? 41 : 19, jump: 17, bump: 23, launch: 11 }[
            e.type
          ] || 0;
        for (let k = 0; k < count * (this.lean ? 0.61 : 1); k++) this.puff(p, e.type, e.index);
      }
      if (!j.aiming && !p.air && p.v > 1) {
        this.rate += dt * p.v * (this.lean ? 3 : 5) * (1 + 0.62 * Math.abs(p.carve));
        while (this.rate >= 1) {
          this.puff(p, 'slide');
          this.rate--;
        }
      }
    }
    let n = 0;
    for (const f of this.flakes) {
      if (!f.life) continue;
      f.age += dt;
      if (f.age > f.life) {
        f.life = 0;
        continue;
      }
      const amount = 1 - f.age / f.life;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.y += f.vy * dt;
      f.vy -= f.g * dt;
      this.pos.setXYZ(n, f.x, f.y, f.z);
      this.sizes.setX(n, f.radius * (1.3 - 0.41 * amount));
      this.tint.setXYZW(n, f.color.r, f.color.g, f.color.b, Math.min(1, f.alpha * amount));
      n++;
    }
    this.stars.visible = n > 0;
    if (n > 0) {
      this.stars.material.uniforms.screen.value = screen;
      this.pos.needsUpdate = this.tint.needsUpdate = this.sizes.needsUpdate = true;
      this.stars.geometry.setDrawRange(0, n);
    }
  }
}
