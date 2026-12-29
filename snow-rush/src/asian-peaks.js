import * as T from 'three';
import { group, mesh, box, ball, beam, vec, matte, plain, grid, geometry, rgb } from './gfx.js';
import { CHUNK, fieldHeight, fogUniforms, fogGLSL } from './terrain.js';

export const isAsianPeak = (c) => c.data.sky === 'fuji' || c.data.sky === 'himalaya';
const sides = [-1, 1];
const silk = ['#1452bc', '#fff8ed', '#ef3c21', '#129e68', '#ffcf0b'].map(rgb);

// The stitched top edge stays attached to the sagging cable. Two travelling
// waves and a little lift along the hem move the cloth without CPU uploads.
function cloth(c, sky) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...fogUniforms(c, sky), clock: { value: 0 } },
    vertexShader: `uniform float clock;
      attribute vec3 color;
      varying vec3 dye,ray;
      varying vec2 st;
      varying float dist;
      void main(){
        st=uv;
        vec3 p=position;
        float a=p.x*.91+p.z*.46-clock*3.2;
        float billow=.52+.27*sin(a)+.19*sin(2.8*a+uv.y*4.);
        float lift=uv.y*billow;
        p+=vec3(-.28*lift,.32*lift*lift,-.72*lift);
        ray=p-cameraPosition;
        dye=color*(.88+.14*cos(a*1.35+uv.y*4.));
        vec4 eye=viewMatrix*vec4(p,1.);
        dist=-eye.z;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `varying vec3 dye,ray;
      varying vec2 st;
      varying float dist;
      ${fogGLSL}
      void main(){
        vec2 hem=min(st,1.-st);
        float seam=smoothstep(.015,.043,min(hem.x,hem.y));
        float rows=step(.55,fract(st.y*9.))*step(.15,min(hem.x,hem.y));
        float weave=1.-.22*rows*(1.-smoothstep(15.,43.,dist));
        gl_FragColor=vec4(fogged(dye*(.73+.27*seam)*weave,dist,ray),1.);
      }`,
  });
}

// All buildings and rails are opaque parts of the existing chunk batches.
// The fabric adds one draw only in chunks carrying prayer flags.
export class AsianPeaks {
  constructor(scenery, sky) {
    this.scene = scenery;
    this.c = scenery.c;
    this.field = scenery.field;
    this.small = this.field.small;
    this.fuji = this.c.data.sky === 'fuji';
    this.m = {
      ...scenery.m,
      vermilion: matte(0xe63616),
      lacquer: matte(0x8a180d),
      tile: matte(0x162938),
      granite: matte(0x6e7f89),
      ash: matte(0xb5c1c5),
      gilt: matte(0xf8a91b),
      ochre: matte(0xba5e13),
      mortar: matte(0xffe6c3),
      petal: matte(0xffdbed),
      blossom: matte(0xf487af),
      maroon: matte(0x961f20),
      flame: plain(0xffe697),
    };
    this.cloth = this.fuji ? null : cloth(this.c, sky);
  }
  update(time) {
    if (this.cloth) this.cloth.uniforms.clock.value = time;
  }
  site(root, s, side, setback, size = 1) {
    const c = this.c,
      x = side * (c.width(s) + setback);
    const h = group(root, c.center(s) + x, fieldHeight(c, s, x) - 0.14, -s);
    h.rotation.y = -side * (0.51 + 0.135 * Math.cos(s * 0.09));
    h.scale.setScalar(size);
    this.field.shade(x, s, Math.min(9, setback * 0.91) * size, 4.8 * size, 0.73);
    return h;
  }
  // Upturned tiled eaves, including the curved ridge below the snow cap.
  eaves(h, y, w, d, t) {
    const m = this.m;
    for (const a of sides)
      for (const cross of [false, true]) {
        const surface = (u, v) => {
          const x = u * 2 - 1,
            k = 1 - 0.89 * v;
          const lift = t * (v * v * 0.74 + 0.25 * v + 0.29 * x * x * x * x * k * k);
          return cross ? [a * w * k, y + lift, x * d * k] : [x * w * k, y + lift, a * d * k];
        };
        const n = this.small ? 4 : 8;
        mesh(h, grid(n, 3, surface, cross ? a === 1 : a === -1), m.white);
        for (const [offset, height, paint] of [
          [0, 0.21, m.tile],
          [-0.21, 0.13, m.vermilion],
        ]) {
          mesh(
            h,
            grid(
              n,
              1,
              (u, v) => {
                const [x, b, z] = surface(u, 0);
                return [x, b + offset - v * height, z];
              },
              cross ? a === -1 : a === 1,
            ),
            paint,
          );
        }
      }
    box(h, m.tile, w * 1.9, 0.22, d * 1.9, 0, y - 0.27, 0);
    box(h, m.white, w * 0.24, 0.14, d * 0.24, 0, y + t, 0);
  }
  lantern(h, x, y, z) {
    const m = this.m;
    box(h, m.flame, 0.55, 0.77, 0.55, x, y, z);
    for (const a of sides) {
      box(h, m.tile, 0.67, 0.105, 0.67, x, y + a * 0.39, z);
      box(h, m.lacquer, 0.056, 0.77, 0.056, x + a * 0.251, y, z + 0.249);
    }
  }
  toro(h) {
    const m = this.m;
    box(h, m.granite, 1.11, 1.28, 1.11, 0, -0.38, 0);
    box(h, m.ash, 0.74, 0.29, 0.74, 0, 0.35, 0);
    box(h, m.granite, 0.43, 1.44, 0.43, 0, 1.19, 0);
    box(h, m.ash, 1.08, 0.23, 1.08, 0, 1.87, 0);
    this.lantern(h, 0, 2.33, 0);
    beam(h, m.granite, vec(0, 2.74), vec(0, 3.22), 1.04, 4, 0.23).rotation.y = 0.785;
    beam(h, m.white, vec(0, 2.88), vec(0, 3.34), 1.04, 4, 0.24).rotation.y = 0.785;
    ball(h, m.granite, 0.22, 0.27, 0.22, 0, 3.42, 0, 6);
  }
  torii(h) {
    const m = this.m;
    for (const a of sides) {
      const x = a * 3.5;
      beam(h, m.tile, vec(x, -2.3), vec(x, 1.12), 0.52, 8, 0.46);
      beam(h, m.vermilion, vec(x, 1.1), vec(x * 0.95, 7.14), 0.395, 10, 0.34);
      box(h, m.gilt, 0.86, 0.14, 0.86, x, 1.16, 0);
      box(h, m.lacquer, 1.32, 0.29, 1.13, x * 0.95, 7.06, 0);
      this.lantern(h, x * 0.7, 5.14, 0);
    }
    box(h, m.vermilion, 8.9, 0.38, 0.48, 0, 5.76, 0);
    box(h, m.vermilion, 10.55, 0.51, 0.8, 0, 7.25, 0);
    box(h, m.gilt, 1.37, 1.63, 0.48, 0, 6.52, 0.22);
    box(h, m.tile, 1.14, 1.43, 0.5, 0, 6.52, 0.27);
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.67,
        rise = 0.073 * i * i;
      for (const [y, w, d, material] of [
        [7.58, 0.36, 1.09, m.tile],
        [7.86, 0.23, 1.19, m.white],
      ]) {
        box(h, material, 1.78, w, d, x, y + rise, 0).rotation.z = 0.087 * i;
      }
    }
  }
  pagoda(h, floors) {
    const m = this.m;
    box(h, m.granite, 8.48, 4.82, 7.36, 0, -1.09, 0);
    box(h, m.white, 8.68, 0.26, 7.64, 0, 1.34, 0);
    let y = 1.56;
    for (let j = 0; j < floors; j++) {
      const w = 3.72 - j * 0.42,
        d = w * 0.82;
      box(h, m.lacquer, w * 2, 3.18, d * 2, 0, y + 1.43, 0);
      box(h, m.window, w * 1.81, 1.61, 0.115, 0, y + 1.36, d);
      for (const a of sides) box(h, m.window, 0.115, 1.55, d * 1.66, a * w, y + 1.37, 0);
      for (let k = -3; k <= 3; k++) {
        box(h, k % 3 ? m.plank : m.vermilion, k % 3 ? 0.115 : 0.31, 2.89, 0.31, (k * w) / 3, y + 1.34, d + 0.08);
        if (!this.small) for (const a of sides) box(h, m.wood, 0.24, 2.88, 0.15, w * a, y + 1.34, (d * k) / 3);
      }
      for (const b of [0.55, 1.53, 2.18]) box(h, m.wood, w * 2.08, 0.13, d * 2.06, 0, y + b, 0);
      box(h, m.vermilion, w * 2.36, 0.22, d * 2.34, 0, y - 0.12, 0);
      this.eaves(h, y + 3.06, w + 1.84, d + 1.86, 1.72);
      y += 4.08;
    }
    beam(h, m.gilt, vec(0, y + 0.16), vec(0, y + 4.44), 0.28, 7, 0.043);
    for (let k = 0; k < 5; k++)
      beam(h, m.gilt, vec(0, y + 0.92 + k * 0.53), vec(0, y + 1.21 + k * 0.53), 0.69 - k * 0.083, 8, 0.16);
  }
  stupa(h) {
    const m = this.m;
    for (let j = 0; j < 4; j++) {
      const w = 5.34 - j * 0.59;
      box(h, j ? m.white : m.granite, w, j ? 0.41 : 3.57, w, 0, j ? j * 0.45 : -1.48, 0);
      box(h, m.ash, w + 0.03, 0.079, w + 0.03, 0, j * 0.45 + 0.19, 0);
    }
    beam(h, m.ochre, vec(0, 1.55), vec(0, 1.95), 1.96, 12, 1.81);
    ball(h, m.white, 1.85, 2.12, 1.85, 0, 1.97, 0, this.small ? 10 : 16);
    box(h, m.gilt, 1.96, 1.34, 1.96, 0, 4.34, 0);
    for (const a of sides) {
      ball(h, m.white, 0.39, 0.188, 0.12, a * 0.45, 4.32, 0.99, 7);
      ball(h, m.navy, 0.116, 0.14, 0.13, a * 0.42, 4.3, 1.06, 6);
      box(h, m.tile, 0.69, 0.087, 0.13, a * 0.45, 4.63, 1).rotation.z = 0.21 * a;
    }
    beam(h, m.gilt, vec(0, 4.98), vec(0, 7.76), 1.02, 9, 0.16);
    for (let k = 0; k < 7; k++) beam(h, m.ochre, vec(0, 5 + 0.35 * k), vec(0, 5.11 + 0.35 * k), 1.12 - 0.113 * k, 9);
    beam(h, m.maroon, vec(0, 7.58), vec(0, 7.86), 0.75, 9, 0.19);
    ball(h, m.gilt, 0.24, 0.5, 0.24, 0, 8.16, 0, 7);
  }
  monastery(h) {
    const m = this.m;
    for (let i = 0; i < 3; i++) {
      const w = 11 - 1.82 * i,
        y = i * 3.71;
      box(h, i === 2 ? m.maroon : m.mortar, w, i ? 3.8 : 7, 6 - i, 0, y + (i ? 1.8 : 0.2), 0);
      box(h, m.maroon, w + 0.43, 0.46, 6.5 - i, 0, y + 3.21, 0);
      box(h, m.gilt, w + 0.74, 0.16, 6.66 - i, 0, y + 3.48, 0);
      box(h, m.white, w + 0.79, 0.28, 6.79 - i, 0, y + 3.68, 0);
      for (let x = -2; x <= 2; x++) {
        box(h, m.tile, 1.05, 1.83, 0.32, x * w * 0.182, y + 1.53, 3 - i * 0.5);
        box(h, m.window, 0.63, 1.21, 0.16, x * w * 0.182, y + 1.58, 3.18 - i * 0.5);
      }
    }
    beam(h, m.gilt, vec(0, 11.36), vec(0, 12.78), 2.51, 4, 0.3).rotation.y = 0.785;
    ball(h, m.gilt, 0.24, 0.45, 0.24, 0, 13.05, 0, 6);
  }
  // The hanging centre clears the tallest jump and the finish gantry.
  flags(g, s) {
    const c = this.c,
      m = this.m;
    const w = c.width(s) + 2.4;
    const lift = c.ramps.some((r) => s > r.s && s < r.s + 75) ? 18.6 : 13.8;
    const attachment = (t) => vec(c.center(s) + t * w, c.base(s) + lift + 2.83 * t * t, -s);
    for (const side of sides) {
      const top = attachment(side);
      beam(g, m.wood, this.scene.edge(s, side, 2.4, -4), top, 0.19, 7, 0.12);
      beam(g, m.gilt, top, top.clone().add(vec(0, 0.98)), 0.3, 6, 0.05);
    }
    const pos = [],
      idx = [],
      uv = [],
      col = [];
    const n = Math.ceil(w * 1.83);
    for (let j = 0; j < n; j++) {
      const a = attachment(-1 + (2 * j) / n),
        b = attachment(-1 + (2 * (j + 1)) / n);
      beam(g, m.plank, a, b, 0.034, 4);
      const k = pos.length / 3;
      for (const v of [0, 0.53, 1])
        for (const u of [0, 1]) {
          const p = a.clone().lerp(b, 0.04 + u * 0.89);
          pos.push(p.x, p.y - v * (1.34 + 0.18 * Math.sin(2.1 * j)), p.z);
          uv.push(u, v);
          const dye = silk[j % 5];
          col.push(dye.r, dye.g, dye.b);
        }
      for (let i = k; i < k + 4; i += 2) idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
    }
    mesh(g, geometry(pos, uv, idx, col), this.cloth);
    this.field.line(-w, s - 6, w, s - 6, 0.65, 0.34);
  }
  bridge(g, s, side) {
    const a = this.scene,
      m = this.m,
      c = this.c;
    const pole = (t, y, offset = 0.41) => a.edge(t, side, offset, y);
    const rail = this.fuji ? m.vermilion : m.wood;
    const p = pole(s, -3);
    beam(g, rail, p, pole(s, 1.64), 0.23, 6);
    for (const h of [-1.1, -0.23, 0.62, 1.35]) {
      beam(g, h === -1.1 ? m.plank : rail, pole(s, h), pole(s + 6, h), h < 0 ? 0.31 : 0.114, 6);
    }
    beam(g, m.white, pole(s, 1.45), pole(s + 6, 1.45), 0.079, 5);
    const section = c.sector(s),
      d = s - section[0];
    if (this.fuji) {
      const rise = (t) => -1.29 - 10.5 * (2 * t - 1) ** 2;
      const f = (Math.floor(d / 6) % 8) / 8;
      beam(g, m.lacquer, pole(s, rise(f)), pole(s + 6, rise(f + 0.125)), 0.58, 6);
      beam(g, m.vermilion, pole(s, rise(f)), pole(s, -0.55), 0.17, 5);
      beam(g, m.gilt, pole(s, 1.54), pole(s, 1.98), 0.265, 7, 0.064);
      if (s % 12 === 0) {
        const t = pole(s, 2.33);
        this.lantern(group(g, t.x, t.y, t.z), 0, 0, 0);
      }
      if (d % 48 < 6) {
        beam(g, rail, pole(s, -22), pole(s, 0.22), 0.79, 8);
        beam(g, m.tile, pole(s, -4), a.edge(s, -side, 0.41, -4), 0.57, 7);
      }
    } else {
      const cable = (t) => 2.4 + 10.82 * (2 * t - 1) ** 2;
      const f = (Math.floor(d / 6) % 10) / 10;
      beam(g, m.tile, pole(s, cable(f)), pole(s + 6, cable(f + 0.1)), 0.119, 6);
      beam(g, m.plank, pole(s, cable(f)), pole(s, 1.3), 0.062, 5);
      if (d % 60 < 6) {
        beam(g, m.tile, pole(s, -19), pole(s, 13.8), 0.61, 7);
        for (const y of [3, 6, 9, 12]) beam(g, m.maroon, pole(s, y), pole(s, y + 0.74), 0.66, 7);
        beam(g, m.gilt, pole(s, 13.7), pole(s, 15.5), 0.71, 8, 0.06);
      }
    }
  }
  sakura(h) {
    const m = this.m;
    beam(h, m.plank, vec(0, -2), vec(0, 4.4), 0.51, 7, 0.22);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        x = 2.8 * Math.sin(a),
        z = 2.6 * Math.cos(a),
        y = 5.7 + 1.2 * Math.sin(a * 2);
      beam(h, m.plank, vec(0, 2.57), vec(x, y, z), 0.22, 5, 0.11);
      ball(h, i % 2 ? m.petal : m.blossom, 2.11, 1.31, 2.03, x, y, z, 7);
      ball(h, m.petal, 1.77, 1.1, 1.55, x + 0.33, y + 0.76, z, 6);
    }
    ball(h, m.blossom, 2.82, 1.75, 2.81, 0, 7.3, 0, 7);
  }
  build(g, start) {
    const c = this.c,
      end = start + CHUNK;
    for (let s = start; s < end; s += 6) {
      if (s < 0 || s > c.length + 28) continue;
      const kind = c.sector(s)[2];
      if (kind === 'ice') continue;
      if (kind === 'bridge') {
        for (const side of sides) this.bridge(g, s, side);
      } else if (c.drop(s) < 0.15) {
        const side = s % 96 === 0 ? 1 : -1;
        if (this.fuji && s % 18 === 0) {
          for (const sign of sides) this.toro(this.site(g, s, sign, 1.69, 0.9));
        }
        if (s % 48 === 0 && s > 0) {
          if (this.fuji) this.torii(this.site(g, s, side, 7.86, 1.07));
          else this.stupa(this.site(g, s, side, 4.97, 1.07));
        }
        const village = ['village', 'start', 'finish'].includes(kind);
        if (village && s % 36 === 0 && s > 0) {
          const sign = s % 72 === 0 ? -1 : 1;
          const h = this.site(g, s, sign, 16.2, 1.13);
          if (this.fuji) this.pagoda(h, s % 72 === 0 ? 2 : 4);
          else this.monastery(h);
        }
        if (this.fuji && kind === 'park' && s % 12 === 0) {
          this.sakura(this.site(g, s, s % 24 ? 1 : -1, 8.7, 1.23));
        }
      }
      if (
        !this.fuji &&
        (s % 90 === 54 || (kind === 'ridge' && s % 90 === 12)) &&
        !c.gates.some((o) => Math.abs(o.s - s) < 23)
      ) {
        this.flags(g, s);
      }
    }
  }
}
