import * as T from 'three';
import { clamp, lerp, rng, TAU } from './course.js';
import { mesh, geometry, rgb, texture } from './gfx.js';
import { fieldHeight, fogGLSL, fogUniforms, CHUNK } from './terrain.js';
import { isAsianPeak } from './asian-peaks.js';

// Geometric outcrops, with FBM exposure masks below the snowline.
export function rockShader(course, noise, sky = null) {
  const p = course.data;
  return new T.ShaderMaterial({
    uniforms: {
      flake: { value: noise },
      ...fogUniforms(course, sky),
      dir: { value: p.shadeSide },
      snow: { value: rgb(p.snow) },
      shade: { value: rgb(p.shade) },
      stone: { value: rgb(['#434e62', '#715365', '#28436f'][course.zone]) },
    },
    vertexShader: `varying vec3 local,n;varying vec2 attr;varying float dist;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);dist=-mv.z;
 local=position;n=normal;attr=uv;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 snow,stone,shade;uniform sampler2D flake;uniform float dir;
 varying vec3 local,n;varying vec2 attr;varying float dist;
 ${fogGLSL}
 void main(){
   vec3 N=normalize(n);
   float d=dot(N,normalize(vec3(.92*dir,1.14,-.57)));
   vec2 st=vec2(local.x+local.z*.56,local.y+.31*local.x-.26*local.z);
   vec4 grain=texture2D(flake,st*vec2(.16,.35));
   vec4 heavy=texture2D(flake,st*vec2(.047,.095));
   vec4 fine=texture2D(flake,st*.79);
   float l=mix(heavy.r,grain.r,.48)+.29*(fine.a-.5);
   float ledge=clamp(attr.x*.74+N.y*.87+(l-.5)*.77,0.,1.);
   float cap=smoothstep(.66,.739,ledge);
   float light=clamp(.69*d+.25+.11*l,0.,1.);
   vec3 ice=mix(shade*.92,snow,light)+.108*(l-.5);
   vec3 base=stone*(.64+.68*light+.61*(l-.34)+.34*(grain.a-.5))+(heavy.r*.053);
   float cracks=1.-smoothstep(.006,.045,abs(heavy.r-.34));
   base*=1.-cracks*.31;
   vec3 col=mix(base,ice,cap);
   col*=clamp(.76+attr.x*.37+.12*(attr.y-.5),.68,1.16);
   gl_FragColor=vec4(fogged(col,dist,local-cameraPosition),1.);
 }`,
  });
}
export function addRock(out, x, y, z, w, h, d, rnd, detail = 1) {
  const n = detail ? 13 : 8,
    tilt = (rnd() - 0.5) * 0.29,
    slant = (rnd() - 0.5) * 0.19;
  const start = rnd() * TAU;
  const pts = Array.from({ length: n }, () => [0.83 + rnd() * 0.32, rnd() * 0.16, rnd() * 0.3]);
  const rings = detail
    ? [
        [0, 0.72],
        [0.19, 1.11],
        [0.42, 1.01],
        [0.63, 0.98],
        [0.77, 0.88],
        [0.89, 0.75],
        [1, 0.55],
        [1.055, 0.12],
      ]
    : [
        [0, 0.78],
        [0.5, 1.08],
        [0.84, 0.85],
        [1, 0.62],
        [1.06, 0.06],
      ];
  const offset = out.pos.length / 3,
    tone = rnd();
  for (let k = 0; k < rings.length; k++)
    for (let i = 0; i < n; i++) {
      const [height, rad] = rings[k],
        a = (i * TAU) / n + start;
      const b = rad * (pts[i][0] + (rnd() - 0.5) * 0.17),
        up = height + (pts[i][1] - 0.08) * rad + (rnd() - 0.5) * 0.072;
      out.pos.push(
        x + w * (Math.cos(a) * b + tilt * up),
        y + h * (up - 0.127 + Math.cos(a) * slant * rad),
        z + d * Math.sin(a) * b,
      );
      out.uv.push(up, tone);
      let l = offset + k * n + i,
        r = offset + k * n + ((i + 1) % n);
      if (k < rings.length - 1) out.idx.push(l, l + n, r, r, l + n, r + n);
      else if (i > 0 && i < n - 1) out.idx.push(offset + k * n, r, l);
    }
}
export function rockMesh(parent, attr, material) {
  if (attr.pos.length === 0) return;
  const g = geometry(attr.pos, attr.uv, attr.idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  const smoothN = flat.attributes.normal.array;
  for (let k = 0; k < smoothN.length; k++)
    smoothN[k] = lerp(smoothN[k], g.attributes.normal.array[attr.idx[Math.floor(k / 3)] * 3 + (k % 3)], 0.46);
  g.dispose();
  return mesh(parent, flat, material);
}
export const rockData = () => ({ pos: [], uv: [], idx: [] });
export class Backcountry {
  constructor(c, land, trees) {
    this.course = c;
    this.land = land;
    this.rock = rockShader(c, land.noise, land.sky);
    const map = texture(trees, false);
    map.anisotropy = 2;
    this.trees = new T.ShaderMaterial({
      uniforms: {
        grove: { value: map },
        ...fogUniforms(c, land.sky),
        light: { value: rgb(['#fffcf8', '#ffc9be', '#91c1ff'][c.zone]) },
        shade: { value: rgb(c.data.shade) },
      },
      side: T.DoubleSide,
      vertexShader: `attribute vec4 branch;varying vec2 tex;varying float dist;varying float tone;varying vec3 ray;
     void main(){
       vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
       vec3 p=position+vec3(0.,branch.y,0.)+right*branch.x;
       vec4 mv=viewMatrix*vec4(p,1.);dist=-mv.z;
       ray=p-cameraPosition;tex=uv;tone=branch.z*(.77+.28*branch.w);
       gl_Position=projectionMatrix*mv;
     }`,
      fragmentShader: `uniform sampler2D grove;uniform vec3 light,shade;varying vec2 tex;varying float dist;varying float tone;varying vec3 ray;
     ${fogGLSL}
     void main(){
       vec4 img=texture2D(grove,tex); if(img.a<.35)discard;
       vec3 col=img.rgb*mix(light*.89,light*1.095,smoothstep(.23,.89,img.b))*tone;
       col+=shade*vec3(.059,.078,.145);
       gl_FragColor=vec4(fogged(col,dist,ray),1.);
     }`,
    });
  }
  build(parent, start) {
    const c = this.course,
      r = rng(c.data.seed + start * 31),
      field = this.land.field;
    const peak = isAsianPeak(c);
    const himalaya = peak && c.zone === 0;
    const pos = [],
      branch = [],
      uv = [],
      idx = [],
      rocks = rockData();
    const tree = (x, s, h, rand = r) => {
      const n = pos.length / 3,
        i = Math.floor(rand() * 3),
        w = h * (0.232 + rand() * 0.046),
        sign = c.data.shadeSide;
      const y = fieldHeight(c, s, x) - 0.062 * h,
        tone = 0.81 + rand() * 0.25;
      for (let v of [0, 1])
        for (let u of [0, 1]) {
          pos.push(x + c.center(s), y, -s);
          uv.push((i + 0.009 + (sign === 1 ? u : 1 - u) * 0.982) / 3, v);
          branch.push(w * (u * 2 - 1), v * h, tone, v);
        }
      idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
      if (Math.abs(x) < 32) field.tree(x, s, h, w * 2, i);
    };
    for (const side of [-1, 1]) {
      // Isolated spires and small stands of firs provide parallax below
      // the bridges. Reuse the pine and rock draw for the entire section.
      const valley = rng(start * 51 + side * 721 + c.data.seed);
      for (let s = start + 4; s < start + CHUNK; s += 6 + valley() * 6) {
        if (c.drop(s) < 0.62) continue;
        const dx = side * (c.width(s) + 19 + valley() * 23);
        const y = fieldHeight(c, s, dx),
          height = 9 + valley() * 13;
        if (valley() > 0.52) {
          addRock(rocks, c.center(s) + dx, y - 6, -s, 6 + 3 * valley(), height, 8, valley, 0);
        } else {
          const anchor = side * (c.width(s) + 16 + valley() * 18);
          for (let n = 0; n < 3; n++) tree(anchor + valley() * 6 - 3, s + valley() * 8, 5.4 + valley() * 8, valley);
        }
      }
      for (let s = start + r() * 2; s < start + CHUNK; s += 1.9 + r() * 4.35) {
        const region = c.sector(s)[2],
          w = c.width(s);
        if (region === 'bridge' || region === 'ice' || c.drop(s) > 0.43) continue;
        if (region === 'ridge' && side === (c.zone === 1 ? -1 : 1)) continue;
        // Open sightlines past the temple eaves and the launch landmarks.
        if (peak && (region === 'village' || region === 'finish' || region === 'start' || region === 'park')) {
          if (r() < 0.52) tree(side * (w + 28 + r() * 12), s, 7 + r() * 12);
          continue;
        }
        if (himalaya && region !== 'woods' && r() < 0.82) continue;
        let t = region === 'woods' ? 1.12 : region === 'canyon' ? 0.42 : region === 'village' ? 0.7 : 0.82;
        let dx = w + 1.4 + r() * 7;
        if (region === 'start' || region === 'finish' || region === 'park') dx += 2.2;
        if (region === 'village') dx += r() < 0.44 ? 14 : 0;
        if (r() < t) tree(side * dx, s, 6 + r() * 9);
        if (r() < t) tree(side * (w + 9 + r() * 11), s + r() * 2, 8 + r() * 13);
        for (let j = 0; j < (region === 'woods' ? 3 : 2); j++)
          if (r() < t) tree(side * (w + 17 + j * 11 + r() * 9), s + r() * 6, 7 + r() * 14);
      }
      // Jagged high walls in canyons and irregular silhouettes beyond the forest.
      for (let s = start + r() * 4; s < start + CHUNK; s += 5 + r() * 9) {
        const region = c.sector(s)[2],
          w = c.width(s);
        if (
          c.drop(s) > 0.19 ||
          region === 'bridge' ||
          region === 'ice' ||
          (region === 'ridge' && side === (c.zone === 1 ? -1 : 1)) ||
          (peak && (region === 'start' || region === 'finish' || region === 'village' || region === 'park'))
        )
          continue;
        const wall = region === 'canyon' || region === 'ridge';
        if (wall || r() < 0.23) {
          const f = wall ? 1 : 0.87;
          const x = side * (w + (wall ? 7.9 + r() * 12 : 19 + r() * 24)),
            h = f * (14 + r() * 23) * (himalaya && wall ? 1.38 : 1);
          const wid = wall ? 3.8 + r() * 3.7 : 7 + r() * 6;
          addRock(rocks, x + c.center(s), fieldHeight(c, s, x) - h * 0.33, -s, wid, h, 6 + r() * 7, r);
          field.shade(x - side * wid * 0.42, s, wid * 1.9, 11, 0.84);
          if (side === c.data.shadeSide && wall) field.shade(x - side * 14, s - 5, 16, 13, 0.62);
        }
        if (r() < (wall ? 0.88 : 0.67)) {
          const size = 1.25 + r() * 2.3,
            x = side * (w + size + 1.4 + r() * 3);
          addRock(
            rocks,
            c.center(s) + x,
            fieldHeight(c, s, x) - 0.95,
            -s,
            size,
            1.55 + r() * (wall ? 6 : 3.35),
            size * 1.35,
            r,
            0,
          );
          field.shade(x, s, size * 1.85, size * 1.55);
          if (r() < 0.76)
            addRock(
              rocks,
              c.center(s) + x - side * size * 0.92,
              fieldHeight(c, s, x) - 1,
              -s - size * 0.8,
              size * 0.66,
              size,
              size * 0.96,
              r,
              0,
            );
        }
      }
    }
    if (pos.length) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.setAttribute('branch', new T.Float32BufferAttribute(branch, 4));
      geo.computeBoundingSphere();
      geo.boundingSphere.radius += 23;
      mesh(parent, geo, this.trees).renderOrder = 2;
    }
    rockMesh(parent, rocks, this.rock);
  }
}
