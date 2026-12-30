import * as T from 'three';

// These are authored display-space colours. No PBR pass, postprocess or
// shadow-map renderer is required (the static terrain bake is sampled below).
// Cliff, vegetation, summer bank, snow, dark/shallow water, shaded haze.
const palettes = [
  [0x999388, 0x456935, 0xa0aa5e, 0xf0f7ff, 0x004764, 0x32c5bb, 0x548bb5],
  [0xb85233, 0xc76332, 0xefaf63, 0xffe2ac, 0x14747a, 0x6ed6c1, 0x91566a],
  [0x65747d, 0x346c29, 0x9daf60, 0xf4f8fc, 0x095370, 0x56d7d1, 0x56749d],
  [0xaf8d83, 0x5e785f, 0xbeac73, 0xfce7dc, 0x39436b, 0xae8877, 0x755284],
  [0x8e7d76, 0xb6b4bf, 0xf7eeed, 0xfffaf3, 0x457798, 0xc0edfc, 0x7885ac],
  [0xb8805d, 0x89a045, 0xedcf87, 0xffe8bb, 0x237690, 0x75ebe1, 0x7c7e99],
  [0x887260, 0x396128, 0xc18731, 0xf9e7cf, 0x275967, 0x8bd5b2, 0x80657e],
  [0x448cab, 0x5a94e4, 0xbce7ff, 0xd8f3ff, 0x103063, 0x4ae2f4, 0x34366c],
];

const common = /* glsl */ `
uniform vec3 sun, haze, hazeDark;
uniform vec4 params;
uniform float clock, origin, visibleRange, quality;
uniform sampler2D shadowField;
uniform vec3 sunlight,skyLight;
uniform vec3 cliffColor,soilColor,sandColor,snowColor,deepColor,shallows;
varying vec3 vWorld;
varying vec4 param;
varying vec3 vNormal;

#ifdef PANORAMA
uniform sampler2D panorama;
uniform vec3 zenith;
uniform float horizon,travel;
vec3 backdrop(vec3 ray){
  float x=.5+atan(ray.x,-ray.z)*.318;
  float y=asin(clamp(ray.y,-1.,1.))*.788+horizon+travel*.041;
  vec2 uv=vec2(1.-abs(1.-abs(x)),clamp(y,.001,.998));
  vec3 col=textureLod(panorama,uv,0.).rgb;
  col=mix(col,zenith,smoothstep(.86,1.26,y));
  col=mix(col,haze,1.-smoothstep(.00,.37,y));
  float sunCos=max(0.,dot(ray,sun));
  return col+vec3(.34,.24,.12)*pow(sunCos,28.)+vec3(.29,.28,.23)*pow(sunCos,250.);
}
#endif

float occlusion(vec2 uv,float d) {
    float delta=texture2D(shadowField,uv).r*320.-d;
    return smoothstep(-11.,-1.25,-delta);
}
float lightAt(vec3 p){
  float d=(p.y-p.z*params.w-origin)*params.z;
  vec2 proj=vec2(p.x-sun.x*d+params.x*.5,(sun.z*d-p.z+400.)*.5)+.5;
  vec2 uv=proj/params.xy;
  float lit=occlusion(uv,d+27.);
  if(quality<2.5) {
    vec2 pixel=vec2(.69,.55)/params.xy;
    lit=.24*lit+.19*(occlusion(uv-pixel,d+27.)+occlusion(uv+pixel,d+27.)
      +occlusion(uv+vec2(pixel.x,-pixel.y),d+27.)+occlusion(uv+vec2(-pixel.x,pixel.y),d+27.));
  }
  return mix(lit,1.,smoothstep(.39,.495,abs(.5-uv.x)));
}
vec3 atmosphere(vec3 rgb,vec3 view){
  float dist=length(view);
  float fog=1.-exp(-1.48*dist/visibleRange);
  float fogSun=max(dot(view/max(1.,dist),sun),0.);
  vec3 c=mix(hazeDark,haze,clamp(fog*.93+fogSun*.37,0.,1.));
  float end=smoothstep(.46,1.04,dist/visibleRange);
  c=mix(c,haze,end);
  vec3 scene=mix(rgb,c,clamp(fog+end*.25,0.,1.));
  #ifdef PANORAMA
  float fade=smoothstep(.57,.94,dist/visibleRange);
  if(fade>.001)scene=mix(scene,backdrop(view/dist),fade);
  #endif
  return scene;
}
vec3 irradiance(float strength, float top) {
  vec3 ambient=vec3(.39,.55,.69)*(.85+.21*top);
  vec3 direct=vec3(.87,.74,.55)*sunlight;
  #ifdef POLAR
  ambient=vec3(.44,.56,.67)*(.91+.20*top);
  direct=vec3(.31,.49,.51);
  #elif defined(CANYON)
  ambient=vec3(.57,.44,.51)*(.79+.25*top);
  direct=vec3(.78,.70,.60);
  #elif defined(URBAN)
  ambient=vec3(.55,.48,.75)*(.85+.21*top);
  direct=vec3(.99,.64,.49);
  #endif
  return ambient+direct*strength;
}
`;
const vert = /* glsl */ `
attribute vec4 bits;
varying vec4 param;
varying vec3 vWorld;
varying vec3 vNormal;
#ifdef BUILDINGS
flat out vec2 tile;
#endif
uniform float clock;
void main(){
  vWorld=position;
  param=bits;
  #ifdef BUILDINGS
  tile=bits.zw;
  #endif
  vNormal=normal;
  #ifdef FOREST
  vWorld.x+=.064*sin(position.z*.53+clock*1.47)*max(0.,bits.y-.47);
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
`;

const land = /* glsl */ `
uniform sampler2D rockMap,earthMap;
void main(){
  vec3 p=vWorld;
  vec3 ray=p-cameraPosition;
  vec3 n=normalize(vNormal);
  if(dot(n,ray)>0.)n=-n;
  vec2 uv=p.xz;
  vec2 detailUv=uv*.0315;
  vec3 grass=texture2D(earthMap,detailUv).rgb;
  vec3 moss=texture2D(earthMap,vec2(uv.x*.0073+p.y*.002,uv.y*.009)).rgb;
  vec3 block=p*.034;
  block.y+=(moss.b-.48)*.23+.05*block.x+.17*block.z;
  #ifdef CANYON
  block=vec3(p.x*.025,(p.y+.094*p.x-.06*p.z)*.069,p.z*.025);
  #endif
  // Triplanar cliff relief. A second broad sample breaks up repetition.
  vec3 xface=texture2D(rockMap,block.zy).rgb;
  vec3 zface=texture2D(rockMap,block.xy).rgb;
  vec3 face=mix(xface,zface,smoothstep(-.34,.34,abs(n.z)-abs(n.x)));
  float upright=abs(n.y);
  float lowland=smoothstep(.32,.895,upright+(moss.b-.49)*.35+(grass.g-.47)*.23);
  float wall=param.w;
  float bank=1.-smoothstep(.71,5.2,param.y+6.4*(moss.b-.42)+4.*(grass.g-.64));
  float peaks=smoothstep(69.,175.,param.z+88.*(moss.b-.42));
  float relief=.79+.44*face.g+.23*(xface.b-.46);
  if(quality<2.5){
    vec3 fine=texture2D(rockMap,block.xy*3.1+block.zy*1.87).rgb;
    relief*=.76+.43*fine.g;
  }
  float rockLum=clamp(.18+1.10*face.g+.56*(moss.b-.5),.25,1.44)*relief;
  vec3 rock=cliffColor*rockLum;
  vec3 grassTint=mix(soilColor,sandColor,clamp(moss.b*.78+grass.g*.29,0.,1.));
  grassTint*=.49+grass.r*.94+(moss.g-.48)*.72;
  float grassiness=clamp(lowland*(1.-wall*.85)*(.52+smoothstep(.16,.56,moss.g)*.55),0.,1.);
  vec3 bankColor=mix(cliffColor*1.13,sandColor,.13)*(.29+grass.g*1.12);
  vec3 base=mix(rock,grassTint,grassiness);
  float ice=0.;
  float ledge=smoothstep(-6.,10.,param.x)*(1.-smoothstep(27.,57.,param.x))*(1.-wall);
  #ifdef ALPS
  ice=smoothstep(.74,1.11,peaks*.7+lowland*.58+.62*(grass.g-.5));
  ice+=.11*step(.11,peaks)*smoothstep(.61,.82,face.g);
  base=mix(base,vec3(.17,.32,.19)*rockLum,ledge*smoothstep(.39,.61,moss.b+.19*grass.g)*.43);
  #elif defined(HIMALAYA)
  ice=smoothstep(.34,.7,lowland*.94+.41*peaks+.65*(moss.g-.5)+.18);
  #elif defined(POLAR)
  ice=smoothstep(.31,.87,lowland*.78+.2*peaks+.46*(moss.g-.5)+.1);
  base=mix(rock*vec3(.46,1.47,1.47),rock*vec3(1.21,1.13,1.26),clamp(1.7*face.g-.5,0.,1.));
  #elif defined(CANYON)
  float stratum=sin(block.y*4.16+sin(block.y*2.01+uv.x*.0315)*.55+grass.g*.31+moss.g*1.56);
  base=mix(rock*vec3(1.16,1.08,.96),sandColor*rockLum,(.38+.25*stratum)*(.82-.64*lowland));
  base*=.91+lowland*.33+stratum*.13;
  float fault=smoothstep(.49,.93,stratum+.12*face.r+.11*xface.g);
  base+=vec3(.68,.31,.095)*fault*.28*rockLum;
  base=mix(base,sandColor*(.73+.54*moss.r),lowland*.48*(1.-wall));
  bankColor=sandColor;
  #elif defined(HARBOUR)
  bankColor=sandColor;
  #elif defined(TEMPLE)
  base*=mix(vec3(1.06,1.03,1.0),vec3(1.19,.72,.48),lowland*(.55+.4*moss.r));
  #endif
  base=mix(base,bankColor*(.62+.63*grass.g),bank*(1.-wall));
  base=mix(base,snowColor*(.88+.21*face.g+.09*grass.g),ice);
  // Fine suspended gravel, grass tufts and glints in the snow at flight level.
  if(quality<1.5){
    vec3 fleck=texture2D(earthMap,uv*.19).rgb;
    float near=(1.-smoothstep(9.,63.,length(ray)))*(1.-wall)*lowland;
    float rough=clamp(.55+.68*fleck.r+.48*(fleck.b-.45),.67,1.28);
    base*=mix(1.,rough,near*(.7+.27*bank-.34*ice));
  }
  vec3 detail=vec3(zface.r-.51,face.b-.51,xface.r-.51);
  n=normalize(n+detail*(.68-.34*lowland));
  float diffuse=dot(n,sun);
  float shadow=lightAt(p);
  vec3 light=irradiance((.11+.98*max(diffuse,0.))*shadow,n.y);
  float facing=clamp(max(dot(normalize(cross(dFdx(p),dFdy(p))),sun),0.),0.,1.);
  light*=.91+.13*facing+.12*clamp(moss.g-.28,0.,1.);
  float fresnel=1.-clamp(-dot(normalize(ray),n),0.,1.);
  float ao=mix(.89,1.,smoothstep(0.,21.,param.z)+bank*.08);
  vec3 result=base*light*ao;
  result+=fresnel*fresnel*.061*skyLight;

  float mist=smoothstep(24.,120.,length(ray))*(1.-smoothstep(8.,45.,param.z));
  mist*=clamp((moss.b+moss.g-.65)*.32,0.,.32);
  result=mix(result,mix(haze,skyLight,.28),mist);
  result+=vec3(.04,.036,.028)*shadow;
  #ifdef HIMALAYA
  result+=vec3(.09,.09,.13)*ice;
  #endif
  #ifdef POLAR
  float edge=1.-smoothstep(.03,.19,abs(1.-2.*face.b));
  result+=vec3(.05,.25,.37)*smoothstep(.64,.99,face.g+grass.g*.15)*(1.-ice);
  float sparkle=smoothstep(.69,.83,xface.b)*smoothstep(.6,.73,grass.g);
  result+=vec3(.1,.58,.72)*sparkle*(1.-ice);
  float greenIce=smoothstep(44.,98.,param.z+.75*moss.g);
  result+=vec3(.01,.15,.095)*greenIce*(.17+edge*.31);
result+=vec3(.11,.24,.32)*smoothstep(.14,.88,ice);
  result+=vec3(.02,.079,.08);
  #endif
  gl_FragColor=vec4(atmosphere(result,ray),1.);
}`;

const water = /* glsl */ `
uniform sampler2D earthMap,rockMap;
void main(){
  vec3 p=vWorld;
  vec3 ray=p-cameraPosition;
  vec3 v=normalize(ray);
  float s=-p.z;
  vec2 m=vec2(p.x,s);

  // Flow in local stream coordinates. The wake elongates downstream.
  float drift=clock*6.35;
  vec3 pools=texture2D(earthMap,m*vec2(.046,.026)).rgb;
  vec2 uv=vec2(p.x+.49*sin(s*.33+clock),s-drift);
  vec3 chop=texture2D(rockMap,uv*vec2(.112,.196)).rgb;
  vec3 wave=texture2D(earthMap,m*vec2(.076,.085)-vec2(.042,.36)*clock).rgb;
  float shore=param.y-abs(param.x)-2.55+(wave.r-.58)*4.8;
  float coast=1.-smoothstep(-1.45,6.8,shore);
  vec2 riv=vec2(param.x*1.15+3.2*(wave.g-.48),s-drift*.93);
  vec3 thread=texture2D(earthMap,riv*vec2(.116,.026)).rgb;
  float turbulence=.67*thread.r+.24*thread.g+.26*wave.b+.31*chop.g-.83;
  vec3 n=normalize(vec3(1.13*(chop.r-.51)+.42*(pools.b-.51),1.,
      1.26*(chop.b-.49)-.54*(wave.r-.61)-params.w));
  vec3 incoming=reflect(v,n);
  float shine=pow(max(dot(incoming,sun),0.),34.);
  float reflection=pow(1.-clamp(-dot(v,n),.0,1.),3.);
  float flowMix=.32+(thread.g-.5)*.54+(pools.b-.51)*.69+.51*coast;
  vec3 flow=mix(deepColor,shallows,clamp(flowMix,0.,1.));
  // Surface breaks white against gravel and in the faster water.
  float rapids=smoothstep(.49,.69,param.w*.27+pools.b*.82);
  float white=smoothstep(.106,.29,turbulence+.025*param.w+.11*rapids+.28*coast);
  white=clamp(white+.53*(1.-smoothstep(-2.41,1.16,shore)),0.,1.);
  vec3 color=mix(flow,vec3(.88,1.,1.),white*(1.-param.z*.86));
  float bank=abs(param.x)/param.y;
  vec3 mirror=mix(vec3(.20,.40,.51),vec3(.69,.93,1.),smoothstep(.16,.84,incoming.y+.45-bank*.63));
  color=mix(color,mirror,clamp(.11+reflection*.68,.02,.72));
  float light=lightAt(p);
  color*=mix(vec3(.49,.70,.82),vec3(.94,1.,1.),light);
  color+=sunlight*(shine*(.36+light*1.61)+smoothstep(.81,.92,chop.g)*light*.53);
  float ripple=clamp(.52+turbulence,0.,1.);
  #ifdef POLAR
  color*=vec3(.73,.89,1.07);
  color+=vec3(.06,.37,.46)*ripple*.45;
  #endif
  gl_FragColor=vec4(atmosphere(color,ray),1.);
}`;

const town = /* glsl */ `
uniform sampler2D atlas,earthMap;
flat in vec2 tile;
void main() {
  float id=tile.x;
  float code=tile.y;
  vec3 color=vec3(floor(code/65536.),mod(floor(code/256.),256.),mod(code,256.))/255.;
  vec3 p=vWorld,ray=p-cameraPosition;
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec2 coord=param.xy;
  #if defined(ALPS) || defined(URBAN)
  if(id==8. && abs(n.z)>.86)coord.x-=clock*1.55;
  #endif
  #if defined(FJORD) || defined(ALPS) || defined(TEMPLE)
  if(id==16.){
    // Dappled water curtains are rendered in the same pass as bridgework.
    vec2 uv=vec2(coord.x*.57,coord.y*.21-clock*.23);
    vec3 jet=texture2D(earthMap,uv).rgb;
    float mist=smoothstep(.21,.75,coord.y);
    float streak=texture2D(earthMap,coord*vec2(.91,.43)-vec2(0.,clock*.58)).r;
    vec3 curl=texture2D(earthMap,vec2(coord.x+coord.y*.39,coord.y*.95-clock*.63)).rgb;
    float d=abs(coord.x-.5)*2.+.61*(jet.b-.48)+.62*(curl.b-.54);
    if(d>.93)discard;
    float rip=sin(coord.y*146.-clock*10.+jet.b*8.1+curl.r*22.);
    float plume=clamp(.37+1.18*(jet.g-.49)+1.24*(streak-.52)+1.5*(curl.b-.51)+.16*mist+.22*rip,0.,1.);
    vec3 stream=mix(vec3(.17,.45,.52),vec3(.94,1.,1.),plume);
    stream+=vec3(.26,.23,.21)*smoothstep(.56,.68,curl.g+streak*.12);
    float crest=smoothstep(.27,.94,coord.y);
    stream=mix(stream,vec3(.31,.66,.72),crest*(.37+.21*rip));
    stream*=mix(vec3(.69,.83,.95),vec3(1.),lightAt(p));
    gl_FragColor=vec4(atmosphere(stream,ray),1.);
    return;
  }
  #endif
  vec2 cell=vec2(mod(id,4.),floor(id/4.));
  // Explicit derivatives across tiling seams avoid flashing mip levels.
  vec2 uv=(cell+.013+.974*fract(coord))*.25;
  vec3 texel=textureGrad(atlas,uv,dFdx(coord)*.245,dFdy(coord)*.245).rgb;
  float contact=lightAt(p);
  float direct=max(dot(n,sun),0.);
  direct=max(direct,.20*max(n.z,0.));
  vec3 tone=irradiance(.13+contact*(direct*.95+.18),n.y);
  float bright=smoothstep(.18,.37,texel.r-texel.b);
  if(id>=4.&&id<8.) {
    float fresnel=1.-clamp(-dot(n,normalize(ray)),0.,1.);
    texel=mix(texel,haze,.21*fresnel);
    float sweep=pow(max(dot(reflect(normalize(ray),n),sun),0.),13.);
    texel+=sunlight*(.11+.77*sweep)*contact;
  }
  vec3 albedo=texel*color;
  vec3 rgb=albedo*mix(tone,vec3(1.17,1.08,.97),bright);
  if(id==0. && color.r>.91 && color.g>.34)rgb=max(rgb,albedo*.94);
  if(id==14.)rgb=mix(vec3(.053,.092,.14),vec3(1.,.71,.18),smoothstep(.23,.72,texel.r));
  if(id==8.||id==12.)rgb=max(rgb,albedo*.81);
  if(id==11.)rgb=max(rgb,albedo*.62);
  gl_FragColor=vec4(atmosphere(rgb,ray),1.);
}`;

const pines = /* glsl */ `
uniform sampler2D forest;
void main(){
  vec2 uv=param.xy;
  vec3 ray=vWorld-cameraPosition;
  vec4 albedo=texture2D(forest,uv);
  if(albedo.a<.40)discard;
  float crown=param.z;
  vec3 light=irradiance(.29+.77*lightAt(vWorld),crown);
  light*=mix(.51,1.18,crown);
  vec3 c=albedo.rgb*light*param.w;
  c+=vec3(.028,.057,.083);
  gl_FragColor=vec4(atmosphere(c,ray),1.);
}`;

const color = (hex) => new T.Vector3((hex >>> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
export function terrainMaterials(world, assets, files, light, bake, sky) {
  const textures = files.map((f, i) => {
    const map = new T.Texture(assets[f]);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 1;
    map.needsUpdate = true;
    return map;
  });
  const [rockMap, earthMap, forest, atlas] = textures;
  const [cliffColor, soilColor, sandColor, snowColor, deepColor, shallows, hazeDark] = palettes[world.theme].map(color);
  const values = {
    clock: 0,
    origin: world.drop,
    shadowField: bake.texture,
    params: bake.params,
    visibleRange: 1160,
    quality: 0,
    sunlight: color(light.sunColor),
    skyLight: color(light.sky),
    sun: new T.Vector3(...light.sun),
    haze: color(light.fog),
    hazeDark,
    cliffColor,
    soilColor,
    sandColor,
    snowColor,
    deepColor,
    shallows,
    rockMap,
    earthMap,
    forest,
    atlas,
  };
  const uniforms = Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }]));
  if (sky) for (const key of ['panorama', 'zenith', 'horizon', 'travel']) uniforms[key] = sky[key];
  const code = ['ALPS', 'CANYON', 'FJORD', 'URBAN', 'HIMALAYA', 'HARBOUR', 'TEMPLE', 'POLAR'][world.theme];
  const use = (fragmentShader, name, extra = {}) =>
    new T.ShaderMaterial({
      name,
      side: T.DoubleSide,
      uniforms,
      defines: { [code]: 1, ...(sky ? { PANORAMA: 1 } : {}), ...extra },
      vertexShader: vert,
      fragmentShader: common + fragmentShader,
    });
  const materials = {
    land: use(land, 'Strata'),
    water: use(water, 'Whitewater'),
    town: use(town, 'Architecture', { BUILDINGS: 1 }),
    flora: use(pines, 'Woodland', { FOREST: 1 }),
  };
  return {
    materials,
    uniforms,
    dispose() {
      for (const map of textures) map.dispose();
      bake.texture.dispose();
      for (const m of Object.values(materials)) m.dispose();
    },
  };
}
