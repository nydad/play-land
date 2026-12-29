import * as T from 'three';
import { grid, mesh } from './gfx.js';
import { CHUNK, ShadowField, fogUniforms, fogGLSL } from './terrain.js';
import { elevation, TENEMENT } from './rooftops.js';
import { lerp } from './course.js';

// Parametric strips all share one material per race. UV is in metres, so
// stonework, roof tiles, shadows and the street lines span chunk boundaries.
const vertexShader = `
attribute vec4 crossSection;
varying vec4 edge;
varying vec3 vn, eye;
varying vec2 st;
varying float dist;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vec4 v=viewMatrix*w;
  eye=cameraPosition-w.xyz; dist=-v.z;
  vn=normal; st=uv; edge=crossSection;
  gl_Position=projectionMatrix*v;
}`;

const fragmentShader = `
uniform sampler2D shadows,flake;
varying vec4 edge;
varying vec3 vn,eye;
varying vec2 st;
varying float dist;
${fogGLSL}
float band(float x, float h) { return 1.-smoothstep(h,h+max(.002,fwidth(x)),abs(x)); }
float hash(float p){return fract(sin(p*12.03)*5546.2);}
void main(){
  vec2 p=st;
  float raw=edge.x, side=min(raw,edge.y);
  vec3 V=normalize(eye);
  float near=1.-smoothstep(24.,91.,dist);
  bool night=dusk==2;
  bool gold=dusk==1;
  vec3 dark=night?vec3(.068,.095,.224):gold?vec3(.181,.159,.255):vec3(.061,.135,.246);
  vec3 sun=night?vec3(.557,.724,.982):gold?vec3(1.,.841,.782):vec3(.943,.985,1.);
  vec3 cold=night?vec3(.231,.331,.651):gold?vec3(.536,.499,.728):vec3(.536,.719,.918);
  vec3 light=night?vec3(.208,1.,.977):gold?vec3(1.,.669,.204):vec3(.054,.821,.915);
  vec3 flash=vec3(1.,.759,.379);
  vec3 col;
  if(edge.z>2.5){
    // Exposed walls in the lower lane, warm casement windows and eave.
    float level=edge.x;
    float drop=edge.y;
    float cell=floor(p.y/3.7);
    float win=hash(cell);
    vec2 q=vec2(abs(fract(p.y/3.7)-.5)*3.7,abs(level-2.2));
    float plaster=hash(floor(p.y*1.4+.5*mod(floor(level*4.),2.))+31.*floor(level*4.));
    float seam=band(fract(level*4.)-.49,.024);
    col=mix(dark,cold,.114+.13*plaster-.05*seam);
    if(night)col+=vec3(win*.11,.02,.087);
    if(q.x<1.042&&q.y<.899&&drop>.44){
       col=dark*.85;
       if(q.x>.039&&q.x<.96&&q.y<.81&&abs(q.y-.404)>.033)
         col=mix(dark+.09,flash,(win>.42?.88:.085)-q.y*.06);
       if(q.y>.825)col=cold;
    }
    col*=.63+.36*smoothstep(.0,.65,min(drop,level));
    if(drop<.365)col=mix(dark*.8,cold,.22);
    if(drop<.213)col=light*.92;
    if(drop<.126)col=dark;
    if(drop<.082)col=sun;
  }else{
    bool roof=edge.z>.5;
    vec4 gran=texture2D(flake,p*.17);
    vec4 field=texture2D(flake,p*.036);
    vec4 wake=texture2D(flake,vec2(p.x*.29,p.y*.025));
    float grit=(gran.g-.5)*.113+(gran.a-.5)*.089;
    float uneven=(field.r-.5)*.95+(gran.r-.5)*.49;
    float x=p.x+.022*gran.r+.013*field.r;
    vec3 L=normalize(vec3(gold?-.83:.78,1.2,-.62));
    float block=clamp(floor(p.y/400.),0.,7.);
    vec2 tt=vec2(mod(block,4.)+clamp(.5+p.x/76.,0.,1.),floor(block*.25)+clamp((p.y-block*400.+34.)/468.,0.,1.))*vec2(.25,.5);
    float shade=texture2D(shadows,tt).r;
    float shadeWall=smoothstep(.34,.65,sin(p.y*.122+p.x*.167)+.19*sin(p.y*.56+p.x*.69));
    shade=max(shade,.47*shadeWall*smoothstep(.46,1.,abs(p.x)*.1+field.r*.12));
    vec3 N=normalize(vn);
    float gloss=pow(max(0.,dot(normalize(L+V),normalize(N+vec3(gran.r*.17-.09,0.,uneven*.32)))),11.);
    float shine=(.074*gloss+smoothstep(.24,.4,gran.b)*(.39+.63*gloss))*(1.-shade);
    float base=clamp(.09+.79*shade-uneven*.25+(1.-N.y)*.26-(N.z+.133)*.23,.0,.95);
    vec3 powder=mix(sun,cold,base)+grit+(.15*(wake.a-.50));
    if(roof){
      // Snow gathers on the ridge and in the valleys between curved
      // pans. Raised caps run along the actual geometric ridge.
      float ridge = abs(edge.x-edge.y)*.5;
      float seam = floor(edge.w+.0001);
      // A row of separate pitched rooftops. The raised hip follows a
      // diagonal towards the two corners of each shop, not the street.
      float row = (edge.w-seam)*24.;
      float house = floor(row);
      float hip = abs(fract(row)-.5)*${TENEMENT};
      float division = abs(ridge+hip-${TENEMENT * 0.5});
      float capMask=1.-smoothstep(.068,.15+fwidth(division),division);
      float variation = hash(house);
      float snow = 1.-smoothstep(.19,1.77,abs(division-.27)+uneven*.8);
      float end = smoothstep(.17,.95,edge.z-1.);

      float w = seam<.5?.41:seam<1.5?.54:.34;
      float phase = (x+4.37)/w;
      float lod = 1.-smoothstep(.22,1.24,fwidth(phase));
      float rib=cos(phase*6.283)*lod;
      float course=p.y/(seam<.5?.74:seam<1.5?1.86:.89)+.028*rib;
      float join=band(fract(course)-.902,.039)*lod;
      float channel=band(fract(phase)-.91,seam<.5?.067:.052)*lod;
      float snowpack=clamp(.17+uneven*.66+.05*wake.r+.10*smoothstep(.1,3.5,side)
                          +.31*snow+.27*variation+.61*end,.05,1.);
      float wear=1.-smoothstep(.12,1.88,side);
      float exposed=smoothstep(.26,.77,1.-snowpack+.32*wear+.09*rib);
      vec3 tile = seam<.5 ? vec3(.126,.208,.322) : seam<1.5 ? vec3(.11,.391,.455) : vec3(.685,.234,.101);
      if(night) tile = seam<.5?vec3(.09,.394,.49):seam<1.5?vec3(.319,.194,.491):vec3(.584,.146,.33);
      if(gold) tile = seam<.5?vec3(.386,.324,.459):seam<1.5?vec3(.205,.256,.374):vec3(.729,.341,.152);
      float shineTile=.16*pow(max(rib,.0),5.)+.044;
      tile*= (1.-shade*.5)*(.88+.52*dot(L,N))*(.72+.35*variation);
      vec3 relief=tile+(.088*rib+shineTile*(1.-shade)-.151*join-.085*channel+grit*.48);
      col=mix(powder,relief,exposed*(.52+.34*near));
      col+=near*(.027*rib-.059*join-.019*channel);
      float cap = 1.-smoothstep(.148,.188+fwidth(ridge),ridge);
      vec3 capColor = mix(tile*.82,sun,.45+.27*pow(max(.0,cos(13.*ridge)),2.));
      col=mix(col,capColor-.082*band(fract(p.y*.78)-.92,.045),cap);
      float joint=1.-smoothstep(.08,.22+fwidth(hip),${TENEMENT * 0.5}-hip);
      col=mix(col, mix(tile*.7,sun,.39+.36*band(division,.066)), capMask*.91);
      col=mix(col,tile*.57,joint*.86);
      float drift=1.-smoothstep(.16,.5,side+.9*uneven);
      col=mix(col,powder,clamp(.91*drift+end*.88,0.,1.));
      if(side<.092)col=mix(dark,cold,.27);
    }else{
      // Cobbled alley. Snow is compressed in two shiny wheel paths.
      float stone=floor(p.y/.62);
      float beds=band(fract(p.y/.62)-.95,.035)+band(fract(p.x/1.1+.5*mod(stone,2.))-.96,.025);
      float tracks=1.-smoothstep(.29,.63,abs(abs(p.x)-2.56));
      col=mix(cold,powder,.58+.32*field.r-.17*tracks);
      col-=.07*beds*near+.08*tracks;
      if(abs(x)<.205&&abs(x)>.058&&mod(p.y,5.4)<3.5)col=mix(col,flash,.79);
      if(side<.57&&side>.415)col=light;
      if(side<.31)col=cold*.72;
    }
    col+=shine;
  }
  gl_FragColor=vec4(fogged(col,dist,-eye),1.);
}`;

export class CityTrack {
  constructor(c, noise, photo, reduced) {
    this.c = c;
    this.field = new ShadowField(c, null, true);
    this.low = reduced;
    this.mat = new T.ShaderMaterial({
      uniforms: { ...fogUniforms(c, photo), shadows: { value: null }, flake: { value: noise } },
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
    });
  }
  ground(root, start) {
    const c = this.c,
      end = start + CHUNK,
      w = c.data.width + 0.072;
    const strip = (m, n, fn) => {
      const edge = [];
      const geo = grid(m, n, (u, v) => {
        const [x, s, h, left, right, kind, style = 0, along = s] = fn(u, v);
        edge.push(left, right, kind, style);
        return [c.center(s) + x, c.y(s, x) + h, -s, x, along];
      });
      geo.setAttribute('crossSection', new T.Float32BufferAttribute(edge, 4));
      return geo;
    };
    const surfaces = [
      strip(2, CHUNK / 2, (u, v) => [lerp(-w, w, u), start + v * CHUNK, -0.015, 2 * u * w, 2 * (1 - u) * w, 0]),
    ];
    for (const r of c.roofs) {
      const a = Math.max(start, r.a),
        b = Math.min(end, r.b);
      if (a >= b) continue;
      const steps = Math.ceil((b - a) / (this.low ? 1.5 : 1));
      const span = r.hi - r.lo;
      // Each roof plane gets independent vertex normals at the ridge.
      // The slight roll of the alley is sampled identically on both faces.
      for (let half = 0; half < 2; half++) {
        surfaces.push(
          strip(2, steps, (u, v) => {
            const across = (u + half) * 0.5;
            const s = lerp(a, b, v),
              x = lerp(r.lo, r.hi, across);
            const offset = (s - r.a - r.up) / TENEMENT + 4;
            const ends = Math.max(0, 1 - (s - r.a) / r.up, r.down ? 1 - (r.b - s) / r.down : 0);
            return [x, s, elevation(r, s, x), across * span, (1 - across) * span, 1 + ends, r.style + offset / 24];
          }),
        );
      }
      for (const x of [r.lo, r.hi]) {
        surfaces.push(
          strip(1, steps, (u, v) => {
            const s = lerp(a, b, v),
              h = elevation(r, s, x);
            return [x, s, h * u - 0.025 * (1 - u), h * u, h * (1 - u), 3];
          }),
        );
        this.field.line(x, a, x, b, 1.2, 0.57);
        // The eave projects a long soft-edged shadow into the lower alley.
        const side = x === r.lo ? -1 : 1;
        if (side === -c.data.shadeSide) {
          for (let z = a; z < b; z += 4) {
            const end = Math.min(z + 4, b);
            const depth = elevation(r, (z + end) * 0.5, x) * 0.73;
            this.field.line(x + side * depth * 0.5, z - 1, x + side * depth * 0.5, end - 1, depth, 0.46);
          }
        }
      }
      if (r.b === b && !r.down)
        surfaces.push(
          strip(6, 1, (u, v) => {
            const x = lerp(r.lo, r.hi, u),
              h = elevation(r, b, x);
            return [x, b, h * v - 0.03 * (1 - v), h * v, h * (1 - v), 3, r.style, u * span];
          }),
        );
    }
    // Batching avoids one submission for each wall and terrace.
    const positions = [],
      indices = [],
      uv = [],
      normal = [],
      edge = [];
    for (const g of surfaces) {
      const base = positions.length / 3;
      positions.push(...g.attributes.position.array);
      normal.push(...g.attributes.normal.array);
      uv.push(...g.attributes.uv.array);
      edge.push(...g.attributes.crossSection.array);
      for (const i of g.index.array) indices.push(base + i);
    }
    const geo = new T.BufferGeometry();
    for (const [key, array, n] of [
      ['position', positions, 3],
      ['normal', normal, 3],
      ['uv', uv, 2],
      ['crossSection', edge, 4],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(array, n));
    geo.setIndex(indices);
    mesh(root, geo, this.mat);
  }
  finish() {
    this.mat.uniforms.shadows.value = this.field.finish();
  }
}
