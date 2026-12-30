import * as T from 'three';
import { vec, mesh, grid, geometry, plain, sheet } from './gfx.js';
import { PALETTES } from './trails.js';
import { TAU, rng, clamp } from './course.js';

const X_RES = 9;
function contactMask(dir) {
  return sheet(
    256,
    256,
    (ctx, w) => {
      ctx.scale(64, 64);
      ctx.translate(2, 2);
      function oval(x, y, rx, ry, a, r = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(r);
        ctx.scale(rx, ry);
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        grad.addColorStop(0, 'rgba(255,255,255,' + a + ')');
        grad.addColorStop(0.62, 'rgba(255,255,255,' + a * 0.83 + ')');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
      oval(-1.29 * dir, 0.66, 0.62, 0.56, 0.89);
      oval(-0.79 * dir, 0.36, 0.73, 0.56, 0.86, -dir * 0.47);
      oval(-0.87 * dir, 0.375, 0.24, 1.06, 0.65, -dir * 0.42);
      oval(-0.28 * dir, 0.12, 0.52, 0.44, 0.59);
    },
    false,
  );
}
function underBoard() {
  return sheet(128, 256, (ctx) => {
    ctx.scale(1, 2);
    ctx.translate(64, 64);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
    grad.addColorStop(0, '#ffffffff');
    grad.addColorStop(0.5, '#ffffffdf');
    grad.addColorStop(0.78, '#ffffff66');
    grad.addColorStop(1, '#ffffff00');
    ctx.fillStyle = grad;
    ctx.fillRect(-64, -64, 128, 128);
  });
}
// One dynamic draw for the six contact patches, one for the cast shadows.
// Each grid still conforms to the bank and the local height of the jump.
class Shadows {
  constructor(scene, map, cast) {
    this.cast = cast;
    const mat = plain(cast ? 0x1c4d97 : 0x0e306a, { map, transparent: true, depthWrite: false, vertexColors: true });
    const cols = cast ? X_RES : 2,
      rows = cast ? X_RES : 6;
    const verts = (this.verts = (cols + 1) * (rows + 1)),
      count = verts * 6;
    const geo = new T.BufferGeometry(),
      idx = [];
    const uv = (this.uv = new T.BufferAttribute(new Float32Array(count * 2), 2));
    const pos = (this.pos = new T.BufferAttribute(new Float32Array(count * 3), 3));
    const tint = (this.tint = new T.BufferAttribute(new Float32Array(count * 4).fill(1), 4));
    for (let slot = 0; slot < 6; slot++)
      for (let y = 0; y <= rows; y++)
        for (let x = 0; x <= cols; x++) {
          const a = slot * verts + y * (cols + 1) + x,
            b = a + cols + 1;
          uv.setXY(a, x / cols, y / rows);
          if (x < cols && y < rows) idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
    this.per = cols * rows * 6;
    geo.setIndex(idx);
    geo.setAttribute('uv', uv);
    geo.setAttribute('position', pos.setUsage(T.DynamicDrawUsage));
    geo.setAttribute('color', tint.setUsage(T.DynamicDrawUsage));
    const obj = (this.obj = mesh(scene, geo, mat));
    obj.frustumCulled = false;
    obj.renderOrder = 4;
  }
  update(race) {
    const { cast, verts, uv, pos, tint } = this,
      c = race.course;
    let active = 0;
    for (const p of race.riders) {
      const height = Math.max(0, p.deck + p.y - c.deck(p.s, p.x)),
        gap = p.s - race.me.s;
      if (gap >= 100 || gap <= -10 || (!cast && height >= 1.18)) continue;
      const offset = active++ * verts,
        alpha = cast ? 0.47 - height * 0.025 : 0.78 * clamp(1 - height * 0.86);
      const shift = -height * c.data.shadeSide * 0.76;
      const yaw = -Math.atan(c.dx(p.s)) - p.carve * 0.32;
      const cos = Math.cos(yaw),
        sin = Math.sin(yaw),
        cx = c.center(p.s) + p.x;
      let last = -Infinity,
        center = 0;
      for (let k = 0; k < verts; k++) {
        const u = uv.getX(k) - 0.5,
          v = uv.getY(k) - 0.5;
        const xw = cx + (cast ? u * 4 + shift : u * 2.05 * cos - v * 2.05 * sin);
        const s = p.s + (cast ? v * 4 - height * 0.43 : u * 2.05 * sin + v * 2.05 * cos);
        if (s !== last) {
          center = c.center(s);
          last = s;
        }
        const x = xw - center,
          y = c.floor(s, x) + c.ramp(s, x);
        pos.setXYZ(offset + k, xw, y + (p.onRamp ? 0.091 : 0.048), -s);
        tint.setW(offset + k, alpha);
      }
    }
    this.obj.visible = active > 0;
    if (!active) return;
    this.obj.geometry.setDrawRange(0, active * this.per);
    pos.needsUpdate = tint.needsUpdate = true;
  }
}
class Tracks {
  constructor(scene, c, count) {
    this.c = c;
    this.rows = 84;
    this.count = count;
    this.paths = Array.from({ length: count }, () => []);
    const n = this.rows * count * 2,
      geo = new T.BufferGeometry();
    this.pos = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);
    this.info = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('stripe', this.info);
    let idx = [];
    for (let j = 0; j < count; j++)
      for (let k = 0; k < this.rows - 1; k++) {
        const a = (j * this.rows + k) * 2;
        idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    geo.setIndex(idx);
    const mat = new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: `attribute vec3 stripe;varying vec3 s;void main(){s=stripe;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 s;
       void main(){
        float x=abs(s.x);
        float a=(1.-smoothstep(.46,.96,x))*.36;
        float edge=smoothstep(.36,.58,x)*(1.-smoothstep(.63,.88,x));
        vec3 col=mix(vec3(.185,.445,.75),vec3(.82,.99,1.),edge);
        col=mix(col,vec3(.04,.916,1.),min(1.,s.z)*.57);
        col=mix(col,vec3(1.,.68,.014),max(0.,s.z-1.)*.72);
        gl_FragColor=vec4(col,(a+edge*.5+s.z*(1.-x)*.31)*s.y);
       }`,
    });
    mat.forceSinglePass = true;
    this.mesh = mesh(scene, geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }
  update(race) {
    const c = this.c;
    for (const p of race.riders) {
      const j = p.id,
        path = this.paths[j];
      if (path.length && path[path.length - 1].s > p.s) path.length = 0;
      if (!path.length || p.s - path[path.length - 1].s > 0.42) {
        // A track mark stays at its original world position for its lifetime.
        const w = 0.52 + Math.abs(p.carve) * 0.32;
        // Never stretch a ski track down a wall when a runner hugs
        // the edge of a roof or skims past an eave in the alley.
        const surface = (x) => c.y(p.s, x) + clamp(c.deck(p.s, x), p.deck - 0.42, p.deck + 0.42) + 0.044;
        path.push({
          s: p.s,
          x: c.center(p.s) + p.x,
          q: p.air || p.onRamp ? 0 : 1 - 0.52 * !!p.id,
          b: p.boostEase + p.rushEase,
          w,
          left: surface(p.x - w),
          right: surface(p.x + w),
        });
        if (path.length > this.rows) path.shift();
      }
      const base = j * this.rows;
      for (let k = 0; k < this.rows; k++) {
        const a = path[Math.min(k, path.length - 1)];
        const opacity = k < path.length ? a.q * clamp(1 - (p.s - a.s) / 53) * clamp(k * 0.25) : 0;
        for (let side = 0; side < 2; side++) {
          const sign = 2 * side - 1,
            i = 2 * (base + k) + side;
          this.pos.setXYZ(i, a.x + sign * a.w, side ? a.right : a.left, -a.s);
          this.info.setXYZ(i, sign, opacity, a.b);
        }
      }
    }
    this.pos.needsUpdate = this.info.needsUpdate = true;
  }
}
// World space powder. Individual clods, soft billowing snow and collectible
// fragments all use a single buffered point draw.
class Spray {
  constructor(scene, n) {
    this.pool = Array.from({ length: n }, () => ({ life: 0 }));
    this.next = 0;
    this.R = rng(456);
    const g = new T.BufferGeometry();
    const attr = (name, d) => {
      const a = new T.BufferAttribute(new Float32Array(n * d), d).setUsage(T.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.pos = attr('position', 3);
    this.effect = attr('effect', 4);
    const mat = new T.ShaderMaterial({
      uniforms: { size: { value: 720 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 effect;varying vec4 props;uniform float size;
     void main(){vec4 q=modelViewMatrix*vec4(position,1.);props=effect;
      gl_PointSize=clamp(size*effect.x*projectionMatrix[1][1]/max(.03,-q.z),1.,182.);
      gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec4 props;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float d=length(p)*2.;
      float a=0.;
      vec3 col=mix(vec3(.83,.94,1.),vec3(1.),props.w);
      if(props.y<.5){
       a=pow(1.-smoothstep(.0,1.,d),1.35)*.65;
      }else if(props.y<1.5){
       a=1.-smoothstep(.44,.94,d);
      }else if(props.y<2.5){
       a=1.-smoothstep(.19,.55,abs(p.x)+abs(p.y));
       col=vec3(1.,.76+.23*props.w,.09+props.w*.55);
      }else{
       a=(1.-smoothstep(.21,.87,d))*.8;
       col=vec3(.08,.84+.16*props.w,1.);
      }
      gl_FragColor=vec4(col,a*props.z);
    }`,
    });
    this.points = new T.Points(g, mat);
    this.points.renderOrder = 7;
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  push(x, y, z, vx, vy, vz, life, sz, type) {
    const a = this.pool[this.next++ % this.pool.length];
    a.x = x;
    a.y = y;
    a.z = z;
    a.vx = vx;
    a.vy = vy;
    a.vz = vz;
    a.life = life;
    a.max = life;
    a.size = sz;
    a.type = type;
    a.grade = this.R();
  }
  emit(race, dt, events, size) {
    const R = this.R,
      c = race.course,
      p = race.me;
    for (let a of race.riders) {
      if (a.v < 3 || a.air || a.s - p.s < -1 || a.s - p.s > 52) continue;
      const spin = Math.abs(a.carve),
        intensity = (a.id ? 48 : 216) + spin * (a.id ? 43 : 91);
      const n = Math.floor(clamp(dt, 0, 0.055) * intensity + R());
      const side = a.carve < 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const x = a.x + (R() - 0.5) * 0.68 - a.carve * 0.54 + (R() - 0.5) * 0.47,
          y = c.y(a.s, x) + a.deck + 0.089 + a.onRamp + R() * 0.106;
        const px = c.center(a.s) + x - c.dx(a.s) * 0.72;
        const dx = (R() - 0.5) * 4 + spin * side * (2 + 4 * R());
        const f = R() < 0.34;
        this.push(
          px,
          y,
          -a.s + 0.68,
          dx,
          R() * (1.84 + spin * 2.73),
          -a.v * (R() * 0.37 + 0.07),
          0.25 + R() * 0.43,
          f ? 0.27 + R() * 0.48 : 0.019 + R() * 0.059,
          a.boostEase > 0.55 && R() < 0.36 ? (a.rush ? 2 : 3) : f ? 0 : 1,
        );
      }
    }
    for (const e of events) {
      const spark = e.type === 'spark';
      if (!spark && !['land', 'return', 'pad', 'boost', 'launch', 'go', 'bump', 'roof'].includes(e.type)) continue;
      const amount = spark ? 22 : e.type === 'roof' || e.type === 'return' ? 34 : 65;
      for (let i = 0; i < amount; i++) {
        const a = R() * TAU,
          speed = R() * 8.35;
        const type =
          spark || e.rush || (e.type === 'bump' && i % 2) || (e.type === 'roof' && i % 3)
            ? 2
            : e.type === 'boost' || e.type === 'pad' || e.type === 'return'
              ? 3
              : R() < 0.62
                ? 1
                : 0;
        const x = spark ? e.x : p.x,
          s = spark ? e.s : p.s;
        this.push(
          c.center(s) + x,
          c.y(s, x) + (spark ? e.y + c.deck(s, x) : p.deck + p.y + p.onRamp + (e.side ? 0.68 : 0.16)),
          -s,
          Math.sin(a) * speed,
          R() * 5.7,
          Math.cos(a) * speed - p.v * (spark ? 0.81 : 0.28),
          R() * 0.28 + 0.23,
          type === 0 ? 0.84 : R() * 0.114 + 0.044,
          type,
        );
      }
    }
    let n = 0;
    for (const a of this.pool) {
      if (a.life <= 0) continue;
      a.life -= dt;
      if (a.life <= 0 || a.z + p.s > 6) continue;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      a.vy -= (a.type === 0 ? 4 : 9.8) * dt;
      const stage = a.life / a.max;
      this.pos.setXYZ(n, a.x, a.y, a.z);
      this.effect.setXYZW(
        n,
        a.size * (a.type === 0 ? 1.8 - stage : stage + 0.25),
        a.type,
        Math.min(1, stage * 1.56),
        a.grade,
      );
      ++n;
    }
    this.pos.needsUpdate = this.effect.needsUpdate = true;
    this.points.material.uniforms.size.value = size * 0.72;
    this.points.geometry.setDrawRange(0, n);
  }
}
export class Wake {
  constructor(scene, c, lite) {
    const cast = contactMask(c.data.shadeSide),
      core = underBoard();
    this.shadows = [new Shadows(scene, core, false), new Shadows(scene, cast, true)];
    this.tracks = new Tracks(scene, c, 6);
    this.ribbons = new Ribbons(scene);
    this.spray = new Spray(scene, lite ? 305 : 650);
  }
  reset(course) {
    this.tracks.c = course;
    for (const path of this.tracks.paths) path.length = 0;
    this.spray.next = 0;
    this.ribbons.reset();
    for (const particle of this.spray.pool) particle.life = 0;
  }
  update(race, dt, events, size, board, camera) {
    this.ribbons.update(race, board, camera);
    for (const shadows of this.shadows) shadows.update(race);
    this.tracks.update(race);
    this.spray.emit(race, dt, events, size);
  }
}

// Ribbon samples follow the actual tips of the tilted board, including
// aerial spins. The luminous edges fade by age, independent of frame rate.
class Ribbons {
  constructor(scene) {
    const length = (this.length = 36),
      geo = new T.BufferGeometry(),
      indices = [];
    this.path = [[], []];
    for (let i = 0; i < 2; i++)
      for (let j = 1; j < length; j++) {
        const a = (length * i + j - 1) * 2;
        indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    geo.setIndex(indices);
    this.pos = new T.BufferAttribute(new Float32Array(length * 4 * 3), 3).setUsage(T.DynamicDrawUsage);
    this.data = new T.BufferAttribute(new Float32Array(length * 4 * 3), 3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('trail', this.data);
    const mat = new T.ShaderMaterial({
      uniforms: {
        leftTint: { value: new T.Color() },
        rightTint: { value: new T.Color() },
        overdrive: { value: new T.Color() },
      },
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      vertexShader: `attribute vec3 trail;varying vec3 v;varying vec3 tint;
        uniform vec3 leftTint; uniform vec3 rightTint;
        void main(){
        v=trail; tint=gl_VertexID<${length * 2}?leftTint:rightTint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `varying vec3 v;varying vec3 tint; uniform vec3 overdrive; void main(){
       float u=abs(v.x);
       float core=1.-smoothstep(.03,.27,u);
       vec3 color=mix(tint,overdrive,v.z*.85);
       color=mix(color,vec3(.98,1.,.88),core*.95);
       gl_FragColor=vec4(color,v.y*(core*.57+pow(1.-u,1.82)*.62));
     }`,
    });
    mat.forceSinglePass = true;
    this.mesh = mesh(scene, geo, mat);
    this.mesh.renderOrder = 6;
    this.mesh.frustumCulled = false;
    this.tangent = vec();
    this.normal = vec();
    this.axis = vec();
  }
  reset() {
    for (const path of this.path) path.length = 0;
    this.mesh.visible = false;
  }
  update(race, board, camera) {
    const p = race.me,
      len = this.length,
      now = race.time;
    if (p.v < 7 || p.boostEase < 0.016) {
      this.reset();
      return;
    }
    this.mesh.visible = true;
    const palette = PALETTES[race.trail] || PALETTES[0];
    if (palette !== this.palette) {
      this.palette = palette;
      const { leftTint, rightTint, overdrive } = this.mesh.material.uniforms;
      leftTint.value.set(palette.left).convertLinearToSRGB();
      rightTint.value.set(palette.right).convertLinearToSRGB();
      overdrive.value.set(palette.rush).convertLinearToSRGB();
    }
    board.updateWorldMatrix(true, false);
    for (let side = 0; side < 2; side++) {
      const path = this.path[side];
      if (path.length && path[0].t >= now) path.shift();
      const line = vec((side - 0.5) * 0.46, 0.14, 0.826).applyMatrix4(board.matrixWorld);
      path.unshift({ point: line, t: now, level: p.boostEase, gold: p.rushEase });
      if (path.length > len) path.pop();
      const life = 0.183 + p.rushEase * 0.055;
      for (let i = 0; i < len; i++) {
        const j = Math.min(i, path.length - 1),
          a = path[j],
          q = a.point;
        const age = clamp((now - a.t) / life);
        const alpha = i === j ? a.level * (1 - age) ** 1.3 : 0;
        const before = path[Math.max(0, j - 1)].point,
          after = path[Math.min(j + 1, path.length - 1)].point;
        const dir = this.tangent.subVectors(after, before);
        const normal = this.normal.subVectors(camera.position, q);
        const axis = this.axis
          .crossVectors(dir, normal)
          .normalize()
          .multiplyScalar((0.174 + 0.118 * a.gold) * (1 - 0.7 * age));
        for (let k = 0; k <= 1; k++) {
          const id = (side * len + i) * 2 + k,
            u = k === 0 ? -1 : 1;
          this.pos.setXYZ(id, q.x + u * axis.x, q.y + u * axis.y, q.z + u * axis.z);
          this.data.setXYZ(id, u, alpha, a.gold);
        }
      }
    }
    this.pos.needsUpdate = this.data.needsUpdate = true;
  }
}
