import * as T from 'three';
import { group, mesh, box, beam, tube, grid, vec, matte, plain, batch, geometry, sheet, glowMap } from './gfx.js';
import { clamp, lerp, rng, TAU } from './course.js';
import { CHUNK, fieldHeight, fogGLSL, fogUniforms } from './terrain.js';
import { AsianPeaks, isAsianPeak } from './asian-peaks.js';

// The cableways, suspension spans and glacier caves all belong to authored
// race sectors. Repeating metres and lights are aligned across chunk seams.
export class Scenery {
  constructor(c, land, furniture, scene) {
    this.c = c;
    this.field = land.field;
    this.m = furniture.colors;
    this.paint = furniture.coat;
    this.iceWall = new T.ShaderMaterial({
      uniforms: { tex: { value: land.noise }, ...fogUniforms(c, land.sky), night: { value: c.zone === 2 ? 1 : 0 } },
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;varying vec3 n;varying vec3 eye;varying float d;
    void main(){
     vec4 q=modelViewMatrix*vec4(position,1.);
     n=normal;eye=cameraPosition-position;
     st=uv;d=-q.z;gl_Position=projectionMatrix*q;
    }`,
      fragmentShader: `uniform sampler2D tex; uniform float night;
     varying vec2 st;varying vec3 n;varying vec3 eye;varying float d;
     ${fogGLSL}
     void main(){
      vec4 frost=texture2D(tex,st*vec2(.163,.36));
      vec4 fissure=texture2D(tex,st*vec2(.087,.072));
      vec4 haze=texture2D(tex,st*.037);
      float a=dot(normalize(n),normalize(eye));
      float f=pow(1.-abs(a),2.73);
      float cracks=1.-smoothstep(.006,.038,abs(fissure.r-.49));
      float l=clamp(.15*f+frost.r*.42+.54*haze.r-.15*n.x+.18*fissure.a,0.,1.);
      vec3 c=mix(vec3(.018,.064,.25),vec3(.26,.84,1.),l*l);
      c+=vec3(.17,.27,.45)*(abs(n.x)+.38*n.y+.33*frost.a)*.44;
      c*=1.-night*.27;
      c+=vec3(.09,.23,.39)*(f*1.43+cracks*.62+smoothstep(.61,.85,frost.r));
      c+=vec3(.24,.34,.35)*pow(max(0.,cos(st.y*.41)),8.);
      gl_FragColor=vec4(fogged(c,d,-eye),1.);
     }`,
    });
    this.skyCars = [];
    this.glow = plain(0x7eefff, { map: glowMap(), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    this.peak = isAsianPeak(c) ? new AsianPeaks(this, land.sky) : null;
    if (this.peak) return;
    this.woodFrag = matte(0xffffff, {
      map: sheet(256, 256, (g) => {
        g.fillStyle = '#794331';
        g.fillRect(0, 0, 256, 256);
        for (let n = 0; n < 256; n += 16) {
          g.fillStyle = '#492b30';
          g.fillRect(0, n, 256, 3);
          g.fillStyle = '#bb6a44';
          g.fillRect(0, n + 3, 256, 2);
        }
      }),
    });
    this.cables = { 0: [96, 390, 1120, 1572], 1: [92, 848, 1743, 2130], 2: [74, 286, 1120, 1908, 2635] }[c.zone];
    this.cables.forEach((s, i) => this.lift(scene, s, i));
  }
  base(x, s, h = 0) {
    return vec(this.c.center(s) + x, this.c.y(s, x) + h, -s);
  }
  edge(s, dir, offset = 0, h = 0) {
    return this.base(dir * (this.c.width(s) + offset), s, h);
  }
  beacon(g, p, size) {
    const m = this.m;
    box(g, m.black, 0.17, 2.42, 0.17, p.x, p.y + 0.85, p.z);
    box(g, m.light, 0.19, 0.8, 0.19, p.x, p.y + 1.81, p.z);
    box(g, m.lightWhite, 0.21, 0.13, 0.21, p.x, p.y + 2.23, p.z);
    mesh(g, new T.PlaneGeometry(size, size), this.glow, p.x, p.y + 2.06, p.z + 0.13);
  }
  hut(root, s, side, step, random) {
    const c = this.c,
      m = this.m;
    const off = side * (c.width(s) + step);
    const x = c.center(s) + off;
    const y = fieldHeight(c, s, off);
    const h = group(root, x, y - 0.3, -s);
    h.rotation.y = side < 0 ? 0.41 + random() * 0.52 : -0.42 - random() * 0.67;
    h.scale.setScalar(0.82 + random() * 0.58);
    const w = 6.1,
      l = 7.58;
    box(h, this.woodFrag, w, 5.84, l, 0, 1.36, 0);
    box(h, m.plank, w + 0.16, 0.37, l + 0.21, 0, 0.09, 0);
    box(h, m.plank, w + 0.23, 0.27, l + 0.26, 0, 2.32, 0);
    for (let i of [-1, 1]) {
      for (let z of [-l * 0.5, l * 0.5]) box(h, m.plank, 0.237, 5.25, 0.27, (i * w) / 2, 1.98, z);
      // Snowy eaves, exposed timber belt and front gable.
      box(h, m.roof, 4.52, 0.349, l + 1.08, i * 1.82, 5.27, 0).rotation.z = -i * 0.63;
      box(h, m.white, 4.68, 0.51, l + 1.27, i * 1.86, 5.54, 0).rotation.z = -i * 0.63;
      beam(h, m.wood, vec(0, 6.41, l * 0.5), vec(i * 3.36, 4.04, l * 0.5), 0.18, 6);
      const tri = geometry(
        [-3.1, 4.21, i * l * 0.5, 3.1, 4.21, i * l * 0.5, 0, 6.55, i * l * 0.5],
        null,
        i === 1 ? [0, 1, 2] : [1, 0, 2],
      );
      mesh(h, tri, m.wood);
    }
    box(h, m.plank, 1.31, 2.63, 0.25, 0, 1.01, 3.85);
    box(h, m.wood, 1.07, 2.4, 0.29, 0, 0.98, 3.89);
    for (let x of [-1.96, 0, 1.96])
      for (let y of [1.13, 3.33]) {
        if (x === 0 && y < 2) continue;
        box(h, m.plank, 1.34, 1.48, 0.17, x, y, 3.81);
        box(h, m.window, 1.03, 1.16, 0.13, x, y, 3.946);
        box(h, m.wood, 0.095, 1.25, 0.159, x, y, 3.99);
        box(h, m.wood, 1.12, 0.102, 0.158, x, y, 3.989);
        box(h, m.white, 1.57, 0.163, 0.43, x, y - 0.79, 3.98);
      }
    for (let x of [-3.08, 3.08]) {
      for (let z of [-2.37, 0, 2.37])
        for (let y of [1.34, 3.31]) {
          box(h, m.plank, 0.17, 1.38, 1.52, x, y, z);
          box(h, m.window, 0.19, 1, 1.18, x * 1.011, y, z);
          box(h, m.wood, 0.24, 1.4, 0.11, x * 1.03, y, z);
        }
    }
    box(h, m.wood, 0.86, 2.27, 0.93, 1.8, 6.31, -1.96);
    box(h, m.white, 1.11, 0.23, 1.12, 1.8, 7.39, -1.96);
    this.field.shade(off - side * 3.46, s - 1, 10, 8.3, 0.79);
  }
  bridge(root, s, side) {
    const c = this.c,
      section = c.sector(s),
      m = this.m;
    const d = s - section[0];
    const truss = c.zone === 1 ? m.red : m.blue;
    const edge = (t, h, offset = 0.0) => this.edge(t, side, offset, h);
    // Side rails and trestle webs.
    let a = edge(s, 0),
      b = edge(s + 6, 0);
    box(root, m.black, 0.24, 2.3, 0.32, a.x, a.y + 0.15, -s);
    beam(root, truss, a, b, 0.19, 6);
    beam(root, truss, edge(s, -0.91), edge(s + 6, -0.91), 0.31, 4);
    for (let h of [0.52, 1.18]) beam(root, h === 0.52 ? m.navy : m.light, edge(s, h), edge(s + 6, h), 0.079, 6);
    const span = 66,
      u = ((Math.floor(d / 6) * 6) % span) / span,
      v = (((Math.floor(d / 6) * 6) % span) + 6) / span;
    const cable = (l) => 3.42 + 14.8 * (2 * l - 1) ** 2;
    const a1 = edge(s, cable(u), 0.76),
      b1 = edge(s + 6, cable(v), 0.76);
    beam(root, m.dark, a1, b1, 0.167, 7);
    beam(root, m.alloy, a, a1, 0.058, 6);
    if (d % span < 6) {
      const p = edge(s, 0, 0.9);
      box(root, truss, 1.13, 28, 1.67, p.x, p.y + 4.4, -s);
      box(root, m.white, 1.28, 0.22, 1.76, p.x, p.y + 18.47, -s);
      box(root, m.orange, 1.35, 0.54, 1.88, p.x, p.y + 12.41, -s);
      const b = edge(s, 13.48, 0.9),
        opp = this.edge(s, -side, 0.9, 13.48);
      if (side === 1) {
        beam(root, truss, b, opp, 0.77, 4);
        beam(root, m.white, b.clone().add(vec(0, 0.64, 0)), opp.clone().add(vec(0, 0.64, 0)), 0.23, 6);
      }
      const meet = b.clone().lerp(opp, 0.257);
      beam(root, truss, edge(s, 8.19, 0.84), meet, 0.412, 4);
      this.field.line(-14, s - 7, 14, s - 7, 1.24, 0.9);
    }
    if (d % 18 < 6) this.beacon(root, a, 3.7);
  }
  cave(root, start, from, to) {
    const c = this.c,
      m = this.m;
    const st = Math.max(from, start),
      end = Math.min(to, start + CHUNK);
    if (end <= st) return;
    const shell = (u, s, k = 0) => {
      const a = u * Math.PI;
      const w =
        c.width(s) +
        3.3 +
        1.55 * Math.cos(s * 0.23 + Math.sin(a * 3)) +
        0.79 * Math.sin(a * 9 + s * 0.79) +
        0.431 * Math.cos(s * 2.97 + a * 5);
      const r = w + k;
      return [
        c.center(s) + r * Math.cos(a),
        c.base(s) - 2 + r * Math.sin(a) * (0.81 + 0.08 * Math.sin(s * 0.116 + a)),
        -s,
        u * 28,
        s,
      ];
    };
    const geo = grid(24, Math.ceil((end - st) / 1.66), (u, v) => shell(u, lerp(st, end, v)));
    const flat = geo.toNonIndexed();
    flat.computeVertexNormals();
    geo.dispose();
    mesh(root, flat, this.iceWall);
    if (st === from || end === to) {
      for (let s of [st === from ? st : null, end === to ? end : null]) {
        if (s === null) continue;
        const portal = grid(30, 6, (u, v) => {
          const p = shell(u, s, v * (12.4 + Math.cos(12 * u) * 2.6));
          p[2] += (st === from ? -1 : 1) * v * 5;
          p[4] = s + v * 11;
          return p;
        }).toNonIndexed();
        portal.computeVertexNormals();
        mesh(root, portal, this.iceWall);
      }
    }
    // Edge lighting under the ice. Thin ridges echo the twisting roof.
    for (let s = st; s < end; s += 6)
      for (let side of [-1, 1]) {
        let a = this.edge(s, side, -0.26, 0.24),
          b = this.edge(s + 6, side, -0.26, 0.24);
        beam(root, m.dark, a, b, 0.226, 6);
        beam(root, m.light, a.clone().add(vec(0, 0.194, 0)), b.clone().add(vec(0, 0.194, 0)), 0.079, 6);
        if ((s - st) % 18 < 1) this.beacon(root, a, 4.3);
      }
    let s = from + Math.ceil((st - from) / 24) * 24;
    for (; s < end; s += 24) {
      const verts = [];
      for (let n = 0; n <= 26; n++) {
        const p = shell(n / 26, s, -1.6);
        verts.push(vec(p[0], p[1], p[2]));
      }
      tube(root, m.light, verts, 0.068, 32, 5);
    }
    this.field.line(0, st, 0, end, 38, 0.88);
  }
  lift(scene, s, i) {
    const c = this.c,
      m = this.m;
    const root = group(scene);
    const side = i % 2 === 0 ? 1 : -1;
    const base = c.base(s),
      cx = c.center(s);
    const path = (progress, track) => {
      let dx = progress * 116 - 58;
      return vec(cx + dx, base + 13.9 + dx * side * 0.043 + dx * dx * 0.0021, -s + dx * side * 0.42 + track * 2.05);
    };
    const still = group(root);
    // Eight gondolas per lift have one silhouette and independent transforms.
    // Keep one copy of the cabin mesh, then update only eight matrices.
    const g = new T.Group();
    for (let sign of [-1, 1]) {
      for (let j = 0; j < 19; j++) beam(still, m.black, path(j / 19, sign), path((j + 1) / 19, sign), 0.039, 5);
      for (let t of [0.29, 0.71]) {
        const top = path(t, 0);
        const tower = group(still, top.x, top.y, top.z);
        box(tower, m.navy, 0.513, 18, 0.537, 0, -9, 0);
        box(tower, m.alloy, 0.46, 0.52, 5.6, 0, -0.32, 0);
        beam(tower, m.alloy, vec(0, -3, 0), vec(0, -0.6, sign * 2.17), 0.14);
        box(tower, m.navy, 0.82, 0.85, 0.66, 0, -0.31, sign * 2);
      }
    }
    {
      box(g, m.black, 0.126, 2, 0.13, 0, -1, 0);
      box(g, m.navy, 0.71, 0.26, 0.27, 0, 0, 0);
      box(g, m.red, 2.47, 1.96, 1.88, 0, -2.85, 0);
      box(g, m.glass, 2.493, 0.98, 1.92, 0, -2.59, 0);
      box(g, m.navy, 0.131, 1.12, 1.94, 0, -2.61, 0);
      box(g, m.white, 2.66, 0.135, 2, 0, -1.83, 0);
      box(g, m.black, 2.26, 0.17, 1.74, 0, -3.85, 0);
      box(g, m.orange, 1.19, 0.092, 1.91, 0, -3.54, 0);
      batch(g, this.paint);
    }
    const cabin = g.children.find((m) => m.isMesh);
    const cars = new T.InstancedMesh(cabin.geometry, cabin.material, 8);
    cars.frustumCulled = false;
    root.add(cars);
    batch(still, this.paint);
    g.rotation.y = 0.4 * side;
    this.skyCars.push({ s, cars, path, root, g });
  }
  build(g, start) {
    const c = this.c,
      m = this.m,
      rand = rng(start + 545);
    const regions = c.data.sectors;
    for (let j = 0; j < regions.length; j++) {
      const r = regions[j];
      if (r[2] === 'ice') this.cave(g, start, r[0], regions[j + 1][0]);
    }
    if (this.peak) return this.peak.build(g, start);
    for (let s = start; s < start + CHUNK; s += 6) {
      const kind = c.sector(s)[2];
      if (kind === 'bridge') for (let side of [-1, 1]) this.bridge(g, s, side);
      if (kind === 'village' && s % 18 === 0)
        for (let side of [-1, 1]) {
          if (rand() < 0.82) this.hut(g, s, side, 10 + rand() * 4, rand);
          if (rand() < 0.69) this.hut(g, s + 7, side, 22 + rand() * 8, rand);
        }
      if ((kind === 'start' && s === 60) || (kind === 'finish' && Math.abs(s - c.length) < 50 && s % 24 === 0)) {
        this.hut(g, s, -1, 11.9, rand);
        this.hut(g, s + 4, 1, 12, rand);
      }
      // Floodlights at the stadium, and luminous piste stakes on the night run.
      if ((kind === 'finish' || kind === 'start' || kind === 'park') && s % 48 === 0 && s > 0 && s < c.length + 80) {
        for (const side of [-1, 1]) {
          const a = this.edge(s, side, 2.6, 0.14);
          const mast = group(g, a.x, a.y, a.z);
          box(mast, m.navy, 0.29, 10, 0.29, 0, 4.8, 0);
          mast.rotation.y = -side * 0.55;
          box(mast, m.black, 2.9, 1.57, 0.382, 0, 9.37, 0);
          for (let j = 0; j < 8; j++)
            box(mast, m.lightWhite, 0.56, 0.57, 0.261, ((j % 4) - 1.5) * 0.7, 9.04 + Math.floor(j / 4) * 0.7, 0.231);
          mesh(mast, new T.PlaneGeometry(7, 4), this.glow, 0, 9.32, 0.46);
          this.field.line(side * c.width(s), s, side * c.width(s) - 7.3 * c.data.shadeSide, s - 5, 0.33, 0.53);
        }
      } else if (c.zone === 2 && s % 18 === 0 && kind !== 'ice' && kind !== 'bridge')
        for (const side of [-1, 1]) this.beacon(g, this.edge(s, side, 0.33), 3.7);
    }
  }
  update(race) {
    this.peak?.update(race.time);
    for (const { root, cars, path, s, g } of this.skyCars) {
      const dz = s - race.me.s;
      root.visible = dz > -46 && dz < 251;
      if (!root.visible) continue;
      for (let i = 0; i < 8; i++) {
        const n = i % 4,
          sign = i < 4 ? -1 : 1;
        const t = (0.017 * race.time * sign + 0.25 * n + 10 + 0.08 * sign) % 1;
        g.position.copy(path(t, sign));
        g.rotation.z = 0.032 * Math.sin(t * TAU + race.time + n);
        g.updateMatrix();
        cars.setMatrixAt(i, g.matrix);
      }
      cars.instanceMatrix.needsUpdate = true;
    }
  }
}
