import * as T from 'three';
import { rng, clamp, smooth, lerp } from './course.js';
import { grid, mesh, rgb, texture } from './gfx.js';

export const CHUNK = 72;

// A periodic noise map packs four octaves of wind-scoured snow, granular
// detail, glints and fine lengthwise ski grooves. Shared with the cliff shader.
let noisePixels;
function createSnowTile(n) {
  const rand = rng(179),
    buf = new Uint8Array(n * n * 4);
  const weights = [0.32, 0.24, 0.16, 0.12, 0.08, 0.05, 0.03];
  const layer = Array.from({ length: 7 }, (_, i) => {
    const k = 4 << i,
      m = k - 1,
      field = Float32Array.from({ length: k * k }, rand);
    return (x, y) => {
      let tx = (x * k) / n,
        ty = (y * k) / n,
        ix = Math.floor(tx),
        iy = Math.floor(ty),
        fx = smooth(tx - ix),
        fy = smooth(ty - iy);
      const bottom = (iy & m) * k,
        top = ((iy + 1) & m) * k;
      return lerp(
        lerp(field[bottom + (ix & m)], field[bottom + ((ix + 1) & m)], fx),
        lerp(field[top + (ix & m)], field[top + ((ix + 1) & m)], fx),
        fy,
      );
    };
  });
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + y * n) * 4;
      let b = 0;
      for (let j = 0; j < 7; j++) b += layer[j](x, y) * weights[j];
      buf[i] = clamp(0.49 + (b - 0.5) * 1.8) * 255;
      buf[i + 1] = rand() * 255;
      buf[i + 2] = Math.pow(rand(), 50) * 255;
      buf[i + 3] = clamp(0.31 * layer[5](x, y) + 0.23 * layer[6](x, y) + 0.29 * layer[4](x, y) + 0.17 * rand()) * 255;
    }
  return buf;
}
// A course owns the GPU texture, while the immutable 1 MiB tile is common
// to all three ranges. Do not rebuild seven octaves on every course change.
export function snowNoise() {
  const n = 512;
  noisePixels ??= createSnowTile(n);
  const tex = new T.DataTexture(noisePixels, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
// The distant fog and the sky sample the same direction, preventing a
// brightly coloured, flat wall along the edge of distant trees and crags.
const atmosphere = `
 uniform sampler2D photo;
 uniform int dusk;
 uniform vec3 zenith;
 uniform int city;
 vec2 horizonUV(vec3 d){
   if(city!=0){
     float ax=atan(d.x,-d.z);
     float u=.5+ax*.235;
     float v=(city==2?.608:(dusk==1?.689:.652))+asin(clamp(d.y,-1.,1.))*.932;
     return vec2(1.-abs(mod(u,2.)-1.),max(.005,v));
   }
   float a=atan(d.x,-d.z);
   float u=.335+a*.307;
   if(dusk==2)u=.485+a*.258;
   if(dusk==1)u=.607+a*.284;
   u=1.-abs(mod(u,2.)-1.);
   float v=.57+1.02*asin(clamp(d.y,-1.,1.));
   if(dusk==2)v+=.095;
   if(dusk==1)v-=.017;
   if(v<.29)v=.29*exp((v-.29)*3.45);
   return vec2(u,v);
 }
`;
function skyUniforms(c, sky) {
  return {
    photo: { value: sky },
    dusk: { value: c.zone },
    city: { value: c.city ? 1 : c.id >= 10 ? 2 : 0 },
    zenith: { value: rgb(['#0663af', '#31295b', '#040e28'][c.zone]) },
  };
}
export function skyBox(scene, sky, c) {
  const geo = new T.SphereGeometry(480, 60, 32);
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { ...skyUniforms(c, sky), seconds: { value: 0 } },
    vertexShader: `varying vec3 ray;void main(){ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float seconds;varying vec3 ray;
   ${atmosphere}
   void main(){
    vec2 uv=horizonUV(normalize(ray));
    vec3 col=texture2D(photo,clamp(uv,vec2(.004),vec2(.996))).rgb;
    if(dusk==2 && city==0){
      float t=seconds*.57;
      float light=sin(uv.x*38.-t)*.084+.077*sin(uv.x*32.+t+uv.y*7.);
      col+=vec3(.017,.87,.64)*light*smoothstep(.27,.75,col.g)*smoothstep(.66,.8,uv.y);
    }
    col=mix(col,zenith,smoothstep(.96,1.28,uv.y));
    gl_FragColor=vec4(col,1.);
   }`,
  });
  const m = mesh(scene, geo, mat);
  m.renderOrder = 80;
  m.frustumCulled = false;
  return m;
}
// Crossfade the profiles of neighboring sections. In particular the deck
// is surrounded by an open valley, then rejoins the tree line gradually.
const rise = {
  start: 0.16,
  woods: 0.23,
  bridge: 0,
  canyon: 0.49,
  ice: 0.29,
  village: 0.1,
  ridge: 0.45,
  park: 0.15,
  finish: 0.17,
};
function terrainMix(c, s, side, d) {
  const a = c.data.sectors;
  const sideView = side === (c.zone === 1 ? -1 : 1);
  const influence = (key) => (key === 'ridge' && sideView ? -0.68 : rise[key]);
  const width = 15 + Math.min(36, d * 0.96);
  let gain = influence(a[0][2]);
  for (let i = 1; i < a.length; i++) {
    if (a[i][0] > s + width) break;
    const value = influence(a[i][2]);
    gain = lerp(gain, value, smooth(0.5 + (s - a[i][0]) / (width * 2)));
  }
  return gain;
}
export function fieldHeight(c, s, x) {
  const w = c.width(s),
    side = x < 0 ? -1 : 1,
    d = Math.abs(x) - w;
  if (d <= 0) return c.y(s, x);
  const base = c.y(s, side * w),
    fade = c.drop(s);
  // The terrain falls away under the span, then rises into two distant
  // ridgelines. A height field joins the approach snow without a hard seam.
  const basin = smooth((d - 11) / 19);
  const ledge =
    6.4 * Math.sin(0.061 * s + side * 1.6 + d * 0.12) +
    4.1 * Math.cos(x * 0.27 + s * 0.155) +
    1.6 * Math.cos(d * 0.69 + s * 0.28) +
    Math.cos(0.92 * s + side * 0.7);
  const valley =
    base -
    0.1 * smooth(d - 0.25) -
    Math.min(32, Math.max(0, d - 1.1) * 3.65) +
    basin * (ledge + smooth((d - 29) / 25) * 16 - 1.1 * Math.max(0, d - 71));
  if (fade >= 1) return valley;
  const bank =
    0.47 + 0.29 * Math.sin(s * 0.14 + side) + 0.26 * Math.sin(s * 0.39 - side * 0.86) + 0.17 * Math.sin(s * 0.88);
  const edge = Math.min(d, 3.4) * 0.28 + smooth(d / 1.61) * bank;
  const barrier = terrainMix(c, s, side, d);
  // Farthest snow is below the panoramic horizon. Avoid vertical sheets
  // when terrain from adjacent sections meets a suspension bridge.
  const height = barrier + 0.16 * Math.sin(0.029 * s + 1.5 * side);
  const hills = height * Math.min(31, d - 1) * smooth((d - 1) / 11) - Math.max(0, d - 32) * 0.39;
  const bumps =
    Math.sin(x * 0.78 + s * 0.38) * 0.36 + Math.sin(s * 0.23 - x * 0.382) * 0.5 + Math.cos(s * 0.17 + x * 0.14) * 1.32;
  const relief = bumps * smooth(d * 0.084) + Math.sin(x * 0.1 + s * 0.05) * Math.min(32, d) * 0.065;
  return lerp(base + edge + hills + relief, valley, fade);
}
// Projected scenery shadows and contact occlusion baked into a course atlas.
// Tiles overlap in distance so both sides of a seam see the same penumbra.
export class ShadowField {
  constructor(c, firs, small) {
    this.course = c;
    this.firs = firs;
    this.small = small;
    this.tw = small ? 242 : 384;
    this.th = small ? 1210 : 1920;
    this.tile = 400;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.tw * 4;
    this.canvas.height = this.th * (c.length > 1350 ? 2 : 1);
    this.g = this.canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    this.g.fillStyle = 'black';
    this.g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.dir = c.data.shadeSide;
  }
  draw(x, s, f) {
    for (let i = 0; i < 8; i++) {
      let off = s - i * this.tile + 34;
      if (off < -42 || off > 510) continue;
      const ctx = this.g;
      ctx.save();
      let a = (i % 4) * this.tw,
        b = Math.floor(i / 4) * this.th;
      ctx.beginPath();
      ctx.rect(a, b, this.tw, this.th);
      ctx.clip();
      ctx.translate(a + this.tw * 0.5, b);
      ctx.scale(this.tw / 76, this.th / 468);
      ctx.translate(x, off);
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'white';
      ctx.globalCompositeOperation = 'lighter';
      f(ctx);
      ctx.restore();
    }
  }
  shade(x, s, w, d, a = 0.8, r = 0) {
    this.draw(x, s, (q) => {
      q.scale(1, 1);
      q.rotate(r);
      q.scale(w, d);
      const g = q.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      g.addColorStop(0.55, 'rgba(255,255,255,' + a * 0.66 + ')');
      g.addColorStop(1, 'transparent');
      q.fillStyle = g;
      q.fillRect(-1, -1, 2, 2);
    });
  }
  line(x, s, x1, s1, w, alpha = 0.8) {
    this.draw(x, s, (q) => {
      q.globalAlpha = alpha;
      q.lineWidth = w;
      q.beginPath();
      q.moveTo(0, 0);
      q.lineTo(x1 - x, s1 - s);
      q.stroke();
    });
  }
  tree(x, s, h, w, t) {
    this.shade(x, s, w * 0.9, h * 0.29, 0.87);
    if (x * this.dir > 0) {
      this.draw(x, s, (q) => {
        const size = this.firs.width / 3;
        q.globalAlpha = 0.91;
        q.transform(0.54, -0.82 * this.dir, (1.41 + this.course.dx(s) * 0.52) * this.dir, 0.65, 0, 0);
        q.drawImage(this.firs, size * t, 0, size, this.firs.height, -w * 0.5, -h, w, h);
      });
    }
  }
  finish() {
    // Silhouettes are stored as opacity, including all snow on each pine bough.
    const canvas = this.canvas;
    const image = this.g.getImageData(0, 0, canvas.width, canvas.height);
    const bytes = new Uint8Array(canvas.width * canvas.height);
    for (let k = 0; k < bytes.length; k++)
      bytes[k] = clamp((image.data[k * 4] * 0.54 + image.data[k * 4 + 2] * 0.56) / 255) * 255;
    // Mobile bakes a one-pixel penumbra once. Its ground pass then uses
    // one bilinear shadow lookup per pixel, even close to the camera.
    if (this.small) {
      const stride = canvas.width,
        temp = new Uint8Array(bytes.length);
      for (let i = 1; i < bytes.length - 1; i++) temp[i] = (bytes[i - 1] + 2 * bytes[i] + bytes[i + 1] + 2) >> 2;
      for (let i = stride; i < bytes.length - stride; i++)
        bytes[i] = (temp[i - stride] + 2 * temp[i] + temp[i + stride] + 2) >> 2;
    }
    const map = new T.DataTexture(bytes, canvas.width, canvas.height, T.RedFormat);
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    canvas.width = 1;
    canvas.height = 1;
    this.g = null;
    return map;
  }
}
export function distortion(c, s, x) {
  const e = Math.max(0, Math.abs(x) - c.width(s));
  return e > 0 ? Math.min(e * 0.18, 1) * 0.262 * Math.sin(x * 4.57 + s * 3.73) : 0;
}
export function fogUniforms(c, sky) {
  return { ...skyUniforms(c, sky), mist: { value: rgb(c.data.fog) }, farZ: { value: 230 } };
}
export const fogGLSL = `${atmosphere}
 uniform vec3 mist;
 uniform float farZ;
 vec3 fogged(vec3 col,float depth,vec3 ray){
   float d=clamp((depth-3.)/farZ,0.,1.);
   vec3 farTint=mist;
   if(d>.43){
     vec2 uv=horizonUV(normalize(ray));
     vec3 distant=textureLod(photo,clamp(uv,vec2(.004),vec2(.996)),2.).rgb;
     farTint=mix(mist,distant,smoothstep(.43,.997,d)*.95);
   }
   return mix(col,farTint,min(1.,.42*d+(.58*d*d*d)));
 }`;
export class Landscape {
  constructor(c, treeImage, noise, reduced, sky) {
    this.sky = sky;
    this.c = c;
    this.noise = noise;
    this.field = new ShadowField(c, treeImage, reduced);
    const data = c.data;
    this.mat = new T.ShaderMaterial({
      defines: reduced ? { BAKED_PENUMBRA: 1 } : {},
      uniforms: {
        ...fogUniforms(c, sky),
        flake: { value: noise },
        shadows: { value: null },
        lit: { value: rgb(data.snow) },
        shade: { value: rgb(data.shade) },
        skyTint: { value: rgb(data.light) },
        dir: { value: data.shadeSide },
        stage: { value: c.zone },
      },
      vertexShader: `varying vec3 coords; varying vec3 nrm; varying vec3 viewDir;varying float dist; attribute float boundary;
      void main(){vec4 world=modelMatrix*vec4(position,1.);vec4 p=viewMatrix*world;coords=vec3(uv,boundary);
      nrm=normal;viewDir=cameraPosition-world.xyz;dist=-p.z;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform sampler2D shadows,flake;
      uniform vec3 lit,shade,skyTint;uniform float dir;uniform int stage;
      varying vec3 coords,nrm,viewDir;varying float dist;
      ${fogGLSL}
      void main(){
       vec2 p=coords.xy;
       float block=clamp(floor(p.y/400.),0.,7.);
       vec2 st=vec2(mod(block,4.)+clamp(.5+p.x/76.,0.,1.),floor(block*.25)+clamp((p.y-block*400.+34.)/468.,.0,1.))*vec2(.25,.5);
       #ifdef BAKED_PENUMBRA
       float shadow=texture2D(shadows,st).r*(1.-smoothstep(29.,37.,abs(p.x)));
       #else
       vec2 off=vec2(0.00086,0.00025);float shadow=(texture2D(shadows,st).r*.36+.16*(texture2D(shadows,st+off).r+texture2D(shadows,st-off).r+texture2D(shadows,st+vec2(off.x,-off.y)).r+texture2D(shadows,st+vec2(-off.x,off.y)).r))*(1.-smoothstep(29.,37.,abs(p.x)));
       #endif
       vec3 N=normalize(nrm);
       vec3 L=normalize(vec3(dir*.96,1.15,-.62));
       vec3 V=normalize(viewDir);
       float d=dot(N,L);
       float edge=smoothstep(-2.1,1.6,coords.z);
       vec4 fine=texture2D(flake,p*.187);
       vec4 groom=texture2D(flake,vec2(p.x*.12,p.y*.021));
       vec4 broad=texture2D(flake,p*.022);
       vec4 b=texture2D(flake,vec2(p.x*.06+p.y*.01,p.y*.047));
       float ripple=(b.r-.5)*.105+(fine.r-.5)*.066+(broad.r-.5)*.141;
       float powder=.28+(edge*.62);
       float ridge=(groom.a-.5)*.158;
       float micro=((fine.g-.5)*.168+(fine.a-.5)*.096)*(.74+.42*edge);
       float tone=(d-.65)*.39+(ripple*powder+ridge*(1.-edge)+micro);
       vec3 snow=mix(lit,shade,clamp(.153+shadow*.9+max(0.,.32-d)*.7+edge*.04-tone*.5,0.,1.));
       snow+=tone*vec3(.81,.77,.63);
       // Fine parallel grooming ridges in the hardpack fade before aliasing.
       float groomX=(p.x+.014*b.r+.063*broad.r)*101.;
       float lines=cos(groomX)*.021*(1.-edge)*(1.-smoothstep(.5,3.1,fwidth(groomX)));
       snow+=lines;
       float glare=pow(max(0.,dot(normalize(V+L),normalize(N+vec3((b.r-.4)*.29,0.,ripple)))),9.);
       float glitter=smoothstep(.19,.32,fine.b)*(.38+.54*glare);
       snow+=(1.-shadow*.87)*(.044*glare*skyTint+glitter);
       // Distinct snow lips and a faint spray-painted course line.
       float edgePaint=1.-smoothstep(.06,.28,abs(coords.z+.58+(fine.r-.5)*.17));
       snow=mix(snow,stage==2?vec3(.03,1.,.94):vec3(.0,.56,.93),edgePaint*(.51+.18*broad.r));
       float plunge=viewDir.y-dist*.166;
       float abyss=smoothstep(8.,41.,plunge)*smoothstep(1.,5.,coords.z);
       vec3 depths=mix(shade*.72,mist,.25+.38*broad.r);
       float stone=smoothstep(.13,.68,1.-N.y+(broad.r-.5)*.4)*smoothstep(3.,14.,coords.z);
       snow=mix(snow,depths*(.45+b.r*.37),stone*.55);
       gl_FragColor=vec4(fogged(mix(snow,depths,abyss*.72),dist,-viewDir),1.);
      }`,
    });
  }
  ground(parent, start) {
    const c = this.c,
      rows = 48,
      sides = [0.68, 1.08, 1.61, 2.3, 3.45, 5.1, 7.4, 10.4, 14.5, 19.8, 27.6, 40, 61, 92, 142];
    const columns = 22 + sides.length * 2,
      bound = [];
    const g = grid(columns, rows, (u, v) => {
      const s = start + v * CHUNK,
        w = c.width(s),
        i = Math.round(u * columns) - sides.length;
      const x = i < 0 ? -(w + sides[-i - 1]) : i > 22 ? w + sides[i - 23] : w * (i / 11 - 1);
      bound.push(Math.abs(x) - w);
      return [c.center(s) + x, fieldHeight(c, s, x) + distortion(c, s, x), -s, x, s];
    });
    g.setAttribute('boundary', new T.Float32BufferAttribute(bound, 1));
    mesh(parent, g, this.mat).renderOrder = 1;
  }
  finish() {
    this.mat.uniforms.shadows.value = this.field.finish();
  }
}
