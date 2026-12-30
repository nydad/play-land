import * as T from 'three';
import { elevation } from './rooftops.js';
import section from './basin.json' with { type: 'json' };
import { RIDERS } from './race.js';
import { KITS } from './progression.js';
import { clamp, lerp, rng, smooth, TAU } from './course.js';
import {
  ball,
  batch,
  box,
  color,
  geometry,
  grid,
  group,
  matte,
  mesh,
  plain,
  standard,
  sheet,
  tube,
  vec,
} from './gfx.js';

function knit() {
  const tex = sheet(128, 128, (ctx) => {
    ctx.fillStyle = '#a29e9f';
    ctx.fillRect(0, 0, 128, 128);
    ctx.lineCap = 'round';
    for (let j = -1; j < 6; j++)
      for (let i = 0; i < 4; i++) {
        let x = i * 32 + 16,
          y = j * 32;
        for (let sign of [-1, 1]) {
          ctx.strokeStyle = '#a47b83';
          ctx.lineWidth = 16;
          ctx.beginPath();
          ctx.moveTo(x + sign * 10, y - 23);
          ctx.quadraticCurveTo(x + sign * 14, y - 12, x, y + 5);
          ctx.stroke();
          ctx.strokeStyle = '#f7d6d6';
          ctx.lineWidth = 12;
          ctx.stroke();
          ctx.strokeStyle = '#ffefef';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  tex.repeat.set(2.2, 1.9);
  return tex;
}
function feathers(random) {
  const m = sheet(512, 512, (ctx) => {
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, 512, 512);
    for (let n = 0; n < 26000; n++) {
      const x = random() * 512,
        y = random() * 512,
        l = 2 + random() * 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 0.75 + random() * 1.25, y + l * 0.8);
      ctx.lineTo(x + 0.66, y + 1.3 * l);
      ctx.fillStyle = random() < 0.42 ? 'rgba(0,0,0,.18)' : '#ffffffb3';
      ctx.fill();
    }
  });
  m.wrapS = m.wrapT = T.RepeatWrapping;
  return m;
}
// Two-lobed cap, with white cheeks meeting the bib under the beak.
function coatPoint(u, v, head) {
  const a = (u - 0.5) * TAU,
    lat = (v - 0.5) * Math.PI;
  const height = Math.sin(lat),
    f = Math.cos(lat),
    c = Math.cos(a);
  const w = head ? 0.515 + 0.015 * (1 - height) : 0.518 - 0.113 * height;
  const d = head ? 0.487 : 0.473 - 0.085 * height;
  const border = head ? -0.17 + 0.31 * c + 0.045 * Math.cos(2 * a) : 0.29 + 0.12 * height;
  return [Math.sin(a) * w * f, height * (head ? 0.505 : 0.558), -d * f * c, head ? height < border : c > border];
}
function coat(root, materials, y, z, head, hi, random) {
  const g = grid(hi ? 68 : 24, hi ? 42 : 14, (u, v) => coatPoint(u, v, head).slice(0, 3), true);
  const rgb = new Float32Array(g.attributes.position.count * 3);
  const black = color('#101b2a'),
    white = color('#fffaf0');
  for (let i = 0; i < rgb.length / 3; i++) {
    const ok = coatPoint(g.attributes.uv.getX(i), g.attributes.uv.getY(i), head)[3];
    (ok ? white : black).toArray(rgb, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(rgb, 3));
  const skin = mesh(root, g, materials.coat, 0, y, z);
  if (!hi) return skin;
  // Short individual tufts break up the silhouette and catch the rim light.
  const points = [],
    colors = [],
    norms = [],
    p = vec(),
    l = vec(),
    t = vec(),
    d = vec();
  for (let i = 0; i < (head ? 13300 : 11700); i++) {
    const u = random(),
      v = Math.acos(1 - 2 * random()) / Math.PI;
    const q = coatPoint(u, v, head);
    p.set(q[0], q[1], q[2]);
    d.copy(p).normalize();
    l.set(d.z, 0, -d.x).normalize();
    t.crossVectors(d, l).normalize();
    const len = (0.007 + 0.014 * random()) * (head ? 1 : 0.85);
    const tuft = vec()
      .copy(p)
      .addScaledVector(d, len)
      .addScaledVector(t, (v > 0.62 ? 1 : -1) * len * 0.78)
      .addScaledVector(l, (random() - 0.5) * 0.01);
    const c = q[3] ? white : black;
    const rootShade = head ? 0.67 + 0.33 * smooth((v - 0.06) / 0.26) : 0.62 + 0.38 * smooth((0.87 - v) / 0.27);
    const brightness = (q[3] ? 0.78 + random() * 0.22 : 1 + random() * 0.64) * rootShade;
    for (let k = 0; k < 3; k++) {
      if (k === 2) points.push(tuft.x, tuft.y, tuft.z);
      else {
        const step = k === 0 ? -0.004 : 0.004;
        points.push(p.x + step * l.x, p.y, p.z + step * l.z);
      }
      colors.push(c.r * brightness, c.g * brightness, c.b * brightness);
      norms.push(d.x, d.y, d.z);
    }
  }
  const strands = new T.BufferGeometry();
  for (const [name, arr] of [
    ['position', points],
    ['normal', norms],
    ['color', colors],
  ])
    strands.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
  const fringe = mesh(root, strands, materials.fibers, 0, y, z);
  fringe.userData.fringe = true;
  return skin;
}
function makeVisor(g, mat, hi, sky) {
  // Cylindrical goggles wrap around the penguin's head. Their mirrored
  // environment rotates as the rider looks through the next bend.
  const strap = grid(hi ? 64 : 26, 3, (u, v) => {
    const a = u * TAU,
      y = (v - 0.5) * 0.169 + 0.035;
    return [Math.sin(a) * 0.554, y, Math.cos(a) * 0.507, u * 10, v];
  });
  mesh(g, strap, mat.band);
  for (let s of [-1, 1]) {
    const mark = group(g);
    mark.rotation.y = s * 1.57;
    for (let n = 0; n < 2; n++) {
      const band = box(mark, mat.trim, 0.046, 0.129, 0.008, 0.552, 0.033, -0.07 + n * 0.083);
      // The rotated group puts the local +Z face on each side.
      band.position.set(-0.046 + n * 0.086, 0.031, 0.556);
      band.rotation.z = -0.32;
    }
  }
  if (hi) {
    // Embossed headband clasp and its two racing slashes.
    box(g, mat.rubber, 0.27, 0.172, 0.027, 0, 0.034, 0.507, 0.023);
    for (let s of [-1, 1]) box(g, mat.trim, 0.045, 0.115, 0.016, s * 0.045, 0.03, 0.528).rotation.z = -0.34;
    for (let a of [0.18, -0.18]) {
      const loop = box(g, mat.edge, 0.034, 0.18, 0.022, Math.sin(a) * 0.55, 0.033, Math.cos(a) * 0.514, 0.008);
      loop.rotation.y = a;
    }
  }
  function lens(u, v, size = 1, off = 0) {
    const t = u * 2 - 1,
      a = t * 1.175 * size;
    const cut = Math.sqrt(clamp(1 - Math.max(0, (Math.abs(t) - 0.77) / 0.231) ** 2));
    const bottom = (-0.163 + 0.105 * Math.exp(-t * t * 54)) * (0.36 + 0.64 * cut);
    const top = (0.196 - 0.033 * t * t) * (0.43 + 0.57 * cut);
    const y = lerp(bottom, top, v) * size;
    const r = 0.611 - 0.09 * (t * t) - 0.688 * y * y + off;
    return [Math.sin(a) * r, 0.013 + y, -Math.cos(a) * (r - 0.008)];
  }
  mesh(
    g,
    grid(hi ? 52 : 20, hi ? 18 : 5, (u, v) => lens(u, v, 1.12, -0.024), true),
    mat.rubber,
  );
  for (const v of [0, 1])
    mesh(
      g,
      grid(hi ? 42 : 14, 2, (u, l) => lens(u, v, 1.07, -l * 0.122), v === 1),
      mat.rubber,
    );
  for (const u of [0, 1])
    mesh(
      g,
      grid(hi ? 18 : 5, 2, (v, l) => lens(u, v, 1.07, -l * 0.09), u === 0),
      mat.rubber,
    );
  if (hi) {
    const outline = [];
    for (let i = 0; i <= 32; i++) outline.push(vec(...lens(i / 32, 1, 1.046)));
    for (let i = 32; i >= 0; i--) outline.push(vec(...lens(i / 32, 0, 1.046)));
    tube(g, mat.rubber, outline, 0.03, 104, 9, true);
  }
  const mirror = new T.ShaderMaterial({
    uniforms: { mountains: { value: sky } },
    vertexShader: `varying vec2 st;varying vec3 look;
   void main(){
    st=uv;vec4 mv=modelViewMatrix*vec4(position,1.);
    look=reflect(normalize(mv.xyz),normalize(normalMatrix*normal));
    gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `uniform sampler2D mountains;varying vec2 st;varying vec3 look;
  void main(){
   // The mirrored coating wraps around the temples. The horizon translates
   // with the reflected view ray rather than with the head's UV coordinates.
   vec2 p=st*2.-1.;
   float q=p.x*p.x;
   vec2 uv=vec2(.116+st.x*.458+look.x*.051,.153+.633*st.y+.056*look.y+.055*q);
   vec3 env=texture2D(mountains,uv).rgb;
   float l=dot(env,vec3(.299,.587,.114));
   float k=clamp((l-.286)*1.47,0.,1.);
   vec3 col=mix(vec3(.155,.024,.028),vec3(1.,.425,.006),k);
   col+=vec3(.88,.51,.21)*k*k*k;
   col*=mix(vec3(.52,.19,.41),vec3(1.12,1.17,1.05),smoothstep(.0,.44,st.y));
   float shine=smoothstep(.48,.86,st.y);
   col+=vec3(.68,.21,.012)*(shine*(1.-k)+.09);
   col+=vec3(.28,.21,.053)*(1.-q)*(.47+.53*st.y);
   // Two narrow reflected softboxes and a high white sun glint.
   float strip=st.x+st.y*.21;
   col+=vec3(.42,.275,.15)*smoothstep(.9,1.,st.y);
   col+=vec3(.57,.46,.29)*(1.-smoothstep(.005,.014,abs(strip-.266)))*smoothstep(.23,.92,st.y);
   col+=vec3(.39,.29,.26)*(1.-smoothstep(.001,.011,abs(strip-.293)))*smoothstep(.36,.94,st.y);
   vec2 sun=(st-vec2(.675-look.x*.056,.783-look.y*.09))*vec2(2.4,1.);
   col+=vec3(1.,.79,.43)*(.026/(dot(sun,sun)+.014));
   float edge=pow(abs(p.y),7.)+pow(abs(p.x),8.);
   col*=1.-min(.63,edge*.54);
   col+=vec3(.62,.38,.2)*(1.-smoothstep(.0,.015,abs(st.y-.029)));
   gl_FragColor=vec4(col,1.);
  }`,
  });
  mesh(
    g,
    grid(hi ? 52 : 20, hi ? 16 : 5, (u, v) => lens(u, v), true),
    mirror,
  );
  // Beak and a soft triangular smiling mouth.
  const beak = group(g, 0, -0.15, -0.48);
  beak.scale.set(1.07, 1, 1.16);
  ball(beak, mat.orange, 0.129, 0.074, 0.132, 0, 0.003, -0.048, hi ? 24 : 10).rotation.x = -0.27;
  ball(beak, mat.orange, 0.109, 0.063, 0.106, 0, -0.109, -0.022, hi ? 22 : 10).rotation.x = 0.45;
  if (hi) {
    ball(beak, mat.rubber, 0.111, 0.061, 0.098, 0, -0.056, -0.067);
    ball(beak, mat.pink, 0.083, 0.027, 0.064, 0, -0.087, -0.109);
    for (let s of [-1, 1]) ball(beak, mat.rubber, 0.009, 0.005, 0.013, s * 0.05, 0.056, -0.106);
  }
}
// This is the evaluated section of the Blender moulding. Keep a continuous
// rolled lip and the recessed seat even when the tessellation is reduced.
function deckTexture(accent) {
  return sheet(1024, 256, (g, w, h) => {
    const paint = '#' + accent.toString(16).padStart(6, '0');
    g.fillStyle = paint;
    g.fillRect(0, 0, w, h);
    const color = g.createLinearGradient(0, 0, 0, h);
    for (const [y, c] of [
      [0, '#4e2100cc'],
      [0.12, '#8e41047c'],
      [0.185, '#fffbde28'],
      [0.21, '#fffece78'],
      [0.26, '#fff7bd10'],
      [0.33, '#97440975'],
      [0.351, '#411c0a88'],
      [0.392, '#ae520326'],
      [0.57, '#ffffff0a'],
      [0.8, '#f4770126'],
      [0.92, '#5d250882'],
      [1, '#230f12ae'],
    ])
      color.addColorStop(y, c);
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0c2041';
    g.fillRect(0, 236, w, 20);
    g.fillStyle = '#0befff';
    g.fillRect(0, 101, w, 13);
    g.fillStyle = '#ccffff';
    g.fillRect(0, 101, w, 2);
    g.fillStyle = '#081c3a';
    for (let i = 0; i <= 4; i++)
      for (let j = 0; j < 2; j++) {
        let center = i * 256 + (j ? 18 : -18);
        g.beginPath();
        g.moveTo(center + 26, 121);
        g.lineTo(center + 54, 121);
        g.lineTo(center - 54, 203);
        g.lineTo(center - 22, 167);
        g.closePath();
        g.fill();
      }
    const rnd = rng(9332);
    for (let i = 0; i < 10500; i++) {
      g.fillStyle = i % 4 ? '#fff9cf4a' : '#84420126';
      g.fillRect(rnd() * w, rnd() * h, 1.1, 0.86);
    }
  });
}

function basin(parent, mat, accent, hi) {
  const rings = hi
    ? section
    : section.filter((_, i) => [0, 4, 6, 10, 13, 15, 18, 19, 21, 23, 25, 27, 30, 33, 36].includes(i));
  const paint = hi
    ? standard(0xffffff, { map: deckTexture(accent), roughness: 0.285, metalness: 0.052 })
    : matte(0xffffff, { map: deckTexture(accent) });
  paint.map.anisotropy = 4;
  const geo = grid(hi ? 64 : 26, rings.length - 1, (u, v) => {
    const [rad, y, t] = rings[Math.round(v * (rings.length - 1))];
    const a = u * TAU + Math.PI;
    return [Math.sin(a) * rad * 0.001, y * 0.001, Math.cos(a) * rad * 0.001, u, 1 - t / 256];
  });
  // Average the two sides of the UV seam before applying the clearcoat.
  const normals = geo.getAttribute('normal'),
    n = hi ? 64 : 26,
    temp = vec();
  for (let i = 0; i < normals.count; i += n + 1) {
    temp
      .fromBufferAttribute(normals, i)
      .add(vec().fromBufferAttribute(normals, i + n))
      .normalize();
    normals.setXYZ(i, temp.x, temp.y, temp.z);
    normals.setXYZ(i + n, temp.x, temp.y, temp.z);
  }
  mesh(parent, geo, paint);
  const feet = group(parent);
  const orange = hi ? standard(0xff7500, { roughness: 0.48, emissive: 0x371100 }) : mat.orange;
  for (let s of [-1, 1]) {
    const foot = group(feet, s * 0.29, 0.62, -0.52);
    foot.rotation.set(0.42, -0.22 * s, -0.15 * s);
    ball(foot, mat.rubber, 0.164, 0.185, 0.214, 0, -0.089, 0.12, hi ? 18 : 10);
    ball(foot, orange, 0.157, 0.179, 0.065, 0, 0.026, -0.041, hi ? 20 : 12);
    for (let toe = -1; toe <= 1; toe++) {
      ball(foot, orange, 0.064, 0.095, 0.046, toe * 0.093, 0.162 - 0.032 * Math.abs(toe), -0.052, hi ? 13 : 8);
    }
  }
  batch(feet);
  return paint;
}

function flipper(side, mat, hi) {
  const g = grid(
    hi ? 24 : 10,
    hi ? 22 : 10,
    (u, v) => {
      const w = Math.sin(Math.pow(v, 0.76) * Math.PI) ** 0.48 * (1.03 - 0.27 * v);
      const a = u * TAU;
      return [
        side * (v * 0.85 - 0.15),
        w * Math.sin(a) * 0.124 - 0.26 * v * v + 0.065 * v,
        w * Math.cos(a) * 0.22 - 0.14 * v,
      ];
    },
    side === 1,
  );
  const rgb = [];
  for (let i = 0; i < g.attributes.position.count; i++) {
    const a = g.attributes.uv.getX(i) * TAU;
    const white = Math.cos(a) < -0.32;
    rgb.push(...color(white ? 0xf8f7ec : 0x101a28).toArray());
  }
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  return g;
}
function loop(root, mat, height, r, thickness, rounds, hi) {
  const g = grid(hi ? 58 : 24, hi ? 14 : 7, (u, v) => {
    const a = u * TAU,
      b = v * TAU;
    const width = r + thickness * Math.cos(b);
    return [
      Math.sin(a) * width,
      height + thickness * Math.sin(b) + 0.033 * Math.sin(a + rounds),
      Math.cos(a) * width * 0.94,
      u * 6,
      v * 1.35,
    ];
  });
  mesh(root, g, mat);
}
class Tail {
  constructor(root, mat, second, hi) {
    this.second = second;
    this.n = hi ? 26 : 11;
    const g = grid(3, this.n, (u, v) => [u, v, 0, u * 0.44, v * 2.4]);
    this.obj = mesh(root, g, mat);
    this.obj.frustumCulled = false;
  }
  animate(t, speed, p) {
    const second = this.second ? 1 : 0;
    const g = this.obj.geometry,
      attr = g.attributes.position;
    const force = clamp(speed / 34 + 0.32),
      len = second ? 1.08 : 1.51;
    const rise = p.air ? Math.sin((p.air / p.hang) * Math.PI) * 0.34 : 0;
    const wave = t * (7 + speed * 0.22) + second * 0.73 + p.id * 0.83;
    for (let i = 0; i <= this.n; i++) {
      const v = i / this.n,
        l = len * v;
      const alpha = wave - v * 9;
      const x = -0.21 - l * (0.49 + 0.1 * second) + v * 0.15 * Math.sin(alpha * 0.72 + 1.5) - p.carve * v * v * 0.58;
      const y =
        0.028 -
        l * (0.94 - force * 0.93) +
        v * (0.088 * Math.sin(alpha) + 0.094 * Math.cos(wave * 0.48 - v * 7) + rise) +
        0.04 * second;
      const z = 0.345 + l * (0.16 + force * 0.73);
      const rot = 0.94 + Math.sin(alpha * 0.72 + 1) * 0.38 + second * 0.61 + p.carve * 0.65;
      for (let j = 0; j < 4; j++) {
        const d = (j / 3 - 0.5) * (0.21 - 0.018 * second);
        attr.setXYZ(
          i * 4 + j,
          x + d * Math.cos(rot),
          y + Math.sin(rot) * d + 0.014 * (j === 1 || j === 2 ? 1 : -0.4),
          z + Math.cos(rot) * d * 0.29,
        );
      }
    }
    attr.needsUpdate = true;
    g.computeVertexNormals();
  }
}
export class RiderModel {
  constructor(parent, id, sky, lightweight = false) {
    const hi = id === 0,
      detail = hi && !lightweight,
      random = rng(67721);
    this.id = id;
    const outfit = RIDERS[id];
    this.root = group(parent);
    this.trick = group(this.root, 0, 0.92, 0);
    this.board = group(this.trick, 0, -0.92, 0);
    this.body = group(this.board, 0, 0.885, 0);
    this.head = group(this.body, 0, 0.677, -0.041);
    this.neck = group(this.body, 0, 0.358, -0.034);
    const mat = {
      rubber: hi ? standard(0x101623, { metalness: 0.19, roughness: 0.41 }) : matte(0x101623),
      band: hi ? standard(0x1a202d, { roughness: 0.88 }) : matte(0x171924),
      edge: hi ? standard(0x677389, { roughness: 0.29, metalness: 0.57 }) : matte(0x42546b),
      boot: hi ? standard(0x273447) : matte(0x273447),
      trim: hi ? plain(0xffffff) : matte(0xffffff),
      paint: hi ? null : matte(0xffffff, { vertexColors: true }),
      coat: hi
        ? standard(0xffffff, { vertexColors: true, map: feathers(random), roughness: 0.81 })
        : matte(0xffffff, { vertexColors: true }),
      fibers: detail ? matte(0xffffff, { vertexColors: true, side: T.DoubleSide }) : null,
      orange: matte(0xff9705),
      pink: matte(0xff3a39),
      yellow: matte(outfit.accent),
      aqua: matte(0x00d7f5),
      scarf: hi
        ? standard(outfit.scarf, { map: knit(), side: T.DoubleSide, emissive: 0x290007, roughness: 0.93 })
        : matte(outfit.scarf, { side: T.DoubleSide }),
    };
    const torso = group(this.body);
    coat(torso, mat, 0, 0, false, detail, random);
    coat(this.head, mat, 0, 0, true, detail, random);
    makeVisor(this.head, mat, hi, sky);
    batch(this.head, mat.paint);
    this.arms = [];
    for (let side of [-1, 1]) {
      const f = mesh(this.body, flipper(side, mat, hi), mat.coat, 0.387 * side, 0.186, 0.032);
      this.arms.push(f);
    }
    loop(this.neck, mat.scarf, -0.025, 0.429, 0.105, 0, hi);
    if (hi) loop(this.neck, mat.scarf, 0.055, 0.407, 0.096, 1.5, hi);
    ball(this.neck, mat.scarf, 0.15, 0.149, 0.133, -0.226, 0.02, 0.342);
    batch(this.neck);
    this.tails = [new Tail(this.neck, mat.scarf, false, hi)];
    if (hi) this.tails.push(new Tail(this.neck, mat.scarf, true, hi));
    this.deck = basin(this.board, mat, outfit.accent, hi);
    this.materials = mat;
    this.kit = 0;
    this.root.scale.setScalar(hi ? 1 : 0.94);
    if (hi) {
      this.fringe = [];
      this.root.traverse((o) => {
        if (o.userData.fringe) this.fringe.push(o.geometry);
      });
      mat.coat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float rim=pow(1.-max(.0,dot(normalize(vViewPosition),normal)),2.7);
        outgoingLight+=vec3(.092,.155,.238)*rim;
        #include <opaque_fragment>`,
        );
      };
    }
    if (!hi) {
      // A pursuer between the chase camera and the rider is faded by the
      // same screen-space mask on every opaque part. A single depth-tested
      // pass avoids seeing through multiple layers of a transparent mesh.
      const coverage = (this.coverage = { value: 1 });
      this.root.traverse((part) => {
        if (!part.isMesh) return;
        if (part.material.isShaderMaterial) {
          part.material.uniforms.coverage = coverage;
          part.material.fragmentShader =
            'uniform float coverage;\n' +
            part.material.fragmentShader.replace(
              'void main(){',
              'void main(){ if(coverage<1. && coverage<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;',
            );
          return;
        }
        part.material.onBeforeCompile = (shader) => {
          shader.uniforms.coverage = coverage;
          shader.fragmentShader =
            'uniform float coverage;\n' +
            shader.fragmentShader.replace(
              '#include <clipping_planes_fragment>',
              '#include <clipping_planes_fragment>\nif (coverage<1. && coverage<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;',
            );
        };
      });
    }
  }
  equip(kit) {
    if (this.id || kit === this.kit) return;
    const outfit = KITS[kit];
    const mat = this.materials;
    mat.scarf.color.setHex(outfit.scarf);
    mat.scarf.emissive.copy(mat.scarf.color).multiplyScalar(0.083);
    mat.aqua.color.setHex(outfit.trim);
    mat.yellow.color.setHex(outfit.board);
    this.deck.map.dispose();
    this.deck.map = deckTexture(outfit.board);
    this.deck.map.anisotropy = 4;
    this.kit = kit;
  }
  setDetail(fraction) {
    for (const geo of this.fringe || []) {
      geo.setDrawRange(0, 3 * Math.ceil((geo.attributes.position.count * fraction) / 3));
    }
  }
  update(c, p, t, me, angle = 0) {
    let s = p.s;
    if (this.id && me !== p) {
      const d = (s - me.s) * (angle === 1 ? -1 : 1),
        x = Math.abs(p.x - me.x);
      const behind = angle === 2 ? smooth((d + 16) / 3) : smooth((d + 3.33) / 0.84);
      const close = Math.max(smooth((x - 0.74) / 1.15), smooth((d + 0.81) / 1.3));
      this.coverage.value = behind * (0.068 + 0.932 * close);
      if (this.coverage.value < 0.01 || d > 160) {
        this.root.visible = false;
        return;
      }
    }
    this.root.visible = true;
    const root = this.root;
    // Sample only this plane. Across the eave the road may be six
    // metres lower, so measuring a plain difference there would snap
    // the rider nose-down just before launching from a roof.
    const dx = c ? c.dx(s) : 0,
      roof = (p.deck || p.ghost) && !p.air ? c.roof(s) : null;
    let bank = c ? c.bank(s) : 0,
      slope = c ? c.dy(s) : 0;
    if (roof && p.x >= roof.lo && p.x <= roof.hi) {
      const a = Math.max(s - 0.55, roof.a),
        b = Math.min(s + 0.55, roof.b);
      const l = Math.max(p.x - 0.73, roof.lo),
        r = Math.min(p.x + 0.73, roof.hi);
      slope += (elevation(roof, b, p.x) - elevation(roof, a, p.x)) / (b - a);
      bank += (elevation(roof, s, r) - elevation(roof, s, l)) / (r - l);
    }
    if (!c) root.position.set(p.x, p.y + 0.012, p.z);
    else root.position.set(c.center(s) + p.x, c.y(s, p.x) + (p.deck || 0) + p.y + p.onRamp + 0.012, -s);
    const joy = p.winner ? smooth((t - p.finish - 0.13) / 0.67) : 0;
    const fly = p.air ? Math.sin(Math.PI * clamp(p.air / p.hang)) : 0;
    const knock = (p.bump || 0) * (p.bumpSide || 1);
    const lean = p.carve,
      move = clamp(p.v / 33),
      bob = Math.sin(t * 5 + this.id * 0.3);
    const yaw = -Math.atan(dx);
    let aim =
      -0.32 * lean +
      knock * 0.27 +
      (this.id ? 0.25 * Math.sin(4.75 * this.id + t * 1.17) : 0) +
      0.043 * Math.sin(4 * t) * move;
    let pitch = Math.atan(slope / Math.hypot(1, dx)) + Math.min(0.24, p.onRamp * 0.22) + p.vy * 0.022;
    if (!c)
      root.rotation.set(
        p.pitch + clamp(p.vy * 0.016, -0.27, 0.28),
        -p.yaw,
        p.roll - lean * 0.085 + knock * 0.15,
        'YXZ',
      );
    else root.rotation.set(pitch, yaw, Math.atan(bank) - lean * 0.094 + knock * 0.26, 'YXZ');
    this.trick.rotation.set(p.trick === 2 ? p.tilt : 0, p.spin, p.trick === 3 ? p.tilt : fly * 0.2, 'YXZ');
    this.board.rotation.set(0.018 * move, aim + 0.22 * fly, -lean * 0.061, 'YXZ');
    const crouch = move * 0.079 + p.boostEase * 0.041 + p.land * 0.137 + fly * 0.085 - joy * 0.065;
    this.body.position.y = 0.891 - crouch + 0.016 * bob;
    this.body.position.x = 0.079 * lean - knock * 0.085;
    this.body.position.z = 0.074 - 0.048 * move;
    this.body.rotation.set(
      0.056 - 0.209 * move - 0.12 * p.boostEase,
      -aim * 0.25 + 0.05 * bob - 0.14 * lean + knock * 0.27,
      -lean * 0.35 + 0.088 * fly - knock * 0.16,
      'ZXY',
    );
    this.head.rotation.set(
      0.092 + 0.036 * Math.cos(t * 5.3) + 0.06 * move,
      0.126 * Math.sin(t * 2.5) - 0.28 * lean + 0.51 * fly + knock * 0.55,
      0.07 * lean + 0.04 * bob,
      'YXZ',
    );
    this.neck.rotation.y = -this.body.rotation.y - aim;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      this.arms[k].rotation.set(
        -0.16 - 0.3 * lean * side,
        0.08 + side * move * 0.12,
        side *
          (0.48 +
            0.11 * Math.sin(t * 6 + side) +
            0.62 * fly -
            0.26 * p.boostEase -
            0.15 * move +
            joy * (1.25 + 0.14 * Math.cos(t * 15))) +
          lean * 0.59,
      );
    }
    for (const tail of this.tails) tail.animate(t, p.v, p);
  }
}
