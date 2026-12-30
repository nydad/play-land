import { samplePanorama } from './village-panorama.js';
import * as T from 'three';
import { rng, clamp, TAU, lerp } from './course.js';
import { sheet } from './gfx.js';
import { cityDetails, waterTank } from './village-architecture-landmarks.js';

const sea = -7;
const shore = (x, z) =>
  Math.min(
    x + 90 + Math.cos(z * 0.19) * 1.82 + Math.sin(z * 0.421) * 1.12,
    z + 96 + Math.cos(x * 0.157) * 1.36 + Math.sin(x * 0.37) * 0.96,
  );

// Only bend terrain outside the playable curb. From the pier it rolls down
// into a shallow beach, while both player physics and houses still use ground().
export function bankHeight(v, x, z) {
  const y = v.ground(x, z);
  if (v.theme !== 2 && v.theme !== 6) return y;
  const f = clamp((5 - shore(x, z)) / 9);
  return lerp(y, sea - 1.8, f * f * (3 - 2 * f));
}

// A whole distant block shares one repeatable canvas. Its windows are
// about 24px across at the closest camera position before mipmapping.
function windows(t, lean) {
  const w = lean ? 256 : 512;
  const r = rng(499 + t);
  const tex = sheet(
    w,
    w,
    (g) => {
      g.scale(w / 512, w / 512);
      const rect = (x, y, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(x, y, w, h);
      };
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const x = i * 64,
            y = j * 64;
          if (t === 5) {
            rect(x, y, 64, 64, '#585774');
            const lit = r() < 0.345;
            const glass = g.createLinearGradient(x, y, x + 18, y + 45);
            glass.addColorStop(0, lit ? '#ff934e' : '#aabcf8');
            glass.addColorStop(1, lit ? (r() < 0.5 ? '#ffc978' : '#ffeac5') : '#343873');
            rect(x + 2, y + 1, 59, 49, glass);
            rect(x + 2, y + 1, 58, 4, '#ecdaff6a');
            rect(x + 33, y + 1, 2, 48, '#423e4baf');
            rect(x, y + 52, 64, 3, '#eaf1ff5e');
            continue;
          }
          rect(x, y, 64, 64, '#f6f0ee');
          for (let k = 0; k < 8; k++) rect(x, y + k * 8, 64, 1, '#72546144');
          rect(x, y, 64, 5, '#492946');
          rect(x, y + 6, 64, 2, '#ab7d6a');
          if (t === 4) {
            for (let i = 0; i < 64; i += 6) {
              rect(x, y + i, 64, 1, '#ffe8d7a6');
              for (let n = i % 12 ? 6 : 0; n < 64; n += 12) rect(x + n, y + i, 1, 6, '#f4ead368');
            }
          }
          if (t === 0 || t === 7) {
            rect(x, y, 5, 64, '#8a4c3c');
            rect(x, y + 46, 64, 5, '#693c36');
            if (t === 7) rect(x, y + 6, 64, 4, '#e0692f');
          }
          const left = x + (t === 0 ? 9 : 17),
            top = y + (t === 0 ? 13 : 9),
            wx = t === 0 ? 46 : 30,
            wy = t === 0 ? 27 : 37;
          rect(left - 3, top - 3, wx + 6, wy + 6, '#7d554f');
          const lit = r() < [0.71, 0.55, 0.18, 0.82, 0.41, 0.44, 0.18, 0.4][t];
          const pane = g.createLinearGradient(0, top, 0, top + wy);
          pane.addColorStop(0, lit ? '#ff9047' : '#433b65');
          pane.addColorStop(1, lit ? (r() < 0.5 ? '#ffe07a' : '#ffbd50') : '#7186ac');
          rect(left, top, wx, wy, pane);
          for (let i = 1; i < (t === 0 ? 4 : 2); i++)
            rect(left + (wx * i) / (t === 0 ? 4 : 2) - 1.5, top, 3, wy, '#452838bd');
          rect(left, top + wy * 0.47, wx, 2, '#673e35');
          rect(left - 5, top + wy + 2, wx + 10, 3, '#e0ecff');
          if (t === 3) {
            rect(left - 4, top - 2, wx + 8, 3, '#fff2dc');
            rect(left - 3, top - 1, 3, wy, '#fff2dc');
            rect(left + wx, top - 1, 3, wy, '#fff2dc');
          }
          if (t !== 0 && t !== 7) {
            rect(left - 5, top + wy + 6, wx + 10, 4, '#362a39');
            for (let h = -2; h < wx + 3; h += 6) rect(left + h, top + wy - 4, 2, 14, '#362a39');
          }
        }
    },
    false,
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.flipY = false;
  return tex;
}

function backdrop(sky, t, lean) {
  const { image, horizon } = sky.material.uniforms;
  return new T.ShaderMaterial({
    uniforms: { image, horizon, rooms: { value: windows(t, lean) } },
    defines: { HARBOR: t === 2 || t === 6 ? 1 : 0, THEME: t },
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec3 detail;
      varying vec3 uvw,light,ray;
      void main(){
        uvw=detail;
        ray=position-cameraPosition;
        light=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D rooms,image;
      uniform float horizon;
      ${samplePanorama}
      varying vec3 uvw,light,ray;
      void main(){
        float depth=length(ray);
        vec3 dir=normalize(ray);
        vec2 uv=skyUv(dir,horizon);
        vec3 backdrop=texture2D(image,clamp(uv,vec2(.003),vec2(.997))).rgb;
        vec3 col=light;
        if(uvw.z>.5&&uvw.z<1.5){
          vec3 wall=texture2D(rooms,uvw.xy).rgb;
          float lit=smoothstep(.67,.94,wall.r)*smoothstep(.25,.55,wall.r-wall.b);
          col=wall*mix(light,vec3(1.12,1.07,1.),lit);
        }
        // Keep the far settlement in front of the mountain range and
        // tint it at long range with the color of the actual horizon.
        float haze=smoothstep(12.,206.,depth)*.69;
        // Mip bias preserves sunset colors without projecting a landmark
        // through the walls.
        vec3 air=texture2D(image,vec2(uv.x,horizon-.012),5.).rgb;
        vec3 sky=mix(backdrop,air,.94);
        #if HARBOR
        if(uvw.z>1.5){
          // The last third of the same panorama is open water. Take a
          // world-anchored sample for the cove and fade to the ocean sky.
          vec2 p=ray.xz+cameraPosition.xz;
          float u=.06+.776*abs(mod(.015*p.x+.0007*p.y,2.)-1.);
          float v=.037+.179*abs(mod(.031*p.y+.0013*p.x,2.)-1.);
          #if THEME == 6
            // The south harbor panorama has boats on both sides of the
            // inlet. Sample only the clear channel for shore reflections.
            u=.40+u*.239;
            v=.035+.52*v;
          #endif
          vec3 water=texture2D(image,vec2(u,v)).rgb;
          float d=min(p.x+90.+cos(p.y*.19)*1.82+sin(p.y*.421)*1.12,p.y+96.+cos(p.x*.157)*1.36+sin(p.x*.37)*.96);
          float ripple=.05*sin(p.y*4.+sin(p.x*1.6))+water.b*.3;
          #if THEME == 2
          d=min(d,length(p-vec2(-35.,-124.))-9.55);
          #endif
          float shoal=smoothstep(-14.,.0,d);
          float foam=smoothstep(-2.87,.03,d+ripple*2.7);
          col=mix(water,vec3(.19,.86,.855),shoal*.62)+ripple*.14;
          #if THEME == 2
          col*=1.-.39*(1.-smoothstep(6.,14.,length(p-vec2(-33.,-124.))));
          #endif
          col=mix(col,vec3(.78,.98,1.),foam*.92);
          haze=smoothstep(19.,84.,depth);
          sky=backdrop;
          #if THEME == 6
            // Soft contact and wavering reflections below each harbor ferry.
            vec2 first=p-vec2(-37.,-121.);
            vec2 other=p-vec2(-126.,22.);
            vec2 q=length(first)<length(other) ? mat2(.949,-.315,.315,.949)*first : mat2(.209,-.978,.978,.209)*other;
            q+=.25*vec2(sin(p.y*4.1),cos(p.x*3.4));
            float hull=length(q*vec2(.098,.248));
            float wake=1.-smoothstep(.91,1.53,hull);
            col=mix(col,vec3(.12,.30,.39),wake*.63);
            col+=vec3(.074,.109,.098)*(1.-smoothstep(.05,.23,abs(hull-1.15)));
          #endif
        }
        #endif
        gl_FragColor=vec4(mix(col,sky,haze),1.);
      }
    `,
  });
}

export function distantTown(scene, v, lean, sky, a) {
  const t = v.theme,
    r = rng(1197 + t),
    shoreTown = t === 2 || t === 6;
  const marks = [];
  function quad(corners, paint, light = 1, kind = 0, s = 0, h = 0) {
    const c = new T.Color(paint);
    const ix = a.pos.length / 3;
    for (let j = 0; j < 4; j++) a.v(...corners[j], c, light * (j >= 2 && kind === 1 ? 0.68 : 1));
    a.idx.push(ix, ix + 1, ix + 2, ix, ix + 2, ix + 3);
    if (kind) marks.push([ix, kind, s, h]);
  }

  // Irregular streets on two elevations. Fronts and returns use a
  // different slice of the window fabric, with the same scale per floor.
  const walls = [
    [0x98757b, 0xb17869, 0x846879, 0xbb8881, 0xde9364],
    [0xe9a887, 0xefbd99, 0xefb8a4, 0xda8382, 0xc48993],
    [0x63adbc, 0xf5bc8a, 0xff8d79, 0x9292ba, 0xefcc7d],
    [0xb14e42, 0xab473a, 0x75b0a3, 0xd8856a, 0xe0ae73],
    [0x843730, 0xc25f3d, 0x84483a, 0x9e4633, 0xb36447],
    [0xb6ccfa, 0xe498a9, 0xbac7ef, 0x8a87a1, 0x9cd8ff],
    [0xbc8e84, 0xffae7d, 0xfef0c2, 0x92d9e1, 0xadd1e7],
    [0xdab8a3, 0xf2e5df, 0xffeed9, 0xe7c292, 0xf6e2c2],
  ][t];
  const snow = [0xc7d4ed, 0xffe1dc, 0xe0f5ff, 0xe1d0ff, 0xebedf4, 0xffd3df, 0xe8fdff, 0xf5f8ff][t];
  const ink = [0x4a4763, 0x484062, 0x426a85, 0x20655b, 0x574254, 0x453d67, 0xbd5b36, 0x833227][t];
  for (let i = 0; i < 4; i++) {
    const zside = i > 1;
    const sign = i % 2 ? 1 : -1;
    if (shoreTown && sign < 0) continue;
    for (let row = 0; row < 2; row++) {
      const radial = (zside ? 85 : 76) + 14 + row * 16;
      const reach = (zside ? 98 : 81) + row * 15;
      for (let u = -reach; u < reach;) {
        const w = 4.3 + r() * 3.25,
          d = 3.82 + r() * 1.38;
        const c = u + w,
          distance = (radial + r() * 3.78) * sign;
        u += 2 * w + r() * 1.36;
        const cx = zside ? c : distance,
          cz = zside ? distance : c;
        if (shoreTown && shore(cx, cz) < 6) continue;
        // Leave the center of the avenue open to see the skyline.
        const spread = clamp((Math.abs(c) - 10) / 50);
        let eave = v.ground(cx, cz) + 2.6 + row * 2.34 + r() ** 2 * (t === 0 ? 7.78 : 10.51);
        if (t === 5) eave += 1.6 + r() ** 2 * (row ? 25 : 11) * spread;
        if (t === 7) eave += row * spread * 6.9;
        const base = v.ground(cx, cz) - 9;
        const p = (x, y, z) => [cx + (zside ? x : z * sign), y, cz + (zside ? z * sign : x)];
        const tint = walls[Math.floor(r() * walls.length)];
        const high = eave + (t === 0 ? 2.21 : t === 1 ? 3.35 : t === 5 ? 0.34 : 1.91) + r() * (t === 5 ? 0.17 : 1.4);
        const inset = t === 0 ? 0.21 : t === 1 ? 0.55 : 0.04;
        const k = t === 0 ? 0.126 : t === 1 ? 0.61 : t === 5 ? 0.988 : t === 7 ? 0.65 : 0.27;
        const loop = (a, b, y) => [p(-a, y, -b), p(a, y, -b), p(a, y, b), p(-a, y, b)];
        const top = loop(w, d, eave),
          bottom = loop(w, d, base),
          ridge = loop(w - inset, d * k, high);
        const cornice = loop(w + 0.42, d + 0.42, eave + 0.14);
        const levels = Math.round((eave - base) / 3) / 8;
        for (let j = 0; j < 4; j++) {
          const next = (j + 1) % 4;
          const bays = Math.round(((j % 2 === 0 ? w : d) * 2) / 2.93) / 8;
          if (j !== 2)
            quad([top[j], top[next], bottom[next], bottom[j]], tint, [1, 0.58, 0.41, 0.78][j], 1, bays, levels);
          quad([top[j], top[next], cornice[next], cornice[j]], ink);
          const color = t === 1 || t === 3 || t === 5 || t === 7 || (t === 6 && row) ? ink : snow;
          quad([cornice[j], cornice[next], ridge[next], ridge[j]], color, [0.92, 0.62, 0.54, 0.78][j]);
        }
        quad(ridge, snow);
        if (t === 5) {
          if (r() < 0.245) waterTank(a, cx, high, cz);
          else if (row && r() < 0.44) a.bar([cx, high, cz], [cx, high + 3.4 + r() * 7.4, cz], 0.082, 0x272751);
        } else if (t === 1 || t === 4 || (t !== 6 && r() < 0.42)) {
          const [x, y, z] = p((w - 1.55) * (r() < 0.5 ? -1 : 1), high - 0.94, 0.25);
          a.ring(x, y, z, 0.59, 0.55, 2.43, 0x8d545b, 4);
          a.ring(x, y + 2.38, z, 0.63, 0.57, 0.19, snow, 4);
        }
      }
    }
  }
  if (shoreTown) {
    quad(
      [
        [-240, sea, -240],
        [240, sea, -240],
        [240, sea, 240],
        [-240, sea, 240],
      ],
      0x45d6ff,
      1,
      2,
    );
    harbour(a, quad, r, t);
  }
  cityDetails(v, a, quad, sea);
  // Keep trees, town, rocks and boats in one static draw. The light is
  // baked, so no normal buffer or extra per-view lighting pass is needed.
  const g = new T.BufferGeometry();
  const color = new Uint8Array(a.col.length);
  const pigment = new T.Color();
  for (let i = 0; i < a.col.length; i += 3) {
    pigment.fromArray(a.col, i).convertLinearToSRGB();
    color[i] = clamp(pigment.r) * 255;
    color[i + 1] = clamp(pigment.g) * 255;
    color[i + 2] = clamp(pigment.b) * 255;
  }
  g.setAttribute('position', new T.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('color', new T.BufferAttribute(color, 3, true));
  g.setIndex(a.idx);
  const detail = new Float32Array(a.pos.length);
  for (const [i, kind, s, h] of marks) {
    const u = Math.floor(r() * 8) / 8,
      z = Math.floor(r() * 8) / 8;
    detail.set([u, z, kind, u + s, z, kind, u + s, z + h, kind, u, z + h, kind], i * 3);
  }
  g.setAttribute('detail', new T.BufferAttribute(detail, 3));
  const m = new T.Mesh(g, backdrop(sky, t, lean));
  m.renderOrder = 24;
  scene.add(m);
}

function harbour(a, quad, r, t) {
  const foam = 0xe6faff;
  // Shoals in front of the town and a little channel light.
  for (let i = 0; i < 117; i++) {
    const x = i % 2 ? -94 + 4 * r() : r() * 174 - 84,
      z = i % 2 ? r() * 174 - 84 : -99 + 4 * r();
    const rise = 0.45 + r() ** 2 * 1.43;
    a.ring(x, sea - 0.28, z, rise * 1.4, rise * 0.64, rise, 0x617688, 6, 0.126, i);
    a.ring(x, sea - 0.31 + rise, z, rise * 0.78, 0, 0.35, foam, 6, 0.073, i);
  }
  if (t === 2) {
    const x = -35,
      z = -124;
    a.ring(x, sea - 0.3, z, 9.2, 6.21, 2.3, 0x67728d, 9, 0.64);
    a.ring(x, sea + 1.95, z, 6.54, 1.08, 0.68, foam, 9, 0.14);
    for (let i = 0; i < 18; i++) {
      const angle = (i * TAU) / 18;
      const xx = x + 7.6 * Math.sin(angle),
        zz = z + 7.62 * Math.cos(angle);
      const size = 0.45 + 1.4 * r();
      a.ring(xx, sea - 0.19, zz, size * 1.45, size * 0.86, size, 0x505475, 6, 0.17, i);
      a.ring(xx, sea - 0.2 + size, zz, size * 0.9, 0, 0.38, foam, 6, 0.073, i);
    }
    for (let i = 0; i < 5; i++)
      a.ring(x, sea + 2.5 + i * 2.43, z, 2.26 - 0.19 * i, 2.26 - 0.19 * (i + 1), 2.43, i % 2 ? 0xdc3e41 : foam, 10);
    const head = sea + 14.65;
    a.ring(x, head, z, 1.91, 1.91, 0.54, 0x253653, 10);
    a.ring(x, head + 0.51, z, 1.23, 1.23, 2.22, 0xffc055, 10);
    a.ring(x, head + 2.63, z, 1.8, 0.13, 1.23, 0xbe394a, 10);
    a.bar([x, head + 3.82, z], [x, head + 4.64, z], 0.098, 0x21385b);
    for (let i = 0; i < 6; i++) {
      const theta = (i * TAU) / 6;
      const dx = Math.cos(theta) * 1.24,
        dz = Math.sin(theta) * 1.24;
      a.bar([x + dx, head + 0.55, z + dz], [x + dx, head + 2.69, z + dz], 0.088, 0x23334c);
    }
  }
  for (const [x, z] of [
    [18, -113],
    [74, -127],
    [-74, -109],
    [-117, -44],
    [-127, 12],
    [-110, 45],
  ]) {
    const y = sea + 0.51;
    const angle = (x < -90 ? Math.PI * 0.5 : 0) + (r() - 0.5) * 1.31;
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const at = (u, dy, v = 0) => [x + u * cos - v * sin, y + dy, z + u * sin + v * cos];
    a.bar(at(0, 0), at(0, 7.23), 0.071, 0x564856);
    for (const sign of [-1, 1]) {
      const corner = at(2.65 * sign, 0.57);
      quad([at(0.11 * sign, 0.57), at(0.11 * sign, sign < 0 ? 4.7 : 6.89), corner, corner], sign < 0 ? 0xff7247 : foam);
      quad(
        [
          at(-3, 0.34, sign * 0.67),
          at(3, 0.34, sign * 0.67),
          at(2.45, -0.57, sign * 0.48),
          at(-2.02, -0.57, sign * 0.48),
        ],
        0x17487b,
      );
      quad(
        [at(-3, 0.34, sign * 0.67), at(3, 0.34, sign * 0.67), at(3, 0.21, sign * 0.67), at(-3, 0.21, sign * 0.67)],
        foam,
      );
      const stern = sign < 0 ? -2.02 : 2.45;
      quad(
        [at(sign * 3, 0.34, 0.67), at(sign * 3, 0.34, -0.67), at(stern, -0.57, -0.48), at(stern, -0.57, 0.48)],
        0x1c4662,
      );
      a.bar(at(-3, -0.46, sign * 0.57), at(-9, -0.455, sign * 1.48), 0.051, foam);
    }
    quad([at(-3, 0.34, 0.67), at(3, 0.34, 0.67), at(3, 0.34, -0.67), at(-3, 0.34, -0.67)], 0xceb793);
  }
}
