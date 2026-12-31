import { clusters, batches as assemble } from './clusters.js';
import * as T from 'three';
import { TREE, HOUSE, CRAG } from './settlement.js';
import { W, H } from './fields.js';

const vert = /*glsl*/ `
attribute vec4 anchor;
attribute vec4 shape;
uniform vec3 sun,lit,skyTop,haze;
varying vec2 coords;
varying vec3 shade;
varying vec4 fog;
flat varying float facadeTile;
#ifdef GLASS
 varying vec3 glass;
#endif
void main(){
 float width=shape.x,depth=shape.y;
 float tile=shape.z;
 vec3 local=position;
 vec3 centre=anchor.xyz;
 vec3 view=centre-cameraPosition;
 float d=length(view);
 vec3 p=centre;
 vec3 n=normal;
 float gain=shape.w;
 float detail=1.;
 #ifdef TREES
  // A second axis through the leeward side gives the canopy thickness
  // when passing above the tree line.
  vec3 side=normalize(vec3(-view.z,.001,view.x));
  vec3 forward=cross(side,vec3(0.,1.,0.));
  p+=side*(local.x*width)+vec3(0.,local.y*anchor.w,0.)+forward*local.z*depth;
  p-=forward*anchor.w*(local.y-.5)*min(.48,max(.0,-view.y/max(d,.01))*.56);
  coords=vec2((mod(tile,4.)+.007+.986*uv.x)*.25,1.-(floor(tile*.25)+.007+.986*(1.-uv.y))*.5);
  shade=vec3(.83,.904,.948)*(.62+.67*local.y)*gain;
  shade*=.76+.36*lit;
  detail=1.-smoothstep(1690.,3190.,d);
  #ifdef POLAR
   shade*=vec3(.35,.54,.88);
  #endif
 #elif defined(HOMES)
  float roof=uv.x<-.4?1.:0.;
  float h=anchor.w;
  float rise=mod(tile,1.)*8.;
  tile=floor(tile);
  p.xz+=vec2(local.x*width,local.z*depth);
  p.y+=local.y<1.5?max(0.,local.y)*(h-rise):h;
  if(roof>.1)n=normalize(vec3(sign(n.x)*rise,width,0.));
  float k=max(0.,dot(n,sun));
  shade=(vec3(.48,.52,.635)+lit*(k*.71))*gain;
  float l=fract(centre.x*.246+centre.z*.0017);
  #ifdef GLASS
    // Sky tint and soft neighbouring tower silhouettes in the glazing.
    // Interpolate the incident vector and the facade edge distance.
    glass=vec3((p.y-cameraPosition.y)/max(4.,length(p.xz-cameraPosition.xz)),local.x,local.z);
  #endif
  if(roof>.1){
     vec3 tileRgb=mix(vec3(.802,.28,.109),vec3(.352,.383,.406),step(.48,l));
     shade*=(rise<.1?vec3(.61,.622,.63):tileRgb)*(.76+.36*fract(centre.x*.84));
     coords=vec2(-1.,0.);
  }else{
     coords=uv*vec2(.98,.976)+.01;
     coords.y*=max(1.,floor((h-rise)/12.+.5));
     coords.x*=max(1.,floor((abs(n.x)*depth+abs(n.z)*width)*.13+.5));
  }
  #ifdef POLAR
   shade*=vec3(.38,.64,.93);
  #endif
 #else
  float scale=fract(tile*.154714);
  vec3 form=vec3(width,anchor.w*.5,depth);
  p.y+=form.y;
  p+=form*position;
  p.x+=form.x*(scale-.5)*position.y*.45;
  n=normalize(normal/form);
  float k=max(0.,dot(n,sun));
  #ifdef POLAR
    shade=(vec3(.17,.31,.42)+lit*(k*.78))*gain;
  #else
    shade=(vec3(.44,.515,.66)+lit*(k*.82))*gain*(.78+.31*scale);
  #endif
  coords=vec2(p.x+p.y*.75,p.z+p.y*.54)*.189;
 #endif
 float mist=1.-exp2(-length(p-cameraPosition)*.000385);
 float golden=max(0.,dot(sun,view)/max(1.,d));
 vec3 air=mix(haze*.66+skyTop*.18,haze,clamp(mist*1.25+golden*golden*golden*.69,0.,1.));
 fog=vec4(air,mist*(.94+.06*golden));
 facadeTile=tile;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #ifdef TREES
  if(detail<fract(centre.x*.119+centre.z*.913))gl_Position=vec4(2.,2.,2.,1.);
 #endif
}
`;
const frag = /*glsl*/ `
uniform sampler2D treeMap,townMap,rockMap;
uniform vec3 stone;
varying vec2 coords;
varying vec3 shade;
varying vec4 fog;
flat varying float facadeTile;
#ifdef GLASS
 varying vec3 glass;
#endif
void main(){
 vec3 c=shade;
 #ifdef TREES
   vec4 leaves=texture2D(treeMap,coords);
   float coverage=leaves.a;
   if(coverage<.28)discard;
   c*=leaves.rgb*1.26;
 #elif defined(HOMES)
   if(coords.x>=-.1){
     vec2 cell=vec2(mod(facadeTile,4.),3.-floor(facadeTile/4.));
     vec2 st=cell*.25+.005+.24*fract(coords);
     vec3 facade=textureGrad(townMap,st,dFdx(coords)*.24,dFdy(coords)*.24).rgb;
     c*=mix(facade,vec3(.998,.919,.79),.25);
     #if defined(POLAR) || defined(EVENING)
      c+=vec3(1.,.68,.27)*smoothstep(.76,.94,facade.r)*.41;
     #endif
     #ifdef GLASS
       float edge=1.-min(abs(glass.y),abs(glass.z));
       float city=smoothstep(-.35,.5,glass.x);
       float gold=1.-smoothstep(0.,.23,abs(glass.x-.08));
       vec3 tint=mix(vec3(.12,.17,.29),vec3(.43,.39,.61),city)+vec3(.42,.18,.08)*gold;
       float gain=1.-smoothstep(.38,.87,facade.r);
       float low=1.-smoothstep(.04,.27,fog.w);
       c=mix(c,tint,gain*low*(.12+.29*city));
       c+=vec3(.15,.125,.104)*low*(1.-smoothstep(.0,.022,edge));
       // Continuous aluminium mullions, with subpixel fade in the distance.
       vec2 xy=fract(coords);
       float band=1.-smoothstep(.006,.02,min(xy.y,1.-xy.y));
       c*=1.-.22*band*(1.-smoothstep(.014,.11,fwidth(coords.y)));
     #endif
   }
 #else
   float grain=texture2D(rockMap,coords).g;
   c*=stone*(.197+1.36*grain);
 #endif
 gl_FragColor=vec4(mix(c,fog.rgb,fog.w),1.);
}
`;

function architecture() {
  const pos = [],
    uv = [],
    norm = [],
    indices = [];
  function face(a, b, c, d, n, roof = false) {
    const start = pos.length / 3;
    indices.push(start, start + 1, start + 2);
    if (d) indices.push(start, start + 2, start + 3);
    for (let k = 0; k < (d ? 4 : 3); k++) {
      pos.push(...[a, b, c, d][k]);
      norm.push(...n);
      uv.push(roof ? -1 : k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0);
    }
  }
  const a = [-1, 0, 1],
    b = [1, 0, 1],
    c = [1, 0, -1],
    d = [-1, 0, -1];
  const e = [-1, 1, 1],
    f = [1, 1, 1],
    g = [1, 1, -1],
    h = [-1, 1, -1],
    i = [0, 2, 1],
    j = [0, 2, -1];
  face(a, b, f, e, [0, 0, 1]);
  face(b, c, g, f, [1, 0, 0]);
  face(c, d, h, g, [0, 0, -1]);
  face(d, a, e, h, [-1, 0, 0]);
  face(e, f, i, null, [0, 0, 1]);
  face(g, h, j, null, [0, 0, -1]);
  face(e, i, j, h, [-0.497, 0.867, 0], true);
  face(i, f, g, j, [0.497, 0.867, 0], true);
  const geom = new T.BufferGeometry();
  geom.setIndex(indices);
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geom.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return geom;
}
// Share only bit-identical positions and flat normals. Three's twelve
// pentagons have small Float32 differences among coplanar triangles.
// Keep the original per-triangle shading, even at close range.
function outcrop() {
  const { position, normal } = new T.DodecahedronGeometry(1, 0).attributes;
  const pos = [],
    norm = [],
    indices = [];
  const ids = new Map();
  // Integer views preserve signed zero in the key.
  const pBits = new Uint32Array(position.array.buffer);
  const nBits = new Uint32Array(normal.array.buffer);
  for (let i = 0; i < position.count; i++) {
    const p = position.array.subarray(i * 3, i * 3 + 3);
    const n = normal.array.subarray(i * 3, i * 3 + 3);
    const key = pBits.subarray(3 * i, 3 * i + 3).join(',') + ',' + nBits.subarray(3 * i, 3 * i + 3).join(',');
    if (!ids.has(key)) {
      ids.set(key, ids.size);
      pos.push(...p);
      norm.push(...n);
    }
    indices.push(ids.get(key));
  }
  const geom = new T.BufferGeometry();
  geom.setIndex(indices);
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geom.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  return geom;
}
function leaf() {
  const geom = new T.PlaneGeometry(2, 1);
  geom.translate(0, 0.5, 0);
  return geom;
}
const shaders = ['TREES', 'HOMES', 'BOULDERS'];
export function detail(data, fx, ridge) {
  const batches = [],
    callbacks = [];
  const mat = new T.DataTexture(data.photo, W, H, T.RGBAFormat, T.UnsignedByteType);
  mat.generateMipmaps = true;
  mat.minFilter = T.LinearMipMapLinearFilter;
  mat.magFilter = T.LinearFilter;
  // Context loss causes a fresh survey. Release this 24 MiB CPU copy as
  // soon as the GPU has uploaded the complete local shadow field.
  mat.onUpdate = () => {
    mat.image.data = null;
    mat.onUpdate = null;
  };
  mat.needsUpdate = true;
  fx.uniforms.orthophoto = { value: mat };
  for (const type of [TREE, HOUSE, CRAG]) {
    const all = data.features.filter((s) => s.type === type);
    if (!all.length) continue;
    const base = type === TREE ? leaf() : type === HOUSE ? architecture() : outcrop();
    const geo = new T.InstancedBufferGeometry();
    for (const key in base.attributes) geo.setAttribute(key, base.attributes[key]);
    geo.setIndex(base.index);
    const floats = new Float32Array(all.length * 8);
    const buffer = new T.InstancedInterleavedBuffer(new Float32Array(floats.length), 8);
    geo.setAttribute('anchor', new T.InterleavedBufferAttribute(buffer, 4, 0));
    geo.setAttribute('shape', new T.InterleavedBufferAttribute(buffer, 4, 4));
    // Sort front-to-back in strips for the usual downhill heading.
    const groups = clusters(all, type, true);
    buffer.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i < all.length; i++) {
      const s = all[i];
      floats[i * 8] = s.x;
      floats[i * 8 + 1] = s.y;
      floats[i * 8 + 2] = s.z;
      floats[i * 8 + 3] = s.h;
      floats[i * 8 + 4] = s.w;
      floats[i * 8 + 5] = s.d;
      floats[i * 8 + 6] = s.tile + s.roof / 8;
      floats[i * 8 + 7] = s.light;
    }
    geo.instanceCount = all.length;
    const material = new T.ShaderMaterial({
      name: shaders[type],
      defines: { ...fx.land.defines, [shaders[type]]: 1, GLASS: type === HOUSE && data.info.id === 3 },
      uniforms: fx.uniforms,
      vertexShader: vert,
      fragmentShader: frag,
      toneMapped: false,
    });
    const obj = new T.Mesh(geo, material);
    obj.frustumCulled = false;
    obj.renderOrder = 2;
    batches.push(obj);
    callbacks.push(assemble(groups, type, floats, buffer, geo, ridge));
  }
  return {
    batches,
    refresh(c) {
      for (const fn of callbacks) fn(c);
    },
    dispose() {
      for (const obj of batches) obj.material.dispose();
      mat.dispose();
    },
  };
}
