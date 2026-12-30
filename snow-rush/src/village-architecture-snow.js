import * as T from 'three';
import { snowNoise } from './terrain.js';

// In the local frame x follows the ridge, y runs signed metres down the two
// faces. Every pixel lies on one of the same two planes sampled by roofY.
const vertexShader = `
attribute vec4 limits;
attribute vec4 fittings;
varying vec4 span;
varying vec2 pos;
varying vec3 tile, eye;
varying vec4 hardware;
#include <fog_pars_vertex>
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position,1.);
  span=limits;
  hardware=fittings;
  pos=uv;
  tile=color;
  eye=cameraPosition-position;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const fragmentShader = `
uniform sampler2D flakes;
uniform vec3 powder, blue;
varying vec4 span;
varying vec2 pos;
varying vec3 tile, eye;
varying vec4 hardware;
#include <fog_pars_fragment>
float mark(float x,float w,float fw) {
  return 1.-smoothstep(w-fw,w+fw,abs(x));
}
void main() {
  vec2 edge=span.xy-abs(pos);
  float depth=min(edge.x,edge.y);
  float ridge=abs(pos.y);
  float near=1.-smoothstep(20.,64.,dot(eye,eye)*.014);
  float light=span.z;
  float salt=span.w;
  float bare=step(1.,salt);
  float code=fract(salt);
  vec2 shift=vec2(code*5.,code*7.);
  vec4 scud=texture2D(flakes,pos*.124+shift);
  vec4 grain=texture2D(flakes,pos*.548+shift);
  vec4 drift=texture2D(flakes,pos*.041+shift);
  // Tile size is physical. The channels run down to the gutter. Metal
  // roofs and baked clay have different overlaps, wearing and reflectance.
  #if THEME == 3
    const vec2 scale=vec2(.565,1.13);
  #elif THEME == 4
    const vec2 scale=vec2(.42,.532);
  #elif THEME == 5
    const vec2 scale=vec2(.985,1.53);
  #elif THEME == 6
    const vec2 scale=vec2(.234,1.48);
  #elif THEME == 7
    const vec2 scale=vec2(.512,.61);
  #elif THEME == 0
    const vec2 scale=vec2(.345,.625);
  #elif THEME == 1
    const vec2 scale=vec2(.46,.387);
  #else
    const vec2 scale=vec2(.48,.71);
  #endif
  vec2 roofPos=vec2(pos.x+1.1*code,ridge)/scale;
  vec2 aa=max(vec2(.001),fwidth(roofPos));
  vec2 fade=1.-smoothstep(vec2(.32),vec2(1.04),aa);
  #if THEME == 1 || THEME == 4 || THEME == 7
    roofPos.x+=mod(floor(roofPos.y),2.)*.5;
  #endif
  float cycle=cos(roofPos.x*6.283185)*fade.x;
  float roll=smoothstep(-.67,.88,cycle);
  #if THEME == 0
    roofPos.y+=.11*roll;
  #elif THEME == 1
    roofPos.y+=.086*cycle;
  #endif
  vec2 phase=fract(roofPos)-.5;
  float joint=mark(phase.y,.038,aa.y*.6+.006)*fade.y;
  float line=mark(phase.x,.049,aa.x*.65+.009)*fade.x;
  float wave=mark(phase.y+.081,.024,aa.y*.6+.012)*fade.y;
  float middle=1.-smoothstep(.38,.69,ridge);
  float corner=1.-smoothstep(.12,.97,depth);
  float rough=(scud.r-.5)*.68+(drift.r-.5)*.92+(grain.r-.5)*.174;
  float heaps=rough+.08*cycle+.02*grain.g;
  float ice=clamp(.14+light*.78+rough*.21+.077*wave,0.,1.);
  vec3 snow=mix(blue,powder,ice);
  float frost=(grain.g-.5)*.102+(scud.a-.5)*.084;
  float glitter=smoothstep(.48,.94,grain.b)*(.48+.52*light);
  snow+=near*(frost+glitter*.37);
  // Alternating exposed rows interrupt the powder under the eaves.
  float catchment=clamp(.48+heaps-.045*line+.139*middle+.44*code-.49*corner-.051*joint,.0,1.);
  #if THEME == 3
    catchment+=.032-.051*line;
  #elif THEME == 5
    catchment-=.111;
  #elif THEME == 6
    catchment-=.178;
  #elif THEME == 7
    catchment+=.094-.061*joint;
  #endif
  float cover=smoothstep(.27,.61,catchment);
  vec3 clay=tile*(.65+light*.5+cycle*.142+frost);
  #if THEME == 3 || THEME == 5
    clay+=.036*wave-.065*joint+.093*line-.108*mark(phase.x+.062,.027,aa.x*.55+.009)*fade.x;
  #elif THEME == 4 || THEME == 7
    clay+=.085*wave-.139*joint-.048*line-.047*cycle;
  #elif THEME == 0
    clay+=(vec3(.068,.084,.121)*roll-.084*joint-.036*line+.074*wave);
  #elif THEME == 1
    clay+=.088*wave-.099*joint-.053*line+.022*cycle;
  #else
    clay+=.045*cycle-.055*line-.092*joint+.096*wave;
  #endif
  float grooves=(.032*cycle-.042*joint+.037*wave-.028*line)*near;
  vec3 color=mix(clay,snow+grooves,cover*.843+.081);
  if(bare>.5) {
    // The flat terraces have compressed snow on broad metal sheets.
    float groove = mark(fract(pos.x*.52)-.5,.015,aa.x*.3+.005)*fade.x;
    float terrace = clamp(.66+heaps-.49*corner,.05,1.);
    color=mix(tile*(.86+.12*rough),snow,terrace);
    color+=.059*near*grain.g-.057*groove;
  }
  // The cylindrical ridge caps and a thin fillet at each end of a gable
  // are painted flush so the sled's collision patch stays truthful.
  float fw=max(.004,fwidth(ridge));
  float seam=mark(fract((pos.x+.2)/.74)-.5,.037,fw+.013)*fade.x;
  float cap=mark(ridge,.232,fw+.02)*(1.-bare);
  vec3 trim=mix(tile,snow,.32+.53*max(0.,cos(ridge*8.2))+.31*rough)-.12*seam;
  color=mix(color,trim,cap);
  color*=1.-.21*mark(ridge-.252,.032,fw+.017)*(1.-bare);
  // A flush roof-light (never an obstacle) on a few different homes.
  vec2 pane=abs(pos-vec2((code-.5)*span.x,hardware.z*span.y*.61));
  vec2 wh=vec2(.84,.68);
  float box=max(pane.x-wh.x,pane.y-wh.y);
  float ant=max(.013,max(aa.x,aa.y)*.34);
  if(abs(hardware.z)>.5&&box<.28&&span.y>3.49){
    vec3 glow=mix(vec3(1.,.644,.291),vec3(1.,.926,.64),smoothstep(-.12,.52,pane.y));
    float mullion=max(mark(pane.x,.026,ant),mark(pane.y,.029,ant));
    vec3 frame=mix(glow,tile*.43,mullion);
    frame=mix(frame,tile*.51,smoothstep(-.13-ant,-.13+ant,box));
    frame=mix(frame,tile*1.13,smoothstep(-.087-ant,-.087+ant,box));
    frame=mix(frame,snow,.95*smoothstep(-.035-ant,.019+ant,box));
    color=mix(frame,color,smoothstep(-ant,.083+ant,box+.084*rough));
  }
  // The stove's brick flue is outside the snow, so its shadow is the
  // only part extending onto a traversable slope.
  float d=span.y-pos.y*hardware.y;
  float side=abs(hardware.x-pos.x-d*.63);
  float shade=(1.-smoothstep(.274,.413+d*.091,side))*(1.-smoothstep(.49,.95,d));
  color*=1.-.24*shade*abs(hardware.y);
  float rim=1.-smoothstep(.095,.24,depth+.071*rough);
  color=mix(color,mix(snow,powder,.4)+frost*.38,rim);
  if(hardware.w>.5){
    vec3 lantern=hardware.w<1.5 ? vec3(1.,.656,.094) : hardware.w<2.5 ? vec3(.99,.28,.45)
      : hardware.w<3.5 ? vec3(.09,.95,.75) : vec3(1.,.39,.156);
    float u=edge.x<edge.y ? pos.y : pos.x;
    float range=edge.x<edge.y ? span.y : span.x;
    float wave=cos(abs(u)*12.566/range);
    float shine=max(0.,1.-depth*1.26);
    color=mix(color,lantern*(1.+.16*wave),shine*shine*(.67+.28*wave));
    // Webbed imprints from the wandering chick. A compact repeating
    // signed-distance field follows a curve from the eave toward its nest.
    if(hardware.w<3.5 && pos.y>.24 && depth>.37 && near>.04) {
      float i=floor(pos.y/.56);
      float s=mod(i,2.)*2.-1.;
      float cx=.84+sin(i*.53+code)*.47+s*.22;
      vec2 foot=vec2(pos.x-cx,fract(pos.y/.56)*.56-.28);
      foot.x+=foot.y*s*.33;
      float t=abs(foot.x);
      float lobes=min(length(foot*vec2(1.,.72)),length(vec2(t-.077,foot.y+.085))+.035);
      float sole=1.-smoothstep(.099-ant*.72,.117+ant*.72,lobes);
      float brim=1.-smoothstep(.133-ant,.159+ant,lobes);
      color=mix(color,powder,(brim-sole)*.62*near);
      color=mix(color,mix(blue,tile,.45),sole*.71*near);
    }
  }
  gl_FragColor=vec4(color,1.);
  #include <fog_fragment>
}`;

export function snowMaterial(theme, lean) {
  const flakes = snowNoise();
  flakes.anisotropy = lean ? 1 : 2;
  const powder = new T.Color(
    [0xdde6ff, 0xffefe3, 0xfffef6, 0xffe6f5, 0xfff8f7, 0xfee3ef, 0xfffef7, 0xffffff][theme],
  ).convertLinearToSRGB();
  const blue = new T.Color(
    [0x758fcc, 0x9398cf, 0x91c9ef, 0x8073c1, 0x7497c7, 0x6e7ace, 0x90c6e8, 0x8faedb][theme],
  ).convertLinearToSRGB();
  return new T.ShaderMaterial({
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      flakes: { value: flakes },
      powder: { value: powder },
      blue: { value: blue },
    },
    defines: { THEME: theme },
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader,
    fragmentShader,
    fog: true,
  });
}
